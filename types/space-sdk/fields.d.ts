// DEV-ONLY type stubs for @hatch/space-sdk/fields; see index.d.ts.
// Field props are spread onto inputs; model them as input attributes
// keyed by action and request field name.
import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

type FieldProps = InputHTMLAttributes<HTMLInputElement> &
  TextareaHTMLAttributes<HTMLTextAreaElement>;

type ActionRequestFields<A> = A extends { request: { shape: infer Shape } }
  ? { readonly [F in keyof Shape]: FieldProps }
  : Record<never, never>;

export type ActionFields<A> = { readonly [K in keyof A]: ActionRequestFields<A[K]> };

export declare function actionFields<A>(): ActionFields<A>;
