// Member avatars with their eight expressions.
//
// Icons come from each pair's partner Muse, who generates and uploads
// them one expression at a time (URLs from the server, like a sticker's);
// those per-expression images overlay the base kind. A generated 4x2
// sheet is cropped per expression below, and a single uploaded icon
// covers every expression. With no icon at all — including a fresh
// board before any icon set arrives — the initial letter shows on a
// colour derived from the name, so first paint never depends on
// bundled artwork.

import { memo, useState } from "react";
import type { ApiResponse } from "./api";
import { api } from "./api";
import { appearance } from "./appearance";
import { dict, useLocale } from "./dict";

export type Expression = ApiResponse<typeof api, "listBoard">["messages"][number]["expression"];
export type AvatarInfo = ApiResponse<typeof api, "listBoard">["me"]["avatar"];
export type MemberProfile = ApiResponse<typeof api, "listBoard">["members"][number];

// Each household member has eight expressions, in the order below. A
// message stores which expression its author picked, and the icon beside
// the message shows that face.
// Labels are getters onto the current dictionary, so they follow a
// language switch instead of freezing the language at first load.
export const EXPRESSIONS: { key: Expression; label: string }[] = (
  [
    "normal",
    "smile",
    "excited",
    "surprised",
    "sleepy",
    "troubled",
    "love",
    "tired",
  ] as Expression[]
).map((key) => ({
  key,
  get label() {
    return dict.expressions[key] ?? dict.expressions.normal;
  },
}));

export function expressionLabel(key: Expression): string {
  return dict.expressions[key] ?? dict.expressions.normal;
}

// Pastel grounds for initial-letter icons (appearance.avatar), picked
// by name so a member keeps the same colour everywhere.
function initialBg(label: string): string {
  const grounds = appearance.avatar.initialBackgrounds;
  let hash = 0;
  for (let i = 0; i < label.length; i++) hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  return grounds[hash % grounds.length] ?? grounds[0];
}

// Memoized: with up to 200 messages on screen, a refetch should only
// re-render the bubbles that actually changed. The avatar object is
// rebuilt on every refetch, so compare its fields (including the
// per-expression URLs) instead of object identity; identical URLs
// keep the same <img> mounted, so no image reload flicker.
function avatarPropsEqual(
  prev: { label: string; expression?: Expression; size?: number; avatar?: AvatarInfo | null },
  next: { label: string; expression?: Expression; size?: number; avatar?: AvatarInfo | null },
): boolean {
  const a = prev.avatar;
  const b = next.avatar;
  return (
    prev.label === next.label &&
    prev.expression === next.expression &&
    prev.size === next.size &&
    (a?.kind ?? null) === (b?.kind ?? null) &&
    (a?.url ?? null) === (b?.url ?? null) &&
    (a?.builtinLabel ?? null) === (b?.builtinLabel ?? null) &&
    JSON.stringify(a?.expressionUrls ?? null) ===
      JSON.stringify(b?.expressionUrls ?? null)
  );
}

export const Avatar = memo(function Avatar({
  label,
  expression = "normal",
  size = appearance.avatar.defaultSize,
  avatar,
}: {
  label: string;
  expression?: Expression;
  size?: number;
  avatar?: AvatarInfo | null;
}) {
  useLocale();
  const index = Math.max(
    0,
    EXPRESSIONS.findIndex((e) => e.key === expression),
  );
  // If the image ever fails to decode, fall back to the initial letter
  // rather than leaving a blank square.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  // A per-expression upload wins over whichever base icon is set.
  const expressionSrc = avatar?.expressionUrls?.[expression] ?? null;
  if (expressionSrc && failedSrc !== expressionSrc) {
    return (
      <img
        src={expressionSrc}
        alt={dict.expressionPicker.avatarAlt(label, expressionLabel(expression))}
        width={size}
        height={size}
        draggable={false}
        onError={() => setFailedSrc(expressionSrc)}
        className="block shrink-0 rounded-[var(--avatar-radius)] object-cover shadow-sm ring-1 ring-[var(--border)]"
        style={{ width: size, height: size, backgroundColor: initialBg(label) }}
      />
    );
  }

  if (avatar?.url && failedSrc !== avatar.url) {
    if (avatar.kind === "sheet") {
      // 4 columns x 2 rows; show only this expression's cell.
      const col = index % 4;
      const row = Math.floor(index / 4);
      return (
        <span
          className="relative block shrink-0 overflow-hidden rounded-[var(--avatar-radius)] shadow-sm ring-1 ring-[var(--border)]"
          style={{ width: size, height: size, backgroundColor: initialBg(label) }}
        >
          <img
            src={avatar.url}
            alt={dict.expressionPicker.avatarAlt(label, expressionLabel(expression))}
            draggable={false}
            onError={() => setFailedSrc(avatar.url)}
            className="absolute max-w-none"
            style={{
              width: size * 4,
              height: size * 2,
              left: -col * size,
              top: -row * size,
              objectFit: "fill",
            }}
          />
        </span>
      );
    }
    return (
      <img
        src={avatar.url}
        alt={dict.expressionPicker.avatarAlt(label, expressionLabel(expression))}
        width={size}
        height={size}
        draggable={false}
        onError={() => setFailedSrc(avatar.url)}
        className="block shrink-0 rounded-[var(--avatar-radius)] object-cover shadow-sm ring-1 ring-[var(--border)]"
        style={{ width: size, height: size, backgroundColor: initialBg(label) }}
      />
    );
  }

  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-[var(--avatar-radius)] font-bold shadow-sm ring-1 ring-[var(--border)]"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * appearance.avatar.initialFontScale),
        backgroundColor: initialBg(label),
        color: appearance.avatar.initialText,
      }}
    >
      {label.slice(0, 1)}
    </span>
  );
}, avatarPropsEqual);

export function ExpressionPicker({
  label,
  value,
  onPick,
  avatarSize = appearance.avatar.pickerSize,
  avatar,
}: {
  label: string;
  value: Expression;
  onPick: (expression: Expression) => void;
  avatarSize?: number;
  avatar?: AvatarInfo | null;
}) {
  return (
    <div
      role="group"
      aria-label={dict.expressionPicker.groupLabel}
      className="grid grid-cols-4 gap-1.5 rounded-2xl bg-[var(--surface)] p-2.5 shadow"
    >
      {EXPRESSIONS.map((e) => (
        <button
          key={e.key}
          type="button"
          aria-pressed={value === e.key}
          aria-label={dict.expressionPicker.choose(e.label)}
          onClick={() => onPick(e.key)}
          className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 ${
            value === e.key
              ? "bg-[var(--surface-alt)] ring-2 ring-[var(--accent)]"
              : "hover:bg-[var(--surface-alt)]"
          }`}
        >
          <Avatar label={label} expression={e.key} size={avatarSize} avatar={avatar} />
          <span className="text-xs font-bold text-[var(--text)]">{e.label}</span>
        </button>
      ))}
    </div>
  );
}
