// Pure classification for the partner periodic-check digest.
//
// The digest is how a partner a dispatch cannot reach notices the
// board; it is not a promise of an
// immediate reply: each partner schedules checks on their own side
// and asks the board what is new since their cursor. Keeping the
// priority rules here (no DB, no viewer) makes them easy to review
// and test without standing up the whole Space runtime.

export const PARTNER_CHECK_FREQUENCIES = [
  "none",
  "every_30m",
  "every_1h",
  "every_2h",
  "every_3h",
  "every_6h",
  "thrice_daily",
  "daily",
] as const;

export type PartnerCheckFrequency =
  (typeof PARTNER_CHECK_FREQUENCIES)[number];

export type PartnerCheckPriority = "high" | "medium" | "low";

export interface PartnerCheckCandidate {
  id: number;
  body: string;
  pinned: boolean;
  // Set when triage judged the message important enough to notify.
  notified: boolean;
  // The reaction assignment for this partner, when one exists:
  // casual=false means named / question / request, casual=true is a
  // random chime-in or chain invitation. Completed assignments are
  // filtered out by the caller, never classified here.
  assignmentCasual: boolean | null;
}

// Obvious question/request wording, mirroring the dispatch fallback
// in actions.ts. Only a hint for ordering the digest: a message the
// triage already assigned to this partner is high regardless.
const OBVIOUS_ASK =
  /[?？]|ください|お願い|教えて|してほしい|できるかな|何かな|どうかな/;

export function classifyPartnerCheckMessage(
  candidate: PartnerCheckCandidate,
  partnerName: string,
  personName = "",
): PartnerCheckPriority {
  if (candidate.assignmentCasual === false) return "high";
  if (candidate.notified) return "high";
  if (partnerName.length >= 2 && candidate.body.includes(partnerName)) {
    return "high";
  }
  // The person themselves being named is high too: their partner
  // passes it on to them at periodic-check time (notifyPerson).
  if (personName.length >= 2 && candidate.body.includes(personName)) {
    return "high";
  }
  if (candidate.assignmentCasual === true) return "medium";
  if (candidate.pinned) return "medium";
  if (OBVIOUS_ASK.test(candidate.body)) return "medium";
  return "low";
}

export interface PartnerCheckSelection<T extends { id: number }> {
  // High+medium messages to show in full, oldest first so the ack
  // cursor can advance contiguously past exactly what was shown.
  priority: T[];
  // A few recent low-priority messages as snippets; the rest are
  // only counted, so casual chat never floods the check.
  casualSnippets: T[];
  // The cursor value the partner may acknowledge after this digest:
  // everything at or below it was either shown, counted as casual,
  // or already handled. Unshown priority messages stay above it.
  ackThroughMessageId: number;
}

export function selectPartnerCheckDigest<T extends { id: number }>(
  items: { message: T; priority: PartnerCheckPriority }[],
  cursor: number,
  scannedThroughMessageId: number,
  limits: { priority: number; casualSnippets: number },
): PartnerCheckSelection<T> {
  const priorityItems = items.filter((item) => item.priority !== "low");
  const shownPriority = priorityItems.slice(0, limits.priority);
  const casualItems = items.filter((item) => item.priority === "low");
  const casualSnippets = casualItems
    .slice(-limits.casualSnippets)
    .map((item) => item.message);
  const lastShownPriority = shownPriority[shownPriority.length - 1];
  const ackThroughMessageId =
    shownPriority.length < priorityItems.length && lastShownPriority
      ? lastShownPriority.message.id
      : Math.max(cursor, scannedThroughMessageId);
  return {
    priority: shownPriority.map((item) => item.message),
    casualSnippets,
    ackThroughMessageId,
  };
}
