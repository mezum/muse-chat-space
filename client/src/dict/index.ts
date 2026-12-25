// Dictionary registry, fallback, and the per-device language choice.
//
// One file per language lives beside this one (ja.ts, en.ts, ...).
// `DEFAULT_LOCALE` is the board's default language: at creation time it
// is set to the creator's language (a region subtag is allowed, for
// example "pt-BR" or "zh-Hans-CN"). Each device can override it from
// the settings menu; the choice is kept in localStorage on that device
// only and never changes anyone else's display.
//
// Fallback is recursive and per entry, not per file: resolving
// "pt-BR" merges, from lowest to highest priority,
//   ja -> en -> DEFAULT_LOCALE (with its own subtag chain) -> pt -> pt-BR
// so a regional file only needs the entries that differ from its base
// language, and a partial new language still renders completely.
//
// Adding a language later (anyone who can edit the space, through
// their Muse):
//   1. Copy the nearest existing file to ./<locale>.ts (en.ts is the
//      usual starting point), translate it, and export it as
//      `<locale>Dict: Dict` — or `PartialDict` for a regional variant
//      that only overrides some entries of its base language.
//   2. Register it in `dictionaries` and `localeLabels` below. It then
//      appears in the settings language menu automatically.
//   3. Add its fixed sticker-tab names (sticker.other / sticker.all /
//      sticker.recentTab) to server/src/dict.ts `fixedStickerTabs`, so
//      no category can be created with a name that collides with a
//      fixed tab in that language.

import { useSyncExternalStore } from "react";
import type {
  MessageParams,
  ServerMessage,
} from "../../../server/src/message-codes";
import { deDict } from "./de";
import { enDict } from "./en";
import { esDict } from "./es";
import { frDict } from "./fr";
import { hiDict } from "./hi";
import { itDict } from "./it";
import { jaDict } from "./ja";
import { koDict } from "./ko";
import { msDict } from "./ms";
import { ptDict } from "./pt";
import type { Dict, PartialDict } from "./types";
import { zhDict } from "./zh";

export type { Dict, PartialDict } from "./types";

// The creator's language, set at creation time. A region subtag is
// allowed; entries missing from that exact locale fall back as above.
export const DEFAULT_LOCALE = "ja";

const dictionaries: Record<string, PartialDict> = {
  ja: jaDict,
  en: enDict,
  es: esDict,
  fr: frDict,
  de: deDict,
  it: itDict,
  pt: ptDict,
  zh: zhDict,
  ko: koDict,
  hi: hiDict,
  ms: msDict,
};

// Menu labels, each in its own language so the list stays readable
// whatever the current display language is.
const localeLabels: Record<string, string> = {
  ja: "日本語",
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
  zh: "中文（简体）",
  ko: "한국어",
  hi: "हिन्दी",
  ms: "Bahasa Melayu",
};

const LOCALE_STORAGE_KEY = "message-board:locale";

// Normalise a BCP 47 tag ("pt_br" -> "pt-BR", "ZH-hans-cn" ->
// "zh-Hans-CN"); null when it is not a usable tag at all.
export function normalizeLocale(tag: string): string | null {
  try {
    return new Intl.Locale(tag.trim().replace(/_/g, "-")).toString();
  } catch {
    return null;
  }
}

// "zh-Hans-CN" -> ["zh-Hans-CN", "zh-Hans", "zh"]
function subtagChain(tag: string): string[] {
  const parts = tag.split("-");
  return parts.map((_, i) => parts.slice(0, parts.length - i).join("-"));
}

// Highest priority first: the requested locale and its parents, then
// the board default and its parents, then English, then Japanese (the
// complete source table, so resolution always succeeds).
export function fallbackChain(tag: string): string[] {
  const chain: string[] = [];
  const push = (candidate: string) => {
    if (!chain.includes(candidate)) chain.push(candidate);
  };
  for (const candidate of subtagChain(tag)) push(candidate);
  const fallbackDefault = normalizeLocale(DEFAULT_LOCALE);
  if (fallbackDefault) {
    for (const candidate of subtagChain(fallbackDefault)) push(candidate);
  }
  push("en");
  push("ja");
  return chain;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Recursive per-entry merge: plain objects merge key by key, anything
// else (strings, sentence functions) replaces.
function mergeDict(base: unknown, override: unknown): unknown {
  if (override === undefined) return base;
  if (!isPlainObject(base) || !isPlainObject(override)) return override;
  const merged: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    merged[key] = mergeDict(base[key], value);
  }
  return merged;
}

export function resolveDict(tag: string): Dict {
  let resolved: unknown = {};
  // Lowest priority first, so nearer locales override farther ones.
  for (const candidate of [...fallbackChain(tag)].reverse()) {
    const table = dictionaries[candidate];
    if (table) resolved = mergeDict(resolved, table);
  }
  return resolved as Dict;
}

// Locales offered in the settings menu: every registered dictionary,
// with the board default (or its nearest registered parent) first.
export function localeOptions(): { tag: string; label: string }[] {
  const tags = Object.keys(dictionaries);
  const defaultTag = fallbackChain(normalizeLocale(DEFAULT_LOCALE) ?? "ja").find(
    (candidate) => candidate in dictionaries,
  );
  const ordered = defaultTag
    ? [defaultTag, ...tags.filter((tag) => tag !== defaultTag)]
    : tags;
  return ordered.map((tag) => ({ tag, label: localeLabels[tag] ?? tag }));
}

export function localeLabel(tag: string): string {
  for (const candidate of fallbackChain(tag)) {
    const label = localeLabels[candidate];
    if (label) return label;
  }
  return tag;
}

// --- Current locale (per device) -------------------------------------

function initialLocale(): string {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    const normalized = saved ? normalizeLocale(saved) : null;
    if (normalized) return normalized;
  } catch {
    // Storage unavailable (private mode etc.): use the board default.
  }
  return normalizeLocale(DEFAULT_LOCALE) ?? "ja";
}

let currentLocale = initialLocale();
let currentDict = resolveDict(currentLocale);
const listeners = new Set<() => void>();

function applyDocumentLanguage() {
  try {
    document.documentElement.lang = currentLocale;
  } catch {
    // Non-browser context; nothing to set.
  }
}
applyDocumentLanguage();

export function getLocale(): string {
  return currentLocale;
}

export function setLocale(tag: string): void {
  const normalized = normalizeLocale(tag);
  if (!normalized || normalized === currentLocale) return;
  currentLocale = normalized;
  currentDict = resolveDict(normalized);
  applyDocumentLanguage();
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, normalized);
  } catch {
    // The choice still applies for this visit; it just won't persist.
  }
  for (const listener of listeners) listener();
}

function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Re-render the calling component when the language changes. Memoized
// components that read `dict` (message bubbles, avatars) call this so
// their labels follow the switch instead of keeping the old language.
export function useLocale(): string {
  return useSyncExternalStore(subscribeLocale, getLocale, getLocale);
}

// Every component reads display text through this one object. It is a
// proxy onto the currently resolved table, so a language switch needs
// no prop threading: `dict.board.title` simply starts returning the
// new language, and `useLocale` above triggers the re-render.
export const dict: Dict = new Proxy({} as Dict, {
  get: (_target, prop) => (currentDict as Record<PropertyKey, unknown>)[prop],
  has: (_target, prop) => prop in currentDict,
  ownKeys: () => Reflect.ownKeys(currentDict),
  getOwnPropertyDescriptor: (_target, prop) =>
    Reflect.getOwnPropertyDescriptor(currentDict, prop),
});

// Render a coded server message from a response payload. An unknown
// code (a newer server than this client) falls back to the generic
// error sentence instead of showing the raw code.
// A partner whose real name has not been obtained yet shows as
// 取得待ち (per language), never a made-up fallback name.
export function partnerDisplayName(profile: {
  partnerName: string;
  partnerNameProvisional?: boolean;
}): string {
  return profile.partnerNameProvisional
    ? dict.board.partnerNamePending
    : profile.partnerName;
}

export function formatServerMessage(message: ServerMessage): string {
  const template = currentDict.serverMessages[message.code] as
    | ((params: MessageParams) => string)
    | undefined;
  return template ? template(message.params) : currentDict.common.genericError;
}

// Render a coded server message embedded in an error string (action
// errors only carry a message string, so the server encodes the code
// and parameters into it — see encodeMessage in message-codes.ts).
// Returns null when the string carries no code, so callers can fall
// back to their own handling; a code this client does not know yet
// renders as the generic error sentence.
export function serverMessageText(errorText: string): string | null {
  const match = /message-board-message:([a-z0-9_.]+)(?:\?params=([A-Za-z0-9\-._~%]+))?/.exec(
    errorText,
  );
  if (!match) return null;
  let params: MessageParams = {};
  if (match[2]) {
    try {
      params = JSON.parse(decodeURIComponent(match[2])) as MessageParams;
    } catch {
      params = {};
    }
  }
  return formatServerMessage({ code: match[1] as never, params });
}
