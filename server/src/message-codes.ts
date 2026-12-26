// Message codes: the server never sends display wording to the client.
//
// Anything the client shows that originates on the server — action
// errors, validation failures, computed labels — travels as a stable
// code plus parameters (names, limits, …), and the client builds the
// actual sentence from its dictionary (client/src/dict/<locale>.ts,
// `serverMessages`). Rewording or translating therefore touches only
// the dictionary tables; this file is the shared list of codes both sides agree on.
//
// Errors are thrown as `new Error(encodeMessage(code, params))`: the
// action transport only carries the error message string, so the code
// and its parameters are encoded into it in a form that survives being
// embedded in a larger (e.g. zod validation) error payload. The client
// recognises the marker and renders the dictionary template instead.
// A partner Muse calling an action directly sees the code itself,
// which names the situation (e.g. "error.avatar_request_not_valid").
//
// AI-facing instruction text (icon-request assignments, the
// important-message notification task, inference prompts) is NOT coded:
// it is instructions for a model, not display wording, and lives in
// prompts.ts.

export const MESSAGE_CODES = [
  // Action errors (thrown).
  "error.member_required",
  "error.profile_prepare_failed",
  "error.read_only_cannot_post",
  "error.partner_speech_off",
  "error.profile_manager_only",
  "error.avatar_request_create_failed",
  "error.sticker_post_failed",
  "error.image_unreadable_other",
  "error.sticker_image_invalid",
  "error.sticker_save_failed",
  "error.avatar_image_invalid",
  "error.profile_not_found",
  "error.human_avatar_request_by_person",
  "error.avatar_request_others_only",
  "error.member_not_on_board",
  "error.partner_speech_off_cannot_request",
  "error.message_post_failed",
  "error.message_not_found",
  "error.sticker_not_editable",
  "error.own_message_only_edit",
  "error.own_message_only_delete",
  "error.sticker_not_in_list",
  "error.category_reserved_name",
  "error.category_already_exists",
  "error.category_create_failed",
  "error.category_not_found",
  "error.sticker_not_found",
  "error.category_not_found_reopen",
  "error.image_unreadable_retry",
  "error.profile_prepare_self_only",
  "error.profile_no_changes",
  "error.profile_person_fields_self_only",
  "error.same_name_not_allowed",
  "error.name_taken",
  "error.profile_save_failed",
  "error.human_avatar_self_only",
  "error.avatar_save_failed",
  "error.other_pair_upload_requires_request",
  "error.avatar_request_no_longer_valid_hint",
  "error.other_pair_proxy_upload_forbidden",
  "error.human_avatar_self_only_with_request",
  "error.avatar_change_failed",
  "error.avatar_request_no_longer_valid",
  "error.human_avatar_request_cancel_self_only",
  "error.other_avatar_request_cancel_forbidden",
  "error.avatar_request_cancel_failed",
  "error.avatar_reset_failed",
  "error.force_reset_other_only",
  "error.partner_activity_self_only",
  "error.update_owner_only",
  "error.update_dispatch_failed",
  // Request validation failures (zod messages).
  "validation.category_name_required",
  "validation.category_name_too_long",
  "validation.message_required",
  "validation.name_required",
  "validation.name_too_long",
  "validation.partner_name_required",
  "validation.note_too_long",
  // Computed display labels returned in response payloads.
  "label.via_partner",
  "label.raw",
] as const;

export type MessageCode = (typeof MESSAGE_CODES)[number];

// Parameters each code carries. Codes not listed here take none.
export interface MessageParamsByCode {
  "error.partner_speech_off": { name: string };
  "error.human_avatar_request_by_person": { name: string };
  "error.partner_speech_off_cannot_request": {
    partnerName: string;
    displayName: string;
  };
  "error.category_reserved_name": { name: string };
  "error.category_already_exists": { name: string };
  "error.human_avatar_self_only_with_request": { name: string };
  "validation.category_name_too_long": { limit: number };
  "validation.name_too_long": { limit: number };
  "validation.note_too_long": { limit: number };
  "label.via_partner": { name: string };
  "label.raw": { text: string };
}

export type MessageParams = Readonly<Record<string, string | number>>;

// A coded message as returned inside a response payload (not thrown).
export interface ServerMessage {
  code: MessageCode;
  params: MessageParams;
}

type ParamsArg<C extends MessageCode> = C extends keyof MessageParamsByCode
  ? [params: MessageParamsByCode[C]]
  : [];

// Build a payload message: { code, params } for the client to render.
export function serverMessage<C extends MessageCode>(
  code: C,
  ...args: ParamsArg<C>
): ServerMessage {
  return { code, params: (args[0] ?? {}) as MessageParams };
}

const MARKER = "message-board-message:";

// Encode a code + parameters into a single string that can ride in an
// Error message (the only channel action errors have). The parameter
// JSON is percent-encoded so it contains no quotes, spaces, or other
// characters that would break when embedded in a larger error payload.
export function encodeMessage<C extends MessageCode>(
  code: C,
  ...args: ParamsArg<C>
): string {
  const params = args[0];
  return params && Object.keys(params).length > 0
    ? `${MARKER}${code}?params=${encodeURIComponent(JSON.stringify(params))}`
    : `${MARKER}${code}`;
}

// Throw this for a user-visible action error: `throw messageError(...)`.
export function messageError<C extends MessageCode>(
  code: C,
  ...args: ParamsArg<C>
): Error {
  return new Error(encodeMessage(code, ...args));
}
