// The sticker picker: category tabs across the top, a swipeable page of
// thumbnails under them, and a larger preview (also swipeable, to the
// previous/next sticker) with the send button. Categories are multi-tags
// managed from here too — add / rename / delete categories, and change
// which tags a sticker carries. The fixed tabs (one 最近使用 per member
// pair / その他 / 全部） are computed by the server data (last use per
// pair, untagged, newest first).

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { bytesToBase64 } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import {
  Avatar,
  ExpressionPicker,
  expressionLabel,
  type AvatarInfo,
  type Expression,
} from "./Avatar";
import { appearance } from "./appearance";
import { dict } from "./dict";

const FIELDS = actionFields<typeof Actions>();

type StickerList = ApiResponse<typeof api, "listStickers">;
type StickerItem = StickerList["stickers"][number];
type Category = StickerList["categories"][number];

export interface PreparedSticker {
  dataBase64: string;
  mimeType: "image/png" | "image/jpeg" | "image/webp" | "image/gif";
  width?: number;
  height?: number;
  // Small JPEG the server's auto-tagger reads, so tagging stays cheap
  // however large the sticker itself is.
  tagImageBase64?: string;
}

const TAB_STORAGE_KEY = "message-board:sticker-tab";
// 4 columns x 3 rows on a phone, 6 x 2 on wider screens.
const PAGE_SIZE = 12;

async function blobToBase64(blob: Blob): Promise<string> {
  return bytesToBase64(new Uint8Array(await blob.arrayBuffer()));
}

// A small JPEG of the image for the auto-tagger (vision input is
// JPEG/PNG only, and a 256px thumbnail keeps the token cost tiny).
async function makeTagThumb(bitmap: ImageBitmap): Promise<string | undefined> {
  try {
    const scale = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return undefined;
    // JPEG has no transparency; a pale ground keeps light stickers visible.
    context.fillStyle = appearance.sticker.thumbnailBackground;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82),
    );
    return blob ? await blobToBase64(blob) : undefined;
  } catch {
    return undefined;
  }
}

// Prepare a picked image as a sticker: small PNG/JPEG/WebP/GIF files go up
// as-is (keeping transparency and animation); anything bigger is shrunk to
// at most 640px on the long side and re-encoded as WebP (PNG fallback), so
// a phone photo doesn't become a multi-megabyte sticker.
export async function prepareStickerFile(file: File): Promise<PreparedSticker> {
  const passThrough: PreparedSticker["mimeType"][] = [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
  ];
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    bitmap = null;
  }
  if (!bitmap) {
    throw new Error(dict.common.imageUnreadable);
  }
  const { width, height } = bitmap;
  const tagImageBase64 = await makeTagThumb(bitmap);
  const mimeType = passThrough.find((m) => m === file.type);
  if (mimeType && file.size <= 1_500_000 && Math.max(width, height) <= 1024) {
    bitmap.close();
    return { dataBase64: await blobToBase64(file), mimeType, width, height, tagImageBase64 };
  }
  const scale = Math.min(1, 640 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error(dict.common.imagePrepareFailed);
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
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
    dataBase64: await blobToBase64(blob),
    mimeType: blob.type === "image/webp" ? "image/webp" : "image/png",
    width: canvas.width,
    height: canvas.height,
    tagImageBase64,
  };
}

// Thumbnail of an already-stored sticker, for re-running auto-tagging.
async function tagThumbFromUrl(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(dict.sticker.imageUnreadable);
  const bitmap = await createImageBitmap(await response.blob());
  try {
    const thumb = await makeTagThumb(bitmap);
    if (!thumb) throw new Error(dict.sticker.imageUnreadable);
    return thumb;
  } finally {
    bitmap.close();
  }
}

// Horizontal swipe: drag follows the finger, releasing past the threshold
// moves one step (dir 1 = swiped left = next). Vertical movement stays a
// page scroll via touch-action: pan-y on the swipe area, and the click a
// drag would otherwise fire on a tile is swallowed.
function useSwipe(onSwipe: (dir: 1 | -1) => void) {
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startRef = useRef<{ x: number; id: number } | null>(null);
  const suppressClickRef = useRef(false);

  const finish = (clientX: number | null) => {
    const start = startRef.current;
    startRef.current = null;
    setDragging(false);
    setDragX(0);
    if (!start || clientX === null) return;
    const dx = clientX - start.x;
    if (Math.abs(dx) >= 48) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 350);
      onSwipe(dx < 0 ? 1 : -1);
    }
  };

  return {
    dragX,
    dragging,
    handlers: {
      onPointerDown: (event: ReactPointerEvent) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        startRef.current = { x: event.clientX, id: event.pointerId };
      },
      onPointerMove: (event: ReactPointerEvent) => {
        const start = startRef.current;
        if (!start || event.pointerId !== start.id) return;
        const dx = event.clientX - start.x;
        if (Math.abs(dx) > 8) setDragging(true);
        setDragX(Math.max(-120, Math.min(120, dx)));
      },
      onPointerUp: (event: ReactPointerEvent) => finish(event.clientX),
      onPointerCancel: () => finish(null),
      onClickCapture: (event: ReactMouseEvent) => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      },
    },
  };
}

// PC wheel as the horizontal swipe's equivalent: vertical wheel over the
// tab row (or the preview thumbnail strip) scrolls it sideways, and over
// the thumbnail grid / preview it steps pages / stickers — scroll down
// is swipe-left (next), scroll up is previous. The listener must be
// non-passive to preventDefault, which React's onWheel cannot promise,
// so it is attached natively through a callback ref.
function wheelDelta(event: WheelEvent): number {
  const raw =
    Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (event.deltaMode === 1) return raw * 33; // lines (Firefox mouse wheel)
  if (event.deltaMode === 2) return raw * 400; // pages
  return raw;
}

function useWheelAttach(handler: (event: WheelEvent) => void) {
  const handlerRef = useRef(handler);
  useLayoutEffect(() => {
    handlerRef.current = handler;
  });
  return useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const listener = (event: WheelEvent) => handlerRef.current(event);
    el.addEventListener("wheel", listener, { passive: false });
    return () => el.removeEventListener("wheel", listener);
  }, []);
}

interface Tab {
  key: string;
  label: string;
  count: number;
}

// Exported for tests: which stickers a tab shows, in display order.
export function filterStickers(tabKey: string, stickers: StickerItem[]): StickerItem[] {
  const byLastUsed = (a: StickerItem, b: StickerItem) =>
    Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt) || b.id - a.id;
  if (tabKey.startsWith("recent:")) {
    const accountKey = tabKey.slice("recent:".length);
    const usedAt = (sticker: StickerItem) =>
      sticker.lastUsedBy.find((use) => use.accountKey === accountKey)?.at ?? null;
    return stickers
      .filter((s) => usedAt(s) !== null)
      .sort((a, b) => Date.parse(usedAt(b) ?? "") - Date.parse(usedAt(a) ?? "") || b.id - a.id);
  }
  if (tabKey === "other") {
    return stickers.filter((s) => s.categoryIds.length === 0).sort(byLastUsed);
  }
  if (tabKey.startsWith("cat-")) {
    const categoryId = Number(tabKey.slice(4));
    return stickers.filter((s) => s.categoryIds.includes(categoryId)).sort(byLastUsed);
  }
  // 全部： newest sticker first.
  return [...stickers].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id,
  );
}

export function StickerPicker({
  meLabel,
  meAvatar,
  meAccountKey,
  expression,
  onExpressionChange,
  uploading,
  bulkProgress,
  sendingMessage,
  canSendMessage,
  onSendMessage,
  onUpload,
  onBulkUpload,
  onSent,
  onClose,
  onNotice,
  onError,
}: {
  meLabel: string;
  meAvatar: AvatarInfo;
  meAccountKey: string | null;
  expression: Expression;
  onExpressionChange: (expression: Expression) => void;
  uploading: boolean;
  // まとめて追加 progress (m/n), owned by App so it survives the panel
  // closing; null when no batch is running.
  bulkProgress: { done: number; total: number } | null;
  // The panel's one send button (the round paper-plane in the footer's
  // bottom-right): while a sticker preview is showing it sends that
  // sticker; otherwise it is the composer's send button, moved into
  // the footer while the panel replaces the composer, and sends the
  // typed message. canSendMessage is false when nothing is typed, so
  // the button can sit disabled instead of only complaining on tap.
  sendingMessage: boolean;
  canSendMessage: boolean;
  onSendMessage: () => void;
  onUpload: (prepared: PreparedSticker) => void;
  // Several images at once, into the library only (no post), each
  // auto-tagged; App runs the batch.
  onBulkUpload: (files: File[]) => void;
  onSent: () => void;
  onClose: () => void;
  onNotice: (text: string) => void;
  onError: (error: unknown) => void;
}) {
  const queryClient = useQueryClient();
  const stickersQuery = useQuery({
    queryKey: ["stickers"],
    queryFn: () => api.listStickers({}),
    staleTime: 0,
  });
  const invalidateStickers = () => queryClient.invalidateQueries({ queryKey: ["stickers"] });
  const invalidateBoard = () => queryClient.invalidateQueries({ queryKey: ["board"] });

  const categories: Category[] = stickersQuery.data?.categories ?? [];
  const recentTabs = stickersQuery.data?.recentTabs ?? [];
  const allStickers: StickerItem[] = stickersQuery.data?.stickers ?? [];
  const categoryName = (id: number) => categories.find((c) => c.id === id)?.name ?? "";

  const tabs: Tab[] = useMemo(() => {
    const count = (key: string) => filterStickers(key, allStickers).length;
    return [
      ...recentTabs.map((tab) => ({
        key: `recent:${tab.accountKey}`,
        label: dict.sticker.recentTab(tab.shortName),
        count: count(`recent:${tab.accountKey}`),
      })),
      ...categories.map((c) => ({
        key: `cat-${c.id}`,
        label: c.name,
        count: count(`cat-${c.id}`),
      })),
      { key: "other", label: dict.sticker.other, count: count("other") },
      { key: "all", label: dict.sticker.all, count: allStickers.length },
    ];
    // allStickers/categories are fresh arrays each render only when data changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stickersQuery.data]);

  // Open on the tab used last time on this device; first time, on my own
  // side's 最近使用 (or 全部 when I have not sent any yet).
  const [tabKey, setTabKey] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(TAB_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const myRecentKey = meAccountKey ? `recent:${meAccountKey}` : null;
  const defaultTab =
    myRecentKey && (tabs.find((t) => t.key === myRecentKey)?.count ?? 0) > 0
      ? myRecentKey
      : "all";
  const storedTab = tabKey;
  const activeTab =
    storedTab !== null && tabs.some((t) => t.key === storedTab) ? storedTab : defaultTab;

  const [mode, setMode] = useState<"grid" | "preview" | "tags" | "categories">("grid");
  const [page, setPage] = useState(0);
  const [previewId, setPreviewId] = useState<number | null>(null);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [preparing, setPreparing] = useState(false);
  const [showExpression, setShowExpression] = useState(false);
  // Long-press popup for a category tag: rename or delete it in place.
  const [tagMenu, setTagMenu] = useState<{
    categoryId: number;
    left: number;
    top?: number;
    bottom?: number;
    view: "menu" | "rename" | "delete";
  } | null>(null);
  const [tagRenameDraft, setTagRenameDraft] = useState("");
  const tagMenuRef = useRef<HTMLDivElement>(null);
  // The popup is positioned relative to the panel, not the viewport:
  // when the rename field opens the on-screen keyboard the panel moves
  // (dvh shrink, or the page scrolling to reveal the field), and a
  // viewport-fixed popup stayed behind at its old screen coordinates,
  // detached from the panel. Panel-relative coordinates move with it.
  const panelRef = useRef<HTMLDivElement>(null);
  // Timestamp of the pointerdown that opened the popup by right-click,
  // so the outside-tap close listener ignores that very press (it is
  // registered on document and would otherwise close the popup the
  // press just opened, in the same event).
  const tagMenuOpenedAtRef = useRef(0);
  const longPressRef = useRef<{
    timer: number;
    x: number;
    y: number;
  } | null>(null);
  // The click that follows a long press must not also select the tab.
  const suppressTagClickRef = useRef<{ categoryId: number; until: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const bulkFileRef = useRef<HTMLInputElement>(null);
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());
  // The tag editor / category manager register a back step of their own
  // (cancelling a confirm or an in-place rename) so the panel's close
  // button unwinds one level at a time through them too.
  const subBackRef = useRef<(() => boolean) | null>(null);
  const registerSubBack = useCallback((handler: (() => boolean) | null) => {
    subBackRef.current = handler;
  }, []);
  // Dragging down from the panel's top (handle / tab row) dismisses the
  // whole panel at once, however deep the current view is.
  const [dismissDragY, setDismissDragY] = useState(0);
  const [dismissDragging, setDismissDragging] = useState(false);
  const dismissRef = useRef<{
    id: number;
    x: number;
    y: number;
    lastY: number;
    lastTime: number;
    velocity: number;
  } | null>(null);
  const suppressHeaderClickUntilRef = useRef(0);
  // Wheel stepping accumulates trackpad deltas; one mouse notch is
  // already past the threshold, and the cooldown keeps a fast scroll
  // from skipping many stickers at once.
  const wheelStepRef = useRef({ acc: 0, lastStepAt: 0, lastEventAt: 0 });

  const filtered = useMemo(
    () => filterStickers(activeTab, allStickers),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeTab, stickersQuery.data],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageStickers = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const previewIndex = filtered.findIndex((s) => s.id === previewId);
  const preview = previewIndex >= 0 ? filtered[previewIndex] : undefined;

  // Keep the selected tab visible in the horizontally scrolling tab row.
  useEffect(() => {
    tabRefs.current
      .get(activeTab)
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [activeTab]);

  const pickTab = (key: string) => {
    setTabKey(key);
    try {
      window.localStorage.setItem(TAB_STORAGE_KEY, key);
    } catch {
      // Not remembered on this device; the tab still switches.
    }
    setPage(0);
    setPreviewId(null);
    setMode("grid");
    setShowExpression(false);
  };

  const movePage = (dir: 1 | -1) => {
    const next = Math.max(0, Math.min(pageCount - 1, safePage + dir));
    if (next !== safePage) {
      setSlideDir(dir);
      setPage(next);
    }
  };

  const openPreview = (sticker: StickerItem) => {
    setPreviewId(sticker.id);
    setMode("preview");
  };

  const movePreview = (dir: 1 | -1) => {
    if (filtered.length === 0 || previewIndex < 0) return;
    const nextIndex = (previewIndex + dir + filtered.length) % filtered.length;
    const next = filtered[nextIndex];
    if (!next) return;
    setSlideDir(dir);
    setPreviewId(next.id);
    setPage(Math.floor(nextIndex / PAGE_SIZE));
  };

  const gridSwipe = useSwipe(movePage);
  const previewSwipe = useSwipe(movePreview);

  // The close button steps back one level — tag popup, expression
  // picker, a sub-view's confirm/rename, tag editor, preview, category
  // manager — and only closes the panel itself from the thumbnail grid
  // it first opened on. Swiping down from the panel top, or tapping
  // outside the panel (handled in App), closes everything at once.
  const atRoot = !tagMenu && !showExpression && mode === "grid";
  const goBack = () => {
    if (tagMenu) {
      setTagMenu(null);
      return;
    }
    if (showExpression) {
      setShowExpression(false);
      return;
    }
    if (subBackRef.current?.()) return;
    if (mode === "tags") setMode("preview");
    else if (mode === "preview" || mode === "categories") setMode("grid");
    else onClose();
  };
  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // The tag popup closes itself on Escape; text fields keep it too.
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select")) return;
      goBackRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // --- Wheel: vertical scroll does what the horizontal swipe does ---
  const stepWheel = (event: WheelEvent, step: (dir: 1 | -1) => void) => {
    event.preventDefault();
    const delta = wheelDelta(event);
    if (delta === 0) return;
    const state = wheelStepRef.current;
    const now = performance.now();
    if (now - state.lastEventAt > 300 || Math.sign(state.acc) !== Math.sign(delta)) {
      state.acc = 0;
    }
    state.lastEventAt = now;
    state.acc += delta;
    if (Math.abs(state.acc) >= 48 && now - state.lastStepAt >= 160) {
      step(state.acc > 0 ? 1 : -1);
      state.acc = 0;
      state.lastStepAt = now;
    }
  };
  const sidewaysWheel = (event: WheelEvent) => {
    const el = event.currentTarget as HTMLElement | null;
    const delta = wheelDelta(event);
    if (!el || delta === 0) return;
    const before = el.scrollLeft;
    el.scrollLeft += delta;
    if (el.scrollLeft !== before) event.preventDefault();
  };
  const tabRowWheelRef = useWheelAttach(sidewaysWheel);
  const stripWheelRef = useWheelAttach((event) => {
    // The strip sits inside the preview, whose own wheel steps stickers;
    // wheeling the strip only scrolls the strip.
    event.stopPropagation();
    sidewaysWheel(event);
  });
  const gridWheelRef = useWheelAttach((event) => stepWheel(event, movePage));
  const previewWheelRef = useWheelAttach((event) => stepWheel(event, movePreview));

  // --- Swipe down from the panel top: close everything at once ---
  const headerDismissHandlers = {
    onPointerDown: (event: ReactPointerEvent) => {
      if (event.pointerType === "mouse") return;
      dismissRef.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        lastY: event.clientY,
        lastTime: performance.now(),
        velocity: 0,
      };
    },
    onPointerMove: (event: ReactPointerEvent) => {
      const drag = dismissRef.current;
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (dy <= 0) {
        setDismissDragY(0);
        return;
      }
      if (Math.abs(dx) > dy) {
        // Sideways: the tab row's own scroll (or a tab long-press being
        // abandoned), not a dismiss.
        dismissRef.current = null;
        setDismissDragging(false);
        setDismissDragY(0);
        return;
      }
      if (dy < 10) return;
      const now = performance.now();
      if (now > drag.lastTime) {
        drag.velocity = (event.clientY - drag.lastY) / (now - drag.lastTime);
        drag.lastY = event.clientY;
        drag.lastTime = now;
      }
      setTagMenu(null);
      if (dy > 120) {
        dismissRef.current = null;
        setDismissDragging(false);
        setDismissDragY(0);
        suppressHeaderClickUntilRef.current = Date.now() + 400;
        onClose();
        return;
      }
      setDismissDragging(true);
      setDismissDragY(Math.min(dy, 140));
    },
    onPointerUp: (event: ReactPointerEvent) => {
      const drag = dismissRef.current;
      dismissRef.current = null;
      setDismissDragging(false);
      setDismissDragY(0);
      if (!drag || event.pointerId !== drag.id) return;
      const dy = event.clientY - drag.y;
      if (dy > 10) suppressHeaderClickUntilRef.current = Date.now() + 400;
      if (dy > 56 || (dy > 28 && drag.velocity > 0.45)) onClose();
    },
    onPointerCancel: () => {
      dismissRef.current = null;
      setDismissDragging(false);
      setDismissDragY(0);
    },
    onClickCapture: (event: ReactMouseEvent) => {
      if (Date.now() < suppressHeaderClickUntilRef.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
  };

  const sendSticker = useMutation({
    mutationFn: (stickerId: number) => api.sendSticker({ stickerId, expression }),
    onSuccess: onSent,
    onError,
    onSettled: () => {
      invalidateBoard();
      invalidateStickers();
    },
  });

  // --- Long-press tag menu (rename / delete a category in place) ---
  const renameCategory = useMutation({
    mutationFn: (args: { id: number; name: string }) => api.renameStickerCategory(args),
    onSuccess: (_result, args) => {
      setTagMenu(null);
      onNotice(dict.sticker.categoryRenamed(args.name));
    },
    onError,
    onSettled: invalidateStickers,
  });
  const deleteCategory = useMutation({
    mutationFn: (id: number) => api.deleteStickerCategory({ id }),
    onSuccess: (_result, id) => {
      setTagMenu(null);
      onNotice(dict.sticker.categoryDeleted);
      if (activeTab === `cat-${id}`) pickTab("all");
    },
    onError,
    onSettled: invalidateStickers,
  });

  const openTagMenu = (category: Category, anchor: HTMLElement) => {
    const panel = panelRef.current;
    if (!panel) return;
    const panelRect = panel.getBoundingClientRect();
    const rect = anchor.getBoundingClientRect();
    const menuWidth = 224;
    const left = Math.min(
      Math.max(8, rect.left - panelRect.left),
      Math.max(8, panelRect.width - menuWidth - 8),
    );
    setTagRenameDraft(category.name);
    // Below the anchor when the panel has room for the tallest view
    // (the rename form); otherwise above it, anchored to the panel's
    // bottom edge so it stays glued to the anchor either way.
    const spaceBelow = panelRect.bottom - rect.bottom;
    const spaceAbove = rect.top - panelRect.top;
    if (spaceBelow < 190 && spaceAbove > spaceBelow) {
      setTagMenu({
        categoryId: category.id,
        left,
        bottom: panelRect.bottom - rect.top + 6,
        view: "menu",
      });
    } else {
      setTagMenu({
        categoryId: category.id,
        left,
        top: rect.bottom - panelRect.top + 6,
        view: "menu",
      });
    }
  };

  const cancelLongPress = () => {
    if (longPressRef.current) {
      window.clearTimeout(longPressRef.current.timer);
      longPressRef.current = null;
    }
  };

  // Spread onto a category tab or a tag chip: holding it for a moment
  // opens the rename/delete popup; a plain tap still selects.
  //
  // This used to cancel on pointerleave, which quietly killed the menu
  // for every tab except the one already sitting still under the finger
  // （あいさつ）: the other tabs first have to be scrolled into view, and
  // the tab row still moving under a stationary finger (momentum, or
  // the smooth scrollIntoView that centres a just-tapped tab) fires
  // pointerleave and cancelled the press. So touch/pen presses take
  // pointer capture instead and only real finger movement, the browser
  // taking the gesture over for scrolling (pointercancel), or lifting
  // the finger cancels. Mouse keeps the leave-cancel, since a mouse
  // long-press that wanders off the tab is an abandoned press.
  const tagLongPressHandlers = (category: Category) => ({
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      // Right-click (or Ctrl+click) is the PC spelling of the long
      // press. Open on pointerdown rather than waiting for
      // contextmenu, which some desktop webviews swallow; the
      // contextmenu handler below then only suppresses the native
      // menu. The click suppression keeps Ctrl+click from also
      // selecting the tab.
      if (
        event.pointerType === "mouse" &&
        (event.button === 2 || (event.button === 0 && event.ctrlKey))
      ) {
        event.preventDefault();
        cancelLongPress();
        suppressTagClickRef.current = { categoryId: category.id, until: Date.now() + 600 };
        tagMenuOpenedAtRef.current = event.timeStamp;
        openTagMenu(category, event.currentTarget);
        return;
      }
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const anchor = event.currentTarget;
      cancelLongPress();
      if (event.pointerType !== "mouse") {
        try {
          anchor.setPointerCapture(event.pointerId);
        } catch {
          // Capture is a robustness aid, not a requirement.
        }
      }
      const timer = window.setTimeout(() => {
        longPressRef.current = null;
        suppressTagClickRef.current = { categoryId: category.id, until: Date.now() + 600 };
        navigator.vibrate?.(10);
        openTagMenu(category, anchor);
      }, 450);
      longPressRef.current = { timer, x: event.clientX, y: event.clientY };
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      const start = longPressRef.current;
      if (
        start &&
        (Math.abs(event.clientX - start.x) > 20 || Math.abs(event.clientY - start.y) > 20)
      ) {
        cancelLongPress();
      }
    },
    onPointerUp: () => {
      // Holding on after the menu opens must not let the click through
      // when the finger finally lifts, however long that takes.
      const suppressed = suppressTagClickRef.current;
      if (suppressed?.categoryId === category.id) {
        suppressed.until = Date.now() + 600;
      }
      cancelLongPress();
    },
    onPointerCancel: cancelLongPress,
    onPointerLeave: (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") cancelLongPress();
    },
    onContextMenu: (event: ReactMouseEvent<HTMLElement>) => {
      event.preventDefault();
      cancelLongPress();
      // A right-click already opened the popup on pointerdown; opening
      // again here would reset a rename in progress for this category.
      // Touch long-presses reach here without that pointerdown open
      // (the timer did it), and a menu for another category still
      // switches.
      if (tagMenu?.categoryId !== category.id) {
        suppressTagClickRef.current = { categoryId: category.id, until: Date.now() + 600 };
        openTagMenu(category, event.currentTarget);
      }
    },
  });

  const tagClickSuppressed = (categoryId: number) => {
    const suppressed = suppressTagClickRef.current;
    return suppressed?.categoryId === categoryId && Date.now() < suppressed.until;
  };

  useEffect(() => cancelLongPress, []);

  // Close the tag popup on an outside tap, Escape, or a resize that
  // changes the width (rotation, window drag) and strands its position
  // relative to the panel. A height-only resize must NOT close it:
  // focusing the rename field opens the on-screen keyboard, which
  // shrinks the viewport height — closing on that made the rename
  // popup vanish the moment it appeared. (No scroll listener either:
  // the tab row itself scrolls sideways, and closing on that scroll
  // would fight the long press that opened the menu.)
  useEffect(() => {
    if (!tagMenu) return;
    const close = () => setTagMenu(null);
    const openedWidth = window.innerWidth;
    const onPointerDown = (event: PointerEvent) => {
      // The right-click press that opened this popup bubbles here
      // after the tab's own handler; it is not an outside tap.
      if (event.timeStamp === tagMenuOpenedAtRef.current) return;
      if (tagMenuRef.current?.contains(event.target as Node)) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const onResize = () => {
      if (window.innerWidth !== openedWidth) close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [tagMenu]);

  const tagMenuCategory = tagMenu
    ? categories.find((c) => c.id === tagMenu.categoryId)
    : undefined;

  const onFile = async (file: File | undefined) => {
    if (!file || preparing || uploading || bulkProgress) return;
    setPreparing(true);
    try {
      const prepared = await prepareStickerFile(file);
      // The parent closes the picker and posts right away; auto-tagging
      // finishes in the background and is reported when it lands.
      onUpload(prepared);
    } catch (error) {
      onError(error);
    } finally {
      setPreparing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onBulkFiles = (files: FileList | null) => {
    // Snapshot the selection before clearing the input: `files` is the
    // input's live FileList, so resetting its value first empties the
    // list and the batch silently never starts (no progress at all).
    const selected = files ? Array.from(files) : [];
    if (bulkFileRef.current) bulkFileRef.current.value = "";
    if (selected.length === 0 || preparing || uploading || bulkProgress) return;
    onBulkUpload(selected);
  };

  const activeTabLabel = tabs.find((t) => t.key === activeTab)?.label ?? "";
  const emptyMessage =
    allStickers.length === 0
      ? dict.sticker.emptyNone
      : activeTab.startsWith("recent:")
        ? dict.sticker.emptyRecent
        : activeTab === "other"
          ? dict.sticker.emptyOther
          : dict.sticker.emptyCategory(activeTabLabel);

  // The footer's round paper-plane is the panel's only send button.
  // While a sticker preview is showing it sends that sticker; in the
  // grid (and the tag/category sub-views) it sends the typed message,
  // as it always did. It sits disabled whenever its current job cannot
  // run: the sticker or message is already sending, or nothing is
  // typed yet. (There used to be a second 送信 button inside the
  // preview; the household asked for the one button.)
  const previewSticker = mode === "preview" ? preview : undefined;
  const footerSendDisabled = previewSticker
    ? sendSticker.isPending
    : sendingMessage || !canSendMessage;
  const footerSendLabel = previewSticker
    ? sendSticker.isPending
      ? dict.sticker.sending
      : dict.sticker.sendThis
    : dict.board.sendMessage;

  return (
    // Fixed height (about half the screen) so the panel does not jump
    // between grid / preview / tag views, and so the log's scroll
    // adjustment in App measures one stable height.
    <div
      ref={panelRef}
      data-sticker-panel
      className="relative flex h-[min(58dvh,34rem)] min-h-[19rem] flex-col rounded-2xl bg-[var(--surface)] p-3 shadow sm:h-[min(62dvh,28rem)]"
      style={{
        transform: dismissDragY > 0 ? `translateY(${dismissDragY}px)` : undefined,
        transition: dismissDragging ? "none" : "transform 180ms ease-out",
        opacity: dismissDragY > 0 ? 1 - Math.min(dismissDragY / 300, 0.25) : undefined,
      }}
    >
      {/* Panel top: the grab handle and tab row, padded a little taller
          (and up into the panel's own top padding) so the swipe-down
          dismiss area is an easy target. touch-action pan-x leaves
          sideways tab scrolling to the browser while vertical drags
          reach the dismiss handler instead of scrolling the log. */}
      <div
        {...headerDismissHandlers}
        className="-mt-3 shrink-0 pt-3 pb-1.5 [touch-action:pan-x]"
      >
        <div aria-hidden className="flex justify-center py-2">
          <span className="h-1 w-10 rounded-full bg-[var(--border)]" />
        </div>
        <div className="flex items-center gap-1.5">
        <div
          ref={tabRowWheelRef}
          role="tablist"
          aria-label={dict.sticker.categoriesLabel}
          className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab) => {
            const category = tab.key.startsWith("cat-")
              ? categories.find((c) => c.id === Number(tab.key.slice(4)))
              : undefined;
            return (
              <button
                key={tab.key}
                ref={(el) => {
                  if (el) tabRefs.current.set(tab.key, el);
                  else tabRefs.current.delete(tab.key);
                }}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.key}
                aria-haspopup={category ? "menu" : undefined}
                aria-label={
                  category
                    ? dict.sticker.categoryTab(tab.label)
                    : undefined
                }
                {...(category ? tagLongPressHandlers(category) : {})}
                onClick={() => {
                  if (category && tagClickSuppressed(category.id)) return;
                  pickTab(tab.key);
                }}
                className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-black whitespace-nowrap select-none transition-transform [-webkit-touch-callout:none] [-webkit-user-select:none] active:scale-95 ${
                  activeTab === tab.key
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "bg-[var(--surface-alt)] text-[var(--text)] ring-1 ring-[var(--border)]/70"
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 text-[10px] ${
                    activeTab === tab.key
                      ? "bg-[var(--on-accent)]/25 text-[var(--on-accent)]"
                      : "bg-[var(--surface)] text-[var(--dim)]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-pressed={mode === "categories" && !showExpression}
          aria-label={dict.sticker.editCategories}
          onClick={() => {
            setShowExpression(false);
            setMode(mode === "categories" ? "grid" : "categories");
          }}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
            mode === "categories" && !showExpression
              ? "bg-[var(--accent)] text-[var(--on-accent)]"
              : "bg-[var(--surface-alt)] text-[var(--dim)] ring-1 ring-[var(--border)]"
          }`}
        >
          <Pencil size={14} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={atRoot ? dict.sticker.closeList : dict.sticker.back}
          onClick={goBack}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--dim)] ring-1 ring-[var(--border)]"
        >
          {atRoot ? <X size={14} aria-hidden /> : <ArrowLeft size={14} aria-hidden />}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          aria-label={dict.sticker.chooseImage}
          className="sr-only"
          onChange={(event) => void onFile(event.target.files?.[0])}
        />
        <input
          ref={bulkFileRef}
          type="file"
          accept="image/*"
          multiple
          aria-label={dict.sticker.chooseBulkImages}
          className="sr-only"
          onChange={(event) => onBulkFiles(event.target.files)}
        />
        </div>
      </div>

      <div className="mt-1 flex min-h-0 flex-1 flex-col">
        {showExpression ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <p className="mb-1.5 px-1 text-xs font-black text-[var(--text)]">
              {dict.expressionPicker.chooseFor(meLabel)}
            </p>
            <ExpressionPicker
              label={meLabel}
              avatar={meAvatar}
              value={expression}
              onPick={(picked) => {
                onExpressionChange(picked);
                setShowExpression(false);
              }}
            />
          </div>
        ) : stickersQuery.isPending ? (
        <p className="flex flex-1 items-center justify-center px-1 text-center text-sm font-bold text-[var(--dim)]">
          {dict.sticker.loading}
        </p>
      ) : stickersQuery.error ? (
        <p className="flex flex-1 items-center justify-center px-1 text-center text-sm font-bold text-[var(--danger)]">
          {dict.sticker.loadFailed}
        </p>
      ) : mode === "categories" ? (
        <CategoryManager
          registerBack={registerSubBack}
          categories={categories}
          countOf={(id) => allStickers.filter((s) => s.categoryIds.includes(id)).length}
          onDone={(key) => {
            if (key) pickTab(key);
            else setMode("grid");
          }}
          onNotice={onNotice}
          onError={onError}
          invalidateStickers={invalidateStickers}
        />
      ) : mode === "tags" && preview ? (
        <TagEditor
          key={preview.id}
          registerBack={registerSubBack}
          sticker={preview}
          categories={categories}
          onBack={() => setMode("preview")}
          onHidden={() => {
            setPreviewId(null);
            setMode("grid");
          }}
          onNotice={onNotice}
          onError={onError}
          invalidateStickers={invalidateStickers}
        />
      ) : mode === "preview" && preview ? (
        <div ref={previewWheelRef} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 items-center gap-1">
            <button
              type="button"
              aria-label={dict.sticker.previous}
              onClick={() => movePreview(-1)}
              className="flex h-10 w-8 shrink-0 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--surface-alt)]"
            >
              <ChevronLeft size={22} aria-hidden />
            </button>
            <div
              {...previewSwipe.handlers}
              role="group"
              aria-label={dict.sticker.previewLabel}
              className="flex h-full min-h-0 min-w-0 flex-1 touch-pan-y items-center justify-center overflow-hidden rounded-xl bg-[var(--surface-alt)]/60 select-none"
            >
              <img
                key={preview.id}
                src={preview.url}
                alt={dict.sticker.previewAlt(preview.authorLabel)}
                draggable={false}
                className={`max-h-full max-w-[min(280px,72vw)] object-contain ${
                  slideDir === 1 ? "sticker-enter-next" : "sticker-enter-prev"
                }`}
                style={{
                  transform: `translateX(${previewSwipe.dragX}px)`,
                  transition: previewSwipe.dragging ? "none" : "transform 160ms ease-out",
                }}
              />
            </div>
            <button
              type="button"
              aria-label={dict.sticker.next}
              onClick={() => movePreview(1)}
              className="flex h-10 w-8 shrink-0 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--surface-alt)]"
            >
              <ChevronRight size={22} aria-hidden />
            </button>
          </div>

          <div
            ref={stripWheelRef}
            className="mt-2 flex items-center gap-1.5 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {filtered
              .slice(
                Math.max(0, Math.min(previewIndex - 7, filtered.length - 15)),
                Math.max(0, Math.min(previewIndex - 7, filtered.length - 15)) + 15,
              )
              .map((sticker) => {
                const index = filtered.findIndex((s) => s.id === sticker.id);
                return (
              <button
                key={sticker.id}
                type="button"
                aria-label={dict.sticker.previewNth(index + 1)}
                aria-pressed={sticker.id === preview.id}
                onClick={() => {
                  setSlideDir(index >= previewIndex ? 1 : -1);
                  setPreviewId(sticker.id);
                  setPage(Math.floor(index / PAGE_SIZE));
                }}
                className={`h-11 w-11 shrink-0 rounded-lg bg-[var(--surface-alt)]/60 p-0.5 ${
                  sticker.id === preview.id ? "ring-2 ring-[var(--accent)]" : "opacity-70"
                }`}
              >
                <img
                  src={sticker.url}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  className="h-full w-full object-contain"
                />
              </button>
                );
              })}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-black text-[var(--dim)]">
              {previewIndex + 1} / {filtered.length}
            </span>
            {preview.categoryIds.length > 0 ? (
              preview.categoryIds.map((id) => {
                const category = categories.find((c) => c.id === id);
                if (!category) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-haspopup="menu"
                    aria-label={dict.sticker.viewCategory(category.name)}
                    {...tagLongPressHandlers(category)}
                    onClick={() => {
                      if (tagClickSuppressed(id)) return;
                      pickTab(`cat-${id}`);
                    }}
                    className="min-h-0 rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[11px] font-bold text-[var(--text)] ring-1 ring-[var(--border)]/70 select-none transition-transform [-webkit-touch-callout:none] [-webkit-user-select:none] active:scale-95"
                  >
                    {category.name}
                  </button>
                );
              })
            ) : (
              <button
                type="button"
                aria-label={dict.sticker.viewOther}
                onClick={() => pickTab("other")}
                className="min-h-0 rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[11px] font-bold text-[var(--dim)] ring-1 ring-[var(--border)]/70"
              >
                {dict.sticker.other}
              </button>
            )}
            <span className="min-w-2 flex-1" />
            <button
              type="button"
              onClick={() => setMode("grid")}
              className="rounded-full bg-[var(--surface-alt)] px-3 py-2 text-xs font-black text-[var(--text)] ring-1 ring-[var(--border)]"
            >
              {dict.sticker.backToList}
            </button>
            <button
              type="button"
              onClick={() => setMode("tags")}
              className="flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-3 py-2 text-xs font-black text-[var(--text)] ring-1 ring-[var(--border)]"
            >
              <Tag size={13} aria-hidden />
              {dict.sticker.editTags}
            </button>
          </div>
        </div>
      ) : (
        <div ref={gridWheelRef} className="flex min-h-0 flex-1 flex-col">
          <div
            {...gridSwipe.handlers}
            role="group"
            aria-label={dict.sticker.listLabel(activeTabLabel)}
            className="min-h-0 flex-1 touch-pan-y overflow-hidden select-none"
          >
            {pageStickers.length === 0 ? (
              <div className="flex h-full items-center justify-center px-6 text-center">
                <p className="text-sm font-bold text-[var(--dim)]">{emptyMessage}</p>
              </div>
            ) : (
              <div
                key={`${activeTab}-${safePage}`}
                className={`grid h-full grid-cols-4 grid-rows-3 gap-2 sm:grid-cols-6 sm:grid-rows-2 ${
                  slideDir === 1 ? "sticker-enter-next" : "sticker-enter-prev"
                }`}
                style={{
                  transform: `translateX(${gridSwipe.dragX}px)`,
                  transition: gridSwipe.dragging ? "none" : "transform 160ms ease-out",
                }}
              >
                {pageStickers.map((sticker) => (
                  <button
                    key={sticker.id}
                    type="button"
                    aria-label={dict.sticker.previewBy(
                      sticker.authorLabel,
                      sticker.categoryIds.map(categoryName).join(dict.common.listSeparator),
                    )}
                    onClick={() => openPreview(sticker)}
                    className="min-h-0 rounded-xl bg-[var(--surface-alt)]/60 p-1.5 hover:bg-[var(--surface-alt)]"
                  >
                    <img
                      src={sticker.url}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      className="h-full w-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="mt-1.5 flex items-center justify-center gap-2">
            <button
              type="button"
              aria-label={dict.sticker.previousPage}
              disabled={safePage === 0}
              onClick={() => movePage(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--surface-alt)] disabled:opacity-30"
            >
              <ChevronLeft size={18} aria-hidden />
            </button>
            {pageCount <= 12 ? (
              <span className="flex items-center gap-1.5" aria-label={dict.sticker.pageOf(safePage + 1, pageCount)}>
                {Array.from({ length: pageCount }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={dict.sticker.goToPage(i + 1)}
                    aria-current={i === safePage ? "page" : undefined}
                    onClick={() => {
                      setSlideDir(i >= safePage ? 1 : -1);
                      setPage(i);
                    }}
                    className={`h-2 min-h-0 rounded-full transition-all ${
                      i === safePage ? "w-5 bg-[var(--accent)]" : "w-2 bg-[var(--border)]"
                    }`}
                  />
                ))}
              </span>
            ) : (
              <span className="text-xs font-black text-[var(--dim)]">
                {safePage + 1} / {pageCount}
              </span>
            )}
            <button
              type="button"
              aria-label={dict.sticker.nextPage}
              disabled={safePage >= pageCount - 1}
              onClick={() => movePage(1)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--surface-alt)] disabled:opacity-30"
            >
              <ChevronRight size={18} aria-hidden />
            </button>
          </div>
        </div>
        )}
      </div>

      {/* Panel footer: the expression button and the panel's one send
          button (bottom-right round paper-plane), with the two upload
          buttons between them, while the composer is hidden. The send
          button posts the previewed sticker in preview, the typed
          message otherwise. アップロードして送信 posts one image right
          away; まとめて追加 imports several into the library only, each
          auto-tagged, and shows its m/n progress here. */}
      <div className="mt-2 flex shrink-0 items-center gap-2 border-t border-[var(--border)]/60 pt-2">
        <button
          type="button"
          aria-expanded={showExpression}
          aria-label={dict.expressionPicker.chooseCurrent(expressionLabel(expression))}
          onClick={() => setShowExpression((v) => !v)}
          className={`shrink-0 rounded-[var(--avatar-radius)] transition ${
            showExpression
              ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]"
              : ""
          }`}
        >
          <Avatar label={meLabel} expression={expression} size={55} avatar={meAvatar} />
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <button
            type="button"
            disabled={preparing || uploading || bulkProgress !== null}
            aria-label={dict.sticker.uploadAndSendLabel}
            onClick={() => fileRef.current?.click()}
            className="flex min-w-0 items-center justify-center gap-1.5 rounded-full bg-[var(--surface-alt)] px-4 py-2 text-sm font-black whitespace-nowrap text-[var(--text)] ring-1 ring-[var(--border)] disabled:opacity-50"
          >
            <Upload size={16} aria-hidden className="shrink-0" />
            {preparing || uploading ? dict.sticker.uploading : dict.sticker.uploadAndSend}
          </button>
          <button
            type="button"
            disabled={preparing || uploading || bulkProgress !== null}
            aria-label={dict.sticker.bulkAddLabel}
            onClick={() => bulkFileRef.current?.click()}
            className="flex min-w-0 items-center justify-center gap-1.5 rounded-full bg-[var(--surface-alt)] px-4 py-2 text-sm font-black whitespace-nowrap text-[var(--text)] ring-1 ring-[var(--border)] disabled:opacity-50"
          >
            <ImagePlus size={16} aria-hidden className="shrink-0" />
            {bulkProgress
              ? dict.sticker.bulkAdding(bulkProgress.done, bulkProgress.total)
              : dict.sticker.bulkAdd}
          </button>
        </div>
        <button
          type="button"
          disabled={footerSendDisabled}
          aria-label={footerSendLabel}
          title={footerSendLabel}
          onClick={() => {
            if (previewSticker) sendSticker.mutate(previewSticker.id);
            else onSendMessage();
          }}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow transition hover:brightness-105 disabled:opacity-50 disabled:shadow-none"
        >
          <Send size={19} aria-hidden />
        </button>
      </div>

      {tagMenu && tagMenuCategory && (
        <div
          ref={tagMenuRef}
          role="menu"
          aria-label={dict.sticker.categoryActions(tagMenuCategory.name)}
          className="absolute z-50 w-56 overflow-hidden rounded-xl bg-[var(--surface)] py-1 shadow-lg ring-1 ring-[var(--border)]"
          style={{ left: tagMenu.left, top: tagMenu.top, bottom: tagMenu.bottom }}
        >
          {tagMenu.view === "menu" && (
            <>
              <p className="truncate px-3 pt-1.5 pb-1 text-xs font-black text-[var(--dim)]">
                {tagMenuCategory.name}
              </p>
              <button
                type="button"
                role="menuitem"
                onClick={() => setTagMenu({ ...tagMenu, view: "rename" })}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-bold text-[var(--text)] hover:bg-[var(--surface-alt)]"
              >
                <Pencil size={15} aria-hidden />
                {dict.common.rename}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => setTagMenu({ ...tagMenu, view: "delete" })}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-bold text-[var(--danger)] hover:bg-[var(--surface-alt)]"
              >
                <Trash2 size={15} aria-hidden />
                {dict.common.deleteAction}
              </button>
            </>
          )}
          {tagMenu.view === "rename" && (
            <div className="px-3 py-2">
              <label htmlFor="tag-rename-name" className="text-xs font-black text-[var(--dim)]">
                {dict.sticker.categoryName}
              </label>
              <input
                {...FIELDS.renameStickerCategory.name}
                id="tag-rename-name"
                value={tagRenameDraft}
                autoFocus
                onChange={(event) => setTagRenameDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    if (tagRenameDraft.trim() && !renameCategory.isPending) {
                      renameCategory.mutate({
                        id: tagMenuCategory.id,
                        name: tagRenameDraft.trim(),
                      });
                    }
                  }
                }}
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-base text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              <div className="mt-2 flex gap-1.5">
                <button
                  type="button"
                  disabled={!tagRenameDraft.trim() || renameCategory.isPending}
                  onClick={() =>
                    renameCategory.mutate({
                      id: tagMenuCategory.id,
                      name: tagRenameDraft.trim(),
                    })
                  }
                  className="flex-1 rounded-full bg-[var(--accent)] px-3 py-1.5 text-xs font-black text-[var(--on-accent)] disabled:opacity-50"
                >
                  {dict.common.save}
                </button>
                <button
                  type="button"
                  onClick={() => setTagMenu(null)}
                  className="flex-1 rounded-full bg-[var(--surface-alt)] px-3 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]"
                >
                  {dict.common.cancel}
                </button>
              </div>
            </div>
          )}
          {tagMenu.view === "delete" && (
            <div className="px-3 py-2">
              <p className="text-sm font-bold text-[var(--text)]">
                {dict.sticker.deleteCategoryConfirm(tagMenuCategory.name)}
              </p>
              <p className="mt-0.5 text-xs font-bold text-[var(--dim)]">
                {dict.sticker.deleteCategoryHint}
              </p>
              <div className="mt-2 flex gap-1.5">
                <button
                  type="button"
                  disabled={deleteCategory.isPending}
                  onClick={() => deleteCategory.mutate(tagMenuCategory.id)}
                  className="flex-1 rounded-full bg-[var(--danger)] px-3 py-1.5 text-xs font-black text-[var(--on-danger)] disabled:opacity-50"
                >
                  {dict.common.delete}
                </button>
                <button
                  type="button"
                  onClick={() => setTagMenu(null)}
                  className="flex-1 rounded-full bg-[var(--surface-alt)] px-3 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]"
                >
                  {dict.common.cancel}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Add / rename / delete categories. The fixed tabs are listed as a note
// only — they are computed, so there is nothing to edit about them.
function CategoryManager({
  registerBack,
  categories,
  countOf,
  onDone,
  onNotice,
  onError,
  invalidateStickers,
}: {
  registerBack: (handler: (() => boolean) | null) => void;
  categories: Category[];
  countOf: (id: number) => number;
  onDone: (tabKey: string | null) => void;
  onNotice: (text: string) => void;
  onError: (error: unknown) => void;
  invalidateStickers: () => void;
}) {
  const [newName, setNewName] = useState("");
  const [newNameError, setNewNameError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draftName, setDraftName] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // One back step inside here first: cancel the rename / delete confirm
  // before the panel's back button returns to the thumbnail grid.
  useEffect(() => {
    registerBack(() => {
      if (editingId !== null) {
        setEditingId(null);
        return true;
      }
      if (confirmDeleteId !== null) {
        setConfirmDeleteId(null);
        return true;
      }
      return false;
    });
    return () => registerBack(null);
  }, [registerBack, editingId, confirmDeleteId]);

  const create = useMutation({
    mutationFn: (name: string) => api.createStickerCategory({ name }),
    onSuccess: (result) => {
      setNewName("");
      setNewNameError("");
      onNotice(dict.sticker.categoryAdded(result.name));
      onDone(`cat-${result.id}`);
    },
    onError,
    onSettled: invalidateStickers,
  });
  const rename = useMutation({
    mutationFn: (args: { id: number; name: string }) => api.renameStickerCategory(args),
    onSuccess: (_result, args) => {
      setEditingId(null);
      onNotice(dict.sticker.categoryRenamed(args.name));
    },
    onError,
    onSettled: invalidateStickers,
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteStickerCategory({ id }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      onNotice(dict.sticker.categoryDeleted);
    },
    onError,
    onSettled: invalidateStickers,
  });

  const submitNew = () => {
    if (!newName.trim()) {
      setNewNameError(dict.sticker.writeCategoryName);
      return;
    }
    if (!create.isPending) create.mutate(newName.trim());
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        <p className="px-1 pb-2 text-xs font-bold text-[var(--dim)]">
          {dict.sticker.fixedTabsHint}
        </p>
        <ul className="flex flex-col gap-1.5">
          {categories.map((category) => (
            <li
              key={category.id}
              className="rounded-xl bg-[var(--surface-alt)]/60 px-3 py-2 ring-1 ring-[var(--border)]/50"
            >
              {editingId === category.id ? (
                <form
                  className="flex items-center gap-1.5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (draftName.trim() && !rename.isPending) {
                      rename.mutate({ id: category.id, name: draftName.trim() });
                    }
                  }}
                >
                  <label htmlFor={`rename-category-${category.id}`} className="sr-only">
                    {dict.sticker.categoryName}
                  </label>
                  <input
                    {...FIELDS.renameStickerCategory.name}
                    id={`rename-category-${category.id}`}
                    value={draftName}
                    onChange={(event) => setDraftName(event.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-base text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!draftName.trim() || rename.isPending}
                    className="shrink-0 rounded-full bg-[var(--accent)] px-3 py-1.5 text-xs font-black text-[var(--on-accent)] disabled:opacity-50"
                  >
                    {dict.common.save}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="shrink-0 rounded-full bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]"
                  >
                    {dict.common.cancel}
                  </button>
                </form>
              ) : confirmDeleteId === category.id ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="min-w-0 flex-1 text-sm font-bold text-[var(--text)]">
                    {dict.sticker.deleteCategoryConfirmInline(category.name)}
                  </p>
                  <button
                    type="button"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(category.id)}
                    className="shrink-0 rounded-full bg-[var(--danger)] px-3 py-1.5 text-xs font-black text-[var(--on-danger)] disabled:opacity-50"
                  >
                    {dict.common.delete}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="shrink-0 rounded-full bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]"
                  >
                    {dict.common.cancel}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="min-w-0 flex-1 truncate text-sm font-black text-[var(--text)]">
                    {category.name}
                    <span className="ml-2 text-xs font-bold text-[var(--dim)]">
                      {dict.sticker.count(countOf(category.id))}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label={dict.sticker.renameCategory(category.name)}
                    onClick={() => {
                      setEditingId(category.id);
                      setDraftName(category.name);
                      setConfirmDeleteId(null);
                    }}
                    className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]"
                  >
                    <Pencil size={12} aria-hidden />
                    {dict.common.rename}
                  </button>
                  <button
                    type="button"
                    aria-label={dict.sticker.deleteCategory(category.name)}
                    onClick={() => {
                      setConfirmDeleteId(category.id);
                      setEditingId(null);
                    }}
                    className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--danger)] ring-1 ring-[var(--border)]"
                  >
                    <Trash2 size={12} aria-hidden />
                    {dict.common.deleteAction}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {categories.length === 0 && (
          <p className="px-1 py-4 text-center text-sm font-bold text-[var(--dim)]">
            {dict.sticker.noCategories}
          </p>
        )}
      </div>
      <form
        className="mt-2 flex items-center gap-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          submitNew();
        }}
      >
        <label htmlFor="new-category-name" className="sr-only">
          {dict.sticker.newCategoryName}
        </label>
        <input
          {...FIELDS.createStickerCategory.name}
          id="new-category-name"
          value={newName}
          onChange={(event) => {
            setNewName(event.target.value);
            if (event.target.value.trim()) setNewNameError("");
          }}
          placeholder={dict.sticker.newCategoryName}
          className="min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-base text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--accent)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={create.isPending}
          className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-black text-[var(--on-accent)] disabled:opacity-50"
        >
          <Plus size={15} aria-hidden />
          {dict.sticker.add}
        </button>
      </form>
      {newNameError && (
        <p role="alert" className="mt-1 px-1 text-sm font-bold text-[var(--danger)]">
          {newNameError}
        </p>
      )}
    </div>
  );
}

// Change which tags one sticker carries: tap chips to toggle several at
// once, save, or let the auto-tagger re-read the image.
function TagEditor({
  registerBack,
  sticker,
  categories,
  onBack,
  onHidden,
  onNotice,
  onError,
  invalidateStickers,
}: {
  registerBack: (handler: (() => boolean) | null) => void;
  sticker: StickerItem;
  categories: Category[];
  onBack: () => void;
  onHidden: () => void;
  onNotice: (text: string) => void;
  onError: (error: unknown) => void;
  invalidateStickers: () => void;
}) {
  const [selectedIds, setSelectedIds] = useState<number[]>(sticker.categoryIds);
  const [confirmHide, setConfirmHide] = useState(false);
  const [autoTagging, setAutoTagging] = useState(false);

  // One back step inside here first: cancel the hide confirm before
  // the panel's back button returns to the preview.
  useEffect(() => {
    registerBack(() => {
      if (confirmHide) {
        setConfirmHide(false);
        return true;
      }
      return false;
    });
    return () => registerBack(null);
  }, [registerBack, confirmHide]);

  const save = useMutation({
    mutationFn: () =>
      api.setStickerCategories({ stickerId: sticker.id, categoryIds: selectedIds }),
    onSuccess: () => {
      onNotice(
        selectedIds.length > 0
          ? dict.sticker.tagsSaved(
              selectedIds
                .map((id) => categories.find((c) => c.id === id)?.name ?? "")
                .filter(Boolean)
                .join(dict.common.listSeparator),
            )
          : dict.sticker.tagsRemoved,
      );
      onBack();
    },
    onError,
    onSettled: invalidateStickers,
  });
  const hide = useMutation({
    mutationFn: () => api.hideSticker({ stickerId: sticker.id }),
    onSuccess: () => {
      onNotice(dict.sticker.removedFromList);
      onHidden();
    },
    onError,
    onSettled: invalidateStickers,
  });

  const runAutoTag = async () => {
    if (autoTagging) return;
    setAutoTagging(true);
    try {
      const imageBase64 = await tagThumbFromUrl(sticker.url);
      const result = await api.autoTagSticker({ stickerId: sticker.id, imageBase64 });
      if (result.categoryNames.length > 0) {
        setSelectedIds(
          categories.filter((c) => result.categoryNames.includes(c.name)).map((c) => c.id),
        );
        onNotice(
          dict.sticker.autoTagged(result.categoryNames.join(dict.common.listSeparator)),
        );
      } else {
        onNotice(dict.sticker.autoTagNoMatch);
      }
      invalidateStickers();
    } catch (error) {
      onError(error);
    } finally {
      setAutoTagging(false);
    }
  };

  const toggle = (id: number) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3">
        <img
          src={sticker.url}
          alt={dict.sticker.editTagsAlt}
          draggable={false}
          className="h-20 w-20 shrink-0 rounded-xl bg-[var(--surface-alt)]/60 object-contain p-1"
        />
        <div className="min-w-0">
          <p className="text-sm font-black text-[var(--text)]">{dict.sticker.chooseTags}</p>
          <p className="mt-0.5 text-xs font-bold text-[var(--dim)]">
            {dict.sticker.chooseTagsHint}
          </p>
          <button
            type="button"
            disabled={autoTagging}
            onClick={() => void runAutoTag()}
            className="mt-2 flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-3 py-1.5 text-xs font-black text-[var(--text)] ring-1 ring-[var(--border)] disabled:opacity-50"
          >
            <Sparkles size={13} aria-hidden />
            {autoTagging ? dict.sticker.autoTagging : dict.sticker.autoTag}
          </button>
        </div>
      </div>
      <div className="mt-3 flex min-h-0 flex-1 flex-wrap content-start gap-1.5 overflow-y-auto">
        {categories.map((category) => {
          const active = selectedIds.includes(category.id);
          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={active}
              aria-label={dict.sticker.tagToggle(category.name, active)}
              onClick={() => toggle(category.id)}
              className={`flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-black ${
                active
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "bg-[var(--surface-alt)] text-[var(--text)] ring-1 ring-[var(--border)]"
              }`}
            >
              {active && <Check size={14} aria-hidden />}
              {category.name}
            </button>
          );
        })}
        {categories.length === 0 && (
          <p className="text-sm font-bold text-[var(--dim)]">
            {dict.sticker.noCategoriesHint}
          </p>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {confirmHide ? (
          <>
            <p className="min-w-0 flex-1 text-xs font-bold text-[var(--dim)]">
              {dict.sticker.removeConfirm}
            </p>
            <button
              type="button"
              disabled={hide.isPending}
              onClick={() => hide.mutate()}
              className="rounded-full bg-[var(--danger)] px-3 py-2 text-xs font-black text-[var(--on-danger)] disabled:opacity-50"
            >
              {dict.common.delete}
            </button>
            <button
              type="button"
              onClick={() => setConfirmHide(false)}
              className="rounded-full bg-[var(--surface-alt)] px-3 py-2 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]"
            >
              {dict.common.cancel}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmHide(true)}
            className="flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold text-[var(--danger)] ring-1 ring-[var(--border)]"
          >
            <Trash2 size={13} aria-hidden />
            {dict.sticker.removeFromList}
          </button>
        )}
        <span className="min-w-2 flex-1" />
        <button
          type="button"
          onClick={onBack}
          className="rounded-full bg-[var(--surface-alt)] px-4 py-2 text-sm font-bold text-[var(--text)] ring-1 ring-[var(--border)]"
        >
          {dict.sticker.backAction}
        </button>
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => save.mutate()}
          className="rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-black text-[var(--on-accent)] shadow disabled:opacity-50"
        >
          {save.isPending ? dict.common.saving : dict.sticker.saveTags}
        </button>
      </div>
    </div>
  );
}
