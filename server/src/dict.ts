// Strings the server itself needs: fallback names it stores or compares
// against, and the fixed sticker-tab names it reserves. This is the
// server-side counterpart of client/src/dict.ts, which owns every
// user-visible sentence (the server sends message codes for those; see
// message-codes.ts). AI-facing instruction text lives in prompts.ts
// instead — prompts are read by a model, these strings are data.
//
// A few values here must match the client's display text exactly,
// because the server compares them with what the user typed (a category
// named like a fixed tab would be indistinguishable from that tab).
// Those are marked below; change both sides together.

export const serverDict = {
  // Display label used until a member has a real name. This is only a
  // label: whether the name is still provisional is tracked as state
  // (member_profiles.display_name_provisional), never by comparing the
  // display name against this string, so a member who genuinely goes
  // by this name behaves like anyone else.
  defaultDisplayName: "新しいメンバー",

  // Partner names to fall back on when generation is unavailable or
  // has not run yet; picked deterministically from the account key.
  fallbackPartnerNames: [
    "ぽてと",
    "もち",
    "こむぎ",
    "あずき",
    "ゆず",
    "そら",
    "ほし",
    "つき",
    "かぜ",
    "うみ",
    "もり",
    "はな",
  ],
  fallbackPartnerName: "もち",

  // Names used when the profile they would come from does not exist
  // yet (for example, notifying before the owner has ever opened the
  // board).
  fallbackPartnerLabel: "相方",
  fallbackOwnerLabel: "オーナー",
  fallbackMemberLabel: "メンバーの誰か",

  // Stored actor label for a post made on someone's behalf. The client
  // renders the same wording from the label.via_partner message code;
  // the suffix is also how stored labels are recognised, so keep the
  // two in step (client/src/dict.ts, serverMessages).
  viaPartnerSuffix: "経由",
  viaPartnerLabel: (partnerName: string) => `${partnerName}経由`,

  // Fixed sticker-picker tabs, reserved so no category can take these
  // names. Must match client/src/dict.ts (sticker.other / sticker.all /
  // sticker.recentTab) exactly.
  fixedStickerTabs: {
    other: "その他",
    all: "全部",
    recentTab: (shortName: string) => `${shortName}が最近使用`,
  },

  // Honorifics stripped when deriving a member's short name (the base
  // of their 最近使用 tab) from their display name.
  honorificSuffixPattern: /(さん|くん|ちゃん)$/,

  // Candidate tried when a generated or system name is already taken.
  uniqueNameCandidate: (base: string, n: number) => `${base}（${n}）`,
};
