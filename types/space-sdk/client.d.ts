// DEV-ONLY type stubs for @hatch/space-sdk/client; see index.d.ts.
import type { QueryClient } from "@tanstack/react-query";
import type { ComponentType } from "react";

export declare const spaceQueryClient: QueryClient;
export declare function bytesToBase64(bytes: Uint8Array): Promise<string>;
export declare function setFailureNoticeText(
  fn: (error: unknown, message: string) => string,
): void;
export declare const SafeAreaTopScrim: ComponentType<{ backgroundColor?: string }>;
export declare function useSpaceViewer(): unknown;

export type ApiRequest<C extends Record<string, (args: never) => Promise<unknown>>, K extends keyof C> =
  Parameters<C[K]>[0];
export type ApiResponse<C extends Record<string, (args: never) => Promise<unknown>>, K extends keyof C> =
  Awaited<ReturnType<C[K]>>;

export type ActionClient<A> = {
  [K in keyof A]: A[K] extends { request: { _input: infer I }; response: { _output: infer O } }
    ? (args: I) => Promise<O>
    : never;
};

export declare function createActionClient<A>(): ActionClient<A>;
