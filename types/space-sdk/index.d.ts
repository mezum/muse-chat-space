// DEV-ONLY type stubs for @hatch/space-sdk, used solely by
// `bun run check` (tsconfig.check.json) so the template can be
// strict-typechecked outside the Space builder environment, where
// the real SDK is provided by the runtime and is not on npm.
// Never import these at runtime; keep them minimal and in sync
// with how this template uses the SDK.
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import * as z from "zod";

export { z };

export type SpaceRole = "view" | "use" | "edit";

export type LocalViewer = {
  source: "local";
  authenticated: true;
  spaceSlug: string;
  userId: string;
  ownerUserId: string;
  isOwner: boolean;
  delegate?: "agent" | "schedule" | "connection";
  onBehalfOf?: { source: "peer"; museId: string; name?: string; role: SpaceRole };
};

export type CloudflareViewer = {
  source: "cloudflare";
  authenticated: true;
  shareId: string;
  spaceSlug: string;
  spaceId?: string;
  isOwner: boolean;
  tokenExpiresAt: number;
  tokenId: string;
};

export type PeerViewer = {
  source: "peer";
  authenticated: true;
  spaceSlug: string;
  museId: string;
  name?: string;
  role: SpaceRole;
  isOwner: false;
  delegate?: "agent";
};

export type Viewer = LocalViewer | CloudflareViewer | PeerViewer;

export type SpaceDb<TSchema extends Record<string, unknown> = Record<string, never>> =
  Pick<LibSQLDatabase<TSchema>, "select" | "insert" | "update" | "delete" | "run" | "all" | "get" | "batch">;

export interface Ctx {
  viewer: Viewer | null;
  db: <TSchema extends Record<string, unknown> = Record<string, never>>() => SpaceDb<TSchema>;
  blobs: {
    getUrl: (key: string) => Promise<string>;
    put: (key: string, data: string | ArrayBuffer | ArrayBufferView | Blob, options?: { contentType?: string }) => Promise<unknown>;
  };
  agent: {
    spawnTask: (task: string, options?: { dedupeKey?: string }) => Promise<{ ok: boolean }>;
  };
  inference: {
    complete: <T extends z.ZodType>(
      prompt: string,
      options: {
        schema: T;
        images?: { dataBase64: string; mimeType: string }[];
        timeout_secs?: number;
      },
    ) => Promise<z.infer<T>>;
  };
  invalidateQueries: () => void;
}

export interface ActionDefinition<Req extends z.ZodType = z.ZodType, Res extends z.ZodType = z.ZodType> {
  description: string;
  request: Req;
  response: Res;
  handler: (ctx: Ctx, args: z.infer<Req>) => Promise<z.infer<Res>>;
}

export declare function defineAction<Req extends z.ZodType, Res extends z.ZodType>(spec: {
  description: string;
  request: Req;
  response: Res;
  handler: (ctx: Ctx, args: z.infer<Req>) => Promise<z.infer<Res>>;
}): ActionDefinition<Req, Res>;

export type ActionsModule = Record<string, ActionDefinition>;
