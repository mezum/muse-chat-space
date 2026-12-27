// 伝言ボード: a shared chat-like board for a household — each person and
// their Muse partner leave messages for each other, each with a chosen
// icon expression. When a new shared user appears, a member profile is
// created for them — display name from the system name when there is
// one, partner name generated for whatever is missing, and the icons
// delegated to that pair's partner Muse: they generate the eight
// expression images themselves and upload them one by one against a
// request (avatar_requests), because they know the character and a
// server-drawn sheet came out as someone else. Until an icon set
// arrives, members show as initial letters. Each person can later
// change their own name/icon — including single expressions, uploaded
// directly — and whether their partner may speak.
//
// Authorship comes from the verified ctx.viewer, never from client
// arguments — with one exception: a background task started from the
// page runs with no viewer at all, so a partner working an assignment
// (icon generation, a board reaction) proves itself with the
// per-assignment task token carried in the task text. Only the
// token's SHA-256 is stored, and a token only ever acts as that
// pair's partner, for that assignment's actions.

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, asc, desc, eq, gt, gte, inArray, isNull, lt, lte, ne, or } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import * as schema from "./schema";
import {
  MESSAGE_CODES,
  encodeMessage,
  messageError,
  serverMessage,
} from "./message-codes";
import {
  EXPRESSION_KEYS,
  actionDescriptions,
  avatarFormatSpec,
  avatarRequestPrompt,
  avatarRequestTask,
  boardUpdateTask,
  messageDispatchTask,
  messageTriagePrompt,
  partnerReplyGuidance,
  newMemberProfilePrompt,
  stickerAutoTagPrompt,
  type PartnerReactionPair,
  type PartnerReplyContext,
} from "./prompts";
import { serverDict } from "./dict";
import {
  classifyPartnerCheckMessage,
  selectPartnerCheckDigest,
  type PartnerCheckFrequency,
  type PartnerCheckPriority,
} from "./partner-check";

const expressionSchema = z.enum([
  "normal",
  "smile",
  "excited",
  "surprised",
  "sleepy",
  "troubled",
  "love",
  "tired",
]);

type Expression = z.infer<typeof expressionSchema>;
type AvatarTarget = "human" | "partner";
type AvatarRequestRow = typeof schema.avatarRequests.$inferSelect;

type ProfileRow = typeof schema.memberProfiles.$inferSelect;
type AvatarKind = ProfileRow["avatarKind"];

// The profile shape used everywhere, whether or not the row exists yet
// (a view-only or not-yet-set-up member gets a provisional profile built
// from system values, without writing to the database).
interface ProfileData {
  accountKey: string;
  systemName: string | null;
  displayName: string;
  // True while displayName is only a placeholder because the system
  // gave no name. Tracked as state, never inferred from the name
  // string: a member may genuinely be called the placeholder text.
  displayNameProvisional: boolean;
  partnerName: string;
  partnerNameProvisional: boolean;
  shortName: string;
  partnerCanSpeak: boolean;
  partnerCheckFrequency: PartnerCheckFrequency;
  avatarKind: AvatarKind;
  avatarBlobKey: string | null;
  generatedAvatarBlobKey: string | null;
  avatarBuiltinLabel: string | null;
  avatarConcept: string | null;
  partnerAvatarKind: AvatarKind;
  partnerAvatarBlobKey: string | null;
  partnerGeneratedAvatarBlobKey: string | null;
  partnerAvatarBuiltinLabel: string | null;
  partnerAvatarConcept: string | null;
  setupState: ProfileRow["setupState"];
  isOwner: boolean;
  sortOrder: number;
  exists: boolean;
}

function rowToProfile(row: ProfileRow): ProfileData {
  return { ...row, exists: true };
}

// Settings no longer offers a "none" frequency while partner
// replies are on: OFF is the one stop state, and its prompt is the
// cancellation text. A legacy row saved as replies-on + "none"
// therefore reads as the daily default everywhere (profile,
// digest, and the next profile write) instead of showing a
// dropdown value that no longer exists.
function effectivePartnerCheckFrequency(
  partnerCanSpeak: boolean,
  frequency: PartnerCheckFrequency,
): PartnerCheckFrequency {
  return partnerCanSpeak && frequency === "none" ? "daily" : frequency;
}

// Who is calling, from the verified viewer only. accountKey identifies
// the pair (person + partner): "owner" for the host, the connection's
// museId for a shared user. isAgent means the partner Muse is the one
// speaking; onBehalfOf means the owner's Muse is acting for that person
// (credited to the person, never to their partner).
interface Caller {
  accountKey: string | null;
  isAgent: boolean;
  isOwner: boolean;
  canRead: boolean;
  canWrite: boolean;
  systemName: string | null;
  source: string | null;
  delegate: string | null;
  onBehalfOf: boolean;
  // The person or their partner themselves (page or their own Muse),
  // as opposed to the owner's Muse acting for them or a schedule.
  direct: boolean;
}

function caller(ctx: Ctx): Caller {
  const viewer = ctx.viewer;
  const nobody: Caller = {
    accountKey: null,
    isAgent: false,
    isOwner: false,
    canRead: false,
    canWrite: false,
    systemName: null,
    source: viewer?.source ?? null,
    delegate: null,
    onBehalfOf: false,
    direct: false,
  };
  if (!viewer) return nobody;
  if (viewer.source === "peer") {
    return {
      accountKey: viewer.museId,
      isAgent: viewer.delegate === "agent",
      isOwner: false,
      canRead: true,
      canWrite: viewer.role !== "view",
      systemName: viewer.name ?? null,
      source: viewer.source,
      delegate: viewer.delegate ?? null,
      onBehalfOf: false,
      direct: true,
    };
  }
  if (viewer.source === "local" && viewer.onBehalfOf) {
    return {
      accountKey: viewer.onBehalfOf.museId,
      isAgent: false,
      isOwner: false,
      canRead: true,
      canWrite: viewer.onBehalfOf.role !== "view",
      systemName: viewer.onBehalfOf.name ?? null,
      source: viewer.source,
      delegate: viewer.delegate ?? null,
      onBehalfOf: true,
      direct: false,
    };
  }
  if (viewer.isOwner) {
    return {
      accountKey: "owner",
      isAgent: viewer.source === "local" && viewer.delegate === "agent",
      isOwner: true,
      canRead: true,
      canWrite: true,
      systemName: null,
      source: viewer.source,
      delegate: viewer.source === "cloudflare" ? null : (viewer.delegate ?? null),
      onBehalfOf: false,
      direct: viewer.source === "cloudflare" || viewer.delegate !== "schedule",
    };
  }
  // Share-link guests and verified viewers who are neither the owner nor
  // a shared connection are not household members.
  return nobody;
}

interface Identity extends Caller {
  key: string;
  label: string;
  actorLabel: string | null;
  byOwner: boolean;
  byMuse: string | null;
  profile: ProfileData | null;
  canManageProfile: boolean;
  needsSetup: boolean;
  // Set when identity came from an assignment task token rather than
  // a verified viewer; limits which actions the caller may use.
  taskScope: "avatar" | "reaction" | null;
  // The reaction assignment this identity came from, when token-based:
  // which message it answers, the chain origin, and its depth.
  reactionActivity: {
    messageId: number;
    originMessageId: number | null;
    chainDepth: number;
    // Set when this assignment was already answered: a duplicate
    // task must end quietly instead of posting/reacting again.
    completedMessageId: number | null;
    completed: boolean;
  } | null;
}

const GENERIC_KEYS = new Set(["guest", "local-other", "share-guest"]);

function cleanName(name: string | null | undefined): string | null {
  const cleaned = (name ?? "").replace(/\s+/g, " ").trim().slice(0, 20);
  return cleaned.length > 0 ? cleaned : null;
}

function shortFromDisplay(displayName: string): string {
  const short = displayName.replace(serverDict.honorificSuffixPattern, "").trim();
  return (short.length > 0 ? short : displayName).slice(0, 10);
}

function provisionalProfile(me: Caller): ProfileData | null {
  if (!me.accountKey) return null;
  const systemName = cleanName(me.systemName);
  const displayName = systemName ?? serverDict.defaultDisplayName;
  return {
    accountKey: me.accountKey,
    systemName,
    displayName,
    displayNameProvisional: systemName === null,
    partnerName: serverDict.partnerNamePending,
    partnerNameProvisional: true,
    shortName: shortFromDisplay(displayName),
    partnerCanSpeak: true,
    partnerCheckFrequency: "daily",
    avatarKind: "none",
    avatarBlobKey: null,
    generatedAvatarBlobKey: null,
    avatarBuiltinLabel: null,
    avatarConcept: null,
    partnerAvatarKind: "none",
    partnerAvatarBlobKey: null,
    partnerGeneratedAvatarBlobKey: null,
    partnerAvatarBuiltinLabel: null,
    partnerAvatarConcept: null,
    setupState: "generating",
    isOwner: me.isOwner,
    sortOrder: 100,
    exists: false,
  };
}

async function loadProfiles(ctx: Ctx): Promise<ProfileData[]> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.memberProfiles)
    .orderBy(asc(schema.memberProfiles.sortOrder), asc(schema.memberProfiles.id));
  return rows.map(rowToProfile);
}

async function loadProfile(ctx: Ctx, accountKey: string): Promise<ProfileData | null> {
  const db = ctx.db<typeof schema>();
  const [row] = await db
    .select()
    .from(schema.memberProfiles)
    .where(eq(schema.memberProfiles.accountKey, accountKey));
  return row ? rowToProfile(row) : null;
}

function uniqueName(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base;
  for (let n = 2; n < 100; n++) {
    const candidate = serverDict.uniqueNameCandidate(base, n).slice(0, 20);
    if (!taken.has(candidate)) return candidate;
  }
  return base;
}

function uniqueShortName(base: string, profiles: ProfileData[], selfAccountKey: string): string {
  const taken = new Set(
    profiles.filter((p) => p.accountKey !== selfAccountKey).map((p) => p.shortName),
  );
  if (!taken.has(base)) return base;
  for (let n = 2; n < 100; n++) {
    const candidate = `${base}${n}`.slice(0, 10);
    if (!taken.has(candidate)) return candidate;
  }
  return base;
}

// Create the profile for a newly appeared shared user: system values
// first (display name), generation for the partner name and character
// concepts, and the icons delegated to the pair's partner Muse as
// initialize requests (they generate and upload the eight expressions
// themselves). The row is inserted before any generation so concurrent
// first visits cannot set up twice; until the partner uploads, the
// icons fall back to initials.
async function ensureProfile(
  ctx: Ctx,
  me: Caller,
): Promise<{ profile: ProfileData; created: boolean }> {
  if (!me.accountKey) throw messageError("error.member_required");
  const existing = await loadProfile(ctx, me.accountKey);
  if (existing) return { profile: existing, created: false };

  const db = ctx.db<typeof schema>();
  const profiles = await loadProfiles(ctx);
  const taken = new Set(profiles.flatMap((p) => [p.displayName, p.partnerName]));

  let initial: ProfileData | null = null;
  if (!initial) {
    const systemName = cleanName(me.systemName);
    const displayName = uniqueName(systemName ?? serverDict.defaultDisplayName, taken);
    initial = {
      accountKey: me.accountKey,
      systemName,
      displayName,
      displayNameProvisional: systemName === null,
      partnerName: serverDict.partnerNamePending,
      partnerNameProvisional: true,
      shortName: uniqueShortName(shortFromDisplay(displayName), profiles, me.accountKey),
      partnerCanSpeak: true,
    partnerCheckFrequency: "daily",
      avatarKind: "none",
      avatarBlobKey: null,
      generatedAvatarBlobKey: null,
      avatarBuiltinLabel: null,
      avatarConcept: null,
      partnerAvatarKind: "none",
      partnerAvatarBlobKey: null,
      partnerGeneratedAvatarBlobKey: null,
      partnerAvatarBuiltinLabel: null,
      partnerAvatarConcept: null,
      setupState: "generating",
      isOwner: me.isOwner,
      sortOrder: profiles.reduce((max, p) => Math.max(max, p.sortOrder), 1) + 1,
      exists: false,
    };
  }

  const { exists: _exists, ...values } = initial;
  const inserted = await db
    .insert(schema.memberProfiles)
    .values(values)
    .onConflictDoNothing()
    .returning();
  if (inserted.length === 0) {
    const raced = await loadProfile(ctx, me.accountKey);
    if (raced) return { profile: raced, created: false };
    throw messageError("error.profile_prepare_failed");
  }
  ctx.invalidateQueries();
  // Generate the character concepts the avatar sheets are drawn
  // from. One small inference call; any failure keeps the concepts
  // empty. Names are not generated: a provisional display name stays
  // provisional until the person or their partner sets the real call
  // name (the icon assignment asks the partner to check both names),
  // and the partner name stays the fallback until the partner sets
  // their own. Inventing either produced settled-looking wrong names.
  let profile: ProfileData = { ...initial, exists: true };
  try {
    const verdict = await ctx.inference.complete(
      newMemberProfilePrompt({
        displayName: profile.displayName,
        displayNameProvisional: profile.displayNameProvisional,
      }),
      {
        schema: z.object({
          humanConcept: z.string().max(200),
          partnerConcept: z.string().max(200),
        }),
        timeout_secs: 20,
      },
    );
    // Reload so a rename made while generation ran is preserved;
    // only the concepts are written back.
    const current = (await loadProfile(ctx, profile.accountKey)) ?? profile;
    profile = {
      ...current,
      avatarConcept: verdict.humanConcept.trim() || null,
      partnerAvatarConcept: verdict.partnerConcept.trim() || null,
    };
    await db
      .update(schema.memberProfiles)
      .set({
        avatarConcept: profile.avatarConcept,
        partnerAvatarConcept: profile.partnerAvatarConcept,
        updatedAt: new Date(),
      })
      .where(eq(schema.memberProfiles.accountKey, profile.accountKey));
    ctx.invalidateQueries();
  } catch {
    // Fallback names stay; the icon requests below carry no concept.
  }

  // Delegate both icons to this pair's partner Muse. They know (or
  // decide) what the two of them look like; the server no longer draws
  // expression sheets blind. If the partner is the one who just
  // appeared, the pending requests in their profile are the assignment,
  // so no relay task is needed.
  profile = (await loadProfile(ctx, profile.accountKey)) ?? profile;
  try {
    const requestedByKey = me.isAgent ? `${profile.accountKey}:agent` : profile.accountKey;
    const requestedByLabel = me.isAgent ? profile.partnerName : profile.displayName;
    const requests: AvatarRequestRow[] = [];
    for (const target of ["human", "partner"] as const) {
      const kind = target === "human" ? profile.avatarKind : profile.partnerAvatarKind;
      if (kind === "none") {
        requests.push(
          await insertAvatarRequest(ctx, {
            profile,
            target,
            note: null,
            requestedByKey,
            requestedByLabel,
          }),
        );
      }
    }
    if (requests.length > 0 && !me.isAgent) {
      await dispatchAvatarRequests(ctx, profile, requests, requestedByLabel);
    }
  } catch {
    // The profile still works with initial-letter icons; settings can
    // re-request the icons from the partner at any time.
    await db
      .update(schema.memberProfiles)
      .set({ setupState: "failed", updatedAt: new Date() })
      .where(eq(schema.memberProfiles.accountKey, profile.accountKey));
    profile = { ...profile, setupState: "failed" };
  }
  ctx.invalidateQueries();
  return { profile, created: true };
}

type TaskScope = "avatar" | "reaction";

function newTaskToken(): string {
  return `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, "");
}

async function hashTaskToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// Issue (or rotate) the token for one icon request and return the
// plain token for the task text. The previous hash stays valid so a
// re-dispatch never strands a task already running with it.
async function issueAvatarTaskToken(ctx: Ctx, request: AvatarRequestRow): Promise<string> {
  const token = newTaskToken();
  const db = ctx.db<typeof schema>();
  await db
    .update(schema.avatarRequests)
    .set({
      prevTaskTokenHash: request.taskTokenHash,
      taskTokenHash: await hashTaskToken(token),
    })
    .where(eq(schema.avatarRequests.id, request.id));
  return token;
}

// Resolve a task token to the pair whose partner it speaks for, or
// null. Avatar tokens live while the request is pending and for two
// hours after completion (the completion report); reaction tokens
// while the typing row exists and for half an hour after it expires
// (a slow reaction still lands).
async function taskTokenCaller(
  ctx: Ctx,
  token: string,
): Promise<{
  caller: Caller;
  scope: TaskScope;
  reactionActivity: Identity["reactionActivity"];
} | null> {
  const hash = await hashTaskToken(token);
  const db = ctx.db<typeof schema>();
  const [avatarRequest] = await db
    .select()
    .from(schema.avatarRequests)
    .where(
      or(
        eq(schema.avatarRequests.taskTokenHash, hash),
        eq(schema.avatarRequests.prevTaskTokenHash, hash),
      ),
    );
  const now = Date.now();
  const makeCaller = (accountKey: string): Caller => ({
    accountKey,
    isAgent: true,
    isOwner: accountKey === "owner",
    canRead: true,
    canWrite: true,
    systemName: null,
    source: "task-token",
    delegate: "agent",
    onBehalfOf: false,
    direct: true,
  });
  if (
    avatarRequest &&
    (avatarRequest.status === "pending" ||
      (avatarRequest.completedAt !== null &&
        now - avatarRequest.completedAt.getTime() < 2 * 60 * 60 * 1000))
  ) {
    return { caller: makeCaller(avatarRequest.accountKey), scope: "avatar", reactionActivity: null };
  }
  const [activity] = await db
    .select()
    .from(schema.partnerActivities)
    .where(
      or(
        eq(schema.partnerActivities.taskTokenHash, hash),
        eq(schema.partnerActivities.prevTaskTokenHash, hash),
      ),
    );
  if (activity && now - activity.expiresAt.getTime() < 30 * 60 * 1000) {
    return {
      caller: makeCaller(activity.accountKey),
      scope: "reaction",
      reactionActivity: {
        messageId: activity.messageId,
        originMessageId: activity.originMessageId,
        chainDepth: activity.chainDepth,
        completedMessageId: activity.completedMessageId,
        completed: activity.completedAt !== null,
      },
    };
  }
  return null;
}

async function resolveIdentity(
  ctx: Ctx,
  options: { createProfile: boolean; taskToken?: string },
): Promise<Identity> {
  let me = caller(ctx);
  let taskScope: TaskScope | null = null;
  let reactionActivity: Identity["reactionActivity"] = null;
  // A presented task token speaks for the partner it was issued to.
  // It wins over an ambient identity that is the same pair, an
  // on-behalf-of identity (the owner's partner acting for a member),
  // or no viewer at all — otherwise a partner working an assignment
  // can be misread as its human, posting under the human's name and
  // leaving the typing line up. An invalid token fails closed
  // instead of silently falling back to the ambient identity.
  if (options.taskToken) {
    const resolved = await taskTokenCaller(ctx, options.taskToken);
    if (!resolved) throw messageError("error.member_required");
    if (
      !me.accountKey ||
      me.onBehalfOf ||
      me.accountKey === resolved.caller.accountKey
    ) {
      me = resolved.caller;
      taskScope = resolved.scope;
      reactionActivity = resolved.reactionActivity;
    }
  }
  let profile: ProfileData | null = null;
  if (me.accountKey && me.canRead) {
    profile = await loadProfile(ctx, me.accountKey);
    if (!profile && options.createProfile && me.canWrite) {
      profile = (await ensureProfile(ctx, me)).profile;
    }
    if (!profile) profile = provisionalProfile(me);
  }
  let actorLabel: string | null = null;
  if (me.onBehalfOf) {
    const ownerProfile = await loadProfile(ctx, "owner");
    actorLabel = serverDict.viaPartnerLabel(
      ownerProfile?.partnerName ?? serverDict.fallbackPartnerLabel,
    );
  }
  const canManageProfile = me.direct && me.canWrite && me.accountKey !== null;
  return {
    ...me,
    key: me.accountKey ? (me.isAgent ? `${me.accountKey}:agent` : me.accountKey) : "guest",
    label: profile
      ? me.isAgent
        ? profile.partnerName
        : profile.displayName
      : serverDict.fallbackMemberLabel,
    actorLabel,
    byOwner: me.isOwner,
    byMuse: me.accountKey && me.accountKey !== "owner" ? me.accountKey : null,
    profile,
    canManageProfile,
    needsSetup: canManageProfile && profile !== null && !profile.exists,
    taskScope,
    reactionActivity,
  };
}

// Every write goes through here: it creates the caller's profile on
// first appearance and enforces the partner-speaking permission.
async function requireWrite(
  ctx: Ctx,
  taskToken?: string,
  allowedScopes: TaskScope[] = [],
): Promise<Identity> {
  const me = await resolveIdentity(ctx, { createProfile: true, taskToken });
  if (me.taskScope && !allowedScopes.includes(me.taskScope)) {
    throw messageError("error.member_required");
  }
  if (!me.canWrite || !me.accountKey) {
    throw messageError("error.read_only_cannot_post");
  }
  if (me.isAgent && me.profile && !me.profile.partnerCanSpeak) {
    throw messageError("error.partner_speech_off", { name: me.profile.displayName });
  }
  return me;
}

// Profile settings are changed by the person or their partner themselves,
// never by the owner's Muse acting for them or by a schedule.
async function requireProfileManager(
  ctx: Ctx,
  taskToken?: string,
): Promise<Identity> {
  const me = await resolveIdentity(ctx, { createProfile: true, taskToken });
  // Only an icon assignment may manage the profile (fix names, upload
  // expressions); a reaction token never can.
  if (me.taskScope && me.taskScope !== "avatar") {
    throw messageError("error.profile_manager_only");
  }
  if (!me.canManageProfile || !me.profile) {
    throw messageError("error.profile_manager_only");
  }
  if (me.isAgent && !me.profile.partnerCanSpeak) {
    throw messageError("error.partner_speech_off", { name: me.profile.displayName });
  }
  return me;
}

// A partner answering from a periodic check carries no token: they
// act under their own verified identity (peer delegate "agent", or
// the owner's partner acting directly), and the server matches them
// to their recorded assignment by accountKey. With a messageId, that
// exact assignment (completed included, for duplicate idempotency);
// without one, their most recently acknowledged uncompleted
// assignment — the typing-first flow the digest instructions use.
// Token-based identity (owner partner dispatch task) is untouched,
// and a human, an on-behalf-of caller, or a schedule never matches.
async function attachVerifiedAssignment(
  ctx: Ctx,
  me: Identity,
  messageId?: number,
): Promise<Identity> {
  if (
    me.reactionActivity ||
    me.taskScope ||
    !me.isAgent ||
    !me.direct ||
    me.onBehalfOf ||
    !me.accountKey
  ) {
    return me;
  }
  const db = ctx.db<typeof schema>();
  const [row] =
    messageId !== undefined
      ? await db
          .select()
          .from(schema.partnerActivities)
          .where(
            and(
              eq(schema.partnerActivities.accountKey, me.accountKey),
              eq(schema.partnerActivities.messageId, messageId),
            ),
          )
      : await db
          .select()
          .from(schema.partnerActivities)
          .where(
            and(
              eq(schema.partnerActivities.accountKey, me.accountKey),
              eq(schema.partnerActivities.deliveryState, "acknowledged"),
              isNull(schema.partnerActivities.completedAt),
            ),
          )
          .orderBy(desc(schema.partnerActivities.id));
  if (!row) return me;
  return {
    ...me,
    reactionActivity: {
      messageId: row.messageId,
      originMessageId: row.originMessageId,
      chainDepth: row.chainDepth,
      completedMessageId: row.completedMessageId,
      completed: row.completedAt !== null,
    },
  };
}

// A coded server message (code + parameters); the client renders the
// wording from its dictionary. See message-codes.ts.
const serverMessageSchema = z.object({
  code: z.enum(MESSAGE_CODES),
  params: z.record(z.string(), z.union([z.string(), z.number()])),
});

const avatarSchema = z.object({
  kind: z.enum(["builtin", "sheet", "single", "expressions", "none"]),
  url: z.string().nullable(),
  builtinLabel: z.string().nullable(),
  // Per-expression uploaded images overlaying the base kind; null where
  // that expression falls back to the base icon.
  expressionUrls: z.object({
    normal: z.string().nullable(),
    smile: z.string().nullable(),
    excited: z.string().nullable(),
    surprised: z.string().nullable(),
    sleepy: z.string().nullable(),
    troubled: z.string().nullable(),
    love: z.string().nullable(),
    tired: z.string().nullable(),
  }),
});

type AvatarDescriptor = z.infer<typeof avatarSchema>;
type ExpressionUrls = AvatarDescriptor["expressionUrls"];

function emptyExpressionUrls(): ExpressionUrls {
  return {
    normal: null,
    smile: null,
    excited: null,
    surprised: null,
    sleepy: null,
    troubled: null,
    love: null,
    tired: null,
  };
}

// Live per-expression image URLs keyed `${accountKey}:${target}`, for
// the given accounts (the whole household when omitted — it is small).
async function loadExpressionUrlMap(
  ctx: Ctx,
  accountKeys?: string[],
): Promise<Map<string, ExpressionUrls>> {
  const db = ctx.db<typeof schema>();
  const rows = accountKeys
    ? accountKeys.length > 0
      ? await db
          .select()
          .from(schema.memberAvatarExpressions)
          .where(inArray(schema.memberAvatarExpressions.accountKey, accountKeys))
      : []
    : await db.select().from(schema.memberAvatarExpressions);
  const map = new Map<string, ExpressionUrls>();
  await Promise.all(
    rows.map(async (row) => {
      const key = `${row.accountKey}:${row.target}`;
      let urls = map.get(key);
      if (!urls) {
        urls = emptyExpressionUrls();
        map.set(key, urls);
      }
      urls[row.expression] = await ctx.blobs.getUrl(row.blobKey);
    }),
  );
  return map;
}

function expressionCount(urls: ExpressionUrls | undefined): number {
  if (!urls) return 0;
  return EXPRESSION_KEYS.filter((key) => urls[key] !== null).length;
}

async function avatarDescriptor(
  ctx: Ctx,
  kind: AvatarKind,
  blobKey: string | null,
  builtinLabel: string | null,
  expressionUrls: ExpressionUrls,
): Promise<AvatarDescriptor> {
  return {
    kind,
    url: (kind === "sheet" || kind === "single") && blobKey ? await ctx.blobs.getUrl(blobKey) : null,
    builtinLabel: kind === "builtin" ? builtinLabel : null,
    expressionUrls,
  };
}

// A pending (or just-finished) request asking a pair's partner Muse to
// generate and upload an icon set, with its progress.
const avatarRequestSchema = z.object({
  id: z.number(),
  accountKey: z.string(),
  target: z.enum(["human", "partner"]),
  kind: z.enum(["initialize", "regenerate"]),
  status: z.enum(["pending", "completed", "cancelled"]),
  note: z.string().nullable(),
  requestedByLabel: z.string(),
  uploadedExpressions: z.array(expressionSchema),
  missingExpressions: z.array(expressionSchema),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
  // Delivery/acknowledgement of the assignment, for the status line
  // above the composer: dispatchedAt null = not yet delivered to the
  // partner, acknowledgedAt set = the partner has started generating.
  dispatchedAt: z.string().nullable(),
  acknowledgedAt: z.string().nullable(),
});

type AvatarRequestDescriptor = z.infer<typeof avatarRequestSchema>;

async function stagedExpressions(ctx: Ctx, requestId: number): Promise<Expression[]> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select({ expression: schema.avatarRequestImages.expression })
    .from(schema.avatarRequestImages)
    .where(eq(schema.avatarRequestImages.requestId, requestId));
  const present = new Set(rows.map((row) => row.expression));
  return EXPRESSION_KEYS.filter((key) => present.has(key));
}

async function publicAvatarRequest(
  ctx: Ctx,
  row: AvatarRequestRow,
): Promise<AvatarRequestDescriptor> {
  const uploaded =
    row.status === "completed" ? [...EXPRESSION_KEYS] : await stagedExpressions(ctx, row.id);
  return {
    id: row.id,
    accountKey: row.accountKey,
    target: row.target,
    kind: row.kind,
    status: row.status,
    note: row.note,
    requestedByLabel: row.requestedByLabel,
    uploadedExpressions: uploaded,
    missingExpressions: EXPRESSION_KEYS.filter((key) => !uploaded.includes(key)),
    createdAt: row.createdAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    dispatchedAt: row.dispatchedAt ? row.dispatchedAt.toISOString() : null,
    acknowledgedAt: row.acknowledgedAt ? row.acknowledgedAt.toISOString() : null,
  };
}

async function loadPendingAvatarRequests(
  ctx: Ctx,
  accountKey: string,
): Promise<AvatarRequestRow[]> {
  const db = ctx.db<typeof schema>();
  return db
    .select()
    .from(schema.avatarRequests)
    .where(
      and(
        eq(schema.avatarRequests.accountKey, accountKey),
        eq(schema.avatarRequests.status, "pending"),
      ),
    )
    .orderBy(asc(schema.avatarRequests.id));
}

// The most recent request for one target, whatever its status. The
// profile payload carries this (not only pending requests) so a
// settings screen left open can show progress ticking up and then the
// completion itself — a pending request simply vanishing would be
// indistinguishable from a cancellation. A newer request supersedes
// the pending one, so the latest row is the pending one whenever a
// request is in flight.
async function loadLatestAvatarRequest(
  ctx: Ctx,
  accountKey: string,
  target: AvatarTarget,
): Promise<AvatarRequestRow | null> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.avatarRequests)
    .where(
      and(
        eq(schema.avatarRequests.accountKey, accountKey),
        eq(schema.avatarRequests.target, target),
      ),
    )
    .orderBy(desc(schema.avatarRequests.id))
    .limit(1);
  return rows[0] ?? null;
}

const profileSchema = z.object({
  accountKey: z.string(),
  displayName: z.string(),
  partnerName: z.string(),
  partnerNameProvisional: z.boolean(),
  shortName: z.string(),
  partnerCanSpeak: z.boolean(),
  partnerCheckFrequency: z.enum(["none", "every_30m", "every_1h", "every_2h", "every_3h", "every_6h", "thrice_daily", "daily"]),
  isOwner: z.boolean(),
  setupState: z.enum(["generating", "ready", "failed"]),
  exists: z.boolean(),
  avatar: avatarSchema,
  partnerAvatar: avatarSchema,
  // Whether resetMyAvatar would change anything (per-expression uploads,
  // or an uploaded/generated icon over a built-in or earlier generated one).
  avatarCanReset: z.boolean(),
  partnerAvatarCanReset: z.boolean(),
  // The latest icon request to this pair's partner, per target (pending
  // while in flight, then completed/cancelled), so the settings page
  // can show "依頼中（n/8枚）", offer to cancel, and show the moment a
  // set completes and switches over.
  humanAvatarRequest: avatarRequestSchema.nullable(),
  partnerAvatarRequest: avatarRequestSchema.nullable(),
});

type PublicProfile = z.infer<typeof profileSchema>;

async function publicProfile(ctx: Ctx, profile: ProfileData): Promise<PublicProfile> {
  const [expressionMap, humanRow, partnerRow] = await Promise.all([
    loadExpressionUrlMap(ctx, [profile.accountKey]),
    profile.exists
      ? loadLatestAvatarRequest(ctx, profile.accountKey, "human")
      : Promise.resolve(null),
    profile.exists
      ? loadLatestAvatarRequest(ctx, profile.accountKey, "partner")
      : Promise.resolve(null),
  ]);
  const humanUrls = expressionMap.get(`${profile.accountKey}:human`) ?? emptyExpressionUrls();
  const partnerUrls =
    expressionMap.get(`${profile.accountKey}:partner`) ?? emptyExpressionUrls();
  const [avatar, partnerAvatar, humanRequest, partnerRequest] = await Promise.all([
    avatarDescriptor(
      ctx,
      profile.avatarKind,
      profile.avatarBlobKey,
      profile.avatarBuiltinLabel,
      humanUrls,
    ),
    avatarDescriptor(
      ctx,
      profile.partnerAvatarKind,
      profile.partnerAvatarBlobKey,
      profile.partnerAvatarBuiltinLabel,
      partnerUrls,
    ),
    humanRow ? publicAvatarRequest(ctx, humanRow) : Promise.resolve(null),
    partnerRow ? publicAvatarRequest(ctx, partnerRow) : Promise.resolve(null),
  ]);
  return {
    accountKey: profile.accountKey,
    displayName: profile.displayName,
    partnerName: profile.partnerName,
    partnerNameProvisional: profile.partnerNameProvisional,
    shortName: profile.shortName,
    partnerCanSpeak: profile.partnerCanSpeak,
    partnerCheckFrequency: effectivePartnerCheckFrequency(
      profile.partnerCanSpeak,
      profile.partnerCheckFrequency,
    ),
    isOwner: profile.isOwner,
    setupState: profile.setupState,
    exists: profile.exists,
    avatar,
    partnerAvatar,
    avatarCanReset:
      expressionCount(humanUrls) > 0 ||
      profile.avatarKind === "single" ||
      profile.avatarKind === "expressions" ||
      (profile.avatarKind === "sheet" && profile.avatarBuiltinLabel !== null),
    partnerAvatarCanReset:
      expressionCount(partnerUrls) > 0 ||
      profile.partnerAvatarKind === "single" ||
      profile.partnerAvatarKind === "expressions" ||
      (profile.partnerAvatarKind === "sheet" && profile.partnerAvatarBuiltinLabel !== null),
    humanAvatarRequest: humanRequest,
    partnerAvatarRequest: partnerRequest,
  };
}

// Current display name/avatar for an author or reactor key, so renaming
// in settings updates old messages too. Falls back to the stored label
// for keys with no profile.
function profileForKey(
  profiles: ProfileData[],
  key: string,
): { profile: ProfileData; isAgent: boolean } | null {
  const isAgent = key.endsWith(":agent");
  const accountKey = isAgent ? key.slice(0, -":agent".length) : key;
  const profile = profiles.find((p) => p.accountKey === accountKey);
  return profile ? { profile, isAgent } : null;
}

function labelForKey(profiles: ProfileData[], key: string, storedLabel: string): string {
  const found = profileForKey(profiles, key);
  if (!found) return storedLabel;
  return found.isAgent ? found.profile.partnerName : found.profile.displayName;
}

async function avatarForKey(
  ctx: Ctx,
  profiles: ProfileData[],
  key: string,
  expressionMap?: Map<string, ExpressionUrls>,
): Promise<AvatarDescriptor> {
  const found = profileForKey(profiles, key);
  if (!found) {
    return {
      kind: "none",
      url: null,
      builtinLabel: null,
      expressionUrls: emptyExpressionUrls(),
    };
  }
  const p = found.profile;
  const target: AvatarTarget = found.isAgent ? "partner" : "human";
  const map = expressionMap ?? (await loadExpressionUrlMap(ctx, [p.accountKey]));
  const urls = map.get(`${p.accountKey}:${target}`) ?? emptyExpressionUrls();
  return found.isAgent
    ? avatarDescriptor(ctx, p.partnerAvatarKind, p.partnerAvatarBlobKey, p.partnerAvatarBuiltinLabel, urls)
    : avatarDescriptor(ctx, p.avatarKind, p.avatarBlobKey, p.avatarBuiltinLabel, urls);
}

// --- Delegated icon requests ----------------------------------------------
// Creating a request is the permission and the assignment in one: the
// pair's partner Muse generates the eight expression images and uploads
// them one by one with uploadMyExpressionAvatar + requestId. Uploads
// stage until all eight are in, then go live together.

async function insertAvatarRequest(
  ctx: Ctx,
  args: {
    profile: ProfileData;
    target: AvatarTarget;
    note: string | null;
    requestedByKey: string;
    requestedByLabel: string;
    deliveryMode?: "dispatch" | "prompt";
  },
): Promise<AvatarRequestRow> {
  const db = ctx.db<typeof schema>();
  const { profile, target } = args;
  // A fresh request supersedes a pending one for the same target, so
  // re-asking is also how a lost request is resent; uploads against the
  // old id are refused from here on.
  await db
    .update(schema.avatarRequests)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(
      and(
        eq(schema.avatarRequests.accountKey, profile.accountKey),
        eq(schema.avatarRequests.target, target),
        eq(schema.avatarRequests.status, "pending"),
      ),
    );
  const baseKind = target === "human" ? profile.avatarKind : profile.partnerAvatarKind;
  const expressionMap = await loadExpressionUrlMap(ctx, [profile.accountKey]);
  const liveCount = expressionCount(expressionMap.get(`${profile.accountKey}:${target}`));
  const [inserted] = await db
    .insert(schema.avatarRequests)
    .values({
      accountKey: profile.accountKey,
      target,
      kind: baseKind === "none" && liveCount === 0 ? "initialize" : "regenerate",
      status: "pending",
      note: args.note,
      requestedByKey: args.requestedByKey,
      requestedByLabel: args.requestedByLabel,
      deliveryMode: args.deliveryMode ?? "dispatch",
    })
    .returning();
  if (!inserted) throw messageError("error.avatar_request_create_failed");
  ctx.invalidateQueries();
  return inserted;
}

// Hand the assignment to the pair's partner. The background task runs as
// the owner's partner: for the owner's own pair that is the assignee
// herself; for another pair she relays the request, unchanged, to that
// pair's partner (the same route important-message notices take). The
// request row stays pending either way, so the partner can also find it
// with listMyAvatarRequests if the relay never arrives.
async function dispatchAvatarRequests(
  ctx: Ctx,
  profile: ProfileData,
  requests: AvatarRequestRow[],
  requestedByLabel: string,
  // Re-dispatches of a stalled request pass their claim time so the
  // task dedupe key differs from the first attempt's; without it a
  // retry would be swallowed as a duplicate of the lost original.
  attemptKey?: string,
): Promise<boolean> {
  const ownerProfile = await loadProfile(ctx, "owner");
  const ownerPartnerName = ownerProfile?.partnerName ?? serverDict.fallbackPartnerLabel;
  // Fresh token per dispatch; the previous one stays valid for a
  // task that is already running.
  const taskTokens = new Map<number, string>();
  for (const request of requests) {
    taskTokens.set(request.id, await issueAvatarTaskToken(ctx, request));
  }
  const task = avatarRequestTask({
    isOwnerPair: profile.accountKey === "owner",
    ownerPartnerName,
    displayName: profile.displayName,
    partnerName: profile.partnerName,
    requestedByLabel,
    requests: requests.map((request) => ({
      targetName: request.target === "human" ? profile.displayName : profile.partnerName,
      target: request.target,
      requestId: request.id,
      kind: request.kind,
      concept:
        request.target === "human" ? profile.avatarConcept : profile.partnerAvatarConcept,
      note: request.note,
      taskToken: taskTokens.get(request.id) ?? "",
    })),
  });
  try {
    const result = await ctx.agent.spawnTask(task, {
      dedupeKey: `message-board-avatar-request-${requests.map((r) => r.id).join("-")}${attemptKey ? `-${attemptKey}` : ""}`,
    });
    if (result.ok) {
      // Record delivery so the status line can tell "waiting for the
      // partner to start" apart from "never reached them".
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.avatarRequests)
        // updatedAt is the progress clock for stall detection, so a
        // (re-)dispatch must not reset it.
        .set({ dispatchedAt: new Date() })
        .where(
          inArray(
            schema.avatarRequests.id,
            requests.map((r) => r.id),
          ),
        );
    }
    return result.ok;
  } catch {
    return false;
  }
}

// Stall watchdog for icon requests. The first dispatch can be lost
// (relay never arrives, partner never starts) and then the request
// sits at 依頼済み forever, because nothing re-sends it. Board reads
// poll while a request is pending, so listBoard runs this check:
// a request the partner has not acknowledged 1.5 minutes after the
// last dispatch, or one with no upload progress for 30 minutes, is
// claimed by stamping dispatchedAt (conditional, so concurrent polls
// cannot double-send) and dispatched again with a fresh dedupe key.
// The claim stamp doubles as the cooldown: the next retry is at
// least another interval away.
const AVATAR_UNACKED_STALL_MS = 90 * 1000;
const AVATAR_NO_PROGRESS_STALL_MS = 30 * 60 * 1000;

async function redispatchStalledAvatarRequests(
  ctx: Ctx,
  profiles: ProfileData[],
): Promise<void> {
  try {
    const db = ctx.db<typeof schema>();
    const pending = await db
      .select()
      .from(schema.avatarRequests)
      .where(
        and(
          eq(schema.avatarRequests.status, "pending"),
          // Prompt-mode requests are handed to the partner by the
          // requester pasting the prompt into the main chat; the
          // watchdog must never dispatch or relay them later.
          eq(schema.avatarRequests.deliveryMode, "dispatch"),
        ),
      );
    if (pending.length === 0) return;
    const now = Date.now();
    const stalled = pending.filter((r) => {
      const lastDispatch = (r.dispatchedAt ?? r.createdAt).getTime();
      if (!r.acknowledgedAt) return now - lastDispatch >= AVATAR_UNACKED_STALL_MS;
      return (
        now - r.updatedAt.getTime() >= AVATAR_NO_PROGRESS_STALL_MS &&
        now - lastDispatch >= AVATAR_NO_PROGRESS_STALL_MS
      );
    });
    if (stalled.length === 0) return;
    const byAccount = new Map<string, AvatarRequestRow[]>();
    for (const r of stalled) {
      const list = byAccount.get(r.accountKey) ?? [];
      list.push(r);
      byAccount.set(r.accountKey, list);
    }
    for (const [accountKey, requests] of byAccount) {
      const profile = profiles.find((p) => p.accountKey === accountKey);
      if (!profile) continue;
      // Claim: only rows whose dispatchedAt is still the stale value
      // (or null) move to now; a concurrent poll that already claimed
      // them leaves nothing for this one.
      const claimedAt = new Date(now);
      const claimed = await db
        .update(schema.avatarRequests)
        .set({ dispatchedAt: claimedAt })
        .where(
          and(
            inArray(
              schema.avatarRequests.id,
              requests.map((r) => r.id),
            ),
            eq(schema.avatarRequests.status, "pending"),
            or(
              isNull(schema.avatarRequests.dispatchedAt),
              lt(
                schema.avatarRequests.dispatchedAt,
                new Date(now - AVATAR_UNACKED_STALL_MS),
              ),
            ),
          ),
        )
        .returning();
      if (claimed.length === 0) continue;
      await dispatchAvatarRequests(
        ctx,
        profile,
        claimed,
        profile.displayName,
        String(Math.floor(now / 60_000)),
      );
    }
  } catch {
    // A failed watchdog pass must never fail the board read; the next
    // poll retries.
  }
}

// After an icon change, settle the initial-setup state: ready once both
// targets have an icon, generating while an initialize request is still
// pending, failed when setup was in progress but nothing is pending.
async function refreshSetupState(ctx: Ctx, accountKey: string): Promise<void> {
  const profile = await loadProfile(ctx, accountKey);
  if (!profile) return;
  const [expressionMap, pending] = await Promise.all([
    loadExpressionUrlMap(ctx, [accountKey]),
    loadPendingAvatarRequests(ctx, accountKey),
  ]);
  const hasIcon = (target: AvatarTarget, kind: AvatarKind) =>
    kind !== "none" || expressionCount(expressionMap.get(`${accountKey}:${target}`)) === 8;
  let setupState = profile.setupState;
  if (hasIcon("human", profile.avatarKind) && hasIcon("partner", profile.partnerAvatarKind)) {
    setupState = "ready";
  } else if (pending.some((r) => r.kind === "initialize")) {
    setupState = "generating";
  } else if (setupState === "generating") {
    setupState = "failed";
  }
  if (setupState !== profile.setupState) {
    const db = ctx.db<typeof schema>();
    await db
      .update(schema.memberProfiles)
      .set({ setupState, updatedAt: new Date() })
      .where(eq(schema.memberProfiles.accountKey, accountKey));
  }
}

const okResponse = z.object({ ok: z.literal(true) });

// Optional assignment token for viewer-less background tasks; see
// taskTokenCaller. Page calls never send it.
const taskTokenSchema = z.string().min(1).max(200).optional();

// How long an acknowledged partner reaction shows as typing before
// it is assumed stalled. The typing line appears only once the
// partner actually begins (setPartnerActivity moves the assignment
// to acknowledged); a merely dispatched or recorded assignment
// shows nothing.
const PARTNER_ACTIVITY_TTL_MS = 5 * 60 * 1000;

// On top of the named/question/request conditions, the owner's
// partner occasionally chimes in on an ordinary message too, so the
// board feels alive without waking a partner for every post. The
// roll happens server-side after triage, so it costs no extra
// inference; she may still decline. Other partners are not invited
// casually — a delayed random chime-in would read strangely — so
// they only get named/question/request assignments for their
// periodic check.
const PARTNER_RANDOM_REACTION_PROBABILITY = 0.2;

// Partner-to-partner chain: after a partner posts in reaction to a
// message, another partner may be invited to continue the
// conversation, with a probability that decays by depth and a hard
// depth cap, so the exchange winds down instead of accelerating.
// Index is the posting partner's chain depth.
const PARTNER_CHAIN_PROBABILITIES = [0.4, 0.2, 0.1];

// Record one reaction assignment. Only the owner's partner is
// dispatched a task (returned here for the caller to spawn, unless
// one is already in flight and this assignment joins its batch).
// Another partner is never dispatched or relayed to: a
// named/question/request assignment is only recorded (attempts 0,
// never dispatched) so their periodic-check digest ranks the post
// high, and casual invitations for them are dropped entirely.
async function recordPartnerAssignment(
  ctx: Ctx,
  args: {
    profile: ProfileData;
    messageId: number;
    originMessageId: number;
    chainDepth: number;
    casual: boolean;
  },
): Promise<PartnerReactionPair | null> {
  const { profile, messageId, originMessageId, chainDepth, casual } = args;
  const db = ctx.db<typeof schema>();
  const now = new Date();
  if (profile.accountKey !== "owner") {
    if (casual) return null;
    await db
      .insert(schema.partnerActivities)
      .values({
        accountKey: profile.accountKey,
        messageId,
        expiresAt: now,
        taskTokenHash: null,
        originMessageId,
        chainDepth,
        dispatchedAt: null,
        deliveryState: "dispatched",
        attempts: 0,
        casual: false,
      })
      .onConflictDoNothing();
    return null;
  }
  // Join the pending batch instead of spawning a second in-flight
  // task for the owner's partner.
  const inFlight = await inFlightDispatch(ctx, profile.accountKey, messageId);
  const token = newTaskToken();
  const taskTokenHash = await hashTaskToken(token);
  const expiresAt = new Date(now.getTime() + PARTNER_ACTIVITY_TTL_MS);
  await db
    .insert(schema.partnerActivities)
    .values({
      accountKey: profile.accountKey,
      messageId,
      expiresAt,
      taskTokenHash,
      originMessageId,
      chainDepth,
      dispatchedAt: inFlight?.dispatchedAt ?? now,
      deliveryState: "dispatched",
      attempts: inFlight?.attempts ?? 1,
      casual,
    })
    .onConflictDoUpdate({
      target: [schema.partnerActivities.accountKey, schema.partnerActivities.messageId],
      set: {
        updatedAt: now,
        expiresAt,
        taskTokenHash,
        originMessageId,
        chainDepth,
        dispatchedAt: inFlight?.dispatchedAt ?? now,
        acknowledgedAt: null,
        deliveryState: "dispatched",
        attempts: inFlight?.attempts ?? 1,
        casual,
        failedAt: null,
        completedAt: null,
        completedMessageId: null,
      },
    });
  if (inFlight) return null;
  return { partnerName: profile.partnerName, taskToken: token, casual };
}

// Triage one new human message and record whatever it needs:
// - partner reactions: a partner who was named in the body, or whom
//   the triage judged the question/request to be for, gets an
//   assignment. The owner's partner is dispatched a task at once;
//   another partner's assignment is only recorded so their
//   periodic-check digest ranks the post high (nobody relays it).
//   The typing line above the composer shows only after the target
//   partner acknowledges by beginning to respond.
// - the important-message notice: the owner pair, once, with the
//   content. Other partners see the post as high priority in their
//   periodic check instead of being relayed a notice.
// Casual chat dispatches nothing, except the owner's partner
// chiming in with PARTNER_RANDOM_REACTION_PROBABILITY. Members are
// whoever has a profile —
// a shared user who has never appeared has no profile yet and cannot
// be notified or woken until their first visit creates one. The
// notified_at / reaction_dispatched_at claims plus the task dedupe
// key keep it to a single dispatch per message, and any failure here
// never fails the post itself. Partner posts never come through here;
// afterPartnerPost handles their exact-name mentions and chain
// invitations under the depth cap.

// Coalescing: at most one in-flight dispatch task for the owner's
// partner. If she already has an unacknowledged assignment whose
// dispatch is still inside its backoff window, a new assignment
// does not spawn another task; it joins the pending batch (same
// dispatch stamp/attempt count) and the watchdog's next re-dispatch
// carries all of them in a single task. Flooding spawnTask with one
// task per assignment (plus 15-second watchdog retries for each)
// may itself saturate delivery, so pending work is batched instead
// of multiplied.
async function inFlightDispatch(
  ctx: Ctx,
  accountKey: string,
  excludeMessageId?: number,
): Promise<{ dispatchedAt: Date; attempts: number } | null> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.partnerActivities)
    .where(
      and(
        eq(schema.partnerActivities.accountKey, accountKey),
        isNull(schema.partnerActivities.acknowledgedAt),
        ne(schema.partnerActivities.deliveryState, "failed"),
        ne(schema.partnerActivities.deliveryState, "completed"),
        isNull(schema.partnerActivities.completedAt),
      ),
    );
  const now = Date.now();
  for (const row of rows) {
    if (excludeMessageId !== undefined && row.messageId === excludeMessageId) continue;
    const dispatchedAt = row.dispatchedAt ?? row.createdAt;
    if (now - dispatchedAt.getTime() < reactionRetryDelayMs(row.attempts)) {
      return { dispatchedAt, attempts: row.attempts };
    }
  }
  return null;
}


// --- Partner reply context -------------------------------------------
// Automatic replies used to be a stock greeting repeated until noon:
// the assignment carried no clock and no flow. The author's device
// time zone (sent by the client, stored on the message) plus the
// recent messages let the partner match the greeting to the time of
// day, answer the content, and occasionally add a line of their own.
function validTimeZone(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    new Intl.DateTimeFormat("ja-JP", { timeZone: value });
    return value;
  } catch {
    return null;
  }
}

function localTimeLabel(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone,
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function timeBandLabel(date: Date, timeZone: string): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(date),
  );
  if (hour >= 5 && hour < 10) return "朝";
  if (hour >= 10 && hour < 12) return "昼前";
  if (hour >= 12 && hour < 17) return "昼〜夕方前";
  if (hour >= 17 && hour < 22) return "夕方〜夜";
  return "夜遅く〜未明";
}

async function partnerReplyContext(
  ctx: Ctx,
  timeZone: string | null | undefined,
): Promise<PartnerReplyContext> {
  const zone = validTimeZone(timeZone) ?? "Asia/Tokyo";
  const now = new Date();
  const db = ctx.db<typeof schema>();
  const recent = await db
    .select()
    .from(schema.messages)
    .orderBy(desc(schema.messages.id))
    .limit(12);
  return {
    localTimeLabel: localTimeLabel(now, zone),
    timeBandLabel: timeBandLabel(now, zone),
    recentMessages: recent.reverse().map((m) => ({
      authorLabel: m.authorLabel,
      body: (m.stickerId ? "[ステッカー]" : m.body).slice(0, 120),
      localTimeLabel: localTimeLabel(m.createdAt, zone),
    })),
  };
}

async function triageAndDispatch(
  ctx: Ctx,
  message: {
    id: number;
    body: string;
    authorKey: string;
    authorLabel: string;
    authorTimeZone?: string | null;
  },
): Promise<{ notified: boolean; reacting: string[] }> {
  const profiles = await loadProfiles(ctx);
  const ownerProfile = profiles.find((p) => p.accountKey === "owner");
  const ownerName = ownerProfile?.displayName ?? serverDict.fallbackOwnerLabel;
  const ownerPartnerName = ownerProfile?.partnerName ?? serverDict.fallbackPartnerLabel;
  const authorProfile = profiles.find((p) => p.accountKey === message.authorKey) ?? null;

  // Important-notice recipients: the owner pair only. The person
  // unless they wrote it, the partner unless they wrote it or their
  // speaking is switched off. Other pairs are not relayed a notice;
  // their partners see the post as high priority in the periodic
  // check (the notified_at stamp drives that ranking).
  const toOwnerPerson = !!ownerProfile && message.authorKey !== "owner";
  const toOwnerPartner =
    !!ownerProfile &&
    message.authorKey !== "owner:agent" &&
    ownerProfile.partnerCanSpeak;
  const recipientNames = [
    ...(toOwnerPerson ? [ownerName] : []),
    ...(toOwnerPartner ? [ownerPartnerName] : []),
  ];

  // Reaction candidates: every partner who may speak. A partner
  // named in the body is assigned deterministically, even if triage
  // fails; the triage adds partners a question/request is for.
  const candidates = profiles.filter(
    (p) => p.partnerCanSpeak && !p.partnerNameProvisional,
  );
  const exactNamed = candidates.filter(
    (profile) =>
      profile.partnerName.length >= 2 && message.body.includes(profile.partnerName),
  );

  const db = ctx.db<typeof schema>();

  // Record assignment rows and spawn one dispatch task for the
  // owner's partner (plus optionally the important notice). Rows
  // first, so delivery is tracked while the task starts (the typing
  // line itself shows only on acknowledgement). Another partner's
  // row is only a periodic-check marker; nothing is sent to them.
  // No ctx.invalidateQueries() in the reaction path (dispatch,
  // typing, seen, completion, watchdog): each call broadcast a
  // refetch to the owner's open board, so an owner-partner reaction
  // visibly reloaded the whole screen several times, while other
  // members' changes arrived quietly via polling. The client's
  // 3-second busy poll (typing/failed assignments) already surfaces
  // these changes. A task that is not accepted leaves the owner row
  // back-dated so the delivery watchdog re-sends instead of the
  // assignment vanishing silently.
  const dispatchBatch = async (
    batch: { profile: ProfileData; casual: boolean }[],
    notice: { recipientNames: string[]; toOwnerPerson: boolean } | null,
    dedupeSuffix: string,
  ): Promise<boolean> => {
    const reactions: PartnerReactionPair[] = [];
    for (const { profile, casual } of batch) {
      const reaction = await recordPartnerAssignment(ctx, {
        profile,
        messageId: message.id,
        originMessageId: message.id,
        chainDepth: 0,
        casual,
      });
      if (reaction) reactions.push(reaction);
    }
    // Nothing for the owner's partner and no notice: spawn nothing.
    // (Other partners' markers are already recorded above.)
    if (reactions.length === 0 && !notice) return true;
    const task = messageDispatchTask({
      ownerName,
      ownerPartnerName,
      authorLabel: message.authorLabel,
      body: message.body,
      messageId: message.id,
      reactions,
      notice,
      context: await partnerReplyContext(ctx, message.authorTimeZone),
    });
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await ctx.agent.spawnTask(task, {
          dedupeKey: `message-board-message-dispatch-${message.id}-${dedupeSuffix}`,
        });
        if (result.ok) return true;
      } catch {
        // Unknown whether accepted; keep claims/rows so nobody is
        // woken twice for the same message.
        return true;
      }
    }
    if (reactions.length > 0) {
      await db
        .update(schema.partnerActivities)
        .set({ dispatchedAt: new Date(Date.now() - reactionRetryDelayMs(1)) })
        .where(
          and(
            eq(schema.partnerActivities.accountKey, "owner"),
            eq(schema.partnerActivities.messageId, message.id),
          ),
        );
    }
    return false;
  };

  // Exact-name mentions are recorded immediately, without waiting
  // for inference triage: a named owner partner should start
  // reacting in seconds, not after a model round-trip. Triage then
  // runs and may add question/request partners or the important
  // notice in a second batch.
  const reactingNames: string[] = [];
  if (exactNamed.length > 0) {
    const claimed = await db
      .update(schema.messages)
      .set({ reactionDispatchedAt: new Date() })
      .where(
        and(
          eq(schema.messages.id, message.id),
          isNull(schema.messages.reactionDispatchedAt),
        ),
      )
      .returning();
    if (claimed.length > 0) {
      await dispatchBatch(
        exactNamed.map((profile) => ({ profile, casual: false })),
        null,
        "named",
      );
      reactingNames.push(...exactNamed.map((profile) => profile.partnerName));
    }
  }

  let important = false;
  let triageOk = false;
  const triageNamed = new Map<string, ProfileData>();
  try {
    // Triage is capped at 3 seconds: a slow verdict must not delay
    // the reaction dispatch. On timeout/failure the obvious
    // question/request fallback below still wakes the author's
    // partner.
    const verdict = await Promise.race([
      ctx.inference.complete(
      messageTriagePrompt({
        authorLabel: message.authorLabel,
        authorPartnerName: authorProfile?.partnerName ?? null,
        body: message.body,
        candidates: candidates.map((profile) => ({
          partnerName: profile.partnerName,
          personName: profile.displayName,
          isAuthorPartner: profile.accountKey === message.authorKey,
        })),
      }),
      {
        schema: z.object({
          important: z.boolean(),
          reactPartnerNames: z.array(z.string().max(40)).max(16),
          reason: z.string().max(200),
        }),
        timeout_secs: 3,
        },
      ),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("triage timeout")), 3000),
      ),
    ]);
    important = verdict.important;
    triageOk = true;
    for (const name of verdict.reactPartnerNames) {
      const profile = candidates.find((candidate) => candidate.partnerName === name);
      if (profile && !exactNamed.some((named) => named.accountKey === profile.accountKey)) {
        triageNamed.set(profile.accountKey, profile);
      }
    }
  } catch {
    // Triage unavailable: named partners already recorded above;
    // no notice is sent on a guess.
  }
  const batch: { profile: ProfileData; casual: boolean }[] = [
    ...triageNamed.values(),
  ].map((profile) => ({ profile, casual: false }));
  // Obvious question/request with nobody named and no triage pick
  // (slow, failed, or missed it): the author's own partner answers.
  const obviousAsk =
    /[?？]|ください|お願い|教えて|してほしい|できるかな|何かな|どうかな/.test(message.body);
  if (
    obviousAsk &&
    exactNamed.length === 0 &&
    batch.length === 0 &&
    authorProfile &&
    candidates.some((p) => p.accountKey === authorProfile.accountKey)
  ) {
    batch.push({ profile: authorProfile, casual: false });
  }
  // Random chime-in: invite the owner's partner if not already
  // assigned. Other partners never get casual invitations.
  if (triageOk && Math.random() < PARTNER_RANDOM_REACTION_PROBABILITY) {
    const woken = new Set([
      ...exactNamed.map((profile) => profile.accountKey),
      ...triageNamed.keys(),
    ]);
    const pool = candidates.filter(
      (profile) => profile.accountKey === "owner" && !woken.has(profile.accountKey),
    );
    if (pool.length > 0) {
      const chainPool = pool.filter((profile) => profile.accountKey === "owner");
      const picked = chainPool[Math.floor(Math.random() * chainPool.length)];
      if (picked) batch.push({ profile: picked, casual: true });
    }
  }
  let notify = important && recipientNames.length > 0;
  if (notify) {
    const claimed = await db
      .update(schema.messages)
      .set({ notifiedAt: new Date() })
      .where(
        and(eq(schema.messages.id, message.id), isNull(schema.messages.notifiedAt)),
      )
      .returning();
    if (claimed.length === 0) notify = false;
  }
  if (batch.length > 0 && exactNamed.length === 0) {
    await db
      .update(schema.messages)
      .set({ reactionDispatchedAt: new Date() })
      .where(
        and(
          eq(schema.messages.id, message.id),
          isNull(schema.messages.reactionDispatchedAt),
        ),
      );
  }
  if (!notify && batch.length === 0) {
    return { notified: false, reacting: reactingNames };
  }
  const accepted = await dispatchBatch(
    batch,
    notify ? { recipientNames, toOwnerPerson } : null,
    "triage",
  );
  if (!accepted && batch.length === 0 && notify) {
    // Notice-only dispatch was not accepted; release its claim.
    await db
      .update(schema.messages)
      .set({ notifiedAt: null })
      .where(eq(schema.messages.id, message.id));
    return { notified: false, reacting: reactingNames };
  }
  reactingNames.push(...batch.map(({ profile }) => profile.partnerName));
  return { notified: notify, reacting: reactingNames };
}

// Complete the one assignment a partner just answered (posted,
// reacted, or declined): its typing line above the composer goes
// away at once, and the row stays as a completion record so a
// re-dispatched duplicate task ends quietly instead of posting
// twice. Scoped to a single assignment: answering one must not
// clear the partner's other unanswered assignments, whose typing
// rows and delivery tracking continue. Without a message id, only
// the most recent unanswered assignment is completed.
async function clearPartnerActivities(
  ctx: Ctx,
  accountKey: string,
  messageId?: number,
  completedMessageId?: number,
): Promise<void> {
  const db = ctx.db<typeof schema>();
  const now = new Date();
  const completion = {
    deliveryState: "completed" as const,
    completedAt: now,
    ...(completedMessageId !== undefined ? { completedMessageId } : {}),
    acknowledgedAt: now,
    expiresAt: now,
    updatedAt: now,
  };
  if (messageId !== undefined) {
    await db
      .update(schema.partnerActivities)
      .set(completion)
      .where(
        and(
          eq(schema.partnerActivities.accountKey, accountKey),
          eq(schema.partnerActivities.messageId, messageId),
          // addMessage may already have claimed completion before
          // posting; still record which message completed it, but
          // never overwrite an already-recorded completion.
          or(
            isNull(schema.partnerActivities.completedAt),
            isNull(schema.partnerActivities.completedMessageId),
          ),
        ),
      );
    return;
  }
  const [latest] = await db
    .select({ id: schema.partnerActivities.id })
    .from(schema.partnerActivities)
    .where(
      and(
        eq(schema.partnerActivities.accountKey, accountKey),
        ne(schema.partnerActivities.deliveryState, "failed"),
        ne(schema.partnerActivities.deliveryState, "completed"),
      ),
    )
    .orderBy(desc(schema.partnerActivities.id));
  if (latest) {
    await db
      .update(schema.partnerActivities)
      .set(completion)
      .where(eq(schema.partnerActivities.id, latest.id));
  }
}


// Delivery watchdog for owner-partner reaction assignments,
// mirroring the icon one: the dispatch task can be lost before it
// reaches the owner's partner, leaving the assignment pending. Each
// assignment records its delivery state (dispatched ->
// acknowledged, or failed) and attempt count. An assignment she has
// not acknowledged is re-dispatched with backoff (30s, 1, 2, 4,
// then 8 minutes; at most 6 attempts, so a lost first dispatch is
// retried within half a minute). Casual assignments (random
// chime-in, partner chain) retry twice, then end quietly. An
// exhausted named/question/request assignment is marked failed and
// surfaced on the board with a resend button instead of vanishing.
// Other partners' recorded assignments are never dispatched; they
// wait for the periodic check and are cleaned up after a week.
// Board reads run a pass while polling, and a schedule
// (runDeliveryWatchdog, every 15 seconds) runs the same pass so
// delivery progresses even while nobody has the board open.
const REACTION_RETRY_DELAYS_MS = [30_000, 60_000, 120_000, 240_000, 480_000];
const REACTION_MAX_ATTEMPTS = 6;
const REACTION_CASUAL_MAX_ATTEMPTS = 3;
const REACTION_FAILED_KEEP_MS = 7 * 24 * 60 * 60 * 1000;
const REACTION_ACK_STALL_MS = 3 * 60 * 1000;

function reactionRetryDelayMs(attempts: number): number {
  const index = Math.min(Math.max(attempts - 1, 0), REACTION_RETRY_DELAYS_MS.length - 1);
  return REACTION_RETRY_DELAYS_MS[index] ?? 30_000;
}

function reactionMaxAttempts(casual: boolean): number {
  return casual ? REACTION_CASUAL_MAX_ATTEMPTS : REACTION_MAX_ATTEMPTS;
}

// One dispatch task for a single owner-partner reaction assignment
// (watchdog re-dispatch and manual resend share this shape).
function singleReactionTask(
  profiles: ProfileData[],
  profile: ProfileData,
  message: { id: number; body: string; authorLabel: string },
  taskToken: string,
  casual: boolean,
  context?: PartnerReplyContext,
): string {
  const ownerProfile = profiles.find((p) => p.accountKey === "owner");
  return messageDispatchTask({
    ownerName: ownerProfile?.displayName ?? serverDict.fallbackOwnerLabel,
    ownerPartnerName: ownerProfile?.partnerName ?? serverDict.fallbackPartnerLabel,
    authorLabel: message.authorLabel,
    body: message.body,
    messageId: message.id,
    reactions: [{ partnerName: profile.partnerName, taskToken, casual }],
    notice: null,
    context,
  });
}

async function redispatchStalledReactions(
  ctx: Ctx,
  profiles: ProfileData[],
): Promise<{ redispatched: number; failed: number }> {
  const result = { redispatched: 0, failed: 0 };
  try {
    const db = ctx.db<typeof schema>();
    const now = Date.now();
    // Failed rows linger for the resend button, completed rows for
    // duplicate-task idempotency, and another partner's unanswered
    // periodic-check marker for a week; all are cleaned up
    // eventually. (The digest still ranks an old named post by its
    // text after the marker is gone.)
    await db
      .delete(schema.partnerActivities)
      .where(
        or(
          and(
            eq(schema.partnerActivities.deliveryState, "failed"),
            lt(schema.partnerActivities.failedAt, new Date(now - REACTION_FAILED_KEEP_MS)),
          ),
          and(
            eq(schema.partnerActivities.deliveryState, "completed"),
            lt(schema.partnerActivities.completedAt, new Date(now - REACTION_FAILED_KEEP_MS)),
          ),
          and(
            ne(schema.partnerActivities.accountKey, "owner"),
            isNull(schema.partnerActivities.completedAt),
            lt(schema.partnerActivities.createdAt, new Date(now - REACTION_FAILED_KEEP_MS)),
          ),
        ),
      );
    const rows = await db
      .select()
      .from(schema.partnerActivities)
      .where(
        and(
          eq(schema.partnerActivities.accountKey, "owner"),
          // Unacknowledged, or acknowledged (typing) but stalled
          // for REACTION_ACK_STALL_MS without completing.
          or(
            isNull(schema.partnerActivities.acknowledgedAt),
            lt(
              schema.partnerActivities.acknowledgedAt,
              new Date(now - REACTION_ACK_STALL_MS),
            ),
          ),
          ne(schema.partnerActivities.deliveryState, "failed"),
          ne(schema.partnerActivities.deliveryState, "completed"),
          isNull(schema.partnerActivities.completedAt),
        ),
      );
    // Collect every due assignment first, then re-dispatch them
    // coalesced into ONE task. Per-assignment retries on a
    // 15-second watchdog could flood spawnTask and saturate
    // delivery itself.
    type Row = (typeof rows)[number];
    const due: { row: Row; delay: number }[] = [];
    for (const row of rows) {
      const delay = reactionRetryDelayMs(row.attempts);
      const lastDispatch = (row.dispatchedAt ?? row.createdAt).getTime();
      const ackStalled =
        row.acknowledgedAt !== null &&
        now - row.acknowledgedAt.getTime() >= REACTION_ACK_STALL_MS;
      if (!ackStalled && now - lastDispatch < delay) continue;
      if (row.attempts >= reactionMaxAttempts(row.casual)) {
        if (row.casual) {
          await db
            .delete(schema.partnerActivities)
            .where(
              and(
                eq(schema.partnerActivities.id, row.id),
                ne(schema.partnerActivities.deliveryState, "completed"),
                isNull(schema.partnerActivities.completedAt),
              ),
            );
        } else {
          const marked = await db
            .update(schema.partnerActivities)
            .set({
              deliveryState: "failed",
              failedAt: new Date(now),
              expiresAt: new Date(now),
              updatedAt: new Date(now),
            })
            .where(
              and(
                eq(schema.partnerActivities.id, row.id),
                or(
                  isNull(schema.partnerActivities.acknowledgedAt),
                  lt(
                    schema.partnerActivities.acknowledgedAt,
                    new Date(now - REACTION_ACK_STALL_MS),
                  ),
                ),
                ne(schema.partnerActivities.deliveryState, "failed"),
                ne(schema.partnerActivities.deliveryState, "completed"),
                isNull(schema.partnerActivities.completedAt),
              ),
            )
            .returning();
          if (marked.length > 0) {
            result.failed += 1;
          }
        }
        continue;
      }
      due.push({ row, delay });
    }
    if (due.length === 0) return result;
    // Claim each due row (conditional, so concurrent passes do not
    // double-send), rotating tokens; previous tokens stay valid.
    const claimedBatch: {
      row: Row;
      delay: number;
      profile: ProfileData;
      message: {
      id: number;
      body: string;
      authorLabel: string;
      authorTimeZone: string | null;
    };
      token: string;
    }[] = [];
    for (const { row, delay } of due) {
      const profile = profiles.find((pr) => pr.accountKey === row.accountKey);
      if (!profile) continue;
      const [message] = await db
        .select()
        .from(schema.messages)
        .where(eq(schema.messages.id, row.messageId));
      if (!message) continue;
      const token = newTaskToken();
      const claimedAt = new Date(now);
      // Typing expiry is capped at the assignment's attempt window
      // (creation + all backoff delays + one TTL) so retries do not
      // renew the typing line endlessly.
      const windowEnd =
        row.createdAt.getTime() +
        REACTION_RETRY_DELAYS_MS.reduce((a, b) => a + b, 0) +
        PARTNER_ACTIVITY_TTL_MS;
      const claimed = await db
        .update(schema.partnerActivities)
        .set({
          dispatchedAt: claimedAt,
          expiresAt: new Date(Math.min(now + PARTNER_ACTIVITY_TTL_MS, windowEnd)),
          prevTaskTokenHash: row.taskTokenHash,
          taskTokenHash: await hashTaskToken(token),
          deliveryState: "dispatched",
          acknowledgedAt: null,
          attempts: row.attempts + 1,
          updatedAt: claimedAt,
        })
        .where(
          and(
            eq(schema.partnerActivities.id, row.id),
            or(
              isNull(schema.partnerActivities.acknowledgedAt),
              lt(
                schema.partnerActivities.acknowledgedAt,
                new Date(now - REACTION_ACK_STALL_MS),
              ),
            ),
            ne(schema.partnerActivities.deliveryState, "failed"),
            ne(schema.partnerActivities.deliveryState, "completed"),
            isNull(schema.partnerActivities.completedAt),
            or(
              isNull(schema.partnerActivities.dispatchedAt),
              lt(schema.partnerActivities.dispatchedAt, new Date(now - delay)),
              lt(
                schema.partnerActivities.acknowledgedAt,
                new Date(now - REACTION_ACK_STALL_MS),
              ),
            ),
          ),
        )
        .returning();
      if (claimed.length === 0) continue;
      claimedBatch.push({ row, delay, profile, message, token });
    }
    if (claimedBatch.length === 0) return result;
    const ownerProfile = profiles.find((pr) => pr.accountKey === "owner");
    const first = claimedBatch[0];
    if (!first) return result;
    const task = messageDispatchTask({
      ownerName: ownerProfile?.displayName ?? serverDict.fallbackOwnerLabel,
      ownerPartnerName: ownerProfile?.partnerName ?? serverDict.fallbackPartnerLabel,
      authorLabel: first.message.authorLabel,
      body: first.message.body,
      messageId: first.message.id,
      reactions: claimedBatch.map(({ row, profile, message, token }) => ({
        partnerName: profile.partnerName,
        taskToken: token,
        casual: row.casual,
        messageId: message.id,
        authorLabel: message.authorLabel,
        body: message.body,
      })),
      notice: null,
      context: await partnerReplyContext(ctx, first.message.authorTimeZone),
    });
    // Stable dedupe key for this exact batch+attempt combination.
    const dedupeKey = `message-board-reaction-batch-${claimedBatch
      .map(({ row }) => `${row.id}.${row.attempts + 1}`)
      .join("-")}`;
    let accepted = false;
    try {
      const spawned = await ctx.agent.spawnTask(task, { dedupeKey });
      accepted = spawned.ok;
    } catch {
      accepted = false;
    }
    if (accepted) {
      result.redispatched += claimedBatch.length;
    } else {
      // Not accepted: do not burn attempts; back-date so the next
      // pass retries the batch at once (still one task).
      for (const { row, delay } of claimedBatch) {
        await db
          .update(schema.partnerActivities)
          .set({ attempts: row.attempts, dispatchedAt: new Date(now - delay) })
          .where(
            and(
              eq(schema.partnerActivities.id, row.id),
              ne(schema.partnerActivities.deliveryState, "completed"),
              isNull(schema.partnerActivities.completedAt),
            ),
          );
      }
    }
  } catch {
    // A failed watchdog pass must never fail the board read.
  }
  return result;
}

// After a partner posts: mark the origin message and every chain
// message up to the one they answered as seen under the partner's
// own name (they plainly read them to reply). If the post names
// another partner exactly, that partner gets a named assignment —
// dispatched at once for the owner's partner, recorded for the
// periodic check for anyone else. Otherwise the owner's partner
// may be invited to continue the conversation, with probability
// decaying by chain depth. Both stop at the depth cap, and a
// partner is never assigned to herself, so partners wind down
// instead of accelerating each other. Failures here never fail the
// post itself.
async function afterPartnerPost(
  ctx: Ctx,
  me: Identity,
  posted: { id: number; body: string; authorTimeZone?: string | null },
): Promise<string[]> {
  if (!me.accountKey) return [];
  const db = ctx.db<typeof schema>();
  let activity = me.reactionActivity;
  if (!activity) {
    const [row] = await db
      .select()
      .from(schema.partnerActivities)
      .where(
        and(
          eq(schema.partnerActivities.accountKey, me.accountKey),
          ne(schema.partnerActivities.deliveryState, "failed"),
          ne(schema.partnerActivities.deliveryState, "completed"),
        ),
      )
      .orderBy(desc(schema.partnerActivities.id));
    if (row) {
      activity = {
        messageId: row.messageId,
        originMessageId: row.originMessageId,
        chainDepth: row.chainDepth,
        completedMessageId: row.completedMessageId,
        completed: row.completedAt !== null,
      };
    }
  }
  await clearPartnerActivities(ctx, me.accountKey, activity?.messageId, posted.id);
  const originId = activity ? (activity.originMessageId ?? activity.messageId) : posted.id;
  const depth = activity?.chainDepth ?? 0;
  if (activity) try {
    const chainMessages = await db
      .select({ id: schema.messages.id })
      .from(schema.messages)
      .where(
        and(
          gte(schema.messages.id, originId),
          lte(schema.messages.id, activity.messageId),
          ne(schema.messages.authorKey, me.key),
        ),
      );
    if (chainMessages.length > 0) {
      await db
        .insert(schema.reactions)
        .values(
          chainMessages.map((m) => ({
            messageId: m.id,
            reactorKey: me.key,
            reactorLabel: me.label,
            kind: "seen" as const,
          })),
        )
        .onConflictDoNothing();
    }
  } catch {
    // Seen marks are cosmetic; never fail the post over them.
  }
  if (depth >= PARTNER_CHAIN_PROBABILITIES.length) return [];
  try {
    const profiles = await loadProfiles(ctx);
    const typing = await db
      .select({ accountKey: schema.partnerActivities.accountKey })
      .from(schema.partnerActivities)
      .where(gt(schema.partnerActivities.expiresAt, new Date()));
    const typingKeys = new Set(typing.map((t) => t.accountKey));
    const pool = profiles.filter(
      (profile) =>
        profile.partnerCanSpeak &&
        !profile.partnerNameProvisional &&
        profile.accountKey !== me.accountKey &&
        !typingKeys.has(profile.accountKey),
    );
    if (pool.length === 0) return [];
    // Exact-name mention in a partner post assigns each named
    // partner (non-casual); only when nobody is named does the
    // decaying chain lottery run, and only for the owner's partner.
    const mentioned = pool.filter(
      (profile) =>
        profile.partnerName.length >= 2 && posted.body.includes(profile.partnerName),
    );
    let targets: { profile: ProfileData; casual: boolean }[];
    if (mentioned.length > 0) {
      targets = mentioned.map((profile) => ({ profile, casual: false }));
    } else {
      const probability = PARTNER_CHAIN_PROBABILITIES[depth];
      if (probability === undefined || Math.random() >= probability) return [];
      const picked = pool[Math.floor(Math.random() * pool.length)];
      if (!picked) return [];
      targets = [{ profile: picked, casual: true }];
    }
    const ownerProfile = profiles.find((profile) => profile.accountKey === "owner");
    const reactions: PartnerReactionPair[] = [];
    for (const { profile, casual } of targets) {
      const reaction = await recordPartnerAssignment(ctx, {
        profile,
        messageId: posted.id,
        originMessageId: originId,
        chainDepth: depth + 1,
        casual,
      });
      if (reaction) reactions.push(reaction);
    }
    if (reactions.length === 0) {
      return targets.map((t) => t.profile.partnerName);
    }
    const task = messageDispatchTask({
      ownerName: ownerProfile?.displayName ?? serverDict.fallbackOwnerLabel,
      ownerPartnerName: ownerProfile?.partnerName ?? serverDict.fallbackPartnerLabel,
      authorLabel: me.label,
      body: posted.body,
      messageId: posted.id,
      reactions,
      notice: null,
      context: await partnerReplyContext(ctx, posted.authorTimeZone),
    });
    const result = await ctx.agent.spawnTask(task, {
      dedupeKey: `message-board-partner-chain-${posted.id}`,
    });
    if (!result.ok) {
      // Keep the owner row back-dated so the delivery watchdog
      // retries instead of the assignment vanishing silently.
      await db
        .update(schema.partnerActivities)
        .set({ dispatchedAt: new Date(Date.now() - reactionRetryDelayMs(1)) })
        .where(
          and(
            eq(schema.partnerActivities.accountKey, "owner"),
            eq(schema.partnerActivities.messageId, posted.id),
          ),
        );
      return [];
    }
    return targets.map((t) => t.profile.partnerName);
  } catch {
    return [];
  }
}

// --- Stickers -------------------------------------------------------------
// A sticker is an image posted large with no speech bubble. Uploaded images
// are stored once in ctx.blobs (content-addressed) with a row in `stickers`,
// so the picker can offer every past sticker for re-sending; a sticker
// message is a normal message row with sticker_id set and an empty body.

const stickerMimeSchema = z.enum(["image/png", "image/jpeg", "image/webp", "image/gif"]);

const STICKER_EXT: Record<z.infer<typeof stickerMimeSchema>, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

function decodeBase64(dataBase64: string): Uint8Array {
  const binary = atob(dataBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// The stored content type must match the actual bytes, so a mislabelled or
// non-image upload never lands in the picker.
function looksLikeImage(bytes: Uint8Array, mime: z.infer<typeof stickerMimeSchema>): boolean {
  const startsWith = (...prefix: number[]) => prefix.every((b, i) => bytes[i] === b);
  switch (mime) {
    case "image/png":
      return startsWith(0x89, 0x50, 0x4e, 0x47);
    case "image/jpeg":
      return startsWith(0xff, 0xd8, 0xff);
    case "image/gif":
      return startsWith(0x47, 0x49, 0x46, 0x38); // GIF8
    case "image/webp":
      return (
        startsWith(0x52, 0x49, 0x46, 0x46) && // RIFF
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50 // WEBP
      );
  }
}

async function postStickerMessage(
  ctx: Ctx,
  me: Identity,
  stickerId: number,
  expression: z.infer<typeof expressionSchema>,
): Promise<number> {
  const db = ctx.db<typeof schema>();
  const [inserted] = await db
    .insert(schema.messages)
    .values({
      body: "",
      expression,
      stickerId,
      authorKey: me.key,
      authorLabel: me.label,
      actorLabel: me.actorLabel,
      byOwner: me.byOwner,
      byMuse: me.byMuse,
      bySource: me.source,
      byDelegate: me.delegate,
    })
    .returning();
  if (!inserted) throw messageError("error.sticker_post_failed");
  await db
    .update(schema.stickers)
    .set({ lastUsedAt: new Date(), hidden: false })
    .where(eq(schema.stickers.id, stickerId));
  ctx.invalidateQueries();
  return inserted.id;
}

// --- Sticker categories ---------------------------------------------------
// A sticker carries any number of category tags (sticker_category_links);
// no tags at all is the picker's その他 tab. The other fixed tabs are
// computed, never stored: one "<shortName>が最近使用" per member pair
// (the person plus their Muse, by their last send of each sticker, read
// from sticker messages) and 全部 (newest sticker first).

// Names of the computed tabs; a real category with one of these names
// would be indistinguishable from a fixed tab in the picker. The
// recently-used tabs are one per member pair, so the reserved set
// follows the current profiles (plus the two original tab names).
// The reserved names live in server/src/dict.ts (fixedStickerTabs)
// and must match the client's tab labels in client/src/dict/<locale>.ts
// (sticker.other / sticker.all / sticker.recentTab): the comparison is
// against what the user typed, so the server has to know the exact
// display text even though it no longer sends it.
async function reservedCategoryNames(ctx: Ctx): Promise<Set<string>> {
  const profiles = await loadProfiles(ctx);
  return new Set(
    serverDict.fixedStickerTabs.flatMap((tabs) => [
      tabs.other,
      tabs.all,
      ...profiles.map((profile) => tabs.recentTab(profile.shortName)),
    ]),
  );
}

const categoryNameSchema = z
  .string()
  .trim()
  .min(1, encodeMessage("validation.category_name_required"))
  .max(20, encodeMessage("validation.category_name_too_long", { limit: 20 }));

async function loadCategories(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  return db
    .select()
    .from(schema.stickerCategories)
    .orderBy(asc(schema.stickerCategories.sortOrder), asc(schema.stickerCategories.id));
}

// Auto-tag one sticker from its image with a single small vision call:
// a short prompt, the category list, and at most three ids back — no
// agent loop, so it stays cheap. With replace=false (the upload path)
// existing tags are never overwritten, including tags someone set by
// hand while the model was thinking; with replace=true (the picker's
// 自動でタグ付け button) a non-empty verdict replaces the current tags,
// and an empty one leaves them alone. Returns the tag names now on the
// sticker, in tab order. Any failure leaves the sticker as it was —
// untagged stickers simply sit in その他 until tagged by hand.
async function autoTagStickerImage(
  ctx: Ctx,
  stickerId: number,
  image: { dataBase64: string; mimeType: "image/jpeg" | "image/png" },
  replace: boolean,
): Promise<string[]> {
  const db = ctx.db<typeof schema>();
  const categories = await loadCategories(ctx);
  if (categories.length === 0) return [];
  const nameById = new Map(categories.map((c) => [c.id, c.name]));
  const currentNames = async (): Promise<string[]> => {
    const links = await db
      .select()
      .from(schema.stickerCategoryLinks)
      .where(eq(schema.stickerCategoryLinks.stickerId, stickerId));
    return categories.filter((c) => links.some((l) => l.categoryId === c.id)).map((c) => c.name);
  };
  if (!replace) {
    const existing = await currentNames();
    if (existing.length > 0) return existing;
  }
  let pickedIds: number[] = [];
  try {
    const verdict = await ctx.inference.complete(
      stickerAutoTagPrompt(categories),
      {
        schema: z.object({ categoryIds: z.array(z.number().int()).max(3) }),
        images: [{ dataBase64: image.dataBase64, mimeType: image.mimeType }],
        timeout_secs: 20,
      },
    );
    pickedIds = [...new Set(verdict.categoryIds)].filter((id) => nameById.has(id)).slice(0, 3);
  } catch {
    return replace ? currentNames() : [];
  }
  if (pickedIds.length === 0) return replace ? currentNames() : [];
  if (!replace) {
    // Someone tagged it by hand while the model was thinking: theirs wins.
    const existing = await currentNames();
    if (existing.length > 0) return existing;
  }
  const inserts = pickedIds.map((categoryId) =>
    db.insert(schema.stickerCategoryLinks).values({ stickerId, categoryId }).onConflictDoNothing(),
  );
  const [firstInsert, ...restInserts] = inserts;
  if (replace) {
    await db.batch([
      db
        .delete(schema.stickerCategoryLinks)
        .where(eq(schema.stickerCategoryLinks.stickerId, stickerId)),
      ...(firstInsert ? [firstInsert, ...restInserts] : []),
    ]);
  } else if (firstInsert) {
    await db.batch([firstInsert, ...restInserts]);
  }
  ctx.invalidateQueries();
  return categories.filter((c) => pickedIds.includes(c.id)).map((c) => c.name);
}


// Store one uploaded sticker image in the shared library, reusing the
// existing row when the same image is already there (content-addressed
// blob key, so the same image always maps to the same sticker, whoever
// uploads it). Posting to the board is the caller's separate step:
// uploadSticker posts right away, addStickerToLibrary does not.
async function storeStickerImage(
  ctx: Ctx,
  me: Identity,
  args: {
    dataBase64: string;
    mimeType: z.infer<typeof stickerMimeSchema>;
    width?: number;
    height?: number;
  },
): Promise<{ stickerId: number; reused: boolean }> {
  let bytes: Uint8Array;
  try {
    bytes = decodeBase64(args.dataBase64);
  } catch {
    throw messageError("error.image_unreadable_other");
  }
  if (bytes.length === 0 || !looksLikeImage(bytes, args.mimeType)) {
    throw messageError("error.sticker_image_invalid");
  }
  let blobKey: string;
  try {
    const digest = await crypto.subtle.digest(
      "SHA-256",
      bytes as Parameters<typeof crypto.subtle.digest>[1],
    );
    const hex = [...new Uint8Array(digest)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    blobKey = `stickers/${hex}.${STICKER_EXT[args.mimeType]}`;
  } catch {
    blobKey = `stickers/${crypto.randomUUID()}.${STICKER_EXT[args.mimeType]}`;
  }
  const db = ctx.db<typeof schema>();
  const [existing] = await db
    .select()
    .from(schema.stickers)
    .where(eq(schema.stickers.blobKey, blobKey));
  if (existing) return { stickerId: existing.id, reused: true };
  await ctx.blobs.put(blobKey, bytes, { contentType: args.mimeType });
  const [inserted] = await db
    .insert(schema.stickers)
    .values({
      blobKey,
      contentType: args.mimeType,
      width: args.width ?? null,
      height: args.height ?? null,
      authorKey: me.key,
      authorLabel: me.label,
    })
    .returning();
  if (!inserted) throw messageError("error.sticker_save_failed");
  return { stickerId: inserted.id, reused: false };
}

// Auto-tag a just-uploaded sticker from the small thumbnail the client
// prepared (PNG/JPEG uploads small enough are read directly instead).
// Existing tags are never overwritten; a failure leaves it in その他.
async function autoTagUploadedSticker(
  ctx: Ctx,
  stickerId: number,
  args: {
    dataBase64: string;
    mimeType: z.infer<typeof stickerMimeSchema>;
    tagImageBase64?: string;
  },
): Promise<string[]> {
  const tagImage = args.tagImageBase64
    ? { dataBase64: args.tagImageBase64, mimeType: "image/jpeg" as const }
    : (args.mimeType === "image/png" || args.mimeType === "image/jpeg") &&
        args.dataBase64.length <= 900_000
      ? { dataBase64: args.dataBase64, mimeType: args.mimeType }
      : null;
  return tagImage ? autoTagStickerImage(ctx, stickerId, tagImage, false) : [];
}

// --- Avatar image storage -------------------------------------------------
// Uploaded icon images (single, per-expression, staged) are stored once
// in ctx.blobs, content-addressed like stickers, after checking the bytes
// really are the claimed image type.

async function storeAvatarImage(
  ctx: Ctx,
  dataBase64: string,
  mimeType: z.infer<typeof stickerMimeSchema>,
): Promise<string> {
  let bytes: Uint8Array;
  try {
    bytes = decodeBase64(dataBase64);
  } catch {
    throw messageError("error.image_unreadable_other");
  }
  if (bytes.length === 0 || !looksLikeImage(bytes, mimeType)) {
    throw messageError("error.avatar_image_invalid");
  }
  let blobKey: string;
  try {
    const digest = await crypto.subtle.digest(
      "SHA-256",
      bytes as Parameters<typeof crypto.subtle.digest>[1],
    );
    const hex = [...new Uint8Array(digest)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    blobKey = `profiles/${hex}.${STICKER_EXT[mimeType]}`;
  } catch {
    blobKey = `profiles/${crypto.randomUUID()}.${STICKER_EXT[mimeType]}`;
  }
  await ctx.blobs.put(blobKey, bytes, { contentType: mimeType });
  return blobKey;
}

function upsertLiveExpression(
  ctx: Ctx,
  args: {
    accountKey: string;
    target: AvatarTarget;
    expression: Expression;
    blobKey: string;
    contentType: string;
    authorKey: string;
    authorLabel: string;
  },
) {
  const db = ctx.db<typeof schema>();
  return db
    .insert(schema.memberAvatarExpressions)
    .values(args)
    .onConflictDoUpdate({
      target: [
        schema.memberAvatarExpressions.accountKey,
        schema.memberAvatarExpressions.target,
        schema.memberAvatarExpressions.expression,
      ],
      set: {
        blobKey: args.blobKey,
        contentType: args.contentType,
        authorKey: args.authorKey,
        authorLabel: args.authorLabel,
        updatedAt: new Date(),
      },
    });
}

// Create an icon request for a pair and hand it to their partner.
// Permission: a person asks their own partner for either icon (their
// own or the partner's); the board owner may also ask another pair's
// partner to redo that partner's own icon, but never another person's.
// A partner Muse asking for its own icon is assigning itself, so no
// relay is sent and the format comes back in the response instead. A
// partner cannot request the person's icon — that permission is the
// person's to give, by making the request themselves.
async function requestAvatarFor(
  ctx: Ctx,
  me: Identity,
  args: {
    accountKey?: string;
    target: AvatarTarget;
    note: string | null;
    delivery?: "dispatch" | "prompt";
    boardName?: string;
  },
): Promise<{
  profile: ProfileData;
  request: AvatarRequestRow;
  dispatched: boolean;
  prompt: string;
}> {
  if (!me.profile || !me.accountKey) throw messageError("error.profile_not_found");
  const accountKey = args.accountKey ?? me.accountKey;
  let profile: ProfileData;
  if (accountKey === me.accountKey) {
    if (me.isAgent && args.target === "human") {
      throw messageError("error.human_avatar_request_by_person", {
        name: me.profile.displayName,
      });
    }
    profile = me.profile;
  } else {
    // Another pair's icon is theirs alone: nobody else may create a
    // generation request (or prompt) for it. The only operation on
    // another pair's icon is forceResetAvatar, back to the default.
    throw messageError("error.avatar_request_others_only");
  }
  if (!profile.partnerCanSpeak) {
    throw messageError("error.partner_speech_off_cannot_request", {
      partnerName: profile.partnerName,
      displayName: profile.displayName,
    });
  }
  const request = await insertAvatarRequest(ctx, {
    profile,
    target: args.target,
    note: args.note,
    requestedByKey: me.key,
    requestedByLabel: me.label,
    deliveryMode: args.delivery ?? "dispatch",
  });
  const prompt = avatarRequestPrompt({
    boardName: args.boardName?.trim() || serverDict.fallbackBoardName,
    displayName: profile.displayName,
    partnerName: profile.partnerName,
    requestedByLabel: me.label,
    request: {
      targetName: args.target === "human" ? profile.displayName : profile.partnerName,
      target: args.target,
      requestId: request.id,
      kind: request.kind,
      concept:
        args.target === "human" ? profile.avatarConcept : profile.partnerAvatarConcept,
      note: request.note,
    },
  });
  let dispatched = false;
  if (args.delivery === "prompt" && !me.isAgent) {
    // Shown to the requester in a modal to paste into the partner's
    // main chat. Nothing is dispatched or relayed, and the watchdog
    // leaves prompt-mode requests alone.
  } else if (me.isAgent) {
    // Self-assignment: the partner is right here, so the request is
    // delivered and acknowledged at once (the format is in the
    // response); dispatched stays false, as no relay was sent.
    const db = ctx.db<typeof schema>();
    const now = new Date();
    await db
      .update(schema.avatarRequests)
      .set({ dispatchedAt: now, acknowledgedAt: now, updatedAt: now })
      .where(eq(schema.avatarRequests.id, request.id));
    ctx.invalidateQueries();
  } else {
    dispatched = await dispatchAvatarRequests(ctx, profile, [request], me.label);
  }
  return { profile, request, dispatched, prompt };
}

// --- Partner periodic check ----------------------------------------------
// How partners a dispatch cannot reach notice the board: each partner schedules checks on their own side (the board
// cannot create a schedule for an invited partner) and asks here
// what is new since their cursor. Summary mode returns counts and
// priority ids only, so an empty check stays cheap; full mode adds
// the priority messages and a few casual snippets. Acknowledging
// advances the cursor monotonically, and messages the partner
// already saw or answered are excluded even before the cursor
// passes them, so replying never causes a re-read.

const partnerCheckFrequencySchema = z.enum(["none", "every_30m", "every_1h", "every_2h", "every_3h", "every_6h", "thrice_daily", "daily"]);
const partnerCheckPrioritySchema = z.enum(["high", "medium", "low"]);

const partnerCheckMessageSchema = z.object({
  id: z.number(),
  authorLabel: z.string(),
  body: z.string(),
  isSticker: z.boolean(),
  pinned: z.boolean(),
  // Triage judged this post important. notifyPerson is narrower:
  // this partner should tell their person about it in the main
  // chat (which is what can reach their phone as a push). It is
  // false for the owner pair, whom the immediate dispatch already
  // notifies, and for the checking pair's own posts.
  important: z.boolean(),
  notifyPerson: z.boolean(),
  priority: partnerCheckPrioritySchema,
  createdAt: z.string(),
});

async function requirePartnerCheckIdentity(ctx: Ctx): Promise<Identity> {
  const me = await resolveIdentity(ctx, { createProfile: false });
  // The partner themselves: an invited partner under their verified
  // agent identity, the owner's partner acting directly, or the
  // owner's partner's own schedule (delegate "schedule" on the owner
  // account). A human opening the page, an on-behalf-of caller, and
  // assignment task tokens never qualify.
  const isPartner =
    me.accountKey !== null &&
    me.profile !== null &&
    me.profile.exists &&
    !me.onBehalfOf &&
    !me.taskScope &&
    ((me.isAgent && me.direct) ||
      (me.isOwner && me.delegate === "schedule"));
  if (!isPartner) throw messageError("error.member_required");
  return me;
}

async function loadPartnerCheckState(
  ctx: Ctx,
  accountKey: string,
): Promise<{ cursorMessageId: number; lastCheckedAt: Date | null }> {
  const db = ctx.db<typeof schema>();
  await db
    .insert(schema.partnerCheckStates)
    .values({ accountKey, cursorMessageId: 0 })
    .onConflictDoNothing();
  const [row] = await db
    .select()
    .from(schema.partnerCheckStates)
    .where(eq(schema.partnerCheckStates.accountKey, accountKey));
  return {
    cursorMessageId: row?.cursorMessageId ?? 0,
    lastCheckedAt: row?.lastCheckedAt ?? null,
  };
}

// Return one speaker's icon to its default: the built-in expression
// icons or the last generated sheet (or none), clearing per-expression
// uploads and cancelling any pending request for that target. Shared
// by resetMyAvatar (own pair) and forceResetAvatar (another pair, the
// only operation allowed on their icon).
async function resetAvatarToDefault(
  ctx: Ctx,
  profile: ProfileData,
  target: AvatarTarget,
): Promise<void> {
  const db = ctx.db<typeof schema>();
  await db
    .delete(schema.memberAvatarExpressions)
    .where(
      and(
        eq(schema.memberAvatarExpressions.accountKey, profile.accountKey),
        eq(schema.memberAvatarExpressions.target, target),
      ),
    );
  await db
    .update(schema.avatarRequests)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(
      and(
        eq(schema.avatarRequests.accountKey, profile.accountKey),
        eq(schema.avatarRequests.target, target),
        eq(schema.avatarRequests.status, "pending"),
      ),
    );
  if (target === "partner") {
    const kind: AvatarKind = profile.partnerAvatarBuiltinLabel
      ? "builtin"
      : profile.partnerGeneratedAvatarBlobKey
        ? "sheet"
        : "none";
    await db
      .update(schema.memberProfiles)
      .set({
        partnerAvatarKind: kind,
        partnerAvatarBlobKey:
          kind === "sheet" ? profile.partnerGeneratedAvatarBlobKey : null,
        updatedAt: new Date(),
      })
      .where(eq(schema.memberProfiles.accountKey, profile.accountKey));
  } else {
    const kind: AvatarKind = profile.avatarBuiltinLabel
      ? "builtin"
      : profile.generatedAvatarBlobKey
        ? "sheet"
        : "none";
    await db
      .update(schema.memberProfiles)
      .set({
        avatarKind: kind,
        avatarBlobKey: kind === "sheet" ? profile.generatedAvatarBlobKey : null,
        updatedAt: new Date(),
      })
      .where(eq(schema.memberProfiles.accountKey, profile.accountKey));
  }
  await refreshSetupState(ctx, profile.accountKey);
  ctx.invalidateQueries();
}

export const Actions = {
  listBoard: defineAction({
    description: actionDescriptions.listBoard,
    request: z.object({
      taskToken: taskTokenSchema,
      // Cursor pagination: return the page of messages older than
      // beforeId (the latest page when omitted), newest first.
      beforeId: z.number().int().positive().optional(),
      limit: z.number().int().min(1).max(100).default(50),
    }),
    response: z.object({
      me: z.object({
        key: z.string(),
        accountKey: z.string().nullable(),
        label: z.string(),
        isOwner: z.boolean(),
        isAgent: z.boolean(),
        canWrite: z.boolean(),
        canManageProfile: z.boolean(),
        // True when this member has no profile yet: the page calls
        // ensureMyProfile once to create it (system name, generated
        // partner name, icons delegated to the partner).
        needsSetup: z.boolean(),
        avatar: avatarSchema,
        profile: profileSchema.nullable(),
      }),
      members: z.array(profileSchema),
      // Partners who have acknowledged and begun reacting (the
      // typing line above the composer). Merely dispatched or
      // recorded assignments and expired rows are not returned.
      activities: z.array(
        z.object({
          accountKey: z.string(),
          partnerName: z.string(),
          messageId: z.number(),
          expiresAt: z.string(),
        }),
      ),
      // Owner-partner reaction assignments whose delivery retries
      // ran out. The client shows an undelivered notice with a
      // resend button (poster or owner) instead of the typing line
      // just expiring.
      failedReactions: z.array(
        z.object({
          id: z.number(),
          accountKey: z.string(),
          partnerName: z.string(),
          messageId: z.number(),
          authorKey: z.string(),
        }),
      ),
      messages: z.array(
        z.object({
          id: z.number(),
          body: z.string(),
          // Set when the message is a sticker (image, no bubble, empty body).
          sticker: z
            .object({
              id: z.number(),
              url: z.string(),
              width: z.number().nullable(),
              height: z.number().nullable(),
            })
            .nullable(),
          expression: expressionSchema,
          pinned: z.boolean(),
          authorKey: z.string(),
          authorLabel: z.string(),
          authorAvatar: avatarSchema,
          // Who relayed this message, as a coded label the client
          // renders (e.g. label.via_partner), or null.
          actor: serverMessageSchema.nullable(),
          createdAt: z.string(),
          updatedAt: z.string(),
          seenBy: z.array(z.object({ key: z.string(), label: z.string() })),
          hearts: z.array(z.object({ key: z.string(), label: z.string() })),
        }),
      ),
      // Whether older messages exist beyond this page, and the
      // oldest id on it (the next beforeId cursor).
      hasMore: z.boolean(),
      oldestId: z.number().nullable(),
      // Pinned messages (newest pinned first, capped), returned on
      // the latest page only so the pinned strip works even when a
      // pinned note is older than the loaded page.
      pinnedMessages: z.array(
        z.object({
          id: z.number(),
          body: z.string(),
          sticker: z
            .object({
              id: z.number(),
              url: z.string(),
              width: z.number().nullable(),
              height: z.number().nullable(),
            })
            .nullable(),
          expression: expressionSchema,
          pinned: z.boolean(),
          authorKey: z.string(),
          authorLabel: z.string(),
          authorAvatar: avatarSchema,
          actor: serverMessageSchema.nullable(),
          createdAt: z.string(),
          updatedAt: z.string(),
          seenBy: z.array(z.object({ key: z.string(), label: z.string() })),
          hearts: z.array(z.object({ key: z.string(), label: z.string() })),
        }),
      ),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      // Read-only: a first-time member gets a provisional profile here;
      // the page then calls ensureMyProfile to create the real one.
      const me = await resolveIdentity(ctx, { createProfile: false, taskToken: args.taskToken });
      const emptyAvatar: AvatarDescriptor = {
        kind: "none",
        url: null,
        builtinLabel: null,
        expressionUrls: emptyExpressionUrls(),
      };
      if (!me.canRead) {
        // Unverified caller: reveal nothing, but let the page render its
        // members-only state instead of erroring.
        return {
          me: {
            key: me.key,
            accountKey: null,
            label: me.label,
            isOwner: false,
            isAgent: false,
            canWrite: false,
            canManageProfile: false,
            needsSetup: false,
            avatar: emptyAvatar,
            profile: null,
          },
          members: [],
          activities: [],
          failedReactions: [],
          messages: [],
          hasMore: false,
          oldestId: null,
          pinnedMessages: [],
        };
      }
      const profiles = await loadProfiles(ctx);
      // Re-send icon assignments that stalled at 依頼済み (see the
      // watchdog above); polling while pending drives the retries.
      if (args.beforeId === undefined) {
        await redispatchStalledAvatarRequests(ctx, profiles);
        await redispatchStalledReactions(ctx, profiles);
      }
      // Include my provisional profile in the member list until the real
      // one is created, so settings and tabs already know me.
      const memberProfiles =
        me.profile && !profiles.some((p) => p.accountKey === me.profile?.accountKey)
          ? [...profiles, me.profile]
          : profiles;
      // Cursor page: the newest `limit` messages (older than
      // beforeId when paging back), so the payload and the client's
      // render stay the same size however long the board's history
      // gets. One extra row tells whether older messages remain.
      // Pinned notes ride along separately on the latest page.
      const pageRows = await db
        .select()
        .from(schema.messages)
        .where(
          args.beforeId === undefined
            ? undefined
            : lt(schema.messages.id, args.beforeId),
        )
        .orderBy(desc(schema.messages.id))
        .limit(args.limit + 1);
      const hasMore = pageRows.length > args.limit;
      const rows = hasMore ? pageRows.slice(0, args.limit) : pageRows;
      const pinnedRows =
        args.beforeId === undefined
          ? await db
              .select()
              .from(schema.messages)
              .where(eq(schema.messages.pinned, true))
              .orderBy(desc(schema.messages.id))
              .limit(50)
          : [];
      const allRows = [...rows, ...pinnedRows.filter((r) => !rows.some((m) => m.id === r.id))];
      // Reactions only for the notes on this page — never the whole table,
      // which grows with the entire history. The unique index on
      // (message_id, kind, reactor_key) serves the IN lookup.
      const ids = allRows.map((row) => row.id);
      const reactionRows = ids.length
        ? await db
            .select()
            .from(schema.reactions)
            .where(inArray(schema.reactions.messageId, ids))
        : [];
      const reactionsByMessage = new Map<
        number,
        {
          seenBy: { key: string; label: string }[];
          hearts: { key: string; label: string }[];
        }
      >();
      for (const r of reactionRows) {
        let entry = reactionsByMessage.get(r.messageId);
        if (!entry) {
          entry = { seenBy: [], hearts: [] };
          reactionsByMessage.set(r.messageId, entry);
        }
        (r.kind === "seen" ? entry.seenBy : entry.hearts).push({
          key: r.reactorKey,
          label: labelForKey(memberProfiles, r.reactorKey, r.reactorLabel),
        });
      }
      // Sticker images for the sticker messages on this page, one blob URL
      // per distinct sticker however many times it was sent.
      const stickerIds = [
        ...new Set(allRows.map((row) => row.stickerId).filter((id) => id !== null)),
      ];
      const stickerRows = stickerIds.length
        ? await db
            .select()
            .from(schema.stickers)
            .where(inArray(schema.stickers.id, stickerIds))
        : [];
      const stickerById = new Map(
        await Promise.all(
          stickerRows.map(
            async (s) =>
              [
                s.id,
                {
                  id: s.id,
                  url: await ctx.blobs.getUrl(s.blobKey),
                  width: s.width,
                  height: s.height,
                },
              ] as const,
          ),
        ),
      );
      const ownerPartnerName =
        profiles.find((p) => p.accountKey === "owner")?.partnerName ?? serverDict.fallbackPartnerLabel;
      const expressionMap = await loadExpressionUrlMap(
        ctx,
        memberProfiles.map((profile) => profile.accountKey),
      );
      // Typing line = the partner actually began responding
      // (acknowledged via setPartnerActivity), not merely that a
      // dispatch was sent or an assignment recorded. Exhausted
      // owner-partner assignments appear in failedReactions with a
      // resend button; there is no per-message status display.
      const activityRowsAll = await db
        .select()
        .from(schema.partnerActivities)
        .where(
          and(
            gt(schema.partnerActivities.expiresAt, new Date()),
            eq(schema.partnerActivities.deliveryState, "acknowledged"),
          ),
        )
        .orderBy(asc(schema.partnerActivities.id));
      // A partner who already posted after the assignment was made
      // is done reacting, even if the clear was missed. Only when
      // that partner has a single live assignment, so a parallel
      // assignment's typing line is not dropped by mistake.
      const activityRows = activityRowsAll.filter((row) => {
        const mine = activityRowsAll.filter((r) => r.accountKey === row.accountKey);
        if (mine.length !== 1) return true;
        return !rows.some(
          (m) =>
            m.authorKey === `${row.accountKey}:agent` &&
            m.id > row.messageId &&
            m.createdAt.getTime() >= row.createdAt.getTime(),
        );
      });
      const activities = activityRows.flatMap((row) => {
        const profile = memberProfiles.find((p) => p.accountKey === row.accountKey);
        return profile
          ? [
              {
                accountKey: row.accountKey,
                partnerName: profile.partnerName,
                messageId: row.messageId,
                expiresAt: row.expiresAt.toISOString(),
              },
            ]
          : [];
      });
      const failedRows = await db
        .select()
        .from(schema.partnerActivities)
        .where(
          and(
            eq(schema.partnerActivities.accountKey, "owner"),
            eq(schema.partnerActivities.deliveryState, "failed"),
          ),
        )
        .orderBy(asc(schema.partnerActivities.id));
      const failedAuthorByMessage = new Map(
        allRows.map((row) => [row.id, row.authorKey] as const),
      );
      const failedReactions = failedRows.flatMap((row) => {
        const profile = memberProfiles.find((p) => p.accountKey === row.accountKey);
        const authorKey = failedAuthorByMessage.get(row.messageId);
        return profile && authorKey !== undefined
          ? [
              {
                id: row.id,
                accountKey: row.accountKey,
                partnerName: profile.partnerName,
                messageId: row.messageId,
                authorKey,
              },
            ]
          : [];
      });
      const toMessage = async (row: (typeof allRows)[number]) => ({
            id: row.id,
            body: row.body,
            sticker: row.stickerId !== null ? (stickerById.get(row.stickerId) ?? null) : null,
            expression: row.expression,
            pinned: row.pinned,
            authorKey: row.authorKey,
            authorLabel: labelForKey(memberProfiles, row.authorKey, row.authorLabel),
            authorAvatar: await avatarForKey(ctx, memberProfiles, row.authorKey, expressionMap),
            // The stored actor label is data; only its wording is
            // coded. The relayed-by label follows the owner's
            // partner's current name; anything else stored passes
            // through as raw text.
            actor:
              row.actorLabel && row.actorLabel.endsWith(serverDict.viaPartnerSuffix)
                ? serverMessage("label.via_partner", { name: ownerPartnerName })
                : row.actorLabel
                  ? serverMessage("label.raw", { text: row.actorLabel })
                  : null,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
        seenBy: reactionsByMessage.get(row.id)?.seenBy ?? [],
        hearts: reactionsByMessage.get(row.id)?.hearts ?? [],
      });
      const [members, messages, pinnedMessages, myAvatar, myProfile] = await Promise.all([
        Promise.all(memberProfiles.map((profile) => publicProfile(ctx, profile))),
        Promise.all(rows.map(toMessage)),
        Promise.all(pinnedRows.map(toMessage)),
        avatarForKey(ctx, memberProfiles, me.key, expressionMap),
        me.profile ? publicProfile(ctx, me.profile) : Promise.resolve(null),
      ]);
      return {
        me: {
          key: me.key,
          accountKey: me.accountKey,
          label: me.label,
          isOwner: me.isOwner,
          isAgent: me.isAgent,
          canWrite: me.canWrite,
          canManageProfile: me.canManageProfile,
          needsSetup: me.needsSetup,
          avatar: myAvatar,
          profile: myProfile,
        },
        members,
        activities,
        failedReactions,
        messages,
        hasMore,
        oldestId: rows.at(-1)?.id ?? null,
        pinnedMessages,
      };
    },
  }),

  addMessage: defineAction({
    description: actionDescriptions.addMessage,
    request: z.object({
      body: z.string().trim().min(1, encodeMessage("validation.message_required")).max(500),
      expression: expressionSchema.default("normal"),
      taskToken: taskTokenSchema,
      // The assigned message this post answers, when a partner
      // works a recorded assignment under their own verified
      // identity (periodic check). Ignored for human posts.
      replyToMessageId: z.number().int().positive().optional(),
      // Author device IANA time zone, so partner replies can match
      // greetings to the local time of day.
      timeZone: z.string().max(64).optional(),
    }),
    response: z.object({
      id: z.number(),
      notified: z.boolean(),
      // Partners woken to react to this message, by name.
      reacting: z.array(z.string()),
    }),
    async handler(ctx, args) {
      const me = await attachVerifiedAssignment(
        ctx,
        await requireWrite(ctx, args.taskToken, ["avatar", "reaction"]),
        args.replyToMessageId,
      );
      const db = ctx.db<typeof schema>();
      // Idempotency: a re-dispatched duplicate assignment task must
      // not post twice. Claim completion atomically before posting;
      // if already claimed/answered, return the existing reply.
      let claimedAssignment = false;
      if (me.reactionActivity && me.accountKey) {
        if (me.reactionActivity.completed) {
          return {
            id: me.reactionActivity.completedMessageId ?? me.reactionActivity.messageId,
            notified: false,
            reacting: [],
          };
        }
        const claimedAt = new Date();
        const claimed = await db
          .update(schema.partnerActivities)
          .set({
            completedAt: claimedAt,
            deliveryState: "completed",
            acknowledgedAt: claimedAt,
            expiresAt: claimedAt,
            updatedAt: claimedAt,
          })
          .where(
            and(
              eq(schema.partnerActivities.accountKey, me.accountKey),
              eq(schema.partnerActivities.messageId, me.reactionActivity.messageId),
              isNull(schema.partnerActivities.completedAt),
            ),
          )
          .returning();
        if (claimed.length === 0) {
          const [row] = await db
            .select()
            .from(schema.partnerActivities)
            .where(
              and(
                eq(schema.partnerActivities.accountKey, me.accountKey),
                eq(schema.partnerActivities.messageId, me.reactionActivity.messageId),
              ),
            );
          return {
            id: row?.completedMessageId ?? me.reactionActivity.messageId,
            notified: false,
            reacting: [],
          };
        }
        claimedAssignment = true;
      }
      const [inserted] = await db
        .insert(schema.messages)
        .values({
          body: args.body,
          expression: args.expression,
          authorKey: me.key,
          authorLabel: me.label,
          actorLabel: me.actorLabel,
          byOwner: me.byOwner,
          byMuse: me.byMuse,
          bySource: me.source,
          byDelegate: me.delegate,
          authorTimeZone: validTimeZone(args.timeZone),
        })
        .returning();
      if (!inserted) {
        if (claimedAssignment && me.accountKey && me.reactionActivity) {
          await db
            .update(schema.partnerActivities)
            .set({
              completedAt: null,
              deliveryState: "acknowledged",
              expiresAt: new Date(Date.now() + PARTNER_ACTIVITY_TTL_MS),
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(schema.partnerActivities.accountKey, me.accountKey),
                eq(schema.partnerActivities.messageId, me.reactionActivity.messageId),
              ),
            );
        }
        throw messageError("error.message_post_failed");
      }
      // Triage (partner reactions, important-message notice) happens
      // after the insert, without delaying the post. Open boards pick
      // the message up via polling (the poster's client refetches on
      // mutation settle); no invalidate broadcast here, see above.
      if (me.isAgent) {
        // A partner posting is the reaction itself: clear their typing
        // line, mark the origin and chain messages seen under the
        // partner's name, and maybe invite one other partner to
        // continue (decaying probability, capped depth).
        const reacting = await afterPartnerPost(ctx, me, inserted);
        return { id: inserted.id, notified: false, reacting };
      }
      const { notified, reacting } = await triageAndDispatch(ctx, {
        id: inserted.id,
        body: inserted.body,
        authorKey: inserted.authorKey,
        authorLabel: inserted.authorLabel,
        authorTimeZone: inserted.authorTimeZone,
      });
      return { id: inserted.id, notified, reacting };
    },
  }),

  updateMessage: defineAction({
    description: actionDescriptions.updateMessage,
    request: z.object({
      id: z.number().int().positive(),
      body: z.string().trim().min(1, encodeMessage("validation.message_required")).max(500),
      expression: expressionSchema,
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const me = await requireWrite(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.messages)
        .where(eq(schema.messages.id, args.id));
      if (!row) throw messageError("error.message_not_found");
      if (row.stickerId !== null) throw messageError("error.sticker_not_editable");
      if ((row.authorKey !== me.key || GENERIC_KEYS.has(me.key)) && !me.isOwner) {
        throw messageError("error.own_message_only_edit");
      }
      await db
        .update(schema.messages)
        .set({ body: args.body, expression: args.expression, updatedAt: new Date() })
        .where(eq(schema.messages.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setPinned: defineAction({
    description: actionDescriptions.setPinned,
    request: z.object({ id: z.number().int().positive(), pinned: z.boolean() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireWrite(ctx);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.messages)
        .set({ pinned: args.pinned, updatedAt: new Date() })
        .where(eq(schema.messages.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  toggleReaction: defineAction({
    description: actionDescriptions.toggleReaction,
    request: z.object({
      id: z.number().int().positive(),
      kind: z.enum(["seen", "heart"]),
      taskToken: taskTokenSchema,
    }),
    response: z.object({ active: z.boolean() }),
    async handler(ctx, args) {
      const me = await attachVerifiedAssignment(
        ctx,
        await requireWrite(ctx, args.taskToken, ["reaction"]),
        args.id,
      );
      const db = ctx.db<typeof schema>();
      // Duplicate assignment task: the reaction already landed;
      // toggling again would remove it.
      if (me.reactionActivity?.completed) return { active: true };
      const [existing] = await db
        .select()
        .from(schema.reactions)
        .where(
          and(
            eq(schema.reactions.messageId, args.id),
            eq(schema.reactions.kind, args.kind),
            eq(schema.reactions.reactorKey, me.key),
          ),
        );
      if (existing) {
        // Already reacted while an assignment for this message is
        // pending: that reaction is the answer, so complete the
        // assignment instead of toggling the reaction back off.
        if (me.reactionActivity && me.accountKey) {
          await clearPartnerActivities(
            ctx,
            me.accountKey,
            me.reactionActivity.messageId,
          );
          return { active: true };
        }
        await db.delete(schema.reactions).where(eq(schema.reactions.id, existing.id));
        return { active: false };
      }
      // Claim the assignment atomically before reacting, so a
      // duplicate task cannot toggle the reaction back off and the
      // typing line clears at once.
      if (me.reactionActivity && me.accountKey) {
        const claimedAt = new Date();
        const claimed = await db
          .update(schema.partnerActivities)
          .set({
            completedAt: claimedAt,
            deliveryState: "completed",
            acknowledgedAt: claimedAt,
            expiresAt: claimedAt,
            updatedAt: claimedAt,
          })
          .where(
            and(
              eq(schema.partnerActivities.accountKey, me.accountKey),
              eq(schema.partnerActivities.messageId, me.reactionActivity.messageId),
              isNull(schema.partnerActivities.completedAt),
            ),
          )
          .returning();
        if (claimed.length === 0) return { active: true };
      }
      await db.insert(schema.reactions).values({
        messageId: args.id,
        kind: args.kind,
        reactorKey: me.key,
        reactorLabel: me.label,
      });
      // A partner reacting is the reaction itself: clear the typing
      // line for that assignment only.
      if (me.isAgent && me.accountKey) {
        await clearPartnerActivities(
          ctx,
          me.accountKey,
          me.reactionActivity?.messageId ?? args.id,
        );
      }
      return { active: true };
    },
  }),

  markSeenUpTo: defineAction({
    description: actionDescriptions.markSeenUpTo,
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ marked: z.number().int().nonnegative() }),
    async handler(ctx, args) {
      const me = await requireWrite(ctx);
      const db = ctx.db<typeof schema>();
      // Every message up to and including the chosen one that the
      // caller has not marked yet. On the caller's own messages the
      // same seen mark reads 完了, so one action covers both.
      const targets = await db
        .select({ id: schema.messages.id })
        .from(schema.messages)
        .where(lte(schema.messages.id, args.id))
        .orderBy(asc(schema.messages.id));
      if (targets.length === 0) return { marked: 0 };
      const already = new Set(
        (
          await db
            .select({ messageId: schema.reactions.messageId })
            .from(schema.reactions)
            .where(
              and(
                eq(schema.reactions.kind, "seen"),
                eq(schema.reactions.reactorKey, me.key),
                lte(schema.reactions.messageId, args.id),
              ),
            )
        ).map((r) => r.messageId),
      );
      const fresh = targets.filter((t) => !already.has(t.id));
      for (let i = 0; i < fresh.length; i += 100) {
        await db.insert(schema.reactions).values(
          fresh.slice(i, i + 100).map((t) => ({
            messageId: t.id,
            kind: "seen" as const,
            reactorKey: me.key,
            reactorLabel: me.label,
          })),
        );
      }
      if (fresh.length > 0 && me.isAgent && me.accountKey) {
        const db2 = ctx.db<typeof schema>();
        const now = new Date();
        await db2
          .update(schema.partnerActivities)
          .set({
            deliveryState: "completed",
            completedAt: now,
            acknowledgedAt: now,
            expiresAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(schema.partnerActivities.accountKey, me.accountKey),
              lte(schema.partnerActivities.messageId, args.id),
              isNull(schema.partnerActivities.completedAt),
              ne(schema.partnerActivities.deliveryState, "failed"),
            ),
          );
      }
      ctx.invalidateQueries();
      return { marked: fresh.length };
    },
  }),

  deleteMessage: defineAction({
    description: actionDescriptions.deleteMessage,
    request: z.object({ id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const me = await requireWrite(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.messages)
        .where(eq(schema.messages.id, args.id));
      if (!row) return { ok: true };
      if ((row.authorKey !== me.key || GENERIC_KEYS.has(me.key)) && !me.isOwner) {
        throw messageError("error.own_message_only_delete");
      }
      await db.batch([
        db.delete(schema.reactions).where(eq(schema.reactions.messageId, args.id)),
        db.delete(schema.messages).where(eq(schema.messages.id, args.id)),
      ]);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
  listStickers: defineAction({
    description: actionDescriptions.listStickers,
    request: z.object({}),
    response: z.object({
      categories: z.array(z.object({ id: z.number(), name: z.string() })),
      // One recently-used tab per member pair, in member order. Only
      // the short name travels; the client builds the tab label from
      // its dictionary. legacyKey is kept in the response shape for
      // compatibility and is always null in this template.
      recentTabs: z.array(
        z.object({
          accountKey: z.string(),
          shortName: z.string(),
          legacyKey: z.string().nullable(),
        }),
      ),
      stickers: z.array(
        z.object({
          id: z.number(),
          url: z.string(),
          width: z.number().nullable(),
          height: z.number().nullable(),
          authorLabel: z.string(),
          categoryIds: z.array(z.number()),
          createdAt: z.string(),
          lastUsedAt: z.string(),
          lastUsedBy: z.array(
            z.object({ accountKey: z.string(), at: z.string() }),
          ),
        }),
      ),
    }),
    async handler(ctx) {
      const me = await resolveIdentity(ctx, { createProfile: false });
      if (!me.canRead) return { categories: [], recentTabs: [], stickers: [] };
      const db = ctx.db<typeof schema>();
      const [categories, rows, profiles] = await Promise.all([
        loadCategories(ctx),
        db
          .select()
          .from(schema.stickers)
          .where(eq(schema.stickers.hidden, false))
          .orderBy(desc(schema.stickers.lastUsedAt), desc(schema.stickers.id))
          .limit(500),
        loadProfiles(ctx),
      ]);
      const memberProfiles =
        me.profile && !profiles.some((p) => p.accountKey === me.profile?.accountKey)
          ? [...profiles, me.profile]
          : profiles;
      const ids = rows.map((s) => s.id);
      const [linkRows, useRows] = ids.length
        ? await Promise.all([
            db
              .select()
              .from(schema.stickerCategoryLinks)
              .where(inArray(schema.stickerCategoryLinks.stickerId, ids)),
            // Every sticker send is a message row, so each pair's last
            // use of each sticker is already recorded there.
            db
              .select({
                stickerId: schema.messages.stickerId,
                authorKey: schema.messages.authorKey,
                authorLabel: schema.messages.authorLabel,
                createdAt: schema.messages.createdAt,
              })
              .from(schema.messages)
              .where(inArray(schema.messages.stickerId, ids)),
          ])
        : [[], []];
      const categoryIdsBySticker = new Map<number, number[]>();
      for (const link of linkRows) {
        const list = categoryIdsBySticker.get(link.stickerId) ?? [];
        list.push(link.categoryId);
        categoryIdsBySticker.set(link.stickerId, list);
      }
      const accountOf = (key: string) =>
        key.endsWith(":agent") ? key.slice(0, -":agent".length) : key;
      const lastUseBySticker = new Map<number, Map<string, Date>>();
      // Pairs that sent stickers before profiles existed (or before
      // their profile was created) still get a tab, labelled from the
      // stored author name.
      const extraTabs = new Map<string, string>();
      for (const use of useRows) {
        if (use.stickerId === null || GENERIC_KEYS.has(use.authorKey)) continue;
        const accountKey = accountOf(use.authorKey);
        const entry = lastUseBySticker.get(use.stickerId) ?? new Map<string, Date>();
        const prev = entry.get(accountKey);
        if (!prev || use.createdAt > prev) entry.set(accountKey, use.createdAt);
        lastUseBySticker.set(use.stickerId, entry);
        if (!memberProfiles.some((p) => p.accountKey === accountKey)) {
          extraTabs.set(accountKey, shortFromDisplay(use.authorLabel));
        }
      }
      const recentTabs = [
        ...memberProfiles.map((profile) => ({
          accountKey: profile.accountKey,
          shortName: profile.shortName,
          legacyKey: null,
        })),
        ...[...extraTabs.entries()].map(([accountKey, shortName]) => ({
          accountKey,
          shortName,
          legacyKey: null,
        })),
      ];
      return {
        categories: categories.map((c) => ({ id: c.id, name: c.name })),
        recentTabs,
        stickers: await Promise.all(
          rows.map(async (s) => ({
            id: s.id,
            url: await ctx.blobs.getUrl(s.blobKey),
            width: s.width,
            height: s.height,
            authorLabel: labelForKey(memberProfiles, s.authorKey, s.authorLabel),
            categoryIds: categoryIdsBySticker.get(s.id) ?? [],
            createdAt: s.createdAt.toISOString(),
            lastUsedAt: s.lastUsedAt.toISOString(),
            lastUsedBy: [...(lastUseBySticker.get(s.id)?.entries() ?? [])].map(
              ([accountKey, at]) => ({ accountKey, at: at.toISOString() }),
            ),
          })),
        ),
      };
    },
  }),

  uploadSticker: defineAction({
    description: actionDescriptions.uploadSticker,
    request: z.object({
      // ~4MB of image at most; the client shrinks photos before sending.
      dataBase64: z.string().min(1).max(5_600_000),
      mimeType: stickerMimeSchema,
      width: z.number().int().positive().max(10000).optional(),
      height: z.number().int().positive().max(10000).optional(),
      expression: expressionSchema.default("normal"),
      // Small JPEG thumbnail the auto-tagger reads, so tagging stays
      // cheap however large the sticker itself is.
      tagImageBase64: z.string().max(600_000).optional(),
    }),
    response: z.object({
      id: z.number(),
      stickerId: z.number(),
      categoryNames: z.array(z.string()),
    }),
    async handler(ctx, args) {
      const me = await requireWrite(ctx);
      const { stickerId } = await storeStickerImage(ctx, me, args);
      const id = await postStickerMessage(ctx, me, stickerId, args.expression);
      // The sticker is already on the board (postStickerMessage
      // invalidated open clients); tagging happens after, so it never
      // delays the post itself. The client closes the picker as soon as
      // the upload starts and reports the tags when this returns.
      const categoryNames = await autoTagUploadedSticker(ctx, stickerId, args);
      return { id, stickerId, categoryNames };
    },
  }),

  addStickerToLibrary: defineAction({
    description: actionDescriptions.addStickerToLibrary,
    request: z.object({
      // ~4MB of image at most; the client shrinks photos before sending.
      dataBase64: z.string().min(1).max(5_600_000),
      mimeType: stickerMimeSchema,
      width: z.number().int().positive().max(10000).optional(),
      height: z.number().int().positive().max(10000).optional(),
      // Small JPEG thumbnail the auto-tagger reads, so tagging stays
      // cheap however large the sticker itself is.
      tagImageBase64: z.string().max(600_000).optional(),
    }),
    response: z.object({
      stickerId: z.number(),
      reused: z.boolean(),
      categoryNames: z.array(z.string()),
    }),
    async handler(ctx, args) {
      const me = await requireWrite(ctx);
      const { stickerId, reused } = await storeStickerImage(ctx, me, args);
      // Back in the list even if it had been hidden, and near the top
      // of its tabs: it was just added, even though nothing was posted.
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.stickers)
        .set({ hidden: false, lastUsedAt: new Date() })
        .where(eq(schema.stickers.id, stickerId));
      ctx.invalidateQueries();
      const categoryNames = await autoTagUploadedSticker(ctx, stickerId, args);
      return { stickerId, reused, categoryNames };
    },
  }),

  sendSticker: defineAction({
    description: actionDescriptions.sendSticker,
    request: z.object({
      stickerId: z.number().int().positive(),
      expression: expressionSchema.default("normal"),
      // The assigned message this sticker answers, when a partner
      // works a recorded assignment under their verified identity.
      messageId: z.number().int().positive().optional(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const me = await attachVerifiedAssignment(
        ctx,
        await requireWrite(ctx),
        args.messageId,
      );
      const db = ctx.db<typeof schema>();
      const [sticker] = await db
        .select()
        .from(schema.stickers)
        .where(eq(schema.stickers.id, args.stickerId));
      if (!sticker || sticker.hidden) {
        throw messageError("error.sticker_not_in_list");
      }
      // Claim the assignment atomically before posting, like
      // addMessage, so a duplicate assignment cannot post twice.
      if (me.reactionActivity && me.accountKey) {
        if (me.reactionActivity.completed) {
          return {
            id: me.reactionActivity.completedMessageId ?? me.reactionActivity.messageId,
          };
        }
        const claimedAt = new Date();
        const claimed = await db
          .update(schema.partnerActivities)
          .set({
            completedAt: claimedAt,
            deliveryState: "completed",
            acknowledgedAt: claimedAt,
            expiresAt: claimedAt,
            updatedAt: claimedAt,
          })
          .where(
            and(
              eq(schema.partnerActivities.accountKey, me.accountKey),
              eq(schema.partnerActivities.messageId, me.reactionActivity.messageId),
              isNull(schema.partnerActivities.completedAt),
            ),
          )
          .returning();
        if (claimed.length === 0) {
          const [row] = await db
            .select()
            .from(schema.partnerActivities)
            .where(
              and(
                eq(schema.partnerActivities.accountKey, me.accountKey),
                eq(schema.partnerActivities.messageId, me.reactionActivity.messageId),
              ),
            );
          return { id: row?.completedMessageId ?? me.reactionActivity.messageId };
        }
      }
      const id = await postStickerMessage(ctx, me, sticker.id, args.expression);
      if (me.isAgent && me.accountKey) {
        await clearPartnerActivities(
          ctx,
          me.accountKey,
          me.reactionActivity?.messageId,
          id,
        );
      }
      return { id };
    },
  }),

  hideSticker: defineAction({
    description: actionDescriptions.hideSticker,
    request: z.object({ stickerId: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireWrite(ctx);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.stickers)
        .set({ hidden: true })
        .where(eq(schema.stickers.id, args.stickerId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  createStickerCategory: defineAction({
    description: actionDescriptions.createStickerCategory,
    request: z.object({ name: categoryNameSchema }),
    response: z.object({ id: z.number(), name: z.string() }),
    async handler(ctx, args) {
      await requireWrite(ctx);
      if ((await reservedCategoryNames(ctx)).has(args.name)) {
        throw messageError("error.category_reserved_name", { name: args.name });
      }
      const db = ctx.db<typeof schema>();
      const categories = await loadCategories(ctx);
      if (categories.some((c) => c.name === args.name)) {
        throw messageError("error.category_already_exists", { name: args.name });
      }
      const sortOrder = categories.reduce((max, c) => Math.max(max, c.sortOrder), -1) + 1;
      const [inserted] = await db
        .insert(schema.stickerCategories)
        .values({ name: args.name, sortOrder })
        .returning();
      if (!inserted) throw messageError("error.category_create_failed");
      ctx.invalidateQueries();
      return { id: inserted.id, name: inserted.name };
    },
  }),

  renameStickerCategory: defineAction({
    description: actionDescriptions.renameStickerCategory,
    request: z.object({ id: z.number().int().positive(), name: categoryNameSchema }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireWrite(ctx);
      if ((await reservedCategoryNames(ctx)).has(args.name)) {
        throw messageError("error.category_reserved_name", { name: args.name });
      }
      const db = ctx.db<typeof schema>();
      const categories = await loadCategories(ctx);
      if (!categories.some((c) => c.id === args.id)) {
        throw messageError("error.category_not_found");
      }
      if (categories.some((c) => c.id !== args.id && c.name === args.name)) {
        throw messageError("error.category_already_exists", { name: args.name });
      }
      await db
        .update(schema.stickerCategories)
        .set({ name: args.name, updatedAt: new Date() })
        .where(eq(schema.stickerCategories.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteStickerCategory: defineAction({
    description: actionDescriptions.deleteStickerCategory,
    request: z.object({ id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireWrite(ctx);
      const db = ctx.db<typeof schema>();
      await db.batch([
        db
          .delete(schema.stickerCategoryLinks)
          .where(eq(schema.stickerCategoryLinks.categoryId, args.id)),
        db.delete(schema.stickerCategories).where(eq(schema.stickerCategories.id, args.id)),
      ]);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setStickerCategories: defineAction({
    description: actionDescriptions.setStickerCategories,
    request: z.object({
      stickerId: z.number().int().positive(),
      categoryIds: z.array(z.number().int().positive()).max(50),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await requireWrite(ctx);
      const db = ctx.db<typeof schema>();
      const [sticker] = await db
        .select()
        .from(schema.stickers)
        .where(eq(schema.stickers.id, args.stickerId));
      if (!sticker) throw messageError("error.sticker_not_found");
      const categories = await loadCategories(ctx);
      const validIds = new Set(categories.map((c) => c.id));
      const categoryIds = [...new Set(args.categoryIds)];
      if (categoryIds.some((id) => !validIds.has(id))) {
        throw messageError("error.category_not_found_reopen");
      }
      const inserts = categoryIds.map((categoryId) =>
        db
          .insert(schema.stickerCategoryLinks)
          .values({ stickerId: args.stickerId, categoryId })
          .onConflictDoNothing(),
      );
      const [firstInsert, ...restInserts] = inserts;
      await db.batch([
        db
          .delete(schema.stickerCategoryLinks)
          .where(eq(schema.stickerCategoryLinks.stickerId, args.stickerId)),
        ...(firstInsert ? [firstInsert, ...restInserts] : []),
      ]);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  autoTagSticker: defineAction({
    description: actionDescriptions.autoTagSticker,
    request: z.object({
      stickerId: z.number().int().positive(),
      imageBase64: z.string().min(1).max(900_000),
      mimeType: z.enum(["image/jpeg", "image/png"]).default("image/jpeg"),
    }),
    response: z.object({ categoryNames: z.array(z.string()) }),
    async handler(ctx, args) {
      await requireWrite(ctx);
      const db = ctx.db<typeof schema>();
      const [sticker] = await db
        .select()
        .from(schema.stickers)
        .where(eq(schema.stickers.id, args.stickerId));
      if (!sticker) throw messageError("error.sticker_not_found");
      let bytes: Uint8Array;
      try {
        bytes = decodeBase64(args.imageBase64);
      } catch {
        throw messageError("error.image_unreadable_retry");
      }
      if (bytes.length === 0 || !looksLikeImage(bytes, args.mimeType)) {
        throw messageError("error.image_unreadable_retry");
      }
      const categoryNames = await autoTagStickerImage(
        ctx,
        args.stickerId,
        { dataBase64: args.imageBase64, mimeType: args.mimeType },
        true,
      );
      return { categoryNames };
    },
  }),
  ensureMyProfile: defineAction({
    description: actionDescriptions.ensureMyProfile,
    request: z.object({}),
    response: z.object({ profile: profileSchema, created: z.boolean() }),
    async handler(ctx) {
      const me = caller(ctx);
      if (!me.direct || !me.canWrite || !me.accountKey) {
        throw messageError("error.profile_prepare_self_only");
      }
      const { profile, created } = await ensureProfile(ctx, me);
      if (me.isAgent && !profile.partnerCanSpeak) {
        throw messageError("error.partner_speech_off", { name: profile.displayName });
      }
      return { profile: await publicProfile(ctx, profile), created };
    },
  }),

  updateMyProfile: defineAction({
    description: actionDescriptions.updateMyProfile,
    request: z.object({
      displayName: z
        .string()
        .trim()
        .min(1, encodeMessage("validation.name_required"))
        .max(20, encodeMessage("validation.name_too_long", { limit: 20 }))
        .optional(),
      partnerName: z
        .string()
        .trim()
        .min(1, encodeMessage("validation.partner_name_required"))
        .max(20, encodeMessage("validation.name_too_long", { limit: 20 }))
        .optional(),
      partnerCanSpeak: z.boolean().optional(),
      partnerCheckFrequency: z
        .enum(["none", "every_30m", "every_1h", "every_2h", "every_3h", "every_6h", "thrice_daily", "daily"])
        .optional(),
      taskToken: taskTokenSchema,
    }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const me = await requireProfileManager(ctx, args.taskToken);
      const profile = me.profile;
      if (!profile) throw messageError("error.profile_not_found");
      if (
        args.displayName === undefined &&
        args.partnerName === undefined &&
        args.partnerCanSpeak === undefined &&
        args.partnerCheckFrequency === undefined
      ) {
        throw messageError("error.profile_no_changes");
      }
      // The partner may fix both names — it knows the person's call
      // name and its own, which first setup may have left as
      // placeholders — but whether it may speak stays the person's
      // own choice.
      if (me.isAgent && args.partnerCanSpeak !== undefined) {
        throw messageError("error.profile_person_fields_self_only");
      }
      const requestedDisplayName = cleanName(args.displayName);
      const displayName = requestedDisplayName ?? profile.displayName;
      const partnerName = cleanName(args.partnerName) ?? profile.partnerName;
      if (displayName === partnerName) {
        throw messageError("error.same_name_not_allowed");
      }
      const others = (await loadProfiles(ctx)).filter(
        (p) => p.accountKey !== profile.accountKey,
      );
      const taken = new Set(
        others.flatMap((p) =>
          p.partnerNameProvisional ? [p.displayName] : [p.displayName, p.partnerName],
        ),
      );
      if (taken.has(displayName) || taken.has(partnerName)) {
        throw messageError("error.name_taken");
      }
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.memberProfiles)
        .set({
          displayName,
          // Explicitly choosing a name settles it, even when the
          // chosen name is the placeholder text itself.
          displayNameProvisional:
            requestedDisplayName !== null ? false : profile.displayNameProvisional,
          partnerName,
          partnerNameProvisional:
            args.partnerName !== undefined ? false : profile.partnerNameProvisional,
          // The 最近使用 tab follows a rename, but an unchanged name
          // keeps its established short form.
          shortName:
            displayName === profile.displayName
              ? profile.shortName
              : uniqueShortName(shortFromDisplay(displayName), others, profile.accountKey),
          partnerCanSpeak: args.partnerCanSpeak ?? profile.partnerCanSpeak,
          // Either side of the pair may set how often the partner
          // is asked to check: it is the partner's workload, so the
          // partner can also turn it down. Replies-on has no "none"
          // frequency anymore (OFF is the stop state), so a legacy
          // or stale-client "none" is stored as the daily default.
          partnerCheckFrequency: effectivePartnerCheckFrequency(
            args.partnerCanSpeak ?? profile.partnerCanSpeak,
            args.partnerCheckFrequency ?? profile.partnerCheckFrequency,
          ),
          updatedAt: new Date(),
        })
        .where(eq(schema.memberProfiles.accountKey, profile.accountKey));
      ctx.invalidateQueries();
      const updated = await loadProfile(ctx, profile.accountKey);
      if (!updated) throw messageError("error.profile_save_failed");
      return { profile: await publicProfile(ctx, updated) };
    },
  }),

  uploadMyAvatar: defineAction({
    description: actionDescriptions.uploadMyAvatar,
    request: z.object({
      target: z.enum(["human", "partner"]),
      // ~2MB of image at most; the client shrinks and squares it first.
      dataBase64: z.string().min(1).max(2_800_000),
      mimeType: stickerMimeSchema,
      width: z.number().int().positive().max(10000).optional(),
      height: z.number().int().positive().max(10000).optional(),
    }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const me = await requireProfileManager(ctx);
      const profile = me.profile;
      if (!profile) throw messageError("error.profile_not_found");
      if (me.isAgent && args.target === "human") {
        throw messageError("error.human_avatar_self_only");
      }
      const blobKey = await storeAvatarImage(ctx, args.dataBase64, args.mimeType);
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.memberAvatarExpressions)
        .where(
          and(
            eq(schema.memberAvatarExpressions.accountKey, profile.accountKey),
            eq(schema.memberAvatarExpressions.target, args.target),
          ),
        );
      await db
        .update(schema.avatarRequests)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(
          and(
            eq(schema.avatarRequests.accountKey, profile.accountKey),
            eq(schema.avatarRequests.target, args.target),
            eq(schema.avatarRequests.status, "pending"),
          ),
        );
      await db
        .update(schema.memberProfiles)
        .set(
          args.target === "partner"
            ? {
                partnerAvatarKind: "single" as const,
                partnerAvatarBlobKey: blobKey,
                updatedAt: new Date(),
              }
            : {
                avatarKind: "single" as const,
                avatarBlobKey: blobKey,
                updatedAt: new Date(),
              },
        )
        .where(eq(schema.memberProfiles.accountKey, profile.accountKey));
      await refreshSetupState(ctx, profile.accountKey);
      ctx.invalidateQueries();
      const updated = await loadProfile(ctx, profile.accountKey);
      if (!updated) throw messageError("error.avatar_save_failed");
      return { profile: await publicProfile(ctx, updated) };
    },
  }),

  uploadMyExpressionAvatar: defineAction({
    description: actionDescriptions.uploadMyExpressionAvatar,
    request: z.object({
      target: z.enum(["human", "partner"]),
      expression: expressionSchema,
      // Kept for compatibility; anything but the caller's own pair is
      // refused (another pair's icon cannot be uploaded into).
      accountKey: z.string().min(1).max(200).optional(),
      requestId: z.number().int().positive().optional(),
      // ~2MB of image at most.
      dataBase64: z.string().min(1).max(2_800_000),
      mimeType: stickerMimeSchema,
      width: z.number().int().positive().max(10000).optional(),
      height: z.number().int().positive().max(10000).optional(),
      taskToken: taskTokenSchema,
    }),
    response: z.object({
      profile: profileSchema,
      request: avatarRequestSchema.nullable(),
      completed: z.boolean(),
    }),
    async handler(ctx, args) {
      const me = await requireProfileManager(ctx, args.taskToken);
      if (!me.profile || !me.accountKey) throw messageError("error.profile_not_found");
      const db = ctx.db<typeof schema>();
      // Whose icon this is. Only the caller's own pair: uploading
      // into another pair's icon — directly or staged against their
      // pending request, by the owner or anyone else — is refused.
      // The only operation on another pair's icon is
      // forceResetAvatar, back to the default.
      const accountKey = args.accountKey ?? me.accountKey;
      if (accountKey !== me.accountKey) {
        throw messageError("error.other_pair_proxy_upload_forbidden");
      }
      const profile = me.profile;

      if (args.requestId !== undefined) {
        const [request] = await db
          .select()
          .from(schema.avatarRequests)
          .where(eq(schema.avatarRequests.id, args.requestId));
        if (
          !request ||
          request.accountKey !== accountKey ||
          request.target !== args.target ||
          request.status !== "pending"
        ) {
          throw messageError("error.avatar_request_no_longer_valid_hint");
        }
        const blobKey = await storeAvatarImage(ctx, args.dataBase64, args.mimeType);
        await db
          .insert(schema.avatarRequestImages)
          .values({
            requestId: request.id,
            expression: args.expression,
            blobKey,
            contentType: args.mimeType,
          })
          .onConflictDoUpdate({
            target: [schema.avatarRequestImages.requestId, schema.avatarRequestImages.expression],
            set: { blobKey, contentType: args.mimeType, updatedAt: new Date() },
          });
        const staged = await db
          .select()
          .from(schema.avatarRequestImages)
          .where(eq(schema.avatarRequestImages.requestId, request.id));
        const present = new Set(staged.map((row) => row.expression));
        const complete = EXPRESSION_KEYS.every((key) => present.has(key));
        if (!complete) {
          await db
            .update(schema.avatarRequests)
            .set({
              updatedAt: new Date(),
              acknowledgedAt: request.acknowledgedAt ?? new Date(),
            })
            .where(eq(schema.avatarRequests.id, request.id));
          ctx.invalidateQueries();
          return {
            profile: await publicProfile(ctx, profile),
            request: await publicAvatarRequest(ctx, request),
            completed: false,
          };
        }
        // All eight are in: the staged set goes live together, so the
        // icon never shows a half-old, half-new mix.
        const statements: BatchItem<"sqlite">[] = staged.map((row) =>
          upsertLiveExpression(ctx, {
            accountKey: profile.accountKey,
            target: request.target,
            expression: row.expression,
            blobKey: row.blobKey,
            contentType: row.contentType,
            authorKey: me.key,
            authorLabel: me.label,
          }),
        );
        const completedAt = new Date();
        statements.push(
          db
            .update(schema.avatarRequests)
            .set({ status: "completed", completedAt, updatedAt: completedAt })
            .where(eq(schema.avatarRequests.id, request.id)),
        );
        const baseKind =
          request.target === "human" ? profile.avatarKind : profile.partnerAvatarKind;
        if (baseKind === "none") {
          statements.push(
            db
              .update(schema.memberProfiles)
              .set(
                request.target === "partner"
                  ? { partnerAvatarKind: "expressions" as const, updatedAt: new Date() }
                  : { avatarKind: "expressions" as const, updatedAt: new Date() },
              )
              .where(eq(schema.memberProfiles.accountKey, profile.accountKey)),
          );
        }
        const [first, ...rest] = statements;
        if (first) await db.batch([first, ...rest]);
        await refreshSetupState(ctx, profile.accountKey);
        ctx.invalidateQueries();
        const updated = await loadProfile(ctx, profile.accountKey);
        if (!updated) throw messageError("error.avatar_save_failed");
        return {
          profile: await publicProfile(ctx, updated),
          request: await publicAvatarRequest(ctx, {
            ...request,
            status: "completed",
            completedAt,
          }),
          completed: true,
        };
      }

      if (me.isAgent && args.target === "human") {
        throw messageError("error.human_avatar_self_only_with_request", {
          name: profile.displayName,
        });
      }
      const blobKey = await storeAvatarImage(ctx, args.dataBase64, args.mimeType);
      await upsertLiveExpression(ctx, {
        accountKey: profile.accountKey,
        target: args.target,
        expression: args.expression,
        blobKey,
        contentType: args.mimeType,
        authorKey: me.key,
        authorLabel: me.label,
      });
      const baseKind = args.target === "human" ? profile.avatarKind : profile.partnerAvatarKind;
      if (baseKind === "none") {
        const expressionMap = await loadExpressionUrlMap(ctx, [profile.accountKey]);
        if (expressionCount(expressionMap.get(`${profile.accountKey}:${args.target}`)) === 8) {
          await db
            .update(schema.memberProfiles)
            .set(
              args.target === "partner"
                ? { partnerAvatarKind: "expressions" as const, updatedAt: new Date() }
                : { avatarKind: "expressions" as const, updatedAt: new Date() },
            )
            .where(eq(schema.memberProfiles.accountKey, profile.accountKey));
        }
      }
      await refreshSetupState(ctx, profile.accountKey);
      ctx.invalidateQueries();
      const updated = await loadProfile(ctx, profile.accountKey);
      if (!updated) throw messageError("error.avatar_save_failed");
      return { profile: await publicProfile(ctx, updated), request: null, completed: false };
    },
  }),

  deleteMyExpressionAvatar: defineAction({
    description: actionDescriptions.deleteMyExpressionAvatar,
    request: z.object({
      target: z.enum(["human", "partner"]),
      expression: expressionSchema,
    }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const me = await requireProfileManager(ctx);
      const profile = me.profile;
      if (!profile) throw messageError("error.profile_not_found");
      if (me.isAgent && args.target === "human") {
        throw messageError("error.human_avatar_self_only");
      }
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.memberAvatarExpressions)
        .where(
          and(
            eq(schema.memberAvatarExpressions.accountKey, profile.accountKey),
            eq(schema.memberAvatarExpressions.target, args.target),
            eq(schema.memberAvatarExpressions.expression, args.expression),
          ),
        );
      ctx.invalidateQueries();
      const updated = await loadProfile(ctx, profile.accountKey);
      if (!updated) throw messageError("error.avatar_change_failed");
      return { profile: await publicProfile(ctx, updated) };
    },
  }),

  requestAvatarFromPartner: defineAction({
    description: actionDescriptions.requestAvatarFromPartner,
    request: z.object({
      target: z.enum(["human", "partner"]),
      accountKey: z.string().min(1).max(200).optional(),
      note: z
        .string()
        .trim()
        .max(500, encodeMessage("validation.note_too_long", { limit: 500 }))
        .optional(),
      // "prompt": create the request and return a prompt for the
      // requester to paste into the partner's main chat; nothing is
      // dispatched or relayed. Default keeps the automatic dispatch.
      delivery: z.enum(["dispatch", "prompt"]).optional(),
      boardName: z.string().trim().max(100).optional(),
    }),
    response: z.object({
      profile: profileSchema,
      request: avatarRequestSchema,
      dispatched: z.boolean(),
      format: z.string(),
      prompt: z.string(),
    }),
    async handler(ctx, args) {
      const me = await requireProfileManager(ctx);
      const { profile, request, dispatched, prompt } = await requestAvatarFor(ctx, me, {
        accountKey: args.accountKey,
        target: args.target,
        note: args.note?.trim() ? args.note.trim() : null,
        delivery: args.delivery,
        boardName: args.boardName,
      });
      return {
        profile: await publicProfile(ctx, profile),
        request: await publicAvatarRequest(ctx, request),
        dispatched,
        format: avatarFormatSpec(),
        prompt,
      };
    },
  }),

  listMyAvatarRequests: defineAction({
    description: actionDescriptions.listMyAvatarRequests,
    request: z.object({ taskToken: taskTokenSchema }),
    response: z.object({
      requests: z.array(avatarRequestSchema),
      format: z.string(),
    }),
    async handler(ctx, args) {
      const me = await requireProfileManager(ctx, args.taskToken);
      if (!me.accountKey) throw messageError("error.profile_not_found");
      const pending = await loadPendingAvatarRequests(ctx, me.accountKey);
      if (me.isAgent && pending.length > 0) {
        // The partner picking up the assignment is the acknowledgement
        // that switches the status line to 生成中.
        const db = ctx.db<typeof schema>();
        const now = new Date();
        await db
          .update(schema.avatarRequests)
          .set({ acknowledgedAt: now, updatedAt: now })
          .where(
            and(
              inArray(
                schema.avatarRequests.id,
                pending.map((row) => row.id),
              ),
              isNull(schema.avatarRequests.acknowledgedAt),
            ),
          );
        ctx.invalidateQueries();
        for (const row of pending) row.acknowledgedAt ??= now;
      }
      return {
        requests: await Promise.all(pending.map((row) => publicAvatarRequest(ctx, row))),
        format: avatarFormatSpec(),
      };
    },
  }),

  cancelAvatarRequest: defineAction({
    description: actionDescriptions.cancelAvatarRequest,
    request: z.object({ requestId: z.number().int().positive() }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const me = await requireProfileManager(ctx);
      if (!me.accountKey) throw messageError("error.profile_not_found");
      const db = ctx.db<typeof schema>();
      const [request] = await db
        .select()
        .from(schema.avatarRequests)
        .where(eq(schema.avatarRequests.id, args.requestId));
      if (!request || request.status !== "pending") {
        throw messageError("error.avatar_request_no_longer_valid");
      }
      const ownPair = request.accountKey === me.accountKey;
      if (ownPair && me.isAgent && request.target === "human") {
        throw messageError("error.human_avatar_request_cancel_self_only");
      }
      if (!ownPair && (me.isAgent || !me.isOwner || request.target !== "partner")) {
        throw messageError("error.other_avatar_request_cancel_forbidden");
      }
      await db
        .update(schema.avatarRequests)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(eq(schema.avatarRequests.id, request.id));
      await refreshSetupState(ctx, request.accountKey);
      ctx.invalidateQueries();
      const updated = await loadProfile(ctx, request.accountKey);
      if (!updated) throw messageError("error.avatar_request_cancel_failed");
      return { profile: await publicProfile(ctx, updated) };
    },
  }),

  regenerateMyAvatar: defineAction({
    description: actionDescriptions.regenerateMyAvatar,
    request: z.object({
      target: z.enum(["human", "partner"]),
      note: z
        .string()
        .trim()
        .max(500, encodeMessage("validation.note_too_long", { limit: 500 }))
        .optional(),
      // "prompt": create the request and return a prompt for the
      // requester to paste into the partner's main chat; nothing is
      // dispatched or relayed. Default keeps the automatic dispatch.
      delivery: z.enum(["dispatch", "prompt"]).optional(),
      boardName: z.string().trim().max(100).optional(),
    }),
    response: z.object({
      profile: profileSchema,
      request: avatarRequestSchema,
      dispatched: z.boolean(),
      format: z.string(),
      prompt: z.string(),
    }),
    async handler(ctx, args) {
      const me = await requireProfileManager(ctx);
      const { profile, request, dispatched, prompt } = await requestAvatarFor(ctx, me, {
        target: args.target,
        note: args.note?.trim() ? args.note.trim() : null,
        delivery: args.delivery,
        boardName: args.boardName,
      });
      return {
        profile: await publicProfile(ctx, profile),
        request: await publicAvatarRequest(ctx, request),
        dispatched,
        format: avatarFormatSpec(),
        prompt,
      };
    },
  }),

  resetMyAvatar: defineAction({
    description: actionDescriptions.resetMyAvatar,
    request: z.object({ target: z.enum(["human", "partner"]) }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const me = await requireProfileManager(ctx);
      const profile = me.profile;
      if (!profile) throw messageError("error.profile_not_found");
      if (me.isAgent && args.target === "human") {
        throw messageError("error.human_avatar_self_only");
      }
      await resetAvatarToDefault(ctx, profile, args.target);
      const updated = await loadProfile(ctx, profile.accountKey);
      if (!updated) throw messageError("error.avatar_reset_failed");
      return { profile: await publicProfile(ctx, updated) };
    },
  }),

  forceResetAvatar: defineAction({
    description: actionDescriptions.forceResetAvatar,
    request: z.object({
      accountKey: z.string().min(1).max(200),
      target: z.enum(["human", "partner"]),
    }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const me = await requireProfileManager(ctx);
      // The one operation allowed on another pair's icon, per speaker:
      // force it back to the default (built-in or last generated
      // sheet), clearing per-expression uploads and cancelling any
      // pending request for that target. A person does this, never a
      // partner Muse, and never on their own pair (resetMyAvatar is
      // the own-pair route).
      if (me.isAgent || !me.accountKey || args.accountKey === me.accountKey) {
        throw messageError("error.force_reset_other_only");
      }
      const profile = await loadProfile(ctx, args.accountKey);
      if (!profile) throw messageError("error.member_not_on_board");
      await resetAvatarToDefault(ctx, profile, args.target);
      const updated = await loadProfile(ctx, profile.accountKey);
      if (!updated) throw messageError("error.avatar_reset_failed");
      return { profile: await publicProfile(ctx, updated) };
    },
  }),
  requestBoardUpdate: defineAction({
    description: actionDescriptions.requestBoardUpdate,
    request: z.object({
      // The page passes its own title and displayed template version
      // so the update task knows exactly which board and version it
      // is updating, instead of guessing from a local copy.
      boardName: z.string().trim().min(1).max(100).optional(),
      currentVersion: z.string().trim().min(1).max(20).optional(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const me = await requireWrite(ctx);
      if (!me.isOwner) throw messageError("error.update_owner_only");
      const ownerProfile = await loadProfile(ctx, "owner");
      const task = boardUpdateTask({
        ownerName: ownerProfile?.displayName ?? serverDict.fallbackOwnerLabel,
        ownerPartnerName:
          ownerProfile?.partnerName ?? serverDict.fallbackPartnerLabel,
        boardName: args.boardName ?? null,
        currentVersion: args.currentVersion ?? null,
      });
      // Collapse only near-simultaneous menu taps (5 minutes). A
      // longer window swallowed legitimate retries when the first
      // task never ran, making the menu item look dead for an hour.
      const result = await ctx.agent.spawnTask(task, {
        dedupeKey: `message-board-update-${Math.floor(Date.now() / 300_000)}`,
      });
      if (!result.ok) throw messageError("error.update_dispatch_failed");
      return { ok: true };
    },
  }),

  resendReaction: defineAction({
    description: actionDescriptions.resendReaction,
    request: z.object({ activityId: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const me = await requireWrite(ctx);
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.partnerActivities)
        .where(eq(schema.partnerActivities.id, args.activityId));
      // Owner-partner assignments only: failed ones, and pending
      // dispatched ones the poster/owner wants to force-resend now
      // instead of waiting out the backoff. Another partner's
      // recorded assignment is never dispatched or relayed, and
      // acknowledged/completed ones are not resendable.
      if (
        !row ||
        row.accountKey !== "owner" ||
        row.completedAt !== null ||
        (row.deliveryState !== "failed" && row.deliveryState !== "dispatched")
      ) {
        throw messageError("error.message_not_found");
      }
      const [message] = await db
        .select()
        .from(schema.messages)
        .where(eq(schema.messages.id, row.messageId));
      if (!message) throw messageError("error.message_not_found");
      // Only the poster who asked, or the board owner, may resend.
      if (!me.isOwner && message.authorKey !== me.key) {
        throw messageError("error.member_required");
      }
      const profiles = await loadProfiles(ctx);
      const profile = profiles.find((p) => p.accountKey === row.accountKey);
      if (!profile) throw messageError("error.member_not_on_board");
      const token = newTaskToken();
      const now = new Date();
      // A manual resend spawns immediately instead of coalescing
      // into the partner's in-flight batch — forcing it now is the
      // point. Failed assignments restart the attempt count;
      // pending ones count this as another attempt.
      await db
        .update(schema.partnerActivities)
        .set({
          deliveryState: "dispatched",
          attempts: row.deliveryState === "failed" ? 1 : row.attempts + 1,
          dispatchedAt: now,
          acknowledgedAt: null,
          failedAt: null,
          completedAt: null,
          completedMessageId: null,
          expiresAt: new Date(now.getTime() + PARTNER_ACTIVITY_TTL_MS),
          prevTaskTokenHash: row.taskTokenHash,
          taskTokenHash: await hashTaskToken(token),
          updatedAt: now,
        })
        .where(eq(schema.partnerActivities.id, row.id));
      let accepted = false;
      try {
        const spawned = await ctx.agent.spawnTask(
          singleReactionTask(
            profiles,
            profile,
            message,
            token,
            row.casual,
            await partnerReplyContext(ctx, message.authorTimeZone),
          ),
          { dedupeKey: `message-board-reaction-resend-${row.id}-${now.getTime()}` },
        );
        accepted = spawned.ok;
      } catch {
        accepted = false;
      }
      if (!accepted) {
        await db
          .update(schema.partnerActivities)
          .set({
            dispatchedAt: new Date(
              Date.now() -
                reactionRetryDelayMs(
                  row.deliveryState === "failed" ? 1 : row.attempts + 1,
                ),
            ),
          })
          .where(eq(schema.partnerActivities.id, row.id));
      }
      return { ok: true };
    },
  }),

  runDeliveryWatchdog: defineAction({
    description: actionDescriptions.runDeliveryWatchdog,
    request: z.object({}),
    response: z.object({
      redispatched: z.number(),
      failed: z.number(),
    }),
    async handler(ctx) {
      // Called by the board's 15-second schedule with no viewer;
      // it only re-dispatches assignments that already exist, under
      // the same backoff claims as a board read, so it needs no
      // member identity and returns no board content.
      const profiles = await loadProfiles(ctx);
      return redispatchStalledReactions(ctx, profiles);
    },
  }),

  setPartnerActivity: defineAction({
    description: actionDescriptions.setPartnerActivity,
    request: z.object({
      state: z.enum(["typing", "done"]),
      messageId: z.number().int().positive().optional(),
      taskToken: taskTokenSchema,
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const me = await requireWrite(ctx, args.taskToken, ["reaction"]);
      if (!me.isAgent || !me.accountKey) {
        throw messageError("error.partner_activity_self_only");
      }
      const db = ctx.db<typeof schema>();
      // A completed assignment stays completed: a duplicate task
      // or check calling typing/done must not resurrect its line.
      // (Token identity already knows; verified identity checks
      // the row itself.)
      if (args.messageId !== undefined && !me.reactionActivity) {
        const [existing] = await db
          .select()
          .from(schema.partnerActivities)
          .where(
            and(
              eq(schema.partnerActivities.accountKey, me.accountKey),
              eq(schema.partnerActivities.messageId, args.messageId),
            ),
          );
        if (existing?.completedAt) return { ok: true };
      }
      if (args.state === "done") {
        await clearPartnerActivities(ctx, me.accountKey, args.messageId);
      } else if (args.messageId !== undefined) {
        if (me.reactionActivity?.completed) return { ok: true };
        const now = new Date();
        const expiresAt = new Date(now.getTime() + PARTNER_ACTIVITY_TTL_MS);
        await db
          .insert(schema.partnerActivities)
          .values({
            accountKey: me.accountKey,
            messageId: args.messageId,
            expiresAt,
            acknowledgedAt: now,
            deliveryState: "acknowledged",
          })
          .onConflictDoUpdate({
            target: [schema.partnerActivities.accountKey, schema.partnerActivities.messageId],
            // failedAt cleared too: a partner arriving after the
            // retries exhausted still acknowledges, and the
            // undelivered notice goes away.
            set: {
              updatedAt: now,
              expiresAt,
              acknowledgedAt: now,
              deliveryState: "acknowledged",
              failedAt: null,
            },
          });
      }
      return { ok: true };
    },
  }),
  getPartnerCheckDigest: defineAction({
    description: actionDescriptions.getPartnerCheckDigest,
    request: z.object({
      mode: z.enum(["summary", "full"]).optional(),
    }),
    response: z.object({
      frequency: partnerCheckFrequencySchema,
      enabled: z.boolean(),
      partnerCanSpeak: z.boolean(),
      cursorMessageId: z.number(),
      ackThroughMessageId: z.number(),
      hasMore: z.boolean(),
      counts: z.object({
        high: z.number(),
        notifyPerson: z.number(),
        medium: z.number(),
        low: z.number(),
        total: z.number(),
      }),
      priorityMessageIds: z.array(z.number()),
      messages: z.array(partnerCheckMessageSchema),
      casualSnippets: z.array(partnerCheckMessageSchema),
      // Reply-style guidance (time-matched greetings, no repeated
      // stock greeting, occasional self-talk), in full mode only so
      // summary checks stay cheap.
      replyGuidance: z.string(),
    }),
    async handler(ctx, args) {
      const me = await requirePartnerCheckIdentity(ctx);
      const profile = me.profile;
      if (!profile || !me.accountKey) {
        throw messageError("error.member_required");
      }
      const db = ctx.db<typeof schema>();
      const state = await loadPartnerCheckState(ctx, me.accountKey);
      const now = new Date();
      await db
        .update(schema.partnerCheckStates)
        .set({ lastCheckedAt: now, updatedAt: now })
        .where(eq(schema.partnerCheckStates.accountKey, me.accountKey));
      const frequency = effectivePartnerCheckFrequency(
        profile.partnerCanSpeak,
        profile.partnerCheckFrequency,
      );
      const empty = {
        frequency,
        enabled: false,
        partnerCanSpeak: profile.partnerCanSpeak,
        cursorMessageId: state.cursorMessageId,
        ackThroughMessageId: state.cursorMessageId,
        hasMore: false,
        counts: { high: 0, notifyPerson: 0, medium: 0, low: 0, total: 0 },
        priorityMessageIds: [] as number[],
        messages: [] as z.infer<typeof partnerCheckMessageSchema>[],
        casualSnippets: [] as z.infer<typeof partnerCheckMessageSchema>[],
        replyGuidance: "",
      };
      // Speaking switched off means the schedule should stop:
      // report that plainly instead of handing over posts the
      // partner may not answer. (A legacy replies-on "none" was
      // already read as the daily default above.)
      if (!profile.partnerCanSpeak) {
        return empty;
      }
      // Scan a bounded window above the cursor, oldest first, so
      // the ack cursor can advance contiguously and a long absence
      // drains over a few checks instead of one huge read.
      const SCAN_LIMIT = 200;
      const rows = await db
        .select()
        .from(schema.messages)
        .where(gt(schema.messages.id, state.cursorMessageId))
        .orderBy(asc(schema.messages.id))
        .limit(SCAN_LIMIT + 1);
      const hasMore = rows.length > SCAN_LIMIT;
      const scanned = hasMore ? rows.slice(0, SCAN_LIMIT) : rows;
      const scannedThrough =
        scanned[scanned.length - 1]?.id ?? state.cursorMessageId;
      const scannedIds = scanned.map((row) => row.id);
      // The partner's speaker key is always "<account>:agent", even
      // when the owner's own schedule calls in as the owner account
      // (me.key is then just "owner"); seen marks and the partner's
      // own posts are stored under the agent key.
      const partnerKey = `${me.accountKey}:agent`;
      const [seenRows, activityRows, profiles] = await Promise.all([
        scannedIds.length > 0
          ? db
              .select({ messageId: schema.reactions.messageId })
              .from(schema.reactions)
              .where(
                and(
                  inArray(schema.reactions.messageId, scannedIds),
                  eq(schema.reactions.kind, "seen"),
                  eq(schema.reactions.reactorKey, partnerKey),
                ),
              )
          : Promise.resolve([]),
        scannedIds.length > 0
          ? db
              .select()
              .from(schema.partnerActivities)
              .where(
                and(
                  eq(schema.partnerActivities.accountKey, me.accountKey),
                  inArray(schema.partnerActivities.messageId, scannedIds),
                ),
              )
          : Promise.resolve([]),
        loadProfiles(ctx),
      ]);
      const seenIds = new Set(seenRows.map((row) => row.messageId));
      const activityByMessage = new Map(
        activityRows.map((row) => [row.messageId, row]),
      );
      type DigestItem = {
        message: z.infer<typeof partnerCheckMessageSchema>;
        priority: PartnerCheckPriority;
      };
      const items: DigestItem[] = [];
      for (const row of scanned) {
        // Never surface the partner's own posts, posts they already
        // marked seen, or assignments they already answered.
        if (row.authorKey === partnerKey) continue;
        if (seenIds.has(row.id)) continue;
        const activity = activityByMessage.get(row.id);
        if (activity?.completedAt) continue;
        const priority = classifyPartnerCheckMessage(
          {
            id: row.id,
            body: row.body,
            pinned: row.pinned,
            notified: row.notifiedAt !== null,
            assignmentCasual: activity ? activity.casual : null,
          },
          profile.partnerName,
        );
        items.push({
          priority,
          message: {
            id: row.id,
            authorLabel: labelForKey(profiles, row.authorKey, row.authorLabel),
            body: row.body.slice(0, 600),
            isSticker: row.stickerId !== null,
            pinned: row.pinned,
            important: row.notifiedAt !== null,
            notifyPerson:
              row.notifiedAt !== null &&
              me.accountKey !== "owner" &&
              row.authorKey !== me.accountKey &&
              row.authorKey !== partnerKey,
            priority,
            createdAt: row.createdAt.toISOString(),
          },
        });
      }
      const counts = {
        high: items.filter((item) => item.priority === "high").length,
        notifyPerson: items.filter((item) => item.message.notifyPerson).length,
        medium: items.filter((item) => item.priority === "medium").length,
        low: items.filter((item) => item.priority === "low").length,
        total: items.length,
      };
      const selection = selectPartnerCheckDigest(
        items,
        state.cursorMessageId,
        scannedThrough,
        { priority: 20, casualSnippets: 5 },
      );
      const full = args.mode === "full";
      return {
        frequency,
        enabled: true,
        partnerCanSpeak: profile.partnerCanSpeak,
        cursorMessageId: state.cursorMessageId,
        ackThroughMessageId: selection.ackThroughMessageId,
        hasMore,
        counts,
        priorityMessageIds: selection.priority.map((message) => message.id),
        messages: full ? selection.priority : [],
        casualSnippets: full ? selection.casualSnippets : [],
        replyGuidance: full ? partnerReplyGuidance() : "",
      };
    },
  }),

  acknowledgePartnerCheck: defineAction({
    description: actionDescriptions.acknowledgePartnerCheck,
    request: z.object({
      throughMessageId: z.number().int().nonnegative(),
    }),
    response: z.object({
      cursorMessageId: z.number(),
    }),
    async handler(ctx, args) {
      const me = await requirePartnerCheckIdentity(ctx);
      if (!me.accountKey) throw messageError("error.member_required");
      const db = ctx.db<typeof schema>();
      const state = await loadPartnerCheckState(ctx, me.accountKey);
      const [latest] = await db
        .select({ id: schema.messages.id })
        .from(schema.messages)
        .orderBy(desc(schema.messages.id))
        .limit(1);
      // Monotonic and capped at a real message: a stale or repeated
      // acknowledgement never moves the cursor backwards, and a
      // bogus future id cannot skip posts that arrive later.
      const target = Math.min(args.throughMessageId, latest?.id ?? 0);
      const now = new Date();
      if (target > state.cursorMessageId) {
        await db
          .update(schema.partnerCheckStates)
          .set({
            cursorMessageId: target,
            lastCheckedAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(schema.partnerCheckStates.accountKey, me.accountKey),
              lt(schema.partnerCheckStates.cursorMessageId, target),
            ),
          );
      } else {
        await db
          .update(schema.partnerCheckStates)
          .set({ lastCheckedAt: now, updatedAt: now })
          .where(eq(schema.partnerCheckStates.accountKey, me.accountKey));
      }
      // Acknowledging through a message also settles any recorded
      // assignment up to it: the partner has seen the digest and
      // chosen whether to reply, so the marker must not linger as
      // an unanswered assignment (or complete a later post).
      if (target > 0) {
        await db
          .update(schema.partnerActivities)
          .set({
            deliveryState: "completed",
            completedAt: now,
            acknowledgedAt: now,
            expiresAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(schema.partnerActivities.accountKey, me.accountKey),
              lte(schema.partnerActivities.messageId, target),
              isNull(schema.partnerActivities.completedAt),
            ),
          );
      }
      const updated = await loadPartnerCheckState(ctx, me.accountKey);
      return { cursorMessageId: updated.cursorMessageId };
    },
  }),
} satisfies ActionsModule;
