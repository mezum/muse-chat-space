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

export type Expression = ApiResponse<typeof api, "listBoard">["messages"][number]["expression"];
export type AvatarInfo = ApiResponse<typeof api, "listBoard">["me"]["avatar"];
export type MemberProfile = ApiResponse<typeof api, "listBoard">["members"][number];

// Each household member has eight expressions, in the order below. A
// message stores which expression its author picked, and the icon beside
// the message shows that face.
export const EXPRESSIONS: { key: Expression; label: string }[] = [
  { key: "normal", label: "ふつう" },
  { key: "smile", label: "にっこり" },
  { key: "excited", label: "わくわく" },
  { key: "surprised", label: "びっくり" },
  { key: "sleepy", label: "ねむい" },
  { key: "troubled", label: "こまった" },
  { key: "love", label: "だいすき" },
  { key: "tired", label: "おつかれ" },
];

export function expressionLabel(key: Expression): string {
  return EXPRESSIONS.find((e) => e.key === key)?.label ?? "ふつう";
}

// Pastel grounds for initial-letter icons, picked by name so a member
// keeps the same colour everywhere. Text is a fixed deep brown, readable
// on every one of these in both modes.
const INITIAL_BG = [
  "#f7dcc4",
  "#f9e2ae",
  "#dceccb",
  "#cfe6dd",
  "#d3e4f5",
  "#e3d9f2",
  "#f6d7e0",
  "#f3d9c8",
];

function initialBg(label: string): string {
  let hash = 0;
  for (let i = 0; i < label.length; i++) hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  return INITIAL_BG[hash % INITIAL_BG.length] ?? "#f7dcc4";
}

// Memoized: with up to 200 messages on screen, a refetch should only
// re-render the bubbles that actually changed.
export const Avatar = memo(function Avatar({
  label,
  expression = "normal",
  size = 40,
  avatar,
}: {
  label: string;
  expression?: Expression;
  size?: number;
  avatar?: AvatarInfo | null;
}) {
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
        alt={`${label}（${expressionLabel(expression)}）`}
        width={size}
        height={size}
        draggable={false}
        onError={() => setFailedSrc(expressionSrc)}
        className="block shrink-0 rounded-[32%] object-cover shadow-sm ring-1 ring-[var(--border)]"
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
          className="relative block shrink-0 overflow-hidden rounded-[32%] shadow-sm ring-1 ring-[var(--border)]"
          style={{ width: size, height: size, backgroundColor: initialBg(label) }}
        >
          <img
            src={avatar.url}
            alt={`${label}（${expressionLabel(expression)}）`}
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
        alt={`${label}（${expressionLabel(expression)}）`}
        width={size}
        height={size}
        draggable={false}
        onError={() => setFailedSrc(avatar.url)}
        className="block shrink-0 rounded-[32%] object-cover shadow-sm ring-1 ring-[var(--border)]"
        style={{ width: size, height: size, backgroundColor: initialBg(label) }}
      />
    );
  }

  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-[32%] font-bold shadow-sm ring-1 ring-[var(--border)]"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.45),
        backgroundColor: initialBg(label),
        color: "#4a3220",
      }}
    >
      {label.slice(0, 1)}
    </span>
  );
});

export function ExpressionPicker({
  label,
  value,
  onPick,
  avatarSize = 60,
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
      aria-label="表情を選ぶ"
      className="grid grid-cols-4 gap-1.5 rounded-2xl bg-[var(--surface)] p-2.5 shadow"
    >
      {EXPRESSIONS.map((e) => (
        <button
          key={e.key}
          type="button"
          aria-pressed={value === e.key}
          aria-label={`表情を「${e.label}」にする`}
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
