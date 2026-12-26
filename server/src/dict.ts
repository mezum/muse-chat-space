// Strings the server itself needs: fallback names it stores or compares
// against, and the fixed sticker-tab names it reserves. This is the
// server-side counterpart of client/src/dict/, which owns every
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

  // Label shown for a partner whose real name has not been obtained
  // yet (an invited member's partner sets it themselves; a made-up
  // fallback name only confused everyone). Whether the name is still
  // pending is tracked as state (member_profiles.partner_name_provisional),
  // never by comparing against this string.
  partnerNamePending: "取得待ち",

  // Names used when the profile they would come from does not exist
  // yet (for example, notifying before the owner has ever opened the
  // board).
  fallbackPartnerLabel: "相方",
  fallbackBoardName: "伝言ボード",
  fallbackOwnerLabel: "オーナー",
  fallbackMemberLabel: "メンバーの誰か",

  // Stored actor label for a post made on someone's behalf. The client
  // renders the same wording from the label.via_partner message code;
  // the suffix is also how stored labels are recognised, so keep the
  // two in step (client/src/dict.ts, serverMessages).
  viaPartnerSuffix: "経由",
  viaPartnerLabel: (partnerName: string) => `${partnerName}経由`,

  // Fixed sticker-picker tabs, reserved so no category can take these
  // names. One entry per shipped client language, because the tab
  // label a user sees (and might try to reuse as a category) depends
  // on their device language. Each entry must match that language's
  // client/src/dict/<locale>.ts (sticker.other / sticker.all /
  // sticker.recentTab) exactly; when adding a dictionary file, add
  // its entry here too.
  fixedStickerTabs: [
    // ja
    {
      other: "その他",
      all: "全部",
      recentTab: (shortName: string) => `${shortName}が最近使用`,
    },
    // en
    {
      other: "Other",
      all: "All",
      recentTab: (shortName: string) => `Recently used by ${shortName}`,
    },
    // es
    {
      other: "Otros",
      all: "Todos",
      recentTab: (shortName: string) => `Recientes de ${shortName}`,
    },
    // fr
    {
      other: "Autres",
      all: "Tout",
      recentTab: (shortName: string) => `Récents de ${shortName}`,
    },
    // de
    {
      other: "Sonstige",
      all: "Alle",
      recentTab: (shortName: string) => `Zuletzt von ${shortName}`,
    },
    // it
    {
      other: "Altri",
      all: "Tutti",
      recentTab: (shortName: string) => `${shortName}: usati di recente`,
    },
    // pt
    {
      other: "Outros",
      all: "Todos",
      recentTab: (shortName: string) => `${shortName}: usados recentemente`,
    },
    // zh
    {
      other: "其他",
      all: "全部",
      recentTab: (shortName: string) => `${shortName}最近使用`,
    },
    // ko
    {
      other: "기타",
      all: "전부",
      recentTab: (shortName: string) => `${shortName} 최근 사용`,
    },
    // hi
    {
      other: "अन्य",
      all: "सभी",
      recentTab: (shortName: string) => `${shortName} ने हाल में इस्तेमाल किया`,
    },
    // ms
    {
      other: "Lain-lain",
      all: "Semua",
      recentTab: (shortName: string) => `Baru digunakan oleh ${shortName}`,
    },
  ],

  // Honorifics stripped when deriving a member's short name (the base
  // of their 最近使用 tab) from their display name.
  honorificSuffixPattern: /(さん|くん|ちゃん)$/,

  // Candidate tried when a generated or system name is already taken.
  uniqueNameCandidate: (base: string, n: number) => `${base}（${n}）`,
};
