import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  SafeAreaTopScrim,
  setFailureNoticeText,
  useSpaceViewer,
} from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
  ArrowDown,
  Check,
  CheckCheck,
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  Heart,
  Home,
  Languages,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  RefreshCw,
  Send,
  Settings,
  Sticker as StickerIcon,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { Avatar, ExpressionPicker, expressionLabel, type Expression } from "./Avatar";
import {
  StickerPicker,
  prepareStickerFile,
  type PreparedSticker,
} from "./StickerPicker";
import { ProfileSettings } from "./ProfileSettings";
import { TEMPLATE_URL, TEMPLATE_VERSION } from "./version";
import {
  dict,
  fallbackChain,
  formatServerMessage,
  getLocale,
  localeLabel,
  localeOptions,
  partnerDisplayName,
  serverMessageText,
  setLocale,
  useLocale,
} from "./dict";

const FIELDS = actionFields<typeof Actions>();

const HIDE_SEEN_STORAGE_KEY = "message-board:hide-seen";
// First-entry tour completion, per device: finishing or skipping it
// once keeps it from appearing again on that device.
const ENTRY_TOUR_STORAGE_KEY = "message-board:entry-tour:v1";

// Server errors arrive as a message code + parameters; render the
// sentence from the dictionary. Plain Japanese text (client-side
// errors, older servers) still shows as-is.
setFailureNoticeText(
  (_error, message) =>
    serverMessageText(message) ??
    (/[぀-ヿ一-鿿]/.test(message) ? message : dict.common.genericError),
);

type Board = ApiResponse<typeof api, "listBoard">;
type Note = Board["messages"][number];

// Optimistic sending: a message the person just sent, shown in the
// log semi-transparent until the server confirms it. On failure it
// stays as a failed message that can be resent (at the then-current
// time) or discarded.
type PendingMessage = {
  tempId: string;
  body: string;
  expression: Expression;
  createdAt: string;
  status: "pending" | "failed";
};

// Short label for aria text and the pinned list, where a sticker message
// has no body to quote.
function noteLabel(note: Note): string {
  return note.sticker ? dict.board.sticker : note.body.slice(0, 20);
}

function timeLabel(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (dayKey(iso) === dayKey(today.toISOString())) return dict.date.today;
  if (dayKey(iso) === dayKey(yesterday.toISOString())) return dict.date.yesterday;
  const weekday = d.toLocaleDateString(dict.date.locale, { weekday: "short" });
  const base = dict.date.monthDay(d.getMonth() + 1, d.getDate(), weekday);
  return d.getFullYear() === today.getFullYear() ? base : dict.date.yearMonthDay(d.getFullYear(), base);
}



// Dictionary labels for languages without spaces (Japanese, Chinese)
// may carry "<wbr>" markers naming where a line may break, so a tile
// label wraps between words instead of leaving one character behind.
// A break opportunity is also added after punctuation marks.
function BreakableLabel({ text }: { text: string }) {
  // Punctuation is a break opportunity too, right after the mark.
  const parts = text
    .split("<wbr>")
    .flatMap((part) => part.split(/(?<=[、。・：；！？,.!?;:])/));
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && <wbr />}
          {part}
        </span>
      ))}
    </>
  );
}

// One tile in the settings dialog: a language-neutral action icon with
// its verb label under it, three tiles per row.
function SettingsTile({
  icon,
  label,
  sub,
  autoFocus,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  sub?: string;
  autoFocus?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      autoFocus={autoFocus}
      onClick={onClick}
      className="flex flex-col items-center gap-1.5 rounded-2xl bg-[var(--surface-alt)] px-2 py-4 text-center text-[var(--accent)] hover:ring-1 hover:ring-[var(--border)]"
    >
      {icon}
      <span className="text-xs leading-tight font-black break-keep text-[var(--text)]">
        <BreakableLabel text={label} />
      </span>
      {sub && (
        <span className="text-[11px] leading-tight font-bold text-[var(--dim)]">{sub}</span>
      )}
    </button>
  );
}

export function App() {
  useLocale();
  const queryClient = useQueryClient();
  // Not displayed, but subscribing keeps this page refetching when someone
  // else posts or reacts.
  useSpaceViewer();
  // Poll the board while the page is open so other people's messages (and
  // pin changes, which come from the same list) appear without reopening.
  // The icon-request status in the profile settings (初期状態 / 依頼中 /
  // 生成中: m/8 / 差替中 / 差替済) rides this same poll — at 15 seconds it is
  // already more frequent than the roughly-a-minute refresh asked for,
  // so no separate progress fetch is added. This is only a database
  // read — no model tokens are spent — so a short interval is fine.
  // TanStack Query pauses the interval while the tab is hidden and
  // refetches on focus/return, and the composer, editing, and settings
  // input/popup state lives outside this query, so polling never
  // disturbs typing or resets scroll.
  const board = useQuery({
    queryKey: ["board"],
    queryFn: () => api.listBoard({}),
    // A refetch must never blank or flicker the timeline: keep showing
    // the previous page while the next one loads, and let structural
    // sharing keep unchanged subtrees referentially stable.
    placeholderData: (previous) => previous,
    structuralSharing: true,
    // While a partner is reacting (typing line) or an icon set is in
    // flight, poll faster so the status above the composer feels live;
    // otherwise the calm 15-second interval is plenty.
    refetchInterval: (query) => {
      const data = query.state.data;
      const busy =
        (data?.activities.length ?? 0) > 0 ||
        (data?.failedReactions.length ?? 0) > 0 ||
        (data?.members.some(
          (m) =>
            m.humanAvatarRequest?.status === "pending" ||
            m.partnerAvatarRequest?.status === "pending",
        ) ??
          false);
      return busy ? 3_000 : 15_000;
    },
  });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["board"] });

  // Pagination: the board query polls only the latest page (50).
  // Older pages loaded by scrolling up live here and are merged by
  // id, so polling never drops them; their cursors are re-fetched
  // alongside each poll so reactions/seen on loaded older messages
  // stay current too.
  const [olderNotes, setOlderNotes] = useState<Note[]>([]);
  const olderCursorsRef = useRef<number[]>([]);
  const [hasMoreOlder, setHasMoreOlder] = useState<boolean | null>(null);
  const nextBeforeIdRef = useRef<number | null>(null);
  const loadingOlderRef = useRef(false);
  const prependAnchorRef = useRef<{ height: number; top: number } | null>(null);
  const boardData = board.data;
  useEffect(() => {
    if (!boardData) return;
    if (hasMoreOlder === null) {
      setHasMoreOlder(boardData.hasMore);
      nextBeforeIdRef.current = boardData.oldestId;
    }
    const cursors = olderCursorsRef.current;
    if (cursors.length === 0) return;
    let cancelled = false;
    void (async () => {
      const pages = await Promise.all(
        cursors.map((beforeId) => api.listBoard({ beforeId, limit: 50 })),
      ).catch(() => null);
      if (cancelled || !pages) return;
      const byId = new Map<number, Note>();
      for (const page of pages) for (const n of page.messages) byId.set(n.id, n);
      setOlderNotes([...byId.values()]);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardData]);
  const loadOlder = useCallback(async () => {
    const beforeId = nextBeforeIdRef.current;
    if (beforeId === null || loadingOlderRef.current) return;
    loadingOlderRef.current = true;
    const el = timelineRef.current;
    if (el) prependAnchorRef.current = { height: el.scrollHeight, top: el.scrollTop };
    try {
      const page = await api.listBoard({ beforeId, limit: 50 });
      olderCursorsRef.current = [...olderCursorsRef.current, beforeId];
      setOlderNotes((prev) => {
        const byId = new Map(prev.map((n) => [n.id, n] as const));
        for (const n of page.messages) byId.set(n.id, n);
        return [...byId.values()];
      });
      setHasMoreOlder(page.hasMore);
      nextBeforeIdRef.current = page.oldestId;
    } catch {
      prependAnchorRef.current = null;
    } finally {
      loadingOlderRef.current = false;
    }
  }, []);
  // Keep the reading position when an older page is prepended.
  useLayoutEffect(() => {
    const anchor = prependAnchorRef.current;
    const el = timelineRef.current;
    if (!anchor || !el) return;
    prependAnchorRef.current = null;
    el.scrollTop = anchor.top + (el.scrollHeight - anchor.height);
  }, [olderNotes]);

  const [notice, setNotice] = useState("");
  // Stable identity so memoized message bubbles are not invalidated by it.
  const onError = useCallback((error: unknown) => {
    const message = error instanceof Error ? error.message : "";
    setNotice(
      serverMessageText(message) ??
        (/[぀-ヿ一-鿿]/.test(message) ? message : dict.common.genericError),
    );
  }, []);

  // Composer state
  const [body, setBody] = useState("");
  const [expression, setExpression] = useState<Expression>("normal");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [bodyError, setBodyError] = useState("");

  // Hide seen/done by default; remember the last choice on this device.
  const [hideSeen, setHideSeen] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(HIDE_SEEN_STORAGE_KEY);
      return saved === null ? true : saved === "1";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(HIDE_SEEN_STORAGE_KEY, hideSeen ? "1" : "0");
    } catch {
      // Storage unavailable (private mode etc.): the toggle still works
      // for this visit, it just won't be remembered.
    }
  }, [hideSeen]);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  // The gear button opens a settings dialog of icon tiles
  // (プロフィール編集 / 相方の発言権限 / メンバーリスト / 言語 /
  // アップデート); picking one opens that screen alone.
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [settingsView, setSettingsView] = useState<
    "profile" | "partnerSpeech" | "members" | null
  >(null);
  const [entryTourDone, setEntryTourDone] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(ENTRY_TOUR_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const finishEntryTour = useCallback(() => {
    setEntryTourDone(true);
    try {
      window.localStorage.setItem(ENTRY_TOUR_STORAGE_KEY, "1");
    } catch {
      // Storage unavailable: the tour stays done for this visit.
    }
  }, []);
  // The settings menu's second level: the per-device language list.
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  // Settings-menu update item: first tap asks, second dispatches.
  const [updateConfirm, setUpdateConfirm] = useState(false);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const settingsMenuRef = useRef<HTMLDivElement>(null);
  // The gear menu closes on an outside tap, Escape, or picking an item.
  useEffect(() => {
    if (!settingsMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (settingsMenuRef.current?.contains(event.target as Node)) return;
      if (settingsButtonRef.current?.contains(event.target as Node)) return;
      setSettingsMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSettingsMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [settingsMenuOpen]);
  const [highlightId, setHighlightId] = useState<number | null>(null);

  const timelineRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  // A tap outside the sticker panel dismisses it whole; the click that
  // tap would otherwise land on a message button is swallowed.
  const suppressOutsideClickUntilRef = useRef(0);
  const outsideTapRef = useRef<{ id: number; x: number; y: number; at: number } | null>(
    null,
  );
  const prevBottomHeightRef = useRef<number | null>(null);
  const prevStickerOpenRef = useRef(false);
  const nearBottomRef = useRef(true);
  // Mirrors nearBottomRef for rendering the floating jump-to-latest
  // button while reading older messages.
  const [nearBottom, setNearBottom] = useState(true);
  const firstLoadRef = useRef(true);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const lastCountRef = useRef(0);

  // Optimistic sending (text messages): the message appears in the
  // log at once, semi-transparent, and the composer clears right
  // away — no waiting on the round trip. Success swaps in the
  // server copy (via refetch) and clears the translucency; failure
  // keeps the entry as a failed message with resend/discard.
  const [pendingMessages, setPendingMessages] = useState<PendingMessage[]>([]);
  const sendPending = useCallback(
    async (entry: PendingMessage) => {
      try {
        const result = await api.addMessage({
          body: entry.body,
          expression: entry.expression,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
        // No "asked X to react" notice: the typing line above the
        // composer already shows who is reacting.
        if (result.notified) setNotice(dict.board.importantNotified);
        // Refetch first so the server copy is in place before the
        // optimistic one disappears (no flicker, no duplicate).
        await queryClient.refetchQueries({ queryKey: ["board"] }).catch(() => null);
        setPendingMessages((prev) => prev.filter((m) => m.tempId !== entry.tempId));
      } catch {
        setPendingMessages((prev) =>
          prev.map((m) =>
            m.tempId === entry.tempId ? { ...m, status: "failed" as const } : m,
          ),
        );
      }
    },
    [queryClient],
  );
  const resendPending = (entry: PendingMessage) => {
    // Resending stamps the message with the current time.
    const fresh: PendingMessage = {
      ...entry,
      createdAt: new Date().toISOString(),
      status: "pending",
    };
    setPendingMessages((prev) =>
      prev.map((m) => (m.tempId === entry.tempId ? fresh : m)),
    );
    nearBottomRef.current = true;
    void sendPending(fresh);
  };
  const discardPending = (tempId: string) =>
    setPendingMessages((prev) => prev.filter((m) => m.tempId !== tempId));

  const requestUpdate = useMutation({
    mutationFn: () =>
      api.requestBoardUpdate({
        boardName: document.title || undefined,
        currentVersion: TEMPLATE_VERSION,
      }),
    onSuccess: () => setNotice(dict.board.updateRequested),
    onError,
  });

  // Uploading a sticker posts it right away and then auto-tags it in the
  // background on the server, so the picker closes as soon as the upload
  // starts and the tags are reported here when they land. This mutation
  // lives in App (not the picker) so it survives the picker closing.
  const uploadSticker = useMutation({
    mutationFn: (args: { prepared: PreparedSticker; expression: Expression }) =>
      api.uploadSticker({ ...args.prepared, expression: args.expression }),
    onSuccess: (result) => {
      setNotice(
        result.categoryNames.length > 0
          ? dict.board.stickerPostedWithCategories(
              result.categoryNames.join(dict.common.listSeparator),
            )
          : dict.board.stickerPostedOther,
      );
    },
    onError,
    onSettled: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ["stickers"] });
    },
  });
  const onUploadSticker = (prepared: PreparedSticker) => {
    setStickerOpen(false);
    setNotice(dict.board.stickerUploading);
    nearBottomRef.current = true;
    uploadSticker.mutate({ prepared, expression });
    setExpression("normal");
  };
  const onStickerSent = () => {
    setStickerOpen(false);
    setExpression("normal");
    setNotice("");
    nearBottomRef.current = true;
  };

  // まとめて追加: several images go into the shared library only —
  // nothing is posted — each auto-tagged on the server. The loop lives
  // here (like the single upload above) so closing the panel does not
  // stop it; progress shows in the panel button and the notice, and
  // the sticker list refreshes as each one lands.
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(
    null,
  );
  const bulkRunningRef = useRef(false);
  const onBulkUploadStickers = async (files: File[]) => {
    if (bulkRunningRef.current || files.length === 0) return;
    const batch = files.slice(0, 50);
    bulkRunningRef.current = true;
    setBulkProgress({ done: 0, total: batch.length });
    setNotice(
      files.length > batch.length
        ? dict.board.bulkTooMany(batch.length)
        : dict.board.bulkProgress(0, batch.length),
    );
    let added = 0;
    let reused = 0;
    let failed = 0;
    for (const [index, file] of batch.entries()) {
      try {
        const prepared = await prepareStickerFile(file);
        const result = await api.addStickerToLibrary(prepared);
        if (result.reused) reused += 1;
        else added += 1;
        queryClient.invalidateQueries({ queryKey: ["stickers"] });
      } catch {
        failed += 1;
      }
      const done = index + 1;
      setBulkProgress({ done, total: batch.length });
      if (done < batch.length) setNotice(dict.board.bulkProgress(done, batch.length));
    }
    bulkRunningRef.current = false;
    setBulkProgress(null);
    queryClient.invalidateQueries({ queryKey: ["stickers"] });
    const parts: string[] = [];
    if (added > 0) parts.push(dict.board.bulkAdded(added));
    if (reused > 0) parts.push(dict.board.bulkReused(reused));
    if (failed > 0) parts.push(dict.board.bulkFailed(failed));
    setNotice(
      added + reused > 0
        ? dict.board.bulkSummary(parts)
        : dict.board.bulkNoneAdded,
    );
  };

  // A shared user appearing for the first time has no profile yet:
  // create it once (display name from the system name; partner name and
  // icons generated) so they and their partner show up properly.
  const ensureProfile = useMutation({
    mutationFn: () => api.ensureMyProfile({}),
    onSuccess: (result) => {
      if (result.created) {
        setNotice(
          dict.board.joined(result.profile.displayName, partnerDisplayName(result.profile)),
        );
      }
    },
    onError,
    onSettled: invalidate,
  });
  const ensureTriedForRef = useRef<string | null>(null);
  const meForEnsure = board.data?.me;
  useEffect(() => {
    if (!meForEnsure?.needsSetup || !meForEnsure.accountKey) return;
    if (ensureTriedForRef.current === meForEnsure.accountKey) return;
    ensureTriedForRef.current = meForEnsure.accountKey;
    setNotice(dict.board.preparingProfile);
    ensureProfile.mutate();
    // ensureProfile is a fresh mutation object each render; the ref
    // guard above is what makes this run once per account.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meForEnsure?.needsSetup, meForEnsure?.accountKey]);

  const submit = (event?: FormEvent, fromPanel = false, viaShiftEnter = false) => {
    event?.preventDefault();
    if (!body.trim()) {
      setBodyError(dict.board.writeFirst);
      // The composer (and its error line) is hidden while the sticker
      // panel is open, so say it in the notice above the panel instead.
      if (fromPanel) setNotice(dict.board.writeFirst);
      return;
    }
    const entry: PendingMessage = {
      tempId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      body: body.trim(),
      expression,
      createdAt: new Date().toISOString(),
      status: "pending",
    };
    setPendingMessages((prev) => [...prev, entry]);
    setBody("");
    setExpression("normal");
    setPickerOpen(false);
    setStickerOpen(false);
    setBodyError("");
    setNotice("");
    nearBottomRef.current = true;
    void sendPending(entry);
    // Focus returns to the composer only when the message was sent
    // with Shift+Enter (not the send button) — after a send-button
    // tap, refocusing would pop the phone keyboard back up.
    if (viaShiftEnter) composerRef.current?.focus();
  };

  const onComposerKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    // Send on the Enter keydown itself, while Shift is still held —
    // never wait for Shift's keyup, which some keyboards/IMEs delay
    // or drop. Holding the keys down repeats keydown, so repeats
    // must not send again (no 連投).
    if (event.repeat) {
      if (event.key === "Enter" && event.shiftKey) {
        event.preventDefault();
      }
      return;
    }
    // IME composition Enter must not send or break the line.
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    // Enter alone always makes a new line. On a desktop keyboard
    // Shift+Enter sends; on a touch keyboard there is no Shift+Enter, so
    // sending is the send button's job.
    const touchKeyboard = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    if (event.shiftKey && !touchKeyboard) {
      event.preventDefault();
      submit(undefined, false, true);
    }
  };

  const me = board.data?.me;
  const canWrite = me?.canWrite ?? false;

  // On a virtual-keyboard device (coarse pointer and no fine pointer,
  // e.g. a phone) there is no Shift+Enter, so hide just the shortcut
  // part of the composer hint and keep the rest.
  const showShortcutHint = !(
    (window.matchMedia?.("(pointer: coarse)").matches ?? false) &&
    !(window.matchMedia?.("(any-pointer: fine)").matches ?? false)
  );

  // Chat order: oldest at the top, newest at the bottom.
  const allNotes = useMemo(() => {
    const byId = new Map<number, Note>();
    for (const n of olderNotes) byId.set(n.id, n);
    for (const n of board.data?.pinnedMessages ?? []) byId.set(n.id, n);
    for (const n of board.data?.messages ?? []) byId.set(n.id, n);
    return [...byId.values()].sort((a, b) => a.id - b.id);
  }, [board.data, olderNotes]);
  const pinnedNotes = useMemo(
    () =>
      [...(board.data?.pinnedMessages ?? allNotes.filter((n) => n.pinned))].sort(
        (a, b) => b.id - a.id,
      ),
    [board.data, allNotes],
  );
  // Optionally hide the messages I have marked 見たよ — including my own,
  // where the same mark reads 完了.
  const meKey = me?.key ?? "";
  const iSawNote = (n: Note) => n.seenBy.some((r) => r.key === meKey);
  const notes = useMemo(
    () => allNotes.filter((n) => !hideSeen || !n.seenBy.some((r) => r.key === meKey)),
    [allNotes, hideSeen, meKey],
  );
  // Hide an optimistic entry once polling has already brought in its
  // server copy (same author/body within two minutes), so the two
  // never show side by side; the entry itself is removed on success.
  const visiblePending = pendingMessages.filter(
    (m) =>
      m.status === "failed" ||
      !allNotes.some(
        (n) =>
          n.authorKey === meKey &&
          n.body === m.body &&
          Math.abs(new Date(n.createdAt).getTime() - new Date(m.createdAt).getTime()) <
            120_000,
      ),
  );

  // Keep the newest message in view: on first load, after sending, and when a
  // new message arrives while already reading near the bottom.
  useEffect(() => {
    const el = timelineRef.current;
    if (!el || !board.data) return;
    const grew =
      allNotes.length + pendingMessages.length > lastCountRef.current;
    lastCountRef.current = allNotes.length + pendingMessages.length;
    if (firstLoadRef.current) {
      firstLoadRef.current = false;
      el.scrollTop = el.scrollHeight;
    } else if (grew && nearBottomRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [board.data, allNotes.length, pendingMessages.length]);

  useEffect(() => {
    const el = timelineRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [hideSeen]);

  // Opening the sticker panel shrinks the timeline from below, which
  // would hide the messages at its bottom edge behind the panel; closing
  // it grows the timeline again. Scroll the log by exactly the height
  // the bottom area gained or lost, so the message at the bottom edge
  // stays at the bottom edge either way. Runs after every render so the
  // remembered height is always the previous render's; only a sticker
  // panel toggle moves the scroll position.
  useLayoutEffect(() => {
    const bottom = bottomRef.current;
    if (!bottom) return;
    const height = bottom.offsetHeight;
    const prevHeight = prevBottomHeightRef.current;
    if (prevHeight !== null && prevStickerOpenRef.current !== stickerOpen) {
      const timeline = timelineRef.current;
      if (timeline) timeline.scrollTop += height - prevHeight;
    }
    prevBottomHeightRef.current = height;
    prevStickerOpenRef.current = stickerOpen;
  });

  // While the sticker panel is open, tapping outside it (the log, the
  // header) dismisses the whole panel at once — the panel's own close
  // button only steps back one level, and swiping down from the panel
  // top does the same from inside. A tap is a short press that stays
  // put: scrolling the log (the browser cancels the pointer stream, or
  // the finger moves), a long press (text selection), and a second
  // finger all leave the panel open. Form fields are exempt so tapping
  // into a message being edited still focuses it. The click the tap
  // would otherwise land on a message button is swallowed.
  const outsideTapHandlers = {
    onPointerDown: (event: ReactPointerEvent) => {
      if (!stickerOpen) return;
      if (outsideTapRef.current && outsideTapRef.current.id !== event.pointerId) {
        // A second finger: not a tap.
        outsideTapRef.current = null;
        return;
      }
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const target = event.target as HTMLElement;
      if (target.closest("[data-sticker-panel]")) return;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      outsideTapRef.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        at: Date.now(),
      };
    },
    onPointerMove: (event: ReactPointerEvent) => {
      const start = outsideTapRef.current;
      if (!start || event.pointerId !== start.id) return;
      if (
        Math.abs(event.clientX - start.x) > 12 ||
        Math.abs(event.clientY - start.y) > 12
      ) {
        outsideTapRef.current = null;
      }
    },
    onPointerUp: (event: ReactPointerEvent) => {
      const start = outsideTapRef.current;
      outsideTapRef.current = null;
      if (!start || event.pointerId !== start.id) return;
      if (
        Date.now() - start.at > 600 ||
        Math.abs(event.clientX - start.x) > 12 ||
        Math.abs(event.clientY - start.y) > 12
      ) {
        return;
      }
      suppressOutsideClickUntilRef.current = Date.now() + 400;
      setStickerOpen(false);
    },
    onPointerCancel: () => {
      outsideTapRef.current = null;
    },
    onClickCapture: (event: ReactMouseEvent) => {
      if (Date.now() < suppressOutsideClickUntilRef.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
  };

  const jumpTo = (note: Note) => {
    setPinnedOpen(false);
    if (hideSeen && iSawNote(note)) setHideSeen(false);
    setHighlightId(note.id);
    window.setTimeout(() => {
      document
        .getElementById(`note-${note.id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
    window.setTimeout(() => setHighlightId(null), 2400);
  };

  const latestPinned = pinnedNotes[0];
  // Language menu: the check mark sits on the nearest registered
  // parent of the device locale (pt-BR checks pt until a pt-BR table
  // is added).
  const languageOptions = localeOptions();
  const selectedLocaleTag = fallbackChain(getLocale()).find((tag) =>
    languageOptions.some((option) => option.tag === tag),
  );

  return (
    <div {...outsideTapHandlers} className="flex h-dvh flex-col bg-[var(--bg)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />

      {/* Header and pinned strip stick to the top: on iOS the page
          itself can scroll (viewport chrome / keyboard resizing),
          which used to carry the header off-screen. The opaque
          background keeps messages from showing through, and z-50
          keeps it (and the settings dialog inside it) above the
          timeline, jump button, and composer. */}
      <div className="sticky top-0 z-50 shrink-0 bg-[var(--bg)]">
      <header className="mx-auto w-full max-w-3xl px-4 pt-4 pb-2">
        {/* Title and the two icon-only controls share one row: the title
            keeps the flexible width (truncating rather than pushing the
            buttons onto a second line) and the buttons stay pinned to
            the right end at a fixed size. */}
        <div className="flex items-center gap-2">
          <h1 className="font-display flex min-w-0 flex-1 items-center gap-2 text-xl font-black text-[var(--wall-text)]">
            <Home size={21} aria-hidden className="shrink-0 text-[var(--accent)]" />
            <span className="truncate">{dict.board.title}</span>
          </h1>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            {/* The gear opens a small popup menu right below it. It is
                always available because the language choice is per
                device and needs no profile; profile/member items
                appear only for members who manage a profile.
                Pointer-downs here don't count as outside taps for the
                sticker panel, so picking an item isn't swallowed. */}
            <div
              className="relative shrink-0"
              onPointerDown={(event) => event.stopPropagation()}
            >
              <button
                ref={settingsButtonRef}
                type="button"
                aria-haspopup="dialog"
                aria-expanded={settingsMenuOpen}
                aria-label={dict.board.settings}
                title={dict.board.settings}
                onClick={() => {
                  setSettingsMenuOpen((v) => !v);
                  setLanguageMenuOpen(false);
                  setUpdateConfirm(false);
                }}
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                  settingsMenuOpen
                    ? "bg-[var(--wall-text)] text-[var(--bg)]"
                    : "bg-[var(--surface)] text-[var(--wall-text)] ring-1 ring-[var(--border)]/60"
                }`}
              >
                <Settings size={18} aria-hidden />
              </button>
              {settingsMenuOpen && (
                <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[var(--overlay-soft)] sm:items-center">
                  <div
                    ref={settingsMenuRef}
                    role="dialog"
                    aria-modal="true"
                    aria-label={languageMenuOpen ? dict.board.languageTitle : dict.board.settingsMenu}
                    className="w-full max-w-md rounded-t-3xl bg-[var(--surface)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lg ring-1 ring-[var(--border)] sm:rounded-3xl sm:pb-4"
                  >
                    <div className="mb-3 flex items-center gap-2">
                      {languageMenuOpen && (
                        <button
                          type="button"
                          aria-label={dict.common.back}
                          onClick={() => setLanguageMenuOpen(false)}
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-alt)] text-[var(--text)]"
                        >
                          <ChevronDown size={16} aria-hidden className="rotate-90" />
                        </button>
                      )}
                      <p className="min-w-0 flex-1 truncate text-base font-black text-[var(--text)]">
                        {languageMenuOpen ? dict.board.languageTitle : dict.board.settingsMenu}
                      </p>
                      <button
                        type="button"
                        aria-label={dict.common.close}
                        onClick={() => setSettingsMenuOpen(false)}
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-alt)] text-[var(--text)]"
                      >
                        <X size={16} aria-hidden />
                      </button>
                    </div>
                    {languageMenuOpen ? (
                      <div className="max-h-80 overflow-y-auto">
                        {languageOptions.map((option) => (
                          <button
                            key={option.tag}
                            type="button"
                            aria-pressed={option.tag === selectedLocaleTag}
                            onClick={() => {
                              setLocale(option.tag);
                              setSettingsMenuOpen(false);
                              setLanguageMenuOpen(false);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-[var(--text)] hover:bg-[var(--surface-alt)]"
                          >
                            <span className="grid w-4 shrink-0 place-items-center">
                              {option.tag === selectedLocaleTag && (
                                <Check size={15} aria-hidden className="text-[var(--accent)]" />
                              )}
                            </span>
                            {option.label}
                          </button>
                        ))}
                      </div>
                    ) : updateConfirm ? (
                      <div>
                        <p className="px-1 pb-3 text-sm font-bold text-[var(--dim)]">
                          {dict.board.updateBoardConfirm}
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setUpdateConfirm(false)}
                            className="flex-1 rounded-2xl bg-[var(--surface-alt)] px-3 py-3 text-sm font-bold text-[var(--text)]"
                          >
                            {dict.common.cancel}
                          </button>
                          <button
                            type="button"
                            autoFocus
                            disabled={requestUpdate.isPending}
                            onClick={() => {
                              setSettingsMenuOpen(false);
                              setUpdateConfirm(false);
                              requestUpdate.mutate();
                            }}
                            className="flex-1 rounded-2xl bg-[var(--wall-text)] px-3 py-3 text-sm font-black text-[var(--bg)] disabled:opacity-50"
                          >
                            <BreakableLabel text={dict.board.menuUpdate} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-3 gap-2">
                          {me?.canManageProfile &&
                            me.profile &&
                            !(me.isAgent && !me.profile.partnerCanSpeak) && (
                              <>
                                <SettingsTile
                                  icon={<User size={30} aria-hidden />}
                                  label={dict.board.menuProfile}
                                  autoFocus
                                  onClick={() => {
                                    setSettingsMenuOpen(false);
                                    setSettingsView("profile");
                                  }}
                                />
                                <SettingsTile
                                  icon={<MessageCircle size={30} aria-hidden />}
                                  label={dict.board.menuPartnerSpeech}
                                  onClick={() => {
                                    setSettingsMenuOpen(false);
                                    setSettingsView("partnerSpeech");
                                  }}
                                />
                                <SettingsTile
                                  icon={<Users size={30} aria-hidden />}
                                  label={dict.board.menuMembers}
                                  onClick={() => {
                                    setSettingsMenuOpen(false);
                                    setSettingsView("members");
                                  }}
                                />
                              </>
                            )}
                          <SettingsTile
                            icon={<Languages size={30} aria-hidden />}
                            label={dict.board.menuLanguage}
                            sub={localeLabel(getLocale())}
                            onClick={() => setLanguageMenuOpen(true)}
                          />
                          {me?.isOwner && (
                            <SettingsTile
                              icon={<RefreshCw size={30} aria-hidden />}
                              label={dict.board.menuUpdate}
                              onClick={() => setUpdateConfirm(true)}
                            />
                          )}
                        </div>
                        <a
                          href={TEMPLATE_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[var(--dim)] hover:bg-[var(--surface-alt)]"
                        >
                          {dict.board.templateAbout(TEMPLATE_VERSION)}
                          <ExternalLink size={13} aria-hidden className="shrink-0" />
                        </a>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label={dict.board.hideSeen}
              aria-pressed={hideSeen}
              title={
                hideSeen
                  ? dict.board.hideSeenNowHiding
                  : dict.board.hideSeenNowShowing
              }
              onClick={() => setHideSeen((v) => !v)}
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                hideSeen
                  ? "bg-[var(--wall-text)] text-[var(--bg)]"
                  : "bg-[var(--surface)] text-[var(--wall-text)] ring-1 ring-[var(--border)]/60"
              }`}
            >
              {hideSeen ? (
                <EyeOff size={18} aria-hidden />
              ) : (
                <Eye size={18} aria-hidden />
              )}
            </button>
          </div>
        </div>
      </header>

      {latestPinned && (
        <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pb-2">
          <div className="overflow-hidden rounded-xl bg-[var(--surface)] shadow">
            <button
              type="button"
              aria-expanded={pinnedOpen}
              onClick={() => setPinnedOpen((v) => !v)}
              className="flex w-full items-center gap-2 px-3 py-2 text-left"
            >
              <Pin size={15} aria-hidden className="shrink-0 text-[var(--crystal)]" />
              <span className="shrink-0 text-xs font-black text-[var(--crystal)]">
                {dict.board.pinned}
                {pinnedNotes.length > 1 ? dict.board.pinnedCount(pinnedNotes.length) : ""}
              </span>
              <Avatar
                label={latestPinned.authorLabel}
                expression={latestPinned.expression}
                size={32}
                avatar={latestPinned.authorAvatar}
              />
              <span className="min-w-0 flex-1 truncate text-sm text-[var(--text)]">
                <span className="font-bold">{dict.board.authorPrefix(latestPinned.authorLabel)}</span>
                {latestPinned.sticker ? dict.board.sticker : latestPinned.body}
              </span>
              <ChevronDown
                size={16}
                aria-hidden
                className={`shrink-0 text-[var(--dim)] transition-transform ${pinnedOpen ? "rotate-180" : ""}`}
              />
            </button>
            {pinnedOpen && (
              <ul className="border-t border-dashed border-[var(--border)]">
                {pinnedNotes.map((note) => (
                  <li key={note.id}>
                    <button
                      type="button"
                      onClick={() => jumpTo(note)}
                      className="flex w-full items-baseline gap-2 px-3 py-2 text-left hover:bg-[var(--surface-alt)]"
                    >
                      <span className="shrink-0 text-xs font-bold text-[var(--dim)]">
                        {dayLabel(note.createdAt)} {timeLabel(note.createdAt)}
                      </span>
                      <span className="min-w-0 flex-1 text-sm break-words text-[var(--text)]">
                        <span className="font-bold">{dict.board.authorPrefix(note.authorLabel)}</span>
                        {note.sticker ? dict.board.sticker : note.body}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={timelineRef}
        onScroll={(event) => {
          const el = event.currentTarget;
          const near = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
          nearBottomRef.current = near;
          setNearBottom(near);
          if (el.scrollTop < 200 && hasMoreOlder) void loadOlder();
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <main aria-label={dict.board.messagesLabel} className="mx-auto w-full max-w-3xl px-4 pt-1 pb-4">
          {board.isPending && (
            <p className="py-10 text-center text-sm text-[var(--wall-dim)]">{dict.board.loadingMessages}</p>
          )}
          {board.error && (
            <div className="rounded-[var(--radius)] bg-[var(--surface)] p-5 text-center shadow">
              <p className="text-sm font-bold text-[var(--text)]">
                {(board.error instanceof Error &&
                  (serverMessageText(board.error.message) ??
                    (/[぀-ヿ一-鿿]/.test(board.error.message)
                      ? board.error.message
                      : null))) ||
                  dict.board.openFailed}
              </p>
              <button
                type="button"
                onClick={() => board.refetch()}
                className="mt-3 rounded-full bg-[var(--accent)] px-5 py-2 font-bold text-[var(--on-accent)]"
              >
                {dict.board.reopen}
              </button>
            </div>
          )}
          {board.data && notes.length === 0 && (
            <div className="rounded-[var(--radius)] border-2 border-dashed border-[var(--wall-dim)]/50 p-8 text-center">
              <p className="font-display text-lg font-bold text-[var(--wall-text)]">
                {allNotes.length === 0
                  ? canWrite
                    ? dict.board.emptyTitle
                    : dict.board.membersOnlyTitle
                  : dict.board.noVisibleTitle}
              </p>
              <p className="mt-1 text-sm text-[var(--wall-dim)]">
                {allNotes.length === 0
                  ? canWrite
                    ? dict.board.emptyHint
                    : dict.board.membersOnlyHint
                  : dict.board.hiddenHint}
              </p>
            </div>
          )}
          <ol className="flex flex-col">
            {notes.map((note, index) => {
              const prev = notes[index - 1];
              const newDay = !prev || dayKey(prev.createdAt) !== dayKey(note.createdAt);
              const grouped =
                !!prev &&
                !newDay &&
                prev.authorKey === note.authorKey &&
                new Date(note.createdAt).getTime() - new Date(prev.createdAt).getTime() <
                  5 * 60 * 1000;
              return (
                <li key={note.id} id={`note-${note.id}`} className={grouped ? "mt-1" : "mt-4"}>
                  {newDay && (
                    <div className="mb-3 flex items-center gap-3">
                      <span className="h-px flex-1 bg-[var(--wall-dim)]/40" />
                      <span className="rounded-full bg-[var(--surface)]/80 px-3 py-0.5 text-xs font-bold text-[var(--wall-dim)]">
                        {dayLabel(note.createdAt)}
                      </span>
                      <span className="h-px flex-1 bg-[var(--wall-dim)]/40" />
                    </div>
                  )}
                  <MessageBubble
                    note={note}
                    grouped={grouped}
                    highlighted={highlightId === note.id}
                    meKey={me?.key ?? ""}
                    isOwner={me?.isOwner ?? false}
                    canWrite={canWrite}
                    onError={onError}
                    onNotice={setNotice}
                  />
                </li>
              );
            })}
            {visiblePending.map((entry) => (
              <li key={entry.tempId} className="mt-4">
                <div
                  className={`flex items-start gap-2 ${
                    entry.status === "pending" ? "opacity-50" : ""
                  }`}
                >
                  <Avatar
                    label={me?.label ?? ""}
                    expression={entry.expression}
                    size={44}
                    avatar={me?.avatar}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--wall-dim)]">
                      {me?.label} {timeLabel(entry.createdAt)}
                    </p>
                    <div
                      className={`mt-0.5 rounded-2xl px-3.5 py-2 text-base break-words whitespace-pre-wrap ${
                        entry.status === "failed"
                          ? "bg-[var(--surface)] text-[var(--text)] ring-1 ring-[var(--danger)]"
                          : "bg-[var(--accent)]/15 text-[var(--text)]"
                      }`}
                    >
                      {entry.body}
                    </div>
                    {entry.status === "pending" ? (
                      <p className="mt-1 text-xs text-[var(--wall-dim)]">
                        {dict.board.sendingMessage}
                      </p>
                    ) : (
                      <p className="mt-1 flex items-center gap-2 text-xs font-bold text-[var(--danger)]">
                        {dict.board.sendFailed}
                        <button
                          type="button"
                          onClick={() => resendPending(entry)}
                          className="rounded-full bg-[var(--accent)] px-3 py-1 font-bold text-[var(--on-accent)]"
                        >
                          {dict.board.resendMessage}
                        </button>
                        <button
                          type="button"
                          onClick={() => discardPending(entry.tempId)}
                          className="rounded-full bg-[var(--surface)] px-3 py-1 font-bold text-[var(--text)] ring-1 ring-[var(--border)]"
                        >
                          {dict.board.discardMessage}
                        </button>
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </main>
      </div>

      {!nearBottom && (
        <button
          type="button"
          aria-label={dict.board.jumpToLatest}
          title={dict.board.jumpToLatest}
          onClick={() => {
            const el = timelineRef.current;
            if (!el) return;
            nearBottomRef.current = true;
            setNearBottom(true);
            el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
          }}
          className="absolute right-4 bottom-3 z-40 grid h-11 w-11 place-items-center rounded-full bg-[var(--wall-text)] text-[var(--bg)] shadow-lg ring-1 ring-[var(--border)]/60"
        >
          <ArrowDown size={20} aria-hidden />
        </button>
      )}
      </div>

      <div
        ref={bottomRef}
        className="sticky bottom-0 z-40 shrink-0 border-t border-[var(--wall-dim)]/25 bg-[var(--bg)]"
      >
        <div className="mx-auto w-full max-w-3xl px-4 pt-2 pb-safe">
          {notice && (
            <p role="status" className="pb-1.5 text-sm font-bold text-[var(--wall-text)]">
              {notice}
            </p>
          )}
          {board.data && <PartnerStatusLines board={board.data} />}
          {!board.data ? null : me?.isAgent && me.profile && !me.profile.partnerCanSpeak ? (
            <p className="pb-3 text-sm text-[var(--wall-text)]">
              {dict.board.partnerSpeechOff(me.profile.displayName)}
            </p>
          ) : canWrite ? (
            stickerOpen && me ? (
              // While the sticker panel is open the composer row is hidden;
              // the panel carries the expression, upload, and send buttons
              // in its own footer instead. The typed body is kept as-is.
              <div className="pb-2">
                <StickerPicker
                  meLabel={me.label}
                  meAvatar={me.avatar}
                  meAccountKey={me.accountKey}
                  expression={expression}
                  onExpressionChange={setExpression}
                  uploading={uploadSticker.isPending}
                  bulkProgress={bulkProgress}
                  sendingMessage={false}
                  canSendMessage={body.trim().length > 0}
                  onSendMessage={() => submit(undefined, true)}
                  onUpload={onUploadSticker}
                  onBulkUpload={(files) => void onBulkUploadStickers(files)}
                  onSent={onStickerSent}
                  onClose={() => setStickerOpen(false)}
                  onNotice={setNotice}
                  onError={onError}
                />
              </div>
            ) : (
              <form onSubmit={submit} className="pb-2">
                {pickerOpen && me && (
                  <div className="mb-2">
                    <p className="mb-1.5 px-1 text-xs font-black text-[var(--wall-text)]">
                      {dict.expressionPicker.chooseFor(me.label)}
                    </p>
                    <ExpressionPicker
                      label={me.label}
                      avatar={me.avatar}
                      value={expression}
                      onPick={(picked) => {
                        setExpression(picked);
                        setPickerOpen(false);
                      }}
                    />
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    aria-expanded={pickerOpen}
                    aria-label={dict.expressionPicker.chooseCurrent(expressionLabel(expression))}
                    onClick={() => setPickerOpen((v) => !v)}
                    className={`shrink-0 rounded-[var(--avatar-radius)] transition ${
                      pickerOpen ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg)]" : ""
                    }`}
                  >
                    <Avatar
                      label={me?.label ?? ""}
                      expression={expression}
                      size={55}
                      avatar={me?.avatar}
                    />
                  </button>
                  <label htmlFor="note-body" className="sr-only">
                    {dict.board.composerLabel}
                  </label>
                  <div className="relative min-w-0 flex-1">
                    <textarea
                      {...FIELDS.addMessage.body}
                      ref={composerRef}
                      id="note-body"
                      value={body}
                      onChange={(event) => {
                        setBody(event.target.value);
                        if (event.target.value.trim()) setBodyError("");
                      }}
                      onKeyDown={onComposerKeyDown}
                      rows={Math.min(4, Math.max(1, body.split("\n").length))}
                      placeholder={dict.board.composerPlaceholder}
                      className="w-full resize-none rounded-2xl border border-[var(--border)] bg-[var(--surface)] py-2.5 pr-12 pl-3.5 text-base text-[var(--text)] shadow-sm placeholder:text-[var(--dim)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
                    />
                    {/* Inside the input's bottom-right corner. A one-line
                        input is 46px tall (24px line + 20px padding + 2px
                        border), so a 38px button 4px from the bottom sits
                        exactly centred until the text wraps or breaks,
                        when it stays in the corner. */}
                    <button
                      type="button"
                      aria-expanded={stickerOpen}
                      aria-label={dict.board.chooseSticker}
                      onClick={() => {
                        setPickerOpen(false);
                        setStickerOpen(true);
                      }}
                      className="absolute right-1 bottom-1 flex h-[38px] w-[38px] items-center justify-center rounded-full text-[var(--dim)] transition hover:bg-[var(--surface-alt)] hover:text-[var(--accent)]"
                    >
                      <StickerIcon size={21} aria-hidden />
                    </button>
                  </div>
                  <button
                    type="submit"
                    aria-label={dict.board.sendMessage}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow transition hover:brightness-105 disabled:opacity-50"
                  >
                    <Send size={19} aria-hidden />
                  </button>
                </div>
                {bodyError ? (
                  <p role="alert" className="mt-1 text-sm font-bold text-[var(--danger)]">
                    {bodyError}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[var(--wall-dim)]">
                    {dict.board.composerHint}
                    {showShortcutHint && <> {dict.board.composerHintShortcut}</>}
                  </p>
                )}
              </form>
            )
          ) : (
            <p className="pb-3 text-sm text-[var(--wall-text)]">
              {dict.board.cannotWrite}
            </p>
          )}
        </div>
      </div>

      {me?.profile &&
        board.data &&
        (settingsView ? (
          <ProfileSettings
            view={settingsView}
            profile={me.profile}
            members={board.data.members}
            isAgent={me.isAgent}
            onClose={() => setSettingsView(null)}
            onNotice={setNotice}
            onError={onError}
          />
        ) : !entryTourDone && me.canManageProfile && !me.isAgent ? (
          <ProfileSettings
            view="tour"
            profile={me.profile}
            members={board.data.members}
            isAgent={me.isAgent}
            onClose={finishEntryTour}
            onNotice={setNotice}
            onError={onError}
          />
        ) : null)}
    </div>
  );
}

// The status lines above the composer: partners currently reacting
// (typing), and icon sets being generated — who is making whose icon,
// how far along, and how long the request has been waiting. This is
// the always-visible counterpart of the per-icon status in settings,
// so a long generation never looks like nothing is happening.
function PartnerStatusLines({ board }: { board: Board }) {
  const queryClient = useQueryClient();
  const resend = useMutation({
    mutationFn: (activityId: number) => api.resendReaction({ activityId }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["board"] }),
  });
  // Never let a typing line outlive its expiry, even between polls.
  const typingNames = [
    ...new Set(
      board.activities
        .filter((a) => new Date(a.expiresAt).getTime() > Date.now())
        .map((a) => a.partnerName),
    ),
  ];
  const now = Date.now();
  const iconLines: string[] = [];
  for (const member of board.members) {
    const requests = [
      { request: member.humanAvatarRequest, target: member.displayName },
      { request: member.partnerAvatarRequest, target: partnerDisplayName(member) },
    ];
    for (const { request, target } of requests) {
      if (!request || request.status !== "pending") continue;
      const minutes = Math.max(
        0,
        Math.floor((now - new Date(request.createdAt).getTime()) / 60_000),
      );
      const done = request.uploadedExpressions.length;
      if (done > 0 || request.acknowledgedAt) {
        iconLines.push(
          dict.board.iconGenerating(partnerDisplayName(member), target, done, 8, minutes),
        );
      } else {
        iconLines.push(dict.board.iconWaitingStart(partnerDisplayName(member), target, minutes));
      }
    }
  }
  const failed = board.failedReactions;
  if (typingNames.length === 0 && iconLines.length === 0 && failed.length === 0) {
    return null;
  }
  return (
    <div aria-live="polite" className="pb-1.5">
      {typingNames.map((name) => (
        <p key={name} className="animate-pulse text-sm font-bold text-[var(--wall-text)]">
          {dict.board.typing(name)}
        </p>
      ))}
      {iconLines.map((line) => (
        <p key={line} className="text-sm text-[var(--wall-dim)]">
          {line}
        </p>
      ))}
      {failed.map((item) => (
        <p
          key={item.id}
          className="flex items-center gap-2 text-sm text-[var(--wall-dim)]"
        >
          <span>{dict.board.reactionUndelivered(item.partnerName)}</span>
          {(board.me.isOwner || board.me.key === item.authorKey) && (
            <button
              type="button"
              disabled={resend.isPending}
              onClick={() => resend.mutate(item.id)}
              className="shrink-0 rounded-full border border-[var(--wall-dim)]/40 px-2.5 py-0.5 text-xs font-bold text-[var(--wall-text)] disabled:opacity-50"
            >
              {dict.board.resendReaction}
            </button>
          )}
        </p>
      ))}
    </div>
  );
}

interface MessageBubbleProps {
  note: Note;
  grouped: boolean;
  highlighted: boolean;
  meKey: string;
  isOwner: boolean;
  canWrite: boolean;
  onError: (error: unknown) => void;
  onNotice: (text: string) => void;
}

// A refetch hands every bubble a fresh note object, so identity comparison
// would re-render all (up to 200) bubbles on any change. Compare the fields
// the bubble actually shows instead; onError/onNotice are stable callbacks.
function samePeople(
  a: { key: string; label: string }[],
  b: { key: string; label: string }[],
): boolean {
  return (
    a.length === b.length &&
    a.every((person, i) => person.key === b[i]?.key && person.label === b[i]?.label)
  );
}

function messageBubblePropsEqual(prev: MessageBubbleProps, next: MessageBubbleProps): boolean {
  const a = prev.note;
  const b = next.note;
  return (
    prev.grouped === next.grouped &&
    prev.highlighted === next.highlighted &&
    prev.meKey === next.meKey &&
    prev.isOwner === next.isOwner &&
    prev.canWrite === next.canWrite &&
    a.id === b.id &&
    a.body === b.body &&
    a.sticker?.id === b.sticker?.id &&
    a.sticker?.url === b.sticker?.url &&
    a.expression === b.expression &&
    a.pinned === b.pinned &&
    a.authorKey === b.authorKey &&
    a.authorLabel === b.authorLabel &&
    a.authorAvatar.kind === b.authorAvatar.kind &&
    a.authorAvatar.url === b.authorAvatar.url &&
    a.authorAvatar.builtinLabel === b.authorAvatar.builtinLabel &&
    JSON.stringify(a.authorAvatar.expressionUrls) ===
      JSON.stringify(b.authorAvatar.expressionUrls) &&
    JSON.stringify(a.actor) === JSON.stringify(b.actor) &&
    a.createdAt === b.createdAt &&
    samePeople(a.seenBy, b.seenBy) &&
    samePeople(a.hearts, b.hearts)
  );
}

const MessageBubble = memo(function MessageBubble({
  note,
  grouped,
  highlighted,
  meKey,
  isOwner,
  canWrite,
  onError,
  onNotice,
}: MessageBubbleProps) {
  useLocale();
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["board"] });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.body);
  const [draftExpression, setDraftExpression] = useState<Expression>(note.expression);
  const [editPickerOpen, setEditPickerOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Meatball menu (pin / edit / delete), positioned fixed so it can flip
  // upward near the bottom of the timeline instead of being clipped.
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ left: number; top?: number; bottom?: number }>({
    left: 0,
  });
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const mine = note.authorKey === meKey;
  const iSaw = note.seenBy.some((r) => r.key === meKey);
  const iHearted = note.hearts.some((r) => r.key === meKey);
  // The same toggle reads 見たよ on someone else's message and 完了 on my
  // own — for the author it is a done/check mark, not a read receipt.
  const seenToggleLabel = mine ? dict.board.done : dict.board.seen;
  // Likewise in the receipt line: the author's own mark shows as 完了済み,
  // everyone else's as 見たよ, whoever is looking.
  const authorCompleted = note.seenBy.some((r) => r.key === note.authorKey);
  const seenByOthers = note.seenBy.filter((r) => r.key !== note.authorKey);
  const canEdit =
    canWrite && ((mine && !["guest", "local-other", "share-guest"].includes(meKey)) || isOwner);

  const openMenu = () => {
    const rect = menuButtonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuWidth = 176;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - menuWidth - 8);
    // Flip upward when the menu would not fit below the button (the
    // composer sits there), instead of letting it run off-screen.
    const menuHeight = canEdit ? (note.sticker ? 150 : 190) : 110;
    if (window.innerHeight - rect.bottom < menuHeight + 16) {
      setMenuPos({ left, bottom: window.innerHeight - rect.top + 4 });
    } else {
      setMenuPos({ left, top: rect.bottom + 4 });
    }
    setConfirmDelete(false);
    setMenuOpen(true);
  };

  useEffect(() => {
    if (!menuOpen && !confirmDelete) return;
    const close = () => {
      setMenuOpen(false);
      setConfirmDelete(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      if (menuButtonRef.current?.contains(event.target as Node)) return;
      // The delete dialog handles its own outside tap; a tap on its
      // buttons must not be read as an outside tap here.
      if ((event.target as Element).closest?.('[role="alertdialog"]')) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menuOpen, confirmDelete]);

  const react = useMutation({
    mutationFn: (kind: "seen" | "heart") => api.toggleReaction({ id: note.id, kind }),
    onError,
    onSettled: invalidate,
  });
  const markUpToHere = useMutation({
    mutationFn: () => api.markSeenUpTo({ id: note.id }),
    onSuccess: (result) => onNotice(dict.board.markedUpToHere(result.marked)),
    onError,
    onSettled: invalidate,
  });
  const setPinned = useMutation({
    mutationFn: () => api.setPinned({ id: note.id, pinned: !note.pinned }),
    onSuccess: () =>
      onNotice(note.pinned ? dict.board.unpinnedNotice : dict.board.pinnedNotice),
    onError,
    onSettled: invalidate,
  });
  const save = useMutation({
    mutationFn: () =>
      api.updateMessage({ id: note.id, body: draft.trim(), expression: draftExpression }),
    onSuccess: () => {
      setEditing(false);
      setEditPickerOpen(false);
      onNotice(dict.board.rewrittenNotice);
    },
    onError,
    onSettled: invalidate,
  });
  const remove = useMutation({
    mutationFn: () => api.deleteMessage({ id: note.id }),
    onSuccess: () => onNotice(dict.board.deletedNotice),
    onError,
    onSettled: invalidate,
  });

  const actionButton = (active: boolean) =>
    `flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
      active
        ? "bg-[var(--crystal)] text-[var(--on-crystal)]"
        : "bg-[var(--surface)] text-[var(--wall-text)] ring-1 ring-[var(--border)]/60"
    }`;

  return (
    // Every message is left-aligned the same way, whoever sent it; my own
    // bubbles keep their own colour so they still stand out.
    <div className="flex gap-2.5">
      <Avatar
        label={note.authorLabel}
        expression={editing ? draftExpression : note.expression}
        size={50}
        avatar={note.authorAvatar}
      />
      <div className="flex min-w-0 max-w-[78%] flex-col items-start sm:max-w-[70%]">
        {!grouped && (
          <p className="mb-0.5 px-1 text-xs font-black text-[var(--wall-text)]">
            {note.authorLabel}
            {note.actor && (
              <span className="ml-1 font-normal text-[var(--wall-dim)]">
                {dict.board.actorLabel(formatServerMessage(note.actor))}
              </span>
            )}
          </p>
        )}
        <div className="flex items-end gap-1.5">
          {note.sticker && !editing ? (
            // A sticker stands on its own: no bubble, just the image,
            // fairly large. Pin/seen/heart/delete work as usual below.
            <div className={highlighted ? "rounded-2xl ring-4 ring-[var(--crystal)]/60" : ""}>
              {note.pinned && (
                <p className="mb-1 px-1">
                  <span className="flex items-center gap-0.5 text-[11px] font-black text-[var(--crystal)]">
                    <Pin size={11} aria-hidden />
                    {dict.board.pinnedNow}
                  </span>
                </p>
              )}
              <img
                src={note.sticker.url}
                alt={dict.board.stickerAlt(note.authorLabel)}
                width={note.sticker.width ?? undefined}
                height={note.sticker.height ?? undefined}
                loading="lazy"
                className="max-h-60 w-auto max-w-[min(240px,68vw)] object-contain drop-shadow-sm"
              />
            </div>
          ) : (
          <div
            className={`rounded-2xl rounded-bl-md px-3.5 py-2.5 shadow-sm transition ${
              mine
                ? "bg-[var(--mine-surface)] text-[var(--on-mine)]"
                : "bg-[var(--surface)] text-[var(--text)] ring-1 ring-[var(--border)]/60"
            } ${highlighted ? "ring-4 ring-[var(--crystal)]/60" : ""}`}
          >
            {note.pinned && !editing && (
              <p className="mb-1">
                <span
                  className={`flex items-center gap-0.5 text-[11px] font-black ${
                    mine ? "text-[var(--mine-pin)]" : "text-[var(--crystal)]"
                  }`}
                >
                  <Pin size={11} aria-hidden />
                  {dict.board.pinnedNow}
                </span>
              </p>
            )}
            {editing ? (
              <div className="min-w-56">
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    aria-expanded={editPickerOpen}
                    aria-label={dict.expressionPicker.chooseCurrent(expressionLabel(draftExpression))}
                    onClick={() => setEditPickerOpen((v) => !v)}
                    className={`shrink-0 rounded-[var(--avatar-radius)] transition ${
                      editPickerOpen ? "ring-2 ring-[var(--accent)]" : ""
                    }`}
                  >
                    <Avatar
                      label={note.authorLabel}
                      expression={draftExpression}
                      size={55}
                      avatar={note.authorAvatar}
                    />
                  </button>
                  <label htmlFor={`edit-${note.id}`} className="sr-only">
                    {dict.board.rewriteLabel}
                  </label>
                  <textarea
                    {...FIELDS.updateMessage.body}
                    id={`edit-${note.id}`}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    rows={3}
                    className="min-w-0 flex-1 resize-y rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] p-2.5 text-base text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                {editPickerOpen && (
                  <div className="mt-2">
                    <ExpressionPicker
                      label={note.authorLabel}
                      avatar={note.authorAvatar}
                      value={draftExpression}
                      avatarSize={48}
                      onPick={(picked) => {
                        setDraftExpression(picked);
                        setEditPickerOpen(false);
                      }}
                    />
                  </div>
                )}
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    disabled={!draft.trim() || save.isPending}
                    onClick={() => save.mutate()}
                    className="rounded-full bg-[var(--wall-text)] px-4 py-1.5 text-sm font-black text-[var(--bg)] disabled:opacity-50"
                  >
                    {dict.common.saveAction}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setEditPickerOpen(false);
                      setDraft(note.body);
                      setDraftExpression(note.expression);
                    }}
                    className="rounded-full bg-[var(--surface-alt)] px-4 py-1.5 text-sm font-bold text-[var(--text)]"
                  >
                    {dict.common.cancel}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-base break-words whitespace-pre-wrap">{note.body}</p>
            )}
          </div>
          )}
          <span className="shrink-0 pb-0.5 text-[11px] font-bold text-[var(--wall-dim)]">
            {timeLabel(note.createdAt)}
          </span>
        </div>

        {(seenByOthers.length > 0 || authorCompleted) && (
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 px-1 text-[11px] font-bold text-[var(--wall-dim)]">
            {seenByOthers.length > 0 && (
              <span className="flex items-center gap-1">
                <Eye size={11} aria-hidden />
                {dict.board.seenBy(seenByOthers.map((r) => r.label).join(dict.common.listSeparator))}
              </span>
            )}
            {authorCompleted && (
              <span className="flex items-center gap-0.5 text-[var(--crystal)]">
                <Check size={11} aria-hidden />
                {dict.board.doneMark}
              </span>
            )}
          </p>
        )}

        {canWrite && !editing && (
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <button
              type="button"
              aria-pressed={iSaw}
              aria-label={
                mine
                  ? iSaw
                    ? dict.board.undoDone(noteLabel(note))
                    : dict.board.markDone(noteLabel(note))
                  : dict.board.markSeen(noteLabel(note))
              }
              disabled={react.isPending}
              onClick={() => react.mutate("seen")}
              className={actionButton(iSaw)}
            >
              {mine || iSaw ? (
                <Check size={12} aria-hidden />
              ) : (
                <Eye size={12} aria-hidden />
              )}
              {seenToggleLabel}
            </button>
            <button
              type="button"
              aria-pressed={iHearted}
              aria-label={dict.board.heartFor(noteLabel(note))}
              disabled={react.isPending}
              onClick={() => react.mutate("heart")}
              className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
                iHearted
                  ? "bg-[var(--heart)] text-[var(--on-heart)]"
                  : "bg-[var(--surface)] text-[var(--wall-text)] ring-1 ring-[var(--border)]/60"
              }`}
            >
              <Heart size={12} aria-hidden fill={iHearted ? "currentColor" : "none"} />
              {note.hearts.length > 0 ? note.hearts.length : dict.board.heart}
            </button>
            <button
              ref={menuButtonRef}
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={dict.board.messageMenu}
              onClick={() => (menuOpen ? setMenuOpen(false) : openMenu())}
              className={`flex h-7 w-7 items-center justify-center rounded-full ${
                menuOpen
                  ? "bg-[var(--wall-text)] text-[var(--bg)]"
                  : "bg-[var(--surface)] text-[var(--wall-text)] ring-1 ring-[var(--border)]/60"
              }`}
            >
              <MoreHorizontal size={15} aria-hidden />
            </button>
            {menuOpen && (
              <div
                ref={menuRef}
                role="menu"
                aria-label={dict.board.messageActions}
                className="fixed z-[60] max-h-[calc(100dvh-16px)] w-44 overflow-y-auto rounded-xl bg-[var(--surface)] py-1 shadow-lg ring-1 ring-[var(--border)]"
                style={menuPos}
              >
                <button
                  type="button"
                  role="menuitem"
                  disabled={markUpToHere.isPending}
                  onClick={() => {
                    setMenuOpen(false);
                    markUpToHere.mutate();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-bold text-[var(--text)] hover:bg-[var(--surface-alt)] disabled:opacity-50"
                >
                  <CheckCheck size={15} aria-hidden />
                  <span className="break-keep">
                    <BreakableLabel
                      text={mine ? dict.board.markDoneUpToHere : dict.board.markSeenUpToHere}
                    />
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={setPinned.isPending}
                  onClick={() => {
                    setMenuOpen(false);
                    setPinned.mutate();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-bold text-[var(--text)] hover:bg-[var(--surface-alt)] disabled:opacity-50"
                >
                  {note.pinned ? (
                    <PinOff size={15} aria-hidden />
                  ) : (
                    <Pin size={15} aria-hidden />
                  )}
                  {note.pinned ? dict.board.unpin : dict.board.pin}
                </button>
                {canEdit && (
                  <>
                    {!note.sticker && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          setDraft(note.body);
                          setDraftExpression(note.expression);
                          setEditPickerOpen(false);
                          setEditing(true);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-bold text-[var(--text)] hover:bg-[var(--surface-alt)]"
                      >
                        <Pencil size={15} aria-hidden />
                        {dict.board.rewrite}
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmDelete(true);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-bold text-[var(--danger)] hover:bg-[var(--surface-alt)]"
                    >
                      <Trash2 size={15} aria-hidden />
                      {dict.common.delete}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
        {confirmDelete && (
          <div
            className="fixed inset-0 z-[70] flex items-end justify-center bg-[var(--overlay-soft)] sm:items-center"
            onPointerDown={(event) => {
              if (event.target === event.currentTarget) setConfirmDelete(false);
            }}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label={dict.board.deleteConfirm}
              className="w-full max-w-sm rounded-t-3xl bg-[var(--surface)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lg ring-1 ring-[var(--border)] sm:rounded-3xl sm:pb-4"
            >
              <p className="pb-3 text-sm font-bold text-[var(--text)]">
                {dict.board.deleteConfirm}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 rounded-2xl bg-[var(--surface-alt)] px-3 py-3 text-sm font-bold text-[var(--text)]"
                >
                  {dict.common.cancel}
                </button>
                <button
                  type="button"
                  autoFocus
                  disabled={remove.isPending}
                  onClick={() => {
                    setConfirmDelete(false);
                    remove.mutate();
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[var(--danger)] px-3 py-3 text-sm font-black text-[var(--on-danger)] disabled:opacity-50"
                >
                  <Trash2 size={15} aria-hidden />
                  {dict.common.delete}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}, messageBubblePropsEqual);
