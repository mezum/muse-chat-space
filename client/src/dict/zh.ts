// Simplified Chinese (Mandarin) dictionary table. ja.ts is the shape
// source: this file mirrors it key for key (see ./index.ts for the
// registry, the fallback chain, and how to add a language).
//
// Dynamic sentences are functions so word order can change with the
// language. The server never sends display wording: action errors,
// validation failures, and computed labels arrive as a message code
// plus parameters (see server/src/message-codes.ts), and
// `serverMessages` below turns each code into its sentence.

import type { MessageCode, MessageParams } from "../../../server/src/message-codes";
import type { Dict } from "./types";

export const zhDict: Dict = {
  common: {
    cancel: "算了",
    close: "关闭",
    delete: "删除",
    deleteAction: "删除",
    save: "保存",
    saveAction: "保存",
    saving: "保存中…",
    processing: "处理中…",
    requesting: "请求中…",
    rename: "改名",
    listSeparator: "、",
    genericError: "没能成功。请再试一次。",
    imageUnreadable: "这张图片读不出来。请换一张试试。",
    imagePrepareFailed: "没能准备好图片。请再试一次。",
  },

  // The eight expressions, keyed by the value stored on each message.
  expressions: {
    normal: "平常",
    smile: "笑眯眯",
    excited: "兴奋期待",
    surprised: "惊讶",
    sleepy: "困了",
    troubled: "为难",
    love: "超喜欢",
    tired: "辛苦了",
  },
  expressionPicker: {
    groupLabel: "选择表情",
    choose: (label: string) => `将表情设为“${label}”`,
    chooseCurrent: (label: string) => `选择表情（现在是“${label}”）`,
    chooseFor: (name: string) => `选择${name}的表情`,
    avatarAlt: (name: string, label: string) => `${name}（${label}）`,
  },

  // Icon-request progress: one status word only.
  iconStatus: {
    initial: "初始状态",
    requested: "已请求",
    generating: (done: number, total: number) => `生成中: ${done}/${total}`,
    replacing: "更换中",
    replaced: "已更换",
  },

  date: {
    locale: "zh-CN",
    today: "今天",
    yesterday: "昨天",
    monthDay: (month: number, day: number, weekday: string) =>
      `${month}月${day}日（${weekday}）`,
    yearMonthDay: (year: number, base: string) => `${year}年${base}`,
  },

  board: {
    title: "留言板",
    settings: "设置",
    settingsMenu: "设置菜单",
    templateAbout: (version: string) => `muse-chat-space v${version}`,
    updateBoard: "更新",
    updateBoardConfirm: "要请求更新到最新版本吗？",
    updateRequested: "已请求更新。",
    jumpToLatest: "跳到最新消息",
    markSeenUpToHere: "将此处之前标为已读",
    markDoneUpToHere: "将此处之前标为完成",
    markedUpToHere: (count: number) => `已将此处之前的 ${count} 条消息标为已读/完成。`,
    profileEdit: "编辑个人资料",
    memberList: "成员列表",
    language: "语言",
    languageItem: (name: string) => `语言：${name}`,
    languageTitle: "选择语言",
    languageClose: "关闭语言选择",
    hideSeen: "隐藏“已看／已完成”",
    hideSeenNowHiding: "隐藏“已看／已完成”（当前：正在隐藏）",
    hideSeenNowShowing: "隐藏“已看／已完成”（当前：正在显示）",
    pinned: "置顶",
    pinnedCount: (count: number) => ` ${count}条`,
    pinnedNow: "已置顶",
    authorPrefix: (name: string) => `${name}：`,
    actorLabel: (name: string) => `（${name}）`,
    sticker: "贴纸",
    stickerAlt: (name: string) => `${name}的贴纸`,
    messagesLabel: "消息",
    loadingMessages: "正在收集消息…",
    openFailed: "没能打开留言板。请稍等一会儿，再试一次。",
    reopen: "重新打开",
    emptyTitle: "还没有消息",
    membersOnlyTitle: "只有这个留言板的成员才能看",
    noVisibleTitle: "没有要显示的消息",
    emptyHint:
      "从下面的输入框发送第一句话吧。大家的伙伴也可以在这里留言。",
    membersOnlyHint:
      "以共享成员或其伙伴 Muse 的身份打开，就能看到消息。",
    hiddenHint: "点击右上角的眼睛按钮，就能显示隐藏的消息。",
    partnerSpeechOff: (name: string) =>
      `伙伴发言已关闭。${name}在设置中打开后，伙伴就能说话了。`,
    composerLabel: "消息",
    composerPlaceholder: "输入消息",
    composerHint: "点击头像可更换表情。",
    composerHintShortcut: "Shift + Enter 发送。",
    chooseSticker: "选择贴纸",
    sendMessage: "发送消息",
    cannotWrite:
      "这里不能留言。以这个留言板成员的身份打开，就能发送消息。",
    writeFirst: "请先写好消息再发送。",
    importantNotified:
      "已作为重要消息，连同内容一起通知了发言者以外的所有人。",
    typing: (name: string) => `${name}正在输入…`,
    reactionUndelivered: (name: string) => `给${name}的请求可能没有送达`,
    resendReaction: "重新发送",
    reactionRequested: (names: string) => `已请${names}做出反应`,
    iconGenerating: (partner: string, target: string, done: number, total: number, minutes: number) =>
      `${partner}正在生成${target}的头像：${done}/${total}（请求后${minutes}分钟）`,
    iconWaitingStart: (partner: string, target: string, minutes: number) =>
      `已请${partner}生成${target}的头像，等待开始（请求后${minutes}分钟）`,
    iconUndelivered: (partner: string, target: string, minutes: number) =>
      `生成${target}头像的请求尚未送达${partner}（请求后${minutes}分钟）`,
    stickerPostedWithCategories: (categories: string) =>
      `已贴上贴纸。分类：${categories}`,
    stickerPostedOther:
      "已贴上贴纸。分类在“其他”里。",
    stickerUploading: "正在上传贴纸…",
    bulkTooMany: (total: number) =>
      `一次最多50张。正在添加前50张… 0/${total}张`,
    bulkProgress: (done: number, total: number) =>
      `正在添加贴纸… ${done}/${total}张`,
    bulkAdded: (count: number) => `已添加${count}张`,
    bulkReused: (count: number) => `${count}张已经有了`,
    bulkFailed: (count: number) => `${count}张没能添加`,
    bulkSummary: (parts: string[]) => `${parts.join("。")}。已自动分类。`,
    bulkNoneAdded: "没能添加。请换一张图片试试。",
    partnerNamePending: "等待获取",
    joined: (name: string, partnerName: string) =>
      `已与${name}和伙伴${partnerName}一起加入。名字和头像可以在设置中更改。`,
    preparingProfile: "初次见面。正在准备名字和头像…",

    seen: "看过了",
    done: "完成",
    doneMark: "已完成",
    seenBy: (names: string) => `${names}看过了`,
    undoDone: (label: string) => `取消“${label}”的完成`,
    markDone: (label: string) => `将“${label}”设为完成`,
    markSeen: (label: string) => `“${label}”看过了`,
    heart: "爱心",
    heartFor: (label: string) => `给“${label}”点爱心`,
    messageMenu: "置顶、编辑、删除菜单",
    messageActions: "消息操作",
    pin: "置顶",
    unpin: "取消置顶",
    pinnedNotice: "已置顶到上方。",
    unpinnedNotice: "已取消置顶。",
    rewrite: "重写",
    rewriteLabel: "重写消息",
    rewrittenNotice: "已重写消息。",
    deleteConfirm: "真的要删除吗？",
    deletedNotice: "已删除消息。",
  },

  profile: {
    nameOf: (title: string) => `${title}的名字`,
    openIconSettings: (name: string) => `打开${name}的头像设置`,
    iconSettings: (name: string) => `${name}的头像设置`,
    iconOf: (name: string) => `${name}的头像`,
    uploadHint:
      "点击表情可逐个上传。图片会从中央裁成正方形。",
    closeIconSettings: "关闭头像设置",
    chooseExpressionImage: (name: string) => `选择${name}的表情图片`,
    chooseCommonImage: (name: string) => `选择${name}所有表情共用的头像图片`,
    uploadExpression: (name: string, label: string) =>
      `上传${name}的“${label}”图片`,
    removeExpression: (name: string, label: string) =>
      `删除${name}的“${label}”单独图片并恢复原样`,
    sameImageForAll: "所有表情使用同一张图片",
    resetIcon: "恢复原来的头像",
    cancelRequest: "取消请求",
    requestDelegate: (partnerName: string) =>
      `请${partnerName}从生成到上传一并处理`,
    correctionNoteLabel: (partnerName: string) => `给${partnerName}的修改指示（可选）`,
    correctionNotePlaceholder: "修改指示（可选）例：只把耳朵内侧涂红",
    requestRemake: (partnerName: string) => `请${partnerName}重新制作`,
    requestInitial: (partnerName: string) => `请${partnerName}制作初始头像`,
    proxyUploadLabel: (name: string) => `代为上传${name}被请求的头像`,
    proxyUploadTitle: (name: string) => `代为放入${name}被请求的内容`,
    proxyUploadHint:
      "点击表情可逐个上传。凑齐8张后会一起切换。",
    closeProxyUpload: "关闭代传请求图片",
    chooseProxyImage: (name: string) => `选择${name}被请求的表情图片`,
    uploadProxyExpression: (name: string, label: string) =>
      `上传${name}被请求的“${label}”图片`,
    requestNotFound: "找不到请求。",
    profileSaved: "已保存个人资料。",
    iconChanged: "已更改头像。",
    expressionIconChanged: "已更改该表情的头像。",
    proxyAccepted: "已接收代传内容。",
    expressionReset: "已将该表情恢复为原来的头像。",
    requestSent: (partnerName: string) =>
      `已请${partnerName}制作头像。从生成到上传都交给对方了。`,
    requestSaved: (partnerName: string) =>
      `已保存请求。如果能直接告诉${partnerName}，会更可靠。`,
    requestCancelled: "已取消头像请求。",
    iconReset: "已恢复原来的头像。",
    profileEditClose: "关闭编辑个人资料",
    memberListClose: "关闭成员列表",
    noIconYet: (partnerName: string) =>
      `还没有头像。可以请${partnerName}制作，或逐个表情上传来设置。`,
    selfTitle: "自己",
    personTitle: "本人",
    partnerTitle: "伙伴",
    partnerSelfTitle: "自己（伙伴）",
    ownIconHint:
      "自己的头像可以在点击头像打开的画面中，把生成的图片逐个表情上传来设置。收到请求时，用 listMyAvatarRequests 的 requestId 凑齐8张，就会一起反映。",
    partnerCanSpeak: (partnerName: string) => `允许${partnerName}在留言板说话`,
    partnerSpeechOffHint:
      "关闭后，伙伴将不能发帖、回应或发送贴纸。",
    managedBy: (name: string) =>
      `本人的名字和头像，以及伙伴是否可以说话，由${name}设置。`,
    memberStatus: (name: string, status: string, partnerName: string, partnerStatus: string) =>
      `${name}：${status}　${partnerName}：${partnerStatus}`,
    ownPair: "（我们）",
    speechOff: "（发言关闭）",
    requestPartnerRemake: (partnerName: string) =>
      `请${partnerName}重新制作自己的头像`,
    requestPartnerIconRemake: (partnerName: string) =>
      `请${partnerName}重新制作头像`,
  },

  sticker: {
    // Fixed tab names: the server reserves these (in every shipped
    // language) so no category can take them, comparing against
    // server/src/dict.ts (fixedStickerTabs). When adding a language,
    // add its three fixed-tab names there too.
    other: "其他",
    all: "全部",
    recentTab: (shortName: string) => `${shortName}最近使用`,
    imageUnreadable: "没能读取贴纸图片。",
    categoryRenamed: (name: string) => `已将分类名改为“${name}”。`,
    categoryDeleted: "已删除分类。只移除了贴着的标签。",
    categoryAdded: (name: string) => `已添加分类“${name}”。`,
    emptyNone:
      "还没有贴纸。可以从下面的按钮贴上图片，或批量添加。",
    emptyRecent: "这个标签页还没有贴纸。发送后，会按最近使用的顺序排列在这里。",
    emptyOther: "没有未加标签的贴纸。",
    emptyCategory: (label: string) =>
      `还没有“${label}”的贴纸。可以在预览的标签编辑中添加。`,
    sending: "正在发送贴纸",
    sendThis: "发送这张贴纸",
    categoriesLabel: "贴纸分类",
    categoryTab: (label: string) =>
      `分类“${label}”（长按、右键可改名、删除）`,
    editCategories: "编辑分类",
    closeList: "关闭贴纸列表",
    back: "返回上一步",
    chooseImage: "选择要做成贴纸的图片",
    chooseBulkImages: "选择要批量添加的图片（可多选）",
    loading: "正在收集贴纸…",
    loadFailed:
      "没能打开贴纸列表。可以从下面的“上传并发送”贴上。",
    previous: "上一张贴纸",
    next: "下一张贴纸",
    previewLabel: "贴纸预览（横向滑动可前后切换）",
    previewAlt: (name: string) => `${name}添加的贴纸预览`,
    previewNth: (index: number) => `预览第${index}张贴纸`,
    viewCategory: (name: string) =>
      `查看分类“${name}”的贴纸（长按、右键可改名、删除）`,
    viewOther: "查看其他（无标签）贴纸",
    backToList: "返回列表",
    editTags: "编辑标签",
    listLabel: (label: string) => `${label}贴纸列表（横向滑动可翻页）`,
    previewBy: (name: string, categories: string) =>
      `预览${name}添加的贴纸${categories ? `（${categories}）` : ""}`,
    previousPage: "上一页",
    nextPage: "下一页",
    pageOf: (page: number, pageCount: number) => `第${page} / ${pageCount}页`,
    goToPage: (page: number) => `前往第${page}页`,
    uploadAndSend: "上传并发送",
    uploading: "上传中…",
    uploadAndSendLabel: "上传并发送（把设备上的图片作为贴纸贴上）",
    bulkAdd: "批量添加",
    bulkAddLabel: "批量添加（多选后不发帖，只添加到列表并自动分类）",
    bulkAdding: (done: number, total: number) => `添加中… ${done}/${total}张`,
    categoryActions: (name: string) => `分类“${name}”的操作`,
    categoryName: "分类名",
    deleteCategoryConfirm: (name: string) => `要删除“${name}”吗？`,
    deleteCategoryHint: "贴纸会保留，只移除标签。",
    deleteCategoryConfirmInline: (name: string) =>
      `要删除“${name}”吗？贴纸会保留，只移除标签。`,
    writeCategoryName: "请先写好分类名再添加。",
    fixedTabsHint:
      "最近使用、其他、全部是自动标签页。这里只能编辑分类标签。",
    count: (count: number) => `${count}张`,
    renameCategory: (name: string) => `更改分类“${name}”的名字`,
    deleteCategory: (name: string) => `删除分类“${name}”`,
    noCategories: "还没有分类。可以从下面添加。",
    newCategoryName: "新分类名",
    add: "添加",
    tagsSaved: (names: string) => `已保存标签（${names}）。`,
    tagsRemoved: "已移除标签。将进入“其他”。",
    removedFromList: "已从列表中删除贴纸。已贴上的会保留。",
    autoTagged: (names: string) => `已自动加上标签（${names}）。`,
    autoTagNoMatch: "没找到合适的分类。请手动选择。",
    editTagsAlt: "要编辑标签的贴纸",
    chooseTags: "选择标签（可多选）",
    chooseTagsHint: "一个都不选就会进入“其他”。",
    autoTag: "自动加标签",
    autoTagging: "正在查看图片…",
    tagToggle: (name: string, active: boolean) =>
      `${active ? "移除" : "添加"}标签“${name}”`,
    noCategoriesHint: "还没有分类。可以从右上角的铅笔按钮添加。",
    removeConfirm: "要从列表中删除吗？已贴上的会保留。",
    removeFromList: "从列表中删除",
    backAction: "返回",
    saveTags: "保存标签",
  },

  // Sentences for server message codes (see message-codes.ts). The
  // server sends only the code and its parameters; the wording is
  // built here. `satisfies` keeps this complete: adding a code on
  // the server without a sentence here is a type error.
  serverMessages: {
    "error.member_required": () => "以成员身份打开就能使用。",
    "error.profile_prepare_failed": () => "没能准备好个人资料。请再试一次。",
    "error.read_only_cannot_post": () => "只有查看权限时，不能在留言板上留言。",
    "error.profile_manager_only": () => "自己的个人资料只有本人或伙伴能更改。",
    "error.avatar_request_create_failed": () => "没能创建头像请求。请再试一次。",
    "error.sticker_post_failed": () => "没能贴上贴纸。请再试一次。",
    "error.image_unreadable_other": () => "没能读取图片。请换一张试试。",
    "error.sticker_image_invalid": () => "这张图片没能做成贴纸。请用 PNG、JPEG、WebP 或 GIF 试试。",
    "error.sticker_save_failed": () => "没能保存贴纸。请再试一次。",
    "error.avatar_image_invalid": () => "这张图片没能做成头像。请用 PNG、JPEG、WebP 或 GIF 试试。",
    "error.profile_not_found": () => "找不到个人资料。",
    "error.avatar_request_others_only": () => "其他人的头像只有本人或其伙伴能请求制作。",
    "error.member_not_on_board": () => "那位成员还不在留言板上。",
    "error.message_post_failed": () => "没能贴上留言。请再试一次。",
    "error.message_not_found": () => "那条留言已经不在了。",
    "error.sticker_not_editable": () => "贴纸不能重写。",
    "error.own_message_only_edit": () => "只能重写自己的留言。",
    "error.own_message_only_delete": () => "只能揭下自己的留言。",
    "error.sticker_not_in_list": () => "那张贴纸已经不在列表中了。",
    "error.category_create_failed": () => "没能添加分类。请再试一次。",
    "error.category_not_found": () => "那个分类已经不在了。",
    "error.sticker_not_found": () => "那张贴纸已经不在了。",
    "error.category_not_found_reopen": () => "那个分类已经不在了。请重新打开列表。",
    "error.image_unreadable_retry": () => "没能读取图片。请再试一次。",
    "error.profile_prepare_self_only": () => "自己的个人资料只有本人或伙伴能准备。",
    "error.profile_no_changes": () => "没有要更改的项目。",
    "error.profile_person_fields_self_only": () => "本人的名字，以及伙伴是否可以说话，由本人设置。",
    "error.same_name_not_allowed": () => "本人和伙伴不能使用同一个名字。",
    "error.name_taken": () => "那个名字已经被使用了。请换一个名字。",
    "error.profile_save_failed": () => "没能保存个人资料。",
    "error.human_avatar_self_only": () => "本人的头像由本人设置。",
    "error.avatar_save_failed": () => "没能保存头像。",
    "error.other_pair_upload_requires_request": () => "其他组合的头像只有附带请求中的 requestId 时，才能代为上传。",
    "error.avatar_request_no_longer_valid_hint": () => "那个请求已经无效了。请用 listMyAvatarRequests 确认最新请求。",
    "error.other_pair_proxy_upload_forbidden": () => "能代为上传其他组合请求内容的，只有留言板所有者或提出该请求的人。",
    "error.avatar_change_failed": () => "没能更改头像。",
    "error.avatar_request_no_longer_valid": () => "那个请求已经无效了。",
    "error.human_avatar_request_cancel_self_only": () => "本人的头像请求由本人取消。",
    "error.other_avatar_request_cancel_forbidden": () => "不能取消其他人的头像请求。",
    "error.avatar_request_cancel_failed": () => "没能取消请求。",
    "error.avatar_reset_failed": () => "没能恢复头像。",
    "error.partner_activity_self_only": () => "只有伙伴本人才能更改自己的输入状态。",
    "error.update_owner_only": () => "只有看板所有者可以请求更新。",
    "error.update_dispatch_failed": () => "无法发送更新请求。请稍等片刻后重试。",
    "validation.category_name_required": () => "请填写分类名。",
    "validation.message_required": () => "请填写消息。",
    "validation.name_required": () => "请填写名字。",
    "validation.partner_name_required": () => "请填写伙伴的名字。",
    "error.partner_speech_off": (params) => `伙伴发言已关闭。${params.name}在设置中打开后，伙伴就能说话了。`,
    "error.human_avatar_request_by_person": (params) => `本人的头像制作，在${params.name}提出请求后可由伙伴负责。`,
    "error.partner_speech_off_cannot_request": (params) => `由于伙伴发言已关闭，不能向${params.partnerName}提出请求。${params.displayName}在设置中打开后就能请求了。`,
    "error.category_reserved_name": (params) => `“${params.name}”是自动标签页，不能用作分类。`,
    "error.category_already_exists": (params) => `“${params.name}”已经有了。`,
    "error.human_avatar_self_only_with_request": (params) => `本人的头像由本人设置。只有收到${params.name}的请求（附带 requestId）时，伙伴才能上传。`,
    "validation.category_name_too_long": (params) => `分类名最多${params.limit}个字符。`,
    "validation.name_too_long": (params) => `名字最多${params.limit}个字符。`,
    "validation.note_too_long": (params) => `一句话最多${params.limit}个字符。`,
    "label.via_partner": (params) => `经由${params.name}`,
    "label.raw": (params) => `${params.text}`,
  } satisfies Record<MessageCode, (params: MessageParams) => string>,
};
