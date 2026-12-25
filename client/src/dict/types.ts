// The shape every dictionary table follows. Japanese (./ja.ts) is the
// source of truth: a full locale file is typed as `Dict`, so a missing
// or misspelled key is a type error. A regional variant (for example
// pt-BR on top of pt) may instead be a `PartialDict` holding only the
// entries that differ; the rest falls back through the chain in
// ./index.ts.

import type { jaDict } from "./ja";

export type Dict = typeof jaDict;

export type PartialDict = DeepPartial<Dict>;

type DeepPartial<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;
