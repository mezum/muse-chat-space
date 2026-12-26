// Profile settings, split into separate popups chosen from the gear
// button's popup menu: プロフィール編集 (view "profile"), 相方の
// 発言権限 (view "partnerSpeech": whether the partner may speak,
// plus the periodic-check frequency and request text), and
// メンバーリスト (view "members"). The first-entry tour (view
// "tour") reuses the same sections one step at a time — names,
// notification settings, then icons. In the profile popup each
// person sets their own name and icon and their partner's. Directly under the
// profile screen each speaker shows only
// their normal-expression icon and name field; tapping the icon opens
// a popup for that speaker alone holding everything else — uploading
// icons one expression at a time (staying open so several can be
// replaced in a row), one image for all expressions, reset, and
// delegating a whole set to the pair's partner Muse (with an optional
// correction note), who generates the eight images and uploads them
// against a request. The partner Muse,
// opening this itself, can change only its own name and icon. The
// member-list popup lists everyone on the board, so a newly added
// member (and their
// partner) is visible here — the owner can ask another pair's partner
// to redo that partner's own icon from the list, and stage uploads
// against another pair's pending request on their behalf (for images
// that pair's partner generated but could not upload directly).
//
// Icon-request progress shows as one status only — 初期状態 / 依頼中 /
// 生成中: m/8 / 差替中 / 差替済 (see iconStatus) — with no counts,
// uploaded/missing lists, or completion times beside it. The status
// refreshes on its own while this screen is open: profile/members
// arrive from the board query, which App already polls every 15
// seconds (paused while the tab is hidden, refetched on return), so
// no extra periodic fetch is added here. Everything typed or opened
// here (name drafts, the correction note, popup open state, scroll
// position) is local state/DOM that a refetch re-renders in place
// rather than remounting, so a status update never resets it. The
// staged-upload popup likewise derives its status from the live
// member data on every render, never a snapshot from when it opened.

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { bytesToBase64 } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { Copy, FileText, ImagePlus, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import {
  Avatar,
  EXPRESSIONS,
  type AvatarInfo,
  type Expression,
  type MemberProfile,
} from "./Avatar";
import { dict, partnerDisplayName, serverMessageText } from "./dict";

const FIELDS = actionFields<typeof Actions>();

interface PreparedAvatar {
  dataBase64: string;
  mimeType: "image/png" | "image/jpeg" | "image/webp" | "image/gif";
  width: number;
  height: number;
}

// Square-crop and shrink a picked image to at most 512px, so the icon
// stays small whatever photo was chosen. Small GIFs pass through as-is
// to keep their animation.
async function prepareAvatarFile(file: File): Promise<PreparedAvatar> {
  if (file.type === "image/gif" && file.size <= 1_500_000) {
    const bitmap = await createImageBitmap(file).catch(() => null);
    const width = bitmap?.width ?? 512;
    const height = bitmap?.height ?? 512;
    bitmap?.close();
    return {
      dataBase64: await bytesToBase64(new Uint8Array(await file.arrayBuffer())),
      mimeType: "image/gif",
      width,
      height,
    };
  }
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    bitmap = null;
  }
  if (!bitmap) throw new Error(dict.common.imageUnreadable);
  const side = Math.min(bitmap.width, bitmap.height);
  const out = Math.min(512, side);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error(dict.common.imagePrepareFailed);
  }
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    out,
    out,
  );
  bitmap.close();
  const encoded = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.9),
  );
  const blob =
    encoded && encoded.type === "image/webp"
      ? encoded
      : await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error(dict.common.imagePrepareFailed);
  return {
    dataBase64: await bytesToBase64(new Uint8Array(await blob.arrayBuffer())),
    mimeType: blob.type === "image/webp" ? "image/webp" : "image/png",
    width: out,
    height: out,
  };
}

type AvatarRequestInfo = MemberProfile["partnerAvatarRequest"];

// The one status shown for an icon, derived only from what the data
// actually says — no invented in-between states:
// - a pending request with nothing in yet is 依頼中, with some of the
//   eight staged it is 生成中: m/8, and with all eight staged (the
//   server normally switches over in the same write, so this is at
//   most a passing moment) it is 差替中;
// - with no request in flight, an icon that has been replaced — a
//   completed set still in place, or any direct upload — is 差替済,
//   and the untouched initial icon is 初期状態. A completed request
//   whose set was later reset away therefore reads 初期状態 again,
//   and a cancelled request leaves whichever of the two the current
//   icon is.
function iconStatus(
  request: AvatarRequestInfo,
  avatar: AvatarInfo,
  canReset: boolean,
): string {
  if (request?.status === "pending") {
    const staged = request.uploadedExpressions.length;
    // Acknowledged but nothing uploaded yet is already generating;
    // only an unacknowledged request is still just 依頼中.
    if (staged === 0 && !request.acknowledgedAt) return dict.iconStatus.requested;
    if (staged >= EXPRESSIONS.length) return dict.iconStatus.replacing;
    return dict.iconStatus.generating(staged, EXPRESSIONS.length);
  }
  const replaced =
    canReset || EXPRESSIONS.some((e) => avatar.expressionUrls[e.key] !== null);
  return replaced ? dict.iconStatus.replaced : dict.iconStatus.initial;
}

function PersonCard({
  title,
  name,
  avatar,
  nameDraft,
  onNameDraft,
  editable,
  busy,
  onUpload,
  onUploadExpression,
  onDeleteExpression,
  onRequest,
  onCancelRequest,
  onReset,
  request,
  requesterPartnerName,
  showRequest,
  requesting,
  canReset,
  statusMessage,
  mode = "full",
}: {
  // The entry tour's name step uses "name" to hide the icon popup;
  // settings use "full". The tour never sets icons itself.
  mode?: "full" | "name";
  title: string;
  name: string;
  avatar: AvatarInfo;
  nameDraft: string;
  onNameDraft: (value: string) => void;
  editable: boolean;
  busy: boolean;
  onUpload: (file: File) => void;
  onUploadExpression: (file: File, expression: Expression) => void;
  onDeleteExpression: (expression: Expression) => void;
  onRequest: (note: string) => void;
  onCancelRequest: (requestId: number) => void;
  onReset: () => void;
  request: AvatarRequestInfo;
  // Who would fulfil a request (the pair's partner), for labels.
  requesterPartnerName: string;
  showRequest: boolean;
  requesting: boolean;
  canReset: boolean;
  // Last upload/result message from the settings screen, echoed inside
  // the popup so feedback is visible without closing it.
  statusMessage: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const expressionFileRef = useRef<HTMLInputElement>(null);
  const pendingExpression = useRef<Expression>("normal");
  const [note, setNote] = useState("");
  const [popupOpen, setPopupOpen] = useState(false);
  const [selectedExpression, setSelectedExpression] = useState<Expression>("normal");
  // Escape closes only the popup, not the whole settings screen behind
  // it (capture phase, ahead of the settings screen's own listener).
  useEffect(() => {
    if (!popupOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setPopupOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [popupOpen]);
  const inputId = `profile-name-${title}`;
  return (
    <section aria-label={title} className="rounded-2xl bg-[var(--surface-alt)] p-3">
      {/* Directly under the profile screen: only the normal-expression
          icon and the name. Everything else for this speaker lives in
          the popup the icon opens. */}
      <div className="flex items-center gap-3">
        {editable && mode !== "name" ? (
          <button
            type="button"
            disabled={busy}
            aria-label={dict.profile.openIconSettings(name)}
            onClick={() => {
              setSelectedExpression("normal");
              setPopupOpen(true);
            }}
            className="relative shrink-0 rounded-full disabled:opacity-70"
          >
            <Avatar label={name} size={56} avatar={avatar} />
            {/* Edit badge overlapping the icon's bottom-right corner, so
                it reads as tappable/changeable at a glance. */}
            <span
              aria-hidden
              className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow ring-2 ring-[var(--surface-alt)]"
            >
              <Pencil size={11} strokeWidth={2.5} aria-hidden />
            </span>
          </button>
        ) : (
          <Avatar label={name} size={56} avatar={avatar} />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black text-[var(--dim)]">{title}</p>
          {editable ? (
            <>
              <label htmlFor={inputId} className="sr-only">
                {dict.profile.nameOf(title)}
              </label>
              <input
                {...FIELDS.updateMyProfile.displayName}
                id={inputId}
                value={nameDraft}
                onChange={(event) => onNameDraft(event.target.value)}
                className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-base font-bold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
            </>
          ) : (
            <p className="mt-0.5 truncate text-base font-bold text-[var(--text)]">{name}</p>
          )}
        </div>
      </div>

      {editable && mode !== "name" && popupOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[var(--overlay-strong)] sm:items-center"
          role="presentation"
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) setPopupOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={dict.profile.iconSettings(name)}
            className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[var(--surface)] p-4 pb-safe shadow-xl sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar label={name} size={44} avatar={avatar} />
                <div className="min-w-0">
                  <h3 className="truncate font-display text-base font-black text-[var(--text)]">
                    {dict.profile.iconOf(name)}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--dim)]">
                    {dict.profile.uploadHint}
                  </p>
                </div>
              </div>
              <button
                type="button"
                autoFocus
                aria-label={dict.profile.closeIconSettings}
                onClick={() => setPopupOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--dim)] ring-1 ring-[var(--border)]"
              >
                <X size={16} aria-hidden />
              </button>
            </div>

            <input
              ref={expressionFileRef}
              type="file"
              accept="image/*"
              aria-label={dict.profile.chooseExpressionImage(name)}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) onUploadExpression(file, pendingExpression.current);
              }}
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              aria-label={dict.profile.chooseCommonImage(name)}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) onUpload(file);
              }}
            />

            <div className="mt-3 grid grid-cols-4 gap-2">
              {EXPRESSIONS.map((e) => {
                const overridden = avatar.expressionUrls[e.key] !== null;
                const selected = e.key === selectedExpression;
                return (
                  <div key={e.key} className="relative">
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={dict.profile.uploadExpression(name, e.label)}
                      onClick={() => {
                        setSelectedExpression(e.key);
                        pendingExpression.current = e.key;
                        expressionFileRef.current?.click();
                      }}
                      className={`flex w-full flex-col items-center gap-1 rounded-2xl px-1 py-2 ${
                        selected
                          ? "bg-[var(--surface-alt)] ring-2 ring-[var(--accent)]"
                          : "ring-1 ring-[var(--border)]"
                      } hover:bg-[var(--surface-alt)] disabled:opacity-60`}
                    >
                      <Avatar label={name} expression={e.key} size={52} avatar={avatar} />
                      <span className="text-xs font-bold text-[var(--text)]">{e.label}</span>
                      <ImagePlus size={11} aria-hidden className="text-[var(--dim)]" />
                    </button>
                    {overridden && (
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={dict.profile.removeExpression(name, e.label)}
                        onClick={() => onDeleteExpression(e.key)}
                        className="absolute -right-0.5 -top-0.5 flex h-6 min-h-0 w-6 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--dim)] shadow ring-1 ring-[var(--border)] disabled:opacity-50"
                      >
                        <Trash2 size={12} aria-hidden />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-3 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)] disabled:opacity-50"
              >
                <ImagePlus size={13} aria-hidden />
                {dict.profile.sameImageForAll}
              </button>
              {canReset && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onReset}
                  className="flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-3 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)] disabled:opacity-50"
                >
                  <RotateCcw size={13} aria-hidden />
                  {dict.profile.resetIcon}
                </button>
              )}
            </div>

            {/* Progress is the one status alone; the cancel button is
                the only extra while a request is in flight. */}
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-alt)] px-3 py-2 ring-1 ring-[var(--border)]">
              <p role="status" className="min-w-0 text-xs font-bold text-[var(--text)]">
                {iconStatus(request, avatar, canReset)}
              </p>
              {request?.status === "pending" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onCancelRequest(request.id)}
                  className="shrink-0 rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-bold text-[var(--dim)] ring-1 ring-[var(--border)] disabled:opacity-50"
                >
                  {dict.profile.cancelRequest}
                </button>
              )}
            </div>

            {showRequest && (
              <div className="mt-3 rounded-2xl bg-[var(--surface-alt)] p-3">
                <p className="text-xs font-black text-[var(--text)]">
                  {dict.profile.requestDelegate(requesterPartnerName)}
                </p>
                <label htmlFor={`${inputId}-note`} className="sr-only">
                  {dict.profile.correctionNoteLabel(requesterPartnerName)}
                </label>
                <input
                  {...FIELDS.requestAvatarFromPartner.note}
                  id={`${inputId}-note`}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={dict.profile.correctionNotePlaceholder}
                  className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-sm text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRequest(note.trim())}
                  className="mt-2 flex w-full items-center justify-center gap-1 rounded-full bg-[var(--accent)] px-3 py-2 text-sm font-black text-[var(--on-accent)] disabled:opacity-50"
                >
                  <FileText size={14} aria-hidden />
                  {requesting
                    ? dict.profile.requestPromptLoading
                    : dict.profile.requestShowPrompt}
                </button>
              </div>
            )}

            <p role="status" className="mt-3 min-h-5 px-1 text-sm font-bold text-[var(--text)]">
              {busy ? dict.common.processing : statusMessage}
            </p>
            <button
              type="button"
              onClick={() => setPopupOpen(false)}
              className="mt-1 w-full rounded-full bg-[var(--surface-alt)] px-5 py-2.5 font-black text-[var(--text)] ring-1 ring-[var(--border)]"
            >
              {dict.common.close}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

// The board owner (or whoever made the request) staging another pair's
// requested icon set on their behalf — for when that pair's partner
// generated the eight images but could not upload them directly, so
// the files came here instead. Uploads stage against the pending
// request and go live together when all eight are in; nothing here can
// change the other pair's icon directly.
function StagedUploadPopup({
  name,
  avatar,
  status,
  canUpload,
  busy,
  statusMessage,
  onUploadExpression,
  onClose,
}: {
  name: string;
  avatar: AvatarInfo;
  // The one status, derived from the live member data on every render
  // (the board poll refreshes it), never a snapshot from when the
  // popup opened — uploads arriving from the partner move it, and
  // completion/cancellation ends the popup's upload buttons.
  status: string;
  canUpload: boolean;
  busy: boolean;
  statusMessage: string;
  onUploadExpression: (file: File, expression: Expression) => void;
  onClose: () => void;
}) {
  const expressionFileRef = useRef<HTMLInputElement>(null);
  const pendingExpression = useRef<Expression>("normal");
  // Escape closes only this popup, not the settings screen behind it.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[var(--overlay-strong)] sm:items-center"
      role="presentation"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={dict.profile.proxyUploadLabel(name)}
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[var(--surface)] p-4 pb-safe shadow-xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar label={name} size={44} avatar={avatar} />
            <div className="min-w-0">
              <h3 className="truncate font-display text-base font-black text-[var(--text)]">
                {dict.profile.proxyUploadTitle(name)}
              </h3>
              <p className="mt-0.5 text-xs text-[var(--dim)]">
                {dict.profile.proxyUploadHint}
              </p>
              <p role="status" className="mt-0.5 text-xs font-bold text-[var(--text)]">
                {status}
              </p>
            </div>
          </div>
          <button
            type="button"
            autoFocus
            aria-label={dict.profile.closeProxyUpload}
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--dim)] ring-1 ring-[var(--border)]"
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        <input
          ref={expressionFileRef}
          type="file"
          accept="image/*"
          aria-label={dict.profile.chooseProxyImage(name)}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onUploadExpression(file, pendingExpression.current);
          }}
        />

        <div className="mt-3 grid grid-cols-4 gap-2">
          {EXPRESSIONS.map((e) => (
            <button
              key={e.key}
              type="button"
              disabled={busy || !canUpload}
              aria-label={dict.profile.uploadProxyExpression(name, e.label)}
              onClick={() => {
                pendingExpression.current = e.key;
                expressionFileRef.current?.click();
              }}
              className="flex w-full flex-col items-center gap-1 rounded-2xl px-1 py-2 ring-1 ring-[var(--border)] hover:bg-[var(--surface-alt)] disabled:opacity-60"
            >
              <Avatar label={name} expression={e.key} size={52} avatar={avatar} />
              <span className="text-xs font-bold text-[var(--text)]">{e.label}</span>
              <ImagePlus size={11} aria-hidden className="text-[var(--dim)]" />
            </button>
          ))}
        </div>

        <p role="status" className="mt-3 min-h-5 px-1 text-sm font-bold text-[var(--text)]">
          {busy ? dict.common.processing : statusMessage}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-1 w-full rounded-full bg-[var(--surface-alt)] px-5 py-2.5 font-black text-[var(--text)] ring-1 ring-[var(--border)]"
        >
          {dict.common.close}
        </button>
      </div>
    </div>
  );
}

export function ProfileSettings({
  view,
  profile,
  members,
  isAgent,
  onClose,
  onNotice,
  onError,
}: {
  // Which popup to show; chosen from the gear menu, or "tour" for
  // the first-entry walkthrough.
  view: "profile" | "partnerSpeech" | "members" | "tour";
  profile: MemberProfile;
  members: MemberProfile[];
  isAgent: boolean;
  onClose: () => void;
  onNotice: (text: string) => void;
  onError: (error: unknown) => void;
}) {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["board"] });
    queryClient.invalidateQueries({ queryKey: ["stickers"] });
  };
  const [displayDraft, setDisplayDraft] = useState(profile.displayName);
  const [partnerDraft, setPartnerDraft] = useState(
    profile.partnerNameProvisional ? "" : profile.partnerName,
  );
  const [partnerCanSpeak, setPartnerCanSpeak] = useState(profile.partnerCanSpeak);
  const [partnerCheckFrequency, setPartnerCheckFrequency] = useState(
    profile.partnerCheckFrequency,
  );
  const [copyMessage, setCopyMessage] = useState("");
  const [tourStep, setTourStep] = useState(0);
  const [tourSaving, setTourSaving] = useState(false);
  // The periodic-check prompt follows the partner-replies switch
  // immediately: ON shows the frequency dropdown plus the setup
  // request text, OFF shows the cancellation request text. There is
  // no separate "none" frequency in the dropdown; OFF is the one
  // visible stop state, so the setup text cannot be mistaken for a
  // cancellation (or the other way round).
  const requestTextRef = useRef<HTMLSpanElement>(null);
  const [requesting, setRequesting] = useState<string | null>(null);
  // Icon-request prompt modal: opens the moment the button is
  // pressed (loading first), then shows the prompt to copy into the
  // partner's main chat. Nothing is sent from the board itself.
  const [promptModal, setPromptModal] = useState<{
    partnerName: string;
    targetName: string;
    text: string | null;
    error: string;
  } | null>(null);
  const [promptCopyMessage, setPromptCopyMessage] = useState("");
  const promptTextRef = useRef<HTMLSpanElement>(null);
  const [localMessage, setLocalMessage] = useState("");
  // Another pair's pending request the owner is staging uploads for.
  // Only which pair/target is remembered: the request itself (its id
  // and status) is read live from `members` on every render, so
  // uploads arriving from that pair's partner — or the set
  // completing, being cancelled, or being superseded by a fresh
  // request — show up in the open popup instead of a stale snapshot.
  const [staged, setStaged] = useState<{
    accountKey: string;
    target: "human" | "partner";
  } | null>(null);
  const stagedMember = staged
    ? members.find((m) => m.accountKey === staged.accountKey)
    : undefined;
  const stagedRequest = stagedMember
    ? staged?.target === "human"
      ? stagedMember.humanAvatarRequest
      : stagedMember.partnerAvatarRequest
    : null;
  const showError = (error: unknown) => {
    const message = error instanceof Error ? error.message : "";
    setLocalMessage(
      serverMessageText(message) ??
        (/[぀-ヿ一-鿿]/.test(message) ? message : dict.common.genericError),
    );
    onError(error);
  };

  // Follow the saved profile when it changes underneath (the partner
  // finishing an icon request, the other side renaming), without
  // clobbering typing:
  // only resync a field that still shows the previous saved value.
  const savedRef = useRef(profile);
  useEffect(() => {
    const prev = savedRef.current;
    if (profile.displayName !== prev.displayName) {
      setDisplayDraft((draft) => (draft === prev.displayName ? profile.displayName : draft));
    }
    if (profile.partnerName !== prev.partnerName) {
      setPartnerDraft((draft) => (draft === prev.partnerName ? profile.partnerName : draft));
    }
    if (profile.partnerCanSpeak !== prev.partnerCanSpeak) {
      setPartnerCanSpeak(profile.partnerCanSpeak);
    }
    if (profile.partnerCheckFrequency !== prev.partnerCheckFrequency) {
      setPartnerCheckFrequency(profile.partnerCheckFrequency);
    }
    savedRef.current = profile;
  }, [profile]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Escape closes only the prompt modal, not the settings behind it.
  useEffect(() => {
    if (!promptModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && (promptModal.text || promptModal.error)) {
        event.preventDefault();
        event.stopPropagation();
        setPromptModal(null);
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [promptModal]);

  const save = useMutation({
    mutationFn: () =>
      api.updateMyProfile(
        isAgent
          ? { partnerName: partnerDraft.trim() }
          : {
              displayName: displayDraft.trim(),
              // Empty while the name is still 取得待ち: leave it pending
              // for the partner to set, never save the label as a name.
              ...(partnerDraft.trim() ? { partnerName: partnerDraft.trim() } : {}),
            },
      ),
    onSuccess: () => {
      onNotice(dict.profile.profileSaved);
      onClose();
    },
    onError: showError,
    onSettled: invalidate,
  });

  const upload = useMutation({
    mutationFn: async (args: { target: "human" | "partner"; file: File }) => {
      const prepared = await prepareAvatarFile(args.file);
      return api.uploadMyAvatar({ target: args.target, ...prepared });
    },
    onSuccess: () => setLocalMessage(dict.profile.iconChanged),
    onError: showError,
    onSettled: invalidate,
  });

  const uploadExpression = useMutation({
    mutationFn: async (args: {
      target: "human" | "partner";
      expression: Expression;
      file: File;
    }) => {
      const prepared = await prepareAvatarFile(args.file);
      return api.uploadMyExpressionAvatar({
        target: args.target,
        expression: args.expression,
        ...prepared,
      });
    },
    onSuccess: () => setLocalMessage(dict.profile.expressionIconChanged),
    onError: showError,
    onSettled: invalidate,
  });

  const uploadStagedExpression = useMutation({
    mutationFn: async (args: { expression: Expression; file: File }) => {
      if (!staged || stagedRequest?.status !== "pending") {
        throw new Error(dict.profile.requestNotFound);
      }
      const prepared = await prepareAvatarFile(args.file);
      return api.uploadMyExpressionAvatar({
        target: staged.target,
        expression: args.expression,
        accountKey: staged.accountKey,
        // The live request id, so a superseding fresh request is the
        // one staged against, not the id from when the popup opened.
        requestId: stagedRequest.id,
        ...prepared,
      });
    },
    onSuccess: () => {
      // No progress snapshot to update: invalidating the board brings
      // the new status into the popup from the member data.
      setLocalMessage(dict.profile.proxyAccepted);
    },
    onError: showError,
    onSettled: invalidate,
  });

  const deleteExpression = useMutation({
    mutationFn: (args: { target: "human" | "partner"; expression: Expression }) =>
      api.deleteMyExpressionAvatar(args),
    onSuccess: () => setLocalMessage(dict.profile.expressionReset),
    onError: showError,
    onSettled: invalidate,
  });

  const requestAvatar = useMutation({
    mutationFn: (args: {
      target: "human" | "partner";
      accountKey?: string;
      note?: string;
      partnerName: string;
      targetName: string;
    }) =>
      api.requestAvatarFromPartner({
        target: args.target,
        accountKey: args.accountKey,
        note: args.note ? args.note : undefined,
        delivery: "prompt",
        boardName: document.title || dict.board.title,
      }),
    onMutate: (args) => {
      setRequesting(args.accountKey ?? args.target);
      setPromptCopyMessage("");
      setPromptModal({
        partnerName: args.partnerName,
        targetName: args.targetName,
        text: null,
        error: "",
      });
    },
    onSuccess: (result, args) => {
      setPromptModal({
        partnerName: args.partnerName,
        targetName: args.targetName,
        text: result.prompt,
        error: "",
      });
      setLocalMessage(dict.profile.requestSaved(args.partnerName));
    },
    onError: (error, args) => {
      showError(error);
      setPromptModal({
        partnerName: args.partnerName,
        targetName: args.targetName,
        text: null,
        error: dict.common.genericError,
      });
    },
    onSettled: () => {
      setRequesting(null);
      invalidate();
    },
  });
  const copyPromptText = async () => {
    if (!promptModal?.text) return;
    try {
      await navigator.clipboard.writeText(promptModal.text);
      setPromptCopyMessage(dict.profile.requestPromptCopied);
    } catch {
      const selection = window.getSelection();
      if (selection && promptTextRef.current) {
        const range = document.createRange();
        range.selectNodeContents(promptTextRef.current);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setPromptCopyMessage(dict.profile.requestPromptCopyFailed);
    }
  };

  const cancelRequest = useMutation({
    mutationFn: (requestId: number) => api.cancelAvatarRequest({ requestId }),
    onSuccess: () => setLocalMessage(dict.profile.requestCancelled),
    onError: showError,
    onSettled: invalidate,
  });

  const reset = useMutation({
    mutationFn: (target: "human" | "partner") => api.resetMyAvatar({ target }),
    onSuccess: () => setLocalMessage(dict.profile.iconReset),
    onError: showError,
    onSettled: invalidate,
  });

  // The periodic-check frequency saves immediately on selection (it
  // is the partner's workload, so either side of the pair may change
  // it), so the request text below always shows the saved value.
  const saveFrequency = useMutation({
    mutationFn: (frequency: MemberProfile["partnerCheckFrequency"]) =>
      api.updateMyProfile({ partnerCheckFrequency: frequency }),
    onError: (error) => {
      setPartnerCheckFrequency(profile.partnerCheckFrequency);
      showError(error);
    },
    onSettled: invalidate,
  });
  const chooseFrequency = (frequency: MemberProfile["partnerCheckFrequency"]) => {
    if (frequency === partnerCheckFrequency) return;
    setPartnerCheckFrequency(frequency);
    setCopyMessage("");
    saveFrequency.mutate(frequency);
  };
  // The replies switch also saves immediately, like the frequency:
  // the request text under it is meant to be copied right after
  // flipping it, so the saved state must already match what the
  // text says. Turning replies on from a legacy "none" frequency
  // lands on the daily default in the same write.
  const savePartnerCanSpeak = useMutation({
    mutationFn: (args: {
      partnerCanSpeak: boolean;
      partnerCheckFrequency?: MemberProfile["partnerCheckFrequency"];
    }) => api.updateMyProfile(args),
    onError: (error) => {
      setPartnerCanSpeak(profile.partnerCanSpeak);
      setPartnerCheckFrequency(profile.partnerCheckFrequency);
      showError(error);
    },
    onSettled: invalidate,
  });
  const togglePartnerCanSpeak = () => {
    const next = !partnerCanSpeak;
    setPartnerCanSpeak(next);
    setCopyMessage("");
    if (next && partnerCheckFrequency === "none") {
      setPartnerCheckFrequency("daily");
      savePartnerCanSpeak.mutate({
        partnerCanSpeak: next,
        partnerCheckFrequency: "daily",
      });
    } else {
      savePartnerCanSpeak.mutate({ partnerCanSpeak: next });
    }
  };
  const boardName = document.title || dict.board.title;
  const frequencyOptions: {
    value: MemberProfile["partnerCheckFrequency"];
    label: string;
  }[] = [
    { value: "every_30m", label: dict.profile.partnerCheckEvery30Minutes },
    { value: "every_1h", label: dict.profile.partnerCheckEveryHour },
    { value: "every_2h", label: dict.profile.partnerCheckEvery2Hours },
    { value: "every_3h", label: dict.profile.partnerCheckEvery3Hours },
    { value: "every_6h", label: dict.profile.partnerCheckEvery6Hours },
    { value: "thrice_daily", label: dict.profile.partnerCheckThrice },
    { value: "daily", label: dict.profile.partnerCheckDaily },
  ];
  // A legacy "none" saved while replies were on reads as the daily
  // default now that the dropdown has no "none" of its own; the
  // server reports the same effective value.
  const effectiveFrequency =
    partnerCheckFrequency === "none" ? "daily" : partnerCheckFrequency;
  const frequencyLabel =
    frequencyOptions.find((option) => option.value === effectiveFrequency)
      ?.label ?? dict.profile.partnerCheckDaily;
  const isShortInterval = effectiveFrequency.startsWith("every_");
  const showStopPrompt = !partnerCanSpeak;
  const partnerCheckRequestText = showStopPrompt
    ? dict.profile.partnerCheckStopText(boardName)
    : dict.profile.partnerCheckRequestText(boardName, frequencyLabel) +
      (isShortInterval
        ? ` ${dict.profile.partnerCheckShortIntervalNote}`
        : "");
  const copyRequestText = async () => {
    try {
      await navigator.clipboard.writeText(partnerCheckRequestText);
      setCopyMessage(dict.profile.partnerCheckCopied);
    } catch {
      // Clipboard API unavailable (permissions, non-secure context):
      // select the request text itself (not the copy button floating
      // inside the box) so it can still be copied by hand.
      const selection = window.getSelection();
      if (selection && requestTextRef.current) {
        const range = document.createRange();
        range.selectNodeContents(requestTextRef.current);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setCopyMessage(dict.profile.partnerCheckCopyFailed);
    }
  };

  const busy =
    tourSaving ||
    save.isPending ||
    saveFrequency.isPending ||
    savePartnerCanSpeak.isPending ||
    upload.isPending ||
    uploadExpression.isPending ||
    uploadStagedExpression.isPending ||
    deleteExpression.isPending ||
    requestAvatar.isPending ||
    cancelRequest.isPending ||
    reset.isPending;
  const namesValid =
    partnerDraft.trim().length > 0 && (isAgent || displayDraft.trim().length > 0);


  // Entry-tour name step: save only what changed, without closing,
  // then advance. A still-pending partner name may stay empty.
  const tourNamesValid =
    displayDraft.trim().length > 0 &&
    (partnerDraft.trim().length > 0 || profile.partnerNameProvisional);
  const advanceTour = async () => {
    if (tourStep === 0) {
      const args: { displayName?: string; partnerName?: string } = {};
      if (displayDraft.trim() !== profile.displayName) {
        args.displayName = displayDraft.trim();
      }
      if (
        partnerDraft.trim() &&
        partnerDraft.trim() !== profile.partnerName
      ) {
        args.partnerName = partnerDraft.trim();
      }
      if (Object.keys(args).length > 0) {
        setTourSaving(true);
        try {
          await api.updateMyProfile(args);
          setLocalMessage(dict.profile.profileSaved);
          invalidate();
        } catch (error) {
          showError(error);
          return;
        } finally {
          setTourSaving(false);
        }
      }
    }
    if (tourStep >= 2) onClose();
    else setTourStep(tourStep + 1);
  };
  const tourSteps = [
    {
      title: dict.profile.tourNameTitle,
      description: dict.profile.tourNameDescription,
    },
    {
      title: dict.profile.tourNotificationTitle,
      description: dict.profile.tourNotificationDescription,
    },
    {
      title: dict.profile.tourIconTitle,
      description: dict.profile.tourIconDescription,
    },
  ];

  const personCards = (mode: "full" | "name") => (
        <div className="mt-3 flex flex-col gap-2.5">
          <PersonCard
            mode={mode}
            title={isAgent ? dict.profile.personTitle : dict.profile.selfTitle}
            name={profile.displayName}
            avatar={profile.avatar}
            nameDraft={displayDraft}
            onNameDraft={setDisplayDraft}
            editable={!isAgent}
            busy={busy}
            canReset={profile.avatarCanReset}
            statusMessage={localMessage}
            request={profile.humanAvatarRequest}
            requesterPartnerName={profile.partnerName}
            showRequest={!isAgent}
            requesting={requesting === "human"}
            onUpload={(file) => upload.mutate({ target: "human", file })}
            onUploadExpression={(file, expression) =>
              uploadExpression.mutate({ target: "human", expression, file })
            }
            onDeleteExpression={(expression) =>
              deleteExpression.mutate({ target: "human", expression })
            }
            onRequest={(note) =>
              requestAvatar.mutate({
                target: "human",
                note,
                partnerName: profile.partnerName,
                targetName: profile.displayName,
              })
            }
            onCancelRequest={(requestId) => cancelRequest.mutate(requestId)}
            onReset={() => reset.mutate("human")}
          />
          <PersonCard
            mode={mode}
            title={isAgent ? dict.profile.partnerSelfTitle : dict.profile.partnerTitle}
            name={profile.partnerName}
            avatar={profile.partnerAvatar}
            nameDraft={partnerDraft}
            onNameDraft={setPartnerDraft}
            editable
            busy={busy}
            canReset={profile.partnerAvatarCanReset}
            statusMessage={localMessage}
            request={profile.partnerAvatarRequest}
            requesterPartnerName={profile.partnerName}
            showRequest={!isAgent}
            requesting={requesting === "partner"}
            onUpload={(file) => upload.mutate({ target: "partner", file })}
            onUploadExpression={(file, expression) =>
              uploadExpression.mutate({ target: "partner", expression, file })
            }
            onDeleteExpression={(expression) =>
              deleteExpression.mutate({ target: "partner", expression })
            }
            onRequest={(note) =>
              requestAvatar.mutate({
                target: "partner",
                note,
                partnerName: profile.partnerName,
                targetName: profile.partnerName,
              })
            }
            onCancelRequest={(requestId) => cancelRequest.mutate(requestId)}
            onReset={() => reset.mutate("partner")}
          />
          {isAgent && (
            <p className="px-1 text-xs text-[var(--dim)]">
              {dict.profile.ownIconHint}
            </p>
          )}
        </div>
  );

  const partnerSpeechSection = (
    <>
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-[var(--surface-alt)] p-3">
          <div className="min-w-0">
            <p className="text-sm font-black text-[var(--text)]">
              {dict.profile.partnerCanSpeak(profile.partnerName)}
            </p>
            <p className="mt-0.5 text-xs text-[var(--dim)]">
              {dict.profile.partnerSpeechOffHint}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={partnerCanSpeak}
            aria-label={dict.profile.partnerCanSpeak(profile.partnerName)}
            disabled={isAgent || busy}
            onClick={togglePartnerCanSpeak}
            className={`relative h-8 w-14 shrink-0 rounded-full transition disabled:opacity-50 ${
              partnerCanSpeak ? "bg-[var(--accent)]" : "bg-[var(--border)]"
            }`}
          >
            <span
              aria-hidden
              className={`absolute top-1 h-6 w-6 rounded-full bg-[var(--switch-knob)] shadow transition-all ${
                partnerCanSpeak ? "left-7" : "left-1"
              }`}
            />
          </button>
        </div>
        {isAgent && (
          <p className="mt-1.5 px-1 text-xs text-[var(--dim)]">
            {dict.profile.managedBy(profile.displayName)}
          </p>
        )}

        <div className="mt-3 rounded-2xl bg-[var(--surface-alt)] p-3">
          <p className="text-sm font-black text-[var(--text)]">
            {dict.profile.partnerCheckTitle(profile.partnerName)}
          </p>
          {partnerCanSpeak ? (
            <label className="mt-2 block text-xs font-bold text-[var(--dim)]">
              {dict.profile.partnerCheckFrequencyLabel}
              <select
                value={effectiveFrequency}
                disabled={busy}
                onChange={(event) =>
                  chooseFrequency(
                    event.target.value as MemberProfile["partnerCheckFrequency"],
                  )
                }
                className="mt-1 w-full rounded-xl bg-[var(--surface)] px-3 py-2.5 text-sm font-bold text-[var(--text)] ring-1 ring-[var(--border)] disabled:opacity-50"
              >
                {frequencyOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <div className="mt-2 rounded-xl bg-[var(--surface)] p-2.5 ring-1 ring-[var(--accent)]">
            <p role="status" className="text-xs font-bold text-[var(--text)]">
              {dict.profile.partnerCheckPasteHint(profile.partnerName)}
            </p>
          </div>
          <p className="mt-2 text-xs font-bold text-[var(--dim)]">
            {showStopPrompt
              ? dict.profile.partnerCheckStopRequestLabel
              : dict.profile.partnerCheckRequestLabel}
          </p>
          {/* The copy button floats inside the prompt box at its
              top-right and the request text wraps around it, so the
              action sits on the text it copies instead of below it. */}
          <div className="mt-1 rounded-xl bg-[var(--surface)] p-2.5 text-xs leading-relaxed text-[var(--text)] ring-1 ring-[var(--border)]">
            <button
              type="button"
              onClick={copyRequestText}
              className="float-right mb-1 ml-2 flex select-none items-center gap-1.5 rounded-full bg-[var(--accent)] px-3 py-1.5 text-xs font-black text-[var(--on-accent)] shadow"
            >
              <Copy size={13} aria-hidden />
              {dict.profile.partnerCheckCopy}
            </button>
            <span ref={requestTextRef} className="whitespace-pre-wrap break-words">
              {partnerCheckRequestText}
            </span>
            <div className="clear-both" />
          </div>
          {copyMessage && (
            <p role="status" className="mt-1.5 text-xs font-bold text-[var(--text)]">
              {copyMessage}
            </p>
          )}
        </div>
    </>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--overlay-soft)] sm:items-center"
      role="presentation"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          view === "profile"
            ? dict.board.profileEdit
            : view === "partnerSpeech"
              ? dict.board.partnerSpeech
              : view === "tour"
                ? dict.profile.tourTitle
                : dict.board.memberList
        }
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[var(--surface)] p-4 pb-safe shadow-xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-black text-[var(--text)]">
            {view === "profile"
              ? dict.board.profileEdit
              : view === "partnerSpeech"
                ? dict.board.partnerSpeech
                : view === "tour"
                  ? dict.profile.tourTitle
                  : dict.board.memberList}
          </h2>
          <button
            type="button"
            aria-label={
              view === "profile"
                ? dict.profile.profileEditClose
                : view === "partnerSpeech"
                  ? dict.profile.partnerSpeechClose
                  : view === "tour"
                    ? dict.profile.tourSkip
                    : dict.profile.memberListClose
            }
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--dim)] ring-1 ring-[var(--border)]"
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        {view === "profile" && (
          <>
            {profile.setupState === "failed" && (
              <p role="status" className="mt-2 text-sm font-bold text-[var(--dim)]">
                {dict.profile.noIconYet(profile.partnerName)}
              </p>
            )}
            {personCards("full")}
            {localMessage && (
              <p role="status" className="mt-3 px-1 text-sm font-bold text-[var(--text)]">
                {localMessage}
              </p>
            )}
            <button
              type="button"
              disabled={busy || !namesValid}
              onClick={() => save.mutate()}
              className="mt-3 w-full rounded-full bg-[var(--accent)] px-5 py-2.5 font-black text-[var(--on-accent)] shadow disabled:opacity-50"
            >
              {save.isPending ? dict.common.saving : dict.common.saveAction}
            </button>
          </>
        )}

        {view === "partnerSpeech" && (
          <>
            {partnerSpeechSection}
            {localMessage && (
              <p role="status" className="mt-3 px-1 text-sm font-bold text-[var(--text)]">
                {localMessage}
              </p>
            )}
            <button
              type="button"
              onClick={onClose}
              className="mt-3 w-full rounded-full bg-[var(--surface-alt)] px-5 py-2.5 font-black text-[var(--text)] ring-1 ring-[var(--border)]"
            >
              {dict.common.close}
            </button>
          </>
        )}

        {view === "tour" && (
          <>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-xs font-black text-[var(--dim)]">
                {dict.profile.tourStep(tourStep + 1, tourSteps.length)}
              </p>
              <div aria-hidden className="flex gap-1.5">
                {tourSteps.map((step, index) => (
                  <span
                    key={step.title}
                    className={`h-2 w-2 rounded-full ${
                      index <= tourStep ? "bg-[var(--accent)]" : "bg-[var(--border)]"
                    }`}
                  />
                ))}
              </div>
            </div>
            <h3 className="mt-3 font-display text-base font-black text-[var(--text)]">
              {tourSteps[tourStep]?.title}
            </h3>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {tourSteps[tourStep]?.description}
            </p>
            {tourStep === 0 && personCards("name")}
            {tourStep === 1 && partnerSpeechSection}
            {tourStep === 2 && (
              <ol className="mt-3 list-decimal space-y-2 rounded-2xl bg-[var(--surface-alt)] py-3 pr-3 pl-8 text-sm font-bold text-[var(--text)]">
                <li>{dict.profile.tourIconStep1}</li>
                <li>{dict.profile.tourIconStep2}</li>
                <li>{dict.profile.tourIconStep3}</li>
              </ol>
            )}
            {localMessage && (
              <p role="status" className="mt-3 px-1 text-sm font-bold text-[var(--text)]">
                {localMessage}
              </p>
            )}
            <div className="mt-4 flex items-center gap-2">
              {tourStep > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setTourStep(tourStep - 1)}
                  className="rounded-full bg-[var(--surface-alt)] px-3 py-2.5 font-black text-[var(--text)] ring-1 ring-[var(--border)] disabled:opacity-50"
                >
                  {dict.profile.tourBack}
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="rounded-full bg-[var(--surface-alt)] px-3 py-2.5 font-black text-[var(--text)] ring-1 ring-[var(--border)] disabled:opacity-50"
              >
                {dict.profile.tourSkip}
              </button>
              <button
                type="button"
                disabled={busy || (tourStep === 0 && !tourNamesValid)}
                onClick={advanceTour}
                className="flex-1 rounded-full bg-[var(--accent)] px-5 py-2.5 font-black text-[var(--on-accent)] shadow disabled:opacity-50"
              >
                {tourSaving
                  ? dict.common.saving
                  : tourStep >= 2
                    ? dict.profile.tourFinish
                    : dict.profile.tourNext}
              </button>
            </div>
          </>
        )}

        {view === "members" && (
          <>
        {localMessage && (
          <p role="status" className="mt-3 px-1 text-sm font-bold text-[var(--text)]">
            {localMessage}
          </p>
        )}
        <ul className="mt-3 flex flex-col gap-1.5">
          {members.map((member) => (
            <li
              key={member.accountKey}
              className="rounded-xl bg-[var(--surface-alt)] px-2.5 py-2"
            >
              <div className="flex items-center gap-2.5">
                <Avatar label={member.displayName} size={36} avatar={member.avatar} />
                <span className="min-w-0 flex-1 truncate text-sm font-bold text-[var(--text)]">
                  {member.displayName}
                  {member.accountKey === profile.accountKey && (
                    <span className="ml-1 text-xs font-normal text-[var(--dim)]">{dict.profile.ownPair}</span>
                  )}
                </span>
                <Avatar label={partnerDisplayName(member)} size={36} avatar={member.partnerAvatar} />
                <span className="min-w-0 flex-1 truncate text-sm font-bold text-[var(--text)]">
                  {partnerDisplayName(member)}
                  {!member.partnerCanSpeak && (
                    <span className="ml-1 text-xs font-normal text-[var(--dim)]">{dict.profile.speechOff}</span>
                  )}
                </span>
              </div>
              {/* One status per speaker, nothing beside it. */}
              <p role="status" className="mt-1.5 text-xs font-bold text-[var(--dim)]">
                {dict.profile.memberStatus(
                  member.displayName,
                  iconStatus(member.humanAvatarRequest, member.avatar, member.avatarCanReset),
                  partnerDisplayName(member),
                  iconStatus(
                    member.partnerAvatarRequest,
                    member.partnerAvatar,
                    member.partnerAvatarCanReset,
                  ),
                )}
              </p>
              {profile.isOwner &&
                member.accountKey !== profile.accountKey &&
                (
                  [
                    { target: "human" as const, name: member.displayName, request: member.humanAvatarRequest },
                    { target: "partner" as const, name: partnerDisplayName(member), request: member.partnerAvatarRequest },
                  ] as const
                )
                  .filter((entry) => entry.request?.status === "pending")
                  .map((entry) => (
                    <button
                      key={entry.target}
                      type="button"
                      disabled={busy}
                      aria-label={dict.profile.proxyUploadLabel(entry.name)}
                      onClick={() => {
                        setLocalMessage("");
                        setStaged({
                          accountKey: member.accountKey,
                          target: entry.target,
                        });
                      }}
                      className="mt-1.5 mr-1.5 inline-flex items-center gap-1 rounded-full bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)] disabled:opacity-50"
                    >
                      <ImagePlus size={13} aria-hidden />
                      {dict.profile.proxyUploadTitle(entry.name)}
                    </button>
                  ))}
              {!isAgent &&
                profile.isOwner &&
                member.accountKey !== profile.accountKey &&
                member.partnerCanSpeak && (
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={dict.profile.requestPartnerRemake(member.partnerName)}
                    onClick={() =>
                      requestAvatar.mutate({
                        target: "partner",
                        accountKey: member.accountKey,
                        partnerName: member.partnerName,
                        targetName: member.partnerName,
                      })
                    }
                    className="mt-1.5 flex items-center gap-1 rounded-full bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)] disabled:opacity-50"
                  >
                    <FileText size={13} aria-hidden />
                    {requesting === member.accountKey
                      ? dict.profile.requestPromptLoading
                      : dict.profile.requestShowPrompt}
                  </button>
                )}
            </li>
          ))}
        </ul>
          </>
        )}
      </div>
      {promptModal && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[var(--overlay-strong)] sm:items-center"
          role="presentation"
          onPointerDown={(event) => {
            if (event.target === event.currentTarget && promptModal.text) {
              setPromptModal(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={dict.profile.requestPromptTitle(promptModal.targetName)}
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[var(--surface)] p-4 pb-safe shadow-xl sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="min-w-0 font-display text-base font-black text-[var(--text)]">
                {dict.profile.requestPromptTitle(promptModal.targetName)}
              </h3>
              <button
                type="button"
                autoFocus
                disabled={!promptModal.text && !promptModal.error}
                aria-label={dict.common.close}
                onClick={() => setPromptModal(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--dim)] ring-1 ring-[var(--border)] disabled:opacity-50"
              >
                <X size={16} aria-hidden />
              </button>
            </div>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {dict.profile.requestPromptHint(promptModal.partnerName)}
            </p>
            {promptModal.error ? (
              <p role="alert" className="mt-3 text-sm font-bold text-[var(--text)]">
                {promptModal.error}
              </p>
            ) : promptModal.text ? (
              <div className="mt-3 max-h-[55dvh] overflow-y-auto rounded-xl bg-[var(--surface-alt)] p-3 text-xs leading-relaxed text-[var(--text)] ring-1 ring-[var(--border)]">
                <button
                  type="button"
                  onClick={copyPromptText}
                  className="float-right mb-1 ml-2 flex select-none items-center gap-1.5 rounded-full bg-[var(--accent)] px-3 py-1.5 text-xs font-black text-[var(--on-accent)] shadow"
                >
                  <Copy size={13} aria-hidden />
                  {dict.profile.requestPromptCopy}
                </button>
                <span ref={promptTextRef} className="whitespace-pre-wrap break-words">
                  {promptModal.text}
                </span>
                <div className="clear-both" />
              </div>
            ) : (
              <p role="status" className="mt-3 text-sm font-bold text-[var(--text)]">
                {dict.profile.requestPromptLoading}
              </p>
            )}
            {promptCopyMessage && (
              <p role="status" className="mt-2 text-xs font-bold text-[var(--text)]">
                {promptCopyMessage}
              </p>
            )}
            <button
              type="button"
              disabled={!promptModal.text && !promptModal.error}
              onClick={() => setPromptModal(null)}
              className="mt-3 w-full rounded-full bg-[var(--surface-alt)] px-5 py-2.5 font-black text-[var(--text)] ring-1 ring-[var(--border)] disabled:opacity-50"
            >
              {dict.common.close}
            </button>
          </div>
        </div>
      )}
      {view === "members" &&
        staged &&
        stagedMember &&
        (() => {
          const avatar =
            staged.target === "human" ? stagedMember.avatar : stagedMember.partnerAvatar;
          const name =
            staged.target === "human" ? stagedMember.displayName : stagedMember.partnerName;
          const canReset =
            staged.target === "human"
              ? stagedMember.avatarCanReset
              : stagedMember.partnerAvatarCanReset;
          return (
            <StagedUploadPopup
              name={name}
              avatar={avatar}
              status={iconStatus(stagedRequest, avatar, canReset)}
              canUpload={stagedRequest?.status === "pending"}
              busy={busy}
              statusMessage={localMessage}
              onUploadExpression={(file, expression) =>
                uploadStagedExpression.mutate({ expression, file })
              }
              onClose={() => setStaged(null)}
            />
          );
        })()}
    </div>
  );
}
