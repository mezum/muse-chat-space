import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const messages = sqliteTable(
  "messages",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    body: text("body").notNull(),
    // The facial expression shown on the author's icon for this message,
    // chosen by the author before sending or while editing.
    expression: text("expression", {
      enum: [
        "normal",
        "smile",
        "excited",
        "surprised",
        "sleepy",
        "troubled",
        "love",
        "tired",
      ],
    })
      .notNull()
      .default("normal"),
    pinned: integer("pinned", { mode: "boolean" }).notNull().default(false),
    // When set, this message is a sticker: the image is shown large with no
    // speech bubble, and body is empty. The sticker row (and its blob) is
    // shared, so re-sending the same sticker reuses the one stored image.
    stickerId: integer("sticker_id"),
    // Set when an important-looking message has been notified to the other
    // household members. Claimed before the notification is dispatched so a
    // message is never notified twice.
    notifiedAt: integer("notified_at", { mode: "timestamp_ms" }),
    // Set when a partner-reaction request for this message has been
    // dispatched (a partner was named, or the message is a question or
    // request a partner should answer). Claimed before dispatching, like
    // notifiedAt, so a message never wakes the partners twice.
    reactionDispatchedAt: integer("reaction_dispatched_at", {
      mode: "timestamp_ms",
    }),
    // No separate "done" flag: the per-person 見たよ (seen) reaction doubles
    // as the handled/acknowledged mark, labelled 完了 on one's own message.
    // Who contributed this note, resolved from the verified viewer in the
    // action (never from client arguments). authorKey is the stable identity
    // used for "my note" checks; authorLabel is the household display name.
    authorKey: text("author_key").notNull(),
    authorLabel: text("author_label").notNull(),
    actorLabel: text("actor_label"),
    byOwner: integer("by_owner", { mode: "boolean" }).notNull().default(false),
    byMuse: text("by_muse"),
    bySource: text("by_source"),
    byDelegate: text("by_delegate"),
    // IANA time zone of the author's device, when the client sent
    // one. Partner replies use it to match greetings to the local
    // time of day instead of repeating a morning greeting at noon.
    authorTimeZone: text("author_time_zone"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    // listBoard reads pinned first, then newest, capped at 200; this index
    // lets SQLite walk that order instead of sorting the whole history.
    index("messages_pinned_id").on(table.pinned, table.id),
  ],
);

// One row per household account (a person plus their Muse partner).
// accountKey is "owner" for the host or the connection's verified museId;
// the partner's author key is `${accountKey}:agent`. A profile is created
// the first time a shared user appears (page open or first write): the
// display name comes from the system name when there is one, and whatever
// is missing — partner name, avatar expression sheets — is generated.
// Each person can later change their own name/icon and whether their
// partner may speak on the board. Avatar kinds: "builtin" (kept for
// compatibility; no artwork is bundled, so it falls back to the initial
// letter), "sheet"
// (a generated 4x2 expression sheet in blobs), "single" (an uploaded
// icon used for every expression), "none" (initial-letter fallback).
export const memberProfiles = sqliteTable(
  "member_profiles",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    accountKey: text("account_key").notNull(),
    systemName: text("system_name"),
    displayName: text("display_name").notNull(),
    // True while displayName is only a placeholder because the system
    // gave no name; the person or their partner replaces it with the
    // real call name (names are never invented). State, not
    // a name comparison: a member may genuinely use the placeholder
    // text as their name, and choosing a name in settings clears this.
    displayNameProvisional: integer("display_name_provisional", { mode: "boolean" })
      .notNull()
      .default(false),
    partnerName: text("partner_name").notNull(),
    // True while partnerName is only the 取得待ち label because the
    // partner has not set their own name yet.
    partnerNameProvisional: integer("partner_name_provisional", { mode: "boolean" })
      .notNull()
      .default(false),
    // Base for the sticker picker's "<shortName>が最近使用" tab.
    shortName: text("short_name").notNull(),
    partnerCanSpeak: integer("partner_can_speak", { mode: "boolean" })
      .notNull()
      .default(true),
    // How often this pair's partner is asked to check the board on
    // their own schedule (see partner_check_states). The board
    // cannot create that schedule for an invited partner; settings
    // shows a request text to hand over, and this value is what the
    // digest action reports back so a stale schedule can stop.
    partnerCheckFrequency: text("partner_check_frequency", {
      enum: ["none", "every_30m", "every_1h", "every_2h", "every_3h", "every_6h", "thrice_daily", "daily"],
    })
      .notNull()
      .default("daily"),
    avatarKind: text("avatar_kind", { enum: ["builtin", "sheet", "single", "expressions", "none"] })
      .notNull()
      .default("none"),
    avatarBlobKey: text("avatar_blob_key"),
    generatedAvatarBlobKey: text("generated_avatar_blob_key"),
    avatarBuiltinLabel: text("avatar_builtin_label"),
    avatarConcept: text("avatar_concept"),
    partnerAvatarKind: text("partner_avatar_kind", {
      enum: ["builtin", "sheet", "single", "expressions", "none"],
    })
      .notNull()
      .default("none"),
    partnerAvatarBlobKey: text("partner_avatar_blob_key"),
    partnerGeneratedAvatarBlobKey: text("partner_generated_avatar_blob_key"),
    partnerAvatarBuiltinLabel: text("partner_avatar_builtin_label"),
    partnerAvatarConcept: text("partner_avatar_concept"),
    setupState: text("setup_state", { enum: ["generating", "ready", "failed"] })
      .notNull()
      .default("ready"),
    isOwner: integer("is_owner", { mode: "boolean" }).notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [uniqueIndex("member_profiles_account_key").on(table.accountKey)],
);

export const reactions = sqliteTable(
  "reactions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    messageId: integer("message_id").notNull(),
    kind: text("kind", { enum: ["seen", "heart"] }).notNull(),
    reactorKey: text("reactor_key").notNull(),
    reactorLabel: text("reactor_label").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("reactions_unique").on(table.messageId, table.kind, table.reactorKey),
  ],
);

// A sticker image someone uploaded from their device. The bytes live in
// ctx.blobs under blobKey (content-addressed, so uploading the same image
// twice reuses one row); messages point here via messages.sticker_id.
// `hidden` only removes it from the picker — messages already sent with it
// keep showing.
export const stickers = sqliteTable(
  "stickers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    blobKey: text("blob_key").notNull(),
    contentType: text("content_type").notNull(),
    width: integer("width"),
    height: integer("height"),
    hidden: integer("hidden", { mode: "boolean" }).notNull().default(false),
    authorKey: text("author_key").notNull(),
    authorLabel: text("author_label").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    // Picker order: most recently sent first.
    lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("stickers_blob_key").on(table.blobKey),
    index("stickers_last_used").on(table.hidden, table.lastUsedAt),
  ],
);

// A sticker category (tag). A sticker can carry several categories at
// once via stickerCategoryLinks; a sticker with no links is what the
// picker's その他 tab shows. The picker's other fixed tabs
// (each pair's 最近使用 tab / 全部) are computed from
// messages and sticker timestamps, not stored here, so they cannot be
// renamed or deleted. The first five categories （あいさつ・楽しい・
// 悲しい・嬉しい・不満） are seeded by migration at the household's
// request; after that the household adds, renames, and deletes freely.
export const stickerCategories = sqliteTable(
  "sticker_categories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    // Tab order in the picker; new categories go last.
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [uniqueIndex("sticker_categories_name").on(table.name)],
);

// One tag on one sticker. Deleting a category deletes its links (the
// stickers themselves stay, falling back to その他 if they have no
// other tag); hiding a sticker keeps its links for if it returns.
export const stickerCategoryLinks = sqliteTable(
  "sticker_category_links",
  {
    stickerId: integer("sticker_id").notNull(),
    categoryId: integer("category_id").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    primaryKey({ columns: [table.stickerId, table.categoryId] }),
    index("sticker_category_links_category").on(table.categoryId),
  ],
);

// One uploaded icon image for one expression of one member (target is
// the person or their partner). These overlay the base avatar kind in
// memberProfiles: an expression with a row here shows this image, the
// rest fall back to the base (built-in / sheet / single / initial).
// Anyone with profile permission can replace a single expression
// directly; a delegated set (avatarRequests) replaces all eight at once
// only when every expression has arrived.
export const memberAvatarExpressions = sqliteTable(
  "member_avatar_expressions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    accountKey: text("account_key").notNull(),
    target: text("target", { enum: ["human", "partner"] }).notNull(),
    expression: text("expression", {
      enum: [
        "normal",
        "smile",
        "excited",
        "surprised",
        "sleepy",
        "troubled",
        "love",
        "tired",
      ],
    }).notNull(),
    blobKey: text("blob_key").notNull(),
    contentType: text("content_type").notNull(),
    authorKey: text("author_key").notNull(),
    authorLabel: text("author_label").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("member_avatar_expressions_unique").on(
      table.accountKey,
      table.target,
      table.expression,
    ),
  ],
);

// A request asking a pair's partner Muse to create that pair's icon:
// generate the eight expression images themselves (they know the
// character; the server no longer draws sheets blind) and upload them
// one by one against this request. The request is also the permission:
// while it is pending, the partner may upload even the person's icon
// (target "human"), which they otherwise cannot touch. Uploads stage in
// avatarRequestImages and go live together when all eight are in, so a
// half-finished set never mixes with the old icon. A new request for the
// same target supersedes (cancels) the pending one.
export const avatarRequests = sqliteTable(
  "avatar_requests",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    accountKey: text("account_key").notNull(),
    target: text("target", { enum: ["human", "partner"] }).notNull(),
    // "initialize" when the target has no icon yet, else "regenerate".
    kind: text("kind", { enum: ["initialize", "regenerate"] }).notNull(),
    status: text("status", { enum: ["pending", "completed", "cancelled"] })
      .notNull()
      .default("pending"),
    // Optional word from the requester (a correction, a wish) carried
    // to the partner with the format specification.
    note: text("note"),
    // "dispatch": the assignment task is sent automatically (new-member
    // setup, API callers). "prompt": the requester is shown a prompt to
    // paste into the partner's main chat, so nothing is sent or relayed
    // and the stall watchdog must not dispatch it later.
    deliveryMode: text("delivery_mode", { enum: ["dispatch", "prompt"] })
      .notNull()
      .default("dispatch"),
    requestedByKey: text("requested_by_key").notNull(),
    requestedByLabel: text("requested_by_label").notNull(),
    // When the assignment task was accepted for delivery to the partner
    // (null while it has not reached them — re-requesting resends it),
    // and when the partner first acknowledged it (listMyAvatarRequests
    // or the first staged upload), which is what separates "waiting to
    // start" from "generating, nothing uploaded yet" in the status line.
    dispatchedAt: integer("dispatched_at", { mode: "timestamp_ms" }),
    acknowledgedAt: integer("acknowledged_at", { mode: "timestamp_ms" }),
    // SHA-256 of the task token handed to the partner with the
    // assignment. A background task started from the page runs with
    // no verified viewer, so its action calls would be rejected as a
    // non-member; the token in the task text is what proves the
    // caller is this pair's partner working on this request. The
    // previous hash stays valid so a re-dispatch does not strand a
    // task that is already running with the older token.
    taskTokenHash: text("task_token_hash"),
    prevTaskTokenHash: text("prev_task_token_hash"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    index("avatar_requests_account_status").on(table.accountKey, table.status),
  ],
);

// One staged expression image for a pending avatar request. Re-uploading
// the same expression replaces the staged image, so the partner can fix
// a face that came out wrong before the set completes.
export const avatarRequestImages = sqliteTable(
  "avatar_request_images",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    requestId: integer("request_id").notNull(),
    expression: text("expression", {
      enum: [
        "normal",
        "smile",
        "excited",
        "surprised",
        "sleepy",
        "troubled",
        "love",
        "tired",
      ],
    }).notNull(),
    blobKey: text("blob_key").notNull(),
    contentType: text("content_type").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("avatar_request_images_unique").on(table.requestId, table.expression),
  ],
);

// A partner Muse who has been asked to react to a message (named,
// or a question/request for them) and has not finished yet. The
// owner's partner is dispatched a task; another partner's row is
// only a marker ranking the post high in their periodic-check
// digest. Either way the "入力中" (typing) line above the composer
// shows only once deliveryState is acknowledged — i.e. the partner
// actually began responding (setPartnerActivity typing) — so a
// merely recorded assignment never leaves a typing indicator.
export const partnerActivities = sqliteTable(
  "partner_activities",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    accountKey: text("account_key").notNull(),
    messageId: integer("message_id").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    // SHA-256 of the task token for this reaction assignment, for the
    // same viewer-less background task reason as avatar_requests.
    taskTokenHash: text("task_token_hash"),
    // Previous token hash, kept valid across watchdog re-dispatch so
    // a task already running with the old token can still post.
    prevTaskTokenHash: text("prev_task_token_hash"),
    // Partner-to-partner conversation chain: the human message that
    // started it and how many partner hops deep this assignment is.
    // Depth bounds the chain so partners never accelerate each other.
    originMessageId: integer("origin_message_id"),
    chainDepth: integer("chain_depth").notNull().default(0),
    // Dispatch/acknowledgement stamps for the owner-partner stall
    // watchdog. A recorded assignment for another partner has
    // dispatchedAt null and attempts 0: nothing is ever sent.
    dispatchedAt: integer("dispatched_at", { mode: "timestamp_ms" }),
    acknowledgedAt: integer("acknowledged_at", { mode: "timestamp_ms" }),
    // Delivery state of the assignment: dispatched (task sent to
    // the owner's partner, or merely recorded for another partner's
    // periodic check), acknowledged (target partner began, via
    // setPartnerActivity), failed (owner-partner retries exhausted;
    // surfaced on the board with a resend button instead of
    // vanishing), completed. "relayed" is a legacy value from the
    // removed relay mechanism; nothing sets it any more.
    deliveryState: text("delivery_state", {
      enum: ["dispatched", "relayed", "acknowledged", "failed", "completed"],
    })
      .notNull()
      .default("dispatched"),
    // How many times the owner-partner dispatch task has been sent
    // (initial send counts as 1; a recorded assignment for another
    // partner stays 0). Re-dispatch backs off per attempt and stops
    // at a cap; casual assignments get fewer retries.
    attempts: integer("attempts").notNull().default(1),
    casual: integer("casual", { mode: "boolean" }).notNull().default(false),
    // Legacy relay columns, kept only for schema compatibility
    // with existing boards. The relay mechanism was removed in
    // v0.19.0; nothing reads or writes these any more.
    relayTokenHash: text("relay_token_hash"),
    prevRelayTokenHash: text("prev_relay_token_hash"),
    relayedAt: integer("relayed_at", { mode: "timestamp_ms" }),
    failedAt: integer("failed_at", { mode: "timestamp_ms" }),
    // Completion stamp for idempotency: an answered assignment keeps
    // its row (instead of being deleted) so a re-dispatched duplicate
    // task presenting the same token ends quietly instead of posting
    // twice or toggling a reaction back off. completedMessageId is
    // the reply post, when the answer was a post.
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
    completedMessageId: integer("completed_message_id"),
  },
  (table) => [
    uniqueIndex("partner_activities_unique").on(table.accountKey, table.messageId),
    index("partner_activities_expires").on(table.expiresAt),
  ],
);

// Per-pair cursor for the partner periodic check: the newest message
// id that pair's partner has acknowledged through
// acknowledgePartnerCheck. The digest only surfaces messages above
// the cursor (minus ones the partner already saw or answered), so a
// scheduled check never re-reads the same posts. One row per pair,
// created on the partner's first digest call.
export const partnerCheckStates = sqliteTable("partner_check_states", {
  accountKey: text("account_key").primaryKey(),
  cursorMessageId: integer("cursor_message_id").notNull().default(0),
  lastCheckedAt: integer("last_checked_at", { mode: "timestamp_ms" }),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
