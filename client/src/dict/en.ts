// English dictionary table. ja.ts is the source of truth for the
// shape of this file: every key and function signature mirrors it
// (see ./index.ts for the registry, the fallback chain, and how to
// add a language).
//
// Dynamic sentences are functions so word order can change with the
// language. The server never sends display wording: action errors,
// validation failures, and computed labels arrive as a message code
// plus parameters (see server/src/message-codes.ts), and
// `serverMessages` below turns each code into its sentence. AI-facing
// instruction text stays on the server in server/src/prompts.ts,
// because a model reads it rather than the user; strings the server
// stores or compares against (fallback names, reserved tab names) are
// in server/src/dict.ts.

import type {
  MessageCode,
  MessageParams,
} from "../../../server/src/message-codes";
import type { Dict } from "./types";

export const enDict: Dict = {
  common: {
    cancel: "Never mind",
    close: "Close",
    delete: "Remove",
    deleteAction: "Delete",
    save: "Save",
    saveAction: "Save",
    saving: "Saving…",
    processing: "Working on it…",
    requesting: "Requesting…",
    rename: "Rename",
    listSeparator: ", ",
    genericError: "That didn't work. Please try again.",
    imageUnreadable: "That image couldn't be read. Please try a different one.",
    imagePrepareFailed: "The image couldn't be prepared. Please try again.",
  },

  // The eight expressions, keyed by the value stored on each message.
  expressions: {
    normal: "Usual",
    smile: "Smiling",
    excited: "Excited",
    surprised: "Surprised",
    sleepy: "Sleepy",
    troubled: "Troubled",
    love: "Adoring",
    tired: "Worn out",
  },
  expressionPicker: {
    groupLabel: "Choose an expression",
    choose: (label: string) => `Set expression to “${label}”`,
    chooseCurrent: (label: string) => `Choose an expression (currently “${label}”)`,
    chooseFor: (name: string) => `Choose ${name}'s expression`,
    avatarAlt: (name: string, label: string) => `${name} (${label})`,
  },

  // Icon-request progress: one status word only.
  iconStatus: {
    initial: "Not started",
    requested: "Requested",
    generating: (done: number, total: number) => `Generating: ${done}/${total}`,
    replacing: "Swapping in",
    replaced: "Swapped in",
  },

  date: {
    locale: "en-US",
    today: "Today",
    yesterday: "Yesterday",
    monthDay: (month: number, day: number, weekday: string) => {
      const months = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
      ];
      return `${weekday}, ${months[month - 1] ?? month} ${day}`;
    },
    yearMonthDay: (year: number, base: string) => `${base}, ${year}`,
  },

  board: {
    title: "Message Board",
    settings: "Settings",
    settingsMenu: "Settings menu",
    templateAbout: (version: string) => `muse-chat-space v${version}`,
    updateBoard: "Update",
    updateBoardConfirm: "Request an update to the latest version?",
    updateRequested: "Update requested.",
    jumpToLatest: "Jump to the latest message",
    markSeenUpToHere: "Mark read up to here",
    markDoneUpToHere: "Mark done up to here",
    markedUpToHere: (count: number) => `Marked ${count} messages up to here as read/done.`,
    profileEdit: "Edit profile",
    partnerSpeech: "Partner speaking permission",
    memberList: "Members",
    language: "Language",
    languageItem: (name: string) => `Language: ${name}`,
    languageTitle: "Choose a language",
    languageClose: "Close language picker",
    hideSeen: "Hide seen / done",
    hideSeenNowHiding: "Hide seen / done (currently hiding)",
    hideSeenNowShowing: "Hide seen / done (currently showing)",
    pinned: "Pinned",
    pinnedCount: (count: number) => ` ${count}`,
    pinnedNow: "Pinned",
    authorPrefix: (name: string) => `${name}: `,
    actorLabel: (name: string) => `(${name})`,
    sticker: "Sticker",
    stickerAlt: (name: string) => `Sticker from ${name}`,
    messagesLabel: "Messages",
    loadingMessages: "Gathering messages…",
    openFailed: "The board couldn't be opened. Please wait a moment and try again.",
    reopen: "Open again",
    emptyTitle: "No messages yet",
    membersOnlyTitle: "Only members of this board can see it",
    noVisibleTitle: "No messages to show",
    emptyHint:
      "Send the first little note from the box below. Everyone's partner can write here too.",
    membersOnlyHint:
      "Open it as a shared member, or through that member's partner Muse, to see the messages.",
    hiddenHint: "Tap the eye button at the top right to show hidden messages too.",
    partnerSpeechOff: (name: string) =>
      `Partner speech is off. ${name} can turn it on in Settings to let them speak.`,
    composerLabel: "Message",
    composerPlaceholder: "Type a message",
    composerHint: "Tap your icon to change expression.",
    composerHintShortcut: "Shift + Enter to send.",
    sendingMessage: "Sending…",
    sendFailed: "Couldn't send",
    resendMessage: "Resend",
    discardMessage: "Discard",
    chooseSticker: "Choose a sticker",
    sendMessage: "Send message",
    cannotWrite:
      "You can't write here. Open the board as a member to send messages.",
    writeFirst: "Write a message before sending.",
    importantNotified:
      "Marked as important: the owner pair is notified right away, and each other participant’s partner will tell them at their periodic check.",
    typing: (name: string) => `${name} is typing…`,
    reactionUndelivered: (name: string) => `The request to ${name} may not have been delivered`,
    resendReaction: "Resend",
    reactionRequested: (names: string) => `Asked ${names} to react`,
    iconGenerating: (partner: string, target: string, done: number, total: number, minutes: number) =>
      `${partner} is generating ${target}'s icon: ${done}/${total} (${minutes} min since the request)`,
    iconWaitingStart: (partner: string, target: string, minutes: number) =>
      `${partner} has the request to generate ${target}'s icon — waiting to start (${minutes} min)`,
    iconUndelivered: (partner: string, target: string, minutes: number) =>
      `The icon request for ${target} has not reached ${partner} yet (${minutes} min)`,
    stickerPostedWithCategories: (categories: string) =>
      `Sticker posted. Categories: ${categories}`,
    stickerPostedOther:
      "Sticker posted. It's filed under “Other”.",
    stickerUploading: "Uploading sticker…",
    bulkTooMany: (total: number) =>
      `Up to 50 at a time. Adding the first 50… 0/${total}`,
    bulkProgress: (done: number, total: number) =>
      `Adding stickers… ${done}/${total}`,
    bulkAdded: (count: number) => `Added ${count}`,
    bulkReused: (count: number) => `${count} already existed`,
    bulkFailed: (count: number) => `${count} couldn't be added`,
    bulkSummary: (parts: string[]) => `${parts.join(". ")}. Sorted automatically.`,
    bulkNoneAdded: "None could be added. Please try different images.",
    partnerNamePending: "Name pending",
    joined: (name: string, partnerName: string) =>
      `Joined as ${name} with partner ${partnerName}. Names and icons can be changed in Settings.`,
    preparingProfile: "Nice to meet you. Getting your name and icon ready…",

    seen: "Seen it",
    done: "Done",
    doneMark: "Done ✓",
    seenBy: (names: string) => `Seen by ${names}`,
    undoDone: (label: string) => `Undo “done” for “${label}”`,
    markDone: (label: string) => `Mark “${label}” as done`,
    markSeen: (label: string) => `Mark “${label}” as seen`,
    heart: "Heart",
    heartFor: (label: string) => `Heart “${label}”`,
    messageMenu: "Pin, edit, and delete menu",
    messageActions: "Message actions",
    pin: "Pin it",
    unpin: "Unpin",
    pinnedNotice: "Pinned to the top.",
    unpinnedNotice: "Unpinned.",
    rewrite: "Rewrite",
    rewriteLabel: "Rewrite message",
    rewrittenNotice: "Message rewritten.",
    deleteConfirm: "Really remove it?",
    deletedNotice: "Message removed.",
  },

  profile: {
    nameOf: (title: string) => `${title}'s name`,
    openIconSettings: (name: string) => `Open ${name}'s icon settings`,
    iconSettings: (name: string) => `${name}'s icon settings`,
    iconOf: (name: string) => `${name}'s icon`,
    uploadHint:
      "Tap an expression to upload images one at a time. Images are center-cropped to a square.",
    closeIconSettings: "Close icon settings",
    chooseExpressionImage: (name: string) => `Choose an expression image for ${name}`,
    chooseCommonImage: (name: string) => `Choose one icon image for all of ${name}'s expressions`,
    uploadExpression: (name: string, label: string) =>
      `Upload ${name}'s “${label}” image`,
    removeExpression: (name: string, label: string) =>
      `Remove ${name}'s individual “${label}” image and go back to the original`,
    sameImageForAll: "Same image for all expressions",
    resetIcon: "Back to the original icon",
    cancelRequest: "Cancel the request",
    requestDelegate: (partnerName: string) =>
      `Ask ${partnerName} to handle it all, from generating to uploading`,
    correctionNoteLabel: (partnerName: string) => `Correction notes for ${partnerName} (optional)`,
    correctionNotePlaceholder: "Correction notes (optional), e.g. only the inner ears in red",
    requestRemake: (partnerName: string) => `Ask ${partnerName} to remake it`,
    requestInitial: (partnerName: string) => `Ask ${partnerName} for the first icon`,
    proxyUploadLabel: (name: string) => `Upload ${name}'s requested icons on their behalf`,
    proxyUploadTitle: (name: string) => `Add ${name}'s requested icons for them`,
    proxyUploadHint:
      "Tap an expression to upload images one at a time. Once all 8 are in, they switch over together.",
    closeProxyUpload: "Close requested-icon upload",
    chooseProxyImage: (name: string) => `Choose a requested expression image for ${name}`,
    uploadProxyExpression: (name: string, label: string) =>
      `Upload ${name}'s requested “${label}” image`,
    requestNotFound: "That request couldn't be found.",
    profileSaved: "Profile saved.",
    iconChanged: "Icon changed.",
    expressionIconChanged: "That expression's icon was changed.",
    proxyAccepted: "Requested icons accepted.",
    expressionReset: "That expression is back to the original icon.",
    requestSent: (partnerName: string) =>
      `Asked ${partnerName} to make the icon, from generating to uploading.`,
    requestSaved: (partnerName: string) =>
      `Request saved. Telling ${partnerName} directly will make sure it gets through.`,
    requestCancelled: "Icon request cancelled.",
    iconReset: "Back to the original icon.",
    profileEditClose: "Close profile editing",
    memberListClose: "Close member list",
    partnerSpeechClose: "Close partner speaking permission",
    tourTitle: "Getting started",
    tourNameTitle: "Names",
    tourNameDescription: "Check the names you and your partner use on this board.",
    tourNotificationTitle: "Notification settings",
    tourNotificationDescription: "Choose whether your partner may speak, how often they check, and copy the request text.",
    tourIconTitle: "Icon settings",
    tourIconDescription: "Icons can wait until later. Here is just how to set them.",
    tourIconStep1: "Open Settings (gear) at the top right and choose “Edit profile”",
    tourIconStep2: "Tap your icon or your partner’s icon",
    tourIconStep3: "Add an image for each expression, use one image for all, or ask your partner to create a set",
    tourBack: "Back",
    tourNext: "Next",
    tourSkip: "Skip",
    tourFinish: "Done",
    tourStep: (current: number, total: number) => `${current} / ${total}`,
    noIconYet: (partnerName: string) =>
      `No icon yet. Ask ${partnerName}, or upload one per expression to set it up.`,
    selfTitle: "You",
    personTitle: "The person",
    partnerTitle: "Partner",
    partnerSelfTitle: "You (partner)",
    ownIconHint:
      "To set your own icon, tap it to open this screen and upload a generated image for each expression. When a request has come in, gathering all 8 with the requestId from listMyAvatarRequests applies them all at once.",
    partnerCanSpeak: (partnerName: string) => `${partnerName} may speak on the message board`,
    partnerSpeechOffHint:
      "Turning this off stops your partner from posting, reacting, and sending stickers.",
    partnerCheckTitle: (partnerName: string) => `${partnerName}'s periodic check`,
    partnerCheckDaily: "Once a day",
    partnerCheckThrice: "3 times a day (morning, noon, night)",
    partnerCheckFrequencyLabel: "Check frequency",
    partnerCheckEvery30Minutes: "Every 30 minutes",
    partnerCheckEveryHour: "Every hour",
    partnerCheckEvery2Hours: "Every 2 hours",
    partnerCheckEvery3Hours: "Every 3 hours",
    partnerCheckEvery6Hours: "Every 6 hours",
    partnerCheckStopRequestLabel: "Cancellation request text for your partner",
    partnerCheckShortIntervalNote: "This short interval means more checks and therefore more token use. If the summary shows nothing, do not read the message bodies; just finish quietly.",
    partnerCheckRequestLabel: "Request text for your partner",
    partnerCheckCopy: "Copy request text",
    partnerCheckCopied: "Request text copied.",
    partnerCheckCopyFailed: "Copy failed. Select the request text and copy it manually.",
    partnerCheckPasteHint: (partnerName: string) =>
      `When you change partner replies, copy the request text below and send it in your main chat with ${partnerName}.`,
    partnerCheckRequestText: (boardName: string, frequencyLabel: string) =>
      `Please schedule a check of the message board "${boardName}" on your own side: ${frequencyLabel}. First call getPartnerCheckDigest with mode: "summary". If there are no named, question, or important-looking posts (high / medium), call acknowledgePartnerCheck with ackThroughMessageId and finish quietly without doing anything. Only when there are some, read them with mode: "full", reply only where a reply is wanted or mark seen, then call acknowledgePartnerCheck. Casual chat only needs a skim. This is a check-when-you-like arrangement; no immediate reply is expected. If enabled is false, stop the periodic check. For posts with notifyPerson true only, also tell your person in your main chat, with the author and content.`,
    partnerCheckStopText: (boardName: string) =>
      `The periodic check of the message board "${boardName}" is no longer needed. Please stop any schedule you set up for it on your side. Checking when you happen to notice is fine.`,
    managedBy: (name: string) =>
      `${name} sets the person's name and icon, and whether the partner may speak.`,
    memberStatus: (name: string, status: string, partnerName: string, partnerStatus: string) =>
      `${name}: ${status}  ${partnerName}: ${partnerStatus}`,
    ownPair: " (you two)",
    speechOff: " (speech off)",
    requestPartnerRemake: (partnerName: string) =>
      `Ask ${partnerName} to remake my icon`,
    requestPartnerIconRemake: (partnerName: string) =>
      `Ask ${partnerName} to remake the icon`,
  },

  sticker: {
    // Fixed tab names: the server reserves these (in every shipped
    // language) so no category can take them, comparing against
    // server/src/dict.ts (fixedStickerTabs). When adding a language,
    // add its three fixed-tab names there too.
    other: "Other",
    all: "All",
    recentTab: (shortName: string) => `Recently used by ${shortName}`,
    imageUnreadable: "The sticker image couldn't be read.",
    categoryRenamed: (name: string) => `Category renamed to “${name}”.`,
    categoryDeleted: "Category removed. Only its tags came off the stickers.",
    categoryAdded: (name: string) => `Category “${name}” added.`,
    emptyNone:
      "No stickers yet. Post an image with the button below, or add a bunch at once.",
    emptyRecent: "No stickers in this tab yet. Send one and it'll line up here, most recent first.",
    emptyOther: "No untagged stickers.",
    emptyCategory: (label: string) =>
      `No “${label}” stickers yet. You can tag them from the preview's tag editor.`,
    sending: "Sending sticker",
    sendThis: "Send this sticker",
    categoriesLabel: "Sticker categories",
    categoryTab: (label: string) =>
      `Category “${label}” (long-press or right-click to rename or delete)`,
    editCategories: "Edit categories",
    closeList: "Close sticker list",
    back: "Back one step",
    chooseImage: "Choose an image to make into a sticker",
    chooseBulkImages: "Choose images to add in bulk (multiple selection OK)",
    loading: "Gathering stickers…",
    loadFailed:
      "The sticker list couldn't be opened. You can still post via “Upload and send” below.",
    previous: "Previous sticker",
    next: "Next sticker",
    previewLabel: "Sticker preview (swipe sideways for previous / next)",
    previewAlt: (name: string) => `Preview of a sticker added by ${name}`,
    previewNth: (index: number) => `Preview sticker number ${index}`,
    viewCategory: (name: string) =>
      `View stickers in category “${name}” (long-press or right-click to rename or delete)`,
    viewOther: "View “Other” (untagged) stickers",
    backToList: "Back to the list",
    editTags: "Edit tags",
    listLabel: (label: string) => `${label} sticker list (swipe sideways to change page)`,
    previewBy: (name: string, categories: string) =>
      `Previewing a sticker added by ${name}${categories ? ` (${categories})` : ""}`,
    previousPage: "Previous page",
    nextPage: "Next page",
    pageOf: (page: number, pageCount: number) => `Page ${page} / ${pageCount}`,
    goToPage: (page: number) => `Go to page ${page}`,
    uploadAndSend: "Upload and send",
    uploading: "Uploading…",
    uploadAndSendLabel: "Upload and send (post an image from this device as a sticker)",
    bulkAdd: "Add in bulk",
    bulkAddLabel: "Add in bulk (pick several; added to the list only, not posted, and sorted automatically)",
    bulkAdding: (done: number, total: number) => `Adding… ${done}/${total}`,
    categoryActions: (name: string) => `Actions for category “${name}”`,
    categoryName: "Category name",
    deleteCategoryConfirm: (name: string) => `Remove “${name}”?`,
    deleteCategoryHint: "The stickers stay; only the tag comes off.",
    deleteCategoryConfirmInline: (name: string) =>
      `Remove “${name}”? The stickers stay; only the tag comes off.`,
    writeCategoryName: "Write a category name before adding.",
    fixedTabsHint:
      "Recent, Other, and All are automatic tabs. Only sorting tags can be edited here.",
    count: (count: number) => `${count}`,
    renameCategory: (name: string) => `Rename category “${name}”`,
    deleteCategory: (name: string) => `Remove category “${name}”`,
    noCategories: "No categories yet. You can add one below.",
    newCategoryName: "New category name",
    add: "Add",
    tagsSaved: (names: string) => `Tags saved (${names}).`,
    tagsRemoved: "Tags removed. It goes into “Other” now.",
    removedFromList: "Sticker removed from the list. Ones already posted stay as they are.",
    autoTagged: (names: string) => `Tagged automatically (${names}).`,
    autoTagNoMatch: "No matching category found. Please pick by hand.",
    editTagsAlt: "Sticker whose tags are being edited",
    chooseTags: "Choose tags (multiple OK)",
    chooseTagsHint: "Choosing none puts it in “Other”.",
    autoTag: "Tag automatically",
    autoTagging: "Looking at the image…",
    tagToggle: (name: string, active: boolean) =>
      `${active ? "Remove" : "Add"} tag “${name}”`,
    noCategoriesHint: "No categories yet. You can add one with the pencil button at the top right.",
    removeConfirm: "Remove it from the list? Ones already posted will stay.",
    removeFromList: "Remove from list",
    backAction: "Back",
    saveTags: "Save tags",
  },

  // Sentences for server message codes (see message-codes.ts). The
  // server sends only the code and its parameters; the wording is
  // built here. `satisfies` keeps this complete: adding a code on
  // the server without a sentence here is a type error.
  serverMessages: {
    "error.member_required": () => "Open the board as a member to use this.",
    "error.profile_prepare_failed": () => "Your profile couldn't be prepared. Please try again.",
    "error.read_only_cannot_post": () => "With view-only access, you can't write on the board.",
    "error.profile_manager_only": () => "Only the person themselves or their partner can change their profile.",
    "error.avatar_request_create_failed": () => "The icon request couldn't be created. Please try again.",
    "error.sticker_post_failed": () => "The sticker couldn't be posted. Please try again.",
    "error.image_unreadable_other": () => "The image couldn't be read. Please try a different one.",
    "error.sticker_image_invalid": () => "That image can't be a sticker. Please try PNG, JPEG, WebP, or GIF.",
    "error.sticker_save_failed": () => "The sticker couldn't be saved. Please try again.",
    "error.avatar_image_invalid": () => "That image can't be an icon. Please try PNG, JPEG, WebP, or GIF.",
    "error.profile_not_found": () => "That profile couldn't be found.",
    "error.avatar_request_others_only": () => "Only that person or their partner can request their icon.",
    "error.member_not_on_board": () => "That member isn't on the board yet.",
    "error.message_post_failed": () => "The note couldn't be posted. Please try again.",
    "error.message_not_found": () => "That note is already gone.",
    "error.sticker_not_editable": () => "Stickers can't be rewritten.",
    "error.own_message_only_edit": () => "You can only rewrite your own notes.",
    "error.own_message_only_delete": () => "You can only peel off your own notes.",
    "error.sticker_not_in_list": () => "That sticker is no longer in the list.",
    "error.category_create_failed": () => "The category couldn't be added. Please try again.",
    "error.category_not_found": () => "That category is already gone.",
    "error.sticker_not_found": () => "That sticker is already gone.",
    "error.category_not_found_reopen": () => "That category is already gone. Please reopen the list.",
    "error.image_unreadable_retry": () => "The image couldn't be read. Please try again.",
    "error.profile_prepare_self_only": () => "Only the person themselves or their partner can prepare their profile.",
    "error.profile_no_changes": () => "There's nothing to change.",
    "error.profile_person_fields_self_only": () => "The person themselves sets their name and whether their partner may speak.",
    "error.same_name_not_allowed": () => "The person and their partner can't use the same name.",
    "error.name_taken": () => "That name is already in use. Please pick a different one.",
    "error.profile_save_failed": () => "The profile couldn't be saved.",
    "error.human_avatar_self_only": () => "The person sets their own icon.",
    "error.avatar_save_failed": () => "The icon couldn't be saved.",
    "error.other_pair_upload_requires_request": () => "Another pair's icons can only be uploaded for them with the requestId of a pending request.",
    "error.avatar_request_no_longer_valid_hint": () => "That request is no longer valid. Check the latest requests with listMyAvatarRequests.",
    "error.other_pair_proxy_upload_forbidden": () => "Only the board owner or the person who made the request can upload another pair's requested icons for them.",
    "error.avatar_change_failed": () => "The icon couldn't be changed.",
    "error.avatar_request_no_longer_valid": () => "That request is no longer valid.",
    "error.human_avatar_request_cancel_self_only": () => "The person cancels their own icon request.",
    "error.other_avatar_request_cancel_forbidden": () => "You can't cancel someone else's icon request.",
    "error.avatar_request_cancel_failed": () => "The request couldn't be cancelled.",
    "error.avatar_reset_failed": () => "The icon couldn't be restored.",
    "error.partner_activity_self_only": () => "Only the partner themselves can change their typing indicator.",
    "error.update_owner_only": () => "Only the board owner can request an update.",
    "error.update_dispatch_failed": () => "Could not send the update request. Wait a moment and try again.",
    "validation.category_name_required": () => "Please write a category name.",
    "validation.message_required": () => "Please write a message.",
    "validation.name_required": () => "Please write a name.",
    "validation.partner_name_required": () => "Please write your partner's name.",
    "error.partner_speech_off": (params) => `Partner speech is off. ${params.name} can turn it on in Settings to let them speak.`,
    "error.human_avatar_request_by_person": (params) => `For the person's own icon, once ${params.name} makes the request, their partner can take care of it.`,
    "error.partner_speech_off_cannot_request": (params) => `Partner speech is off, so you can't ask ${params.partnerName}. ${params.displayName} can turn it on in Settings to allow requests.`,
    "error.category_reserved_name": (params) => `“${params.name}” is an automatic tab, so it can't be used as a category.`,
    "error.category_already_exists": (params) => `“${params.name}” already exists.`,
    "error.human_avatar_self_only_with_request": (params) => `The person sets their own icon. Their partner can upload only when ${params.name} has made a request (with a requestId).`,
    "validation.category_name_too_long": (params) => `Category names can be up to ${params.limit} characters.`,
    "validation.name_too_long": (params) => `Names can be up to ${params.limit} characters.`,
    "validation.note_too_long": (params) => `Notes can be up to ${params.limit} characters.`,
    "label.via_partner": (params) => `via ${params.name}`,
    "label.raw": (params) => `${params.text}`,
  } satisfies Record<MessageCode, (params: MessageParams) => string>,
};
