// Hindi dictionary table. The shape follows ja.ts, which is the
// source of truth for every locale file in this directory (see
// ./index.ts for the registry, the fallback chain, and how to add a
// language).
//
// Dynamic sentences are functions so word order can change with the
// language. The server never sends display wording: action errors,
// validation failures, and computed labels arrive as a message code
// plus parameters (see server/src/message-codes.ts), and
// `serverMessages` below turns each code into its sentence.

import type { MessageCode, MessageParams } from "../../../server/src/message-codes";
import type { Dict } from "./types";

export const hiDict: Dict = {
  common: {
    cancel: "रद्द करें",
    close: "बंद करें",
    delete: "मिटाएँ",
    deleteAction: "हटाएँ",
    save: "सहेजें",
    saveAction: "सहेजें",
    saving: "सहेजा जा रहा है…",
    processing: "चल रहा है…",
    requesting: "अनुरोध भेजा जा रहा है…",
    rename: "नाम बदलें",
    listSeparator: ", ",
    genericError: "कुछ ठीक नहीं हुआ। कृपया फिर से कोशिश करें।",
    imageUnreadable: "वह तस्वीर पढ़ी नहीं जा सकी। कृपया कोई और तस्वीर आज़माएँ।",
    imagePrepareFailed: "तस्वीर तैयार नहीं हो सकी। कृपया फिर से कोशिश करें।",
  },

  // The eight expressions, keyed by the value stored on each message.
  expressions: {
    normal: "सामान्य",
    smile: "मुस्कान",
    excited: "उत्साहित",
    surprised: "हैरान",
    sleepy: "नींद भरी",
    troubled: "परेशान",
    love: "बहुत प्यार",
    tired: "थका हुआ",
  },
  expressionPicker: {
    groupLabel: "भाव चुनें",
    choose: (label: string) => `भाव “${label}” करें`,
    chooseCurrent: (label: string) => `भाव चुनें (अभी “${label}” है)`,
    chooseFor: (name: string) => `${name} का भाव चुनें`,
    avatarAlt: (name: string, label: string) => `${name} (${label})`,
  },

  // Icon-request progress: one status word only.
  iconStatus: {
    initial: "शुरुआती स्थिति",
    requested: "अनुरोध भेजा गया",
    generating: (done: number, total: number) => `बन रहा है: ${done}/${total}`,
    replacing: "बदला जा रहा है",
    replaced: "बदल दिया गया",
  },

  date: {
    locale: "hi-IN",
    today: "आज",
    yesterday: "कल",
    monthDay: (month: number, day: number, weekday: string) =>
      `${day} ${["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"][month - 1]} (${weekday})`,
    yearMonthDay: (year: number, base: string) => `${base}, ${year}`,
  },

  board: {
    title: "संदेश बोर्ड",
    settings: "सेटिंग",
    settingsMenu: "सेटिंग मेनू",
    templateAbout: (version: string) => `muse-chat-space v${version}`,
    updateBoard: "अपडेट",
    updateBoardConfirm: "नवीनतम संस्करण में अपडेट का अनुरोध करें?",
    updateRequested: "अपडेट का अनुरोध किया गया।",
    jumpToLatest: "नवीनतम संदेश पर जाएँ",
    markSeenUpToHere: "यहाँ तक पढ़ा हुआ चिह्नित करें",
    markDoneUpToHere: "यहाँ तक पूर्ण चिह्नित करें",
    markedUpToHere: (count: number) => `यहाँ तक के ${count} संदेश पढ़े/पूर्ण चिह्नित किए गए।`,
    profileEdit: "प्रोफ़ाइल बदलें",
    memberList: "सदस्यों की सूची",
    language: "भाषा",
    languageItem: (name: string) => `भाषा: ${name}`,
    languageTitle: "भाषा चुनें",
    languageClose: "भाषा चुनाव बंद करें",
    hideSeen: "देखे हुए और पूरे हुए छिपाएँ",
    hideSeenNowHiding: "देखे हुए और पूरे हुए छिपाएँ (अभी: छिपे हुए हैं)",
    hideSeenNowShowing: "देखे हुए और पूरे हुए छिपाएँ (अभी: दिख रहे हैं)",
    pinned: "पिन किए हुए",
    pinnedCount: (count: number) => ` ${count}`,
    pinnedNow: "पिन किया हुआ है",
    authorPrefix: (name: string) => `${name}: `,
    actorLabel: (name: string) => `(${name})`,
    sticker: "स्टिकर",
    stickerAlt: (name: string) => `${name} का स्टिकर`,
    messagesLabel: "संदेश",
    loadingMessages: "संदेश लाए जा रहे हैं…",
    openFailed: "बोर्ड खुल नहीं सका। थोड़ी देर रुककर फिर से कोशिश करें।",
    reopen: "फिर से खोलें",
    emptyTitle: "अभी कोई संदेश नहीं है",
    membersOnlyTitle: "इसे केवल इस बोर्ड के सदस्य देख सकते हैं",
    noVisibleTitle: "दिखाने के लिए कोई संदेश नहीं है",
    emptyHint:
      "नीचे वाले खाने से पहला संदेश भेजकर देखिए। सबके साथी भी यहाँ लिख सकते हैं।",
    membersOnlyHint:
      "जिन सदस्यों के साथ यह साझा किया गया है, या उनके साथी Muse से खोलने पर संदेश दिखेंगे।",
    hiddenHint: "ऊपर दाएँ ओर आँख वाला बटन दबाने से छिपे हुए संदेश भी दिखेंगे।",
    partnerSpeechOff: (name: string) =>
      `साथी का बोलना बंद है। ${name} सेटिंग में चालू कर दें तो साथी बोल सकेगा।`,
    composerLabel: "संदेश",
    composerPlaceholder: "संदेश लिखें",
    composerHint: "आइकन दबाने से भाव बदलता है।",
    composerHintShortcut: "Shift + Enter से भेजें।",
    sendingMessage: "भेजा जा रहा है…",
    sendFailed: "भेज नहीं सके",
    resendMessage: "फिर भेजें",
    discardMessage: "हटाएँ",
    chooseSticker: "स्टिकर चुनें",
    sendMessage: "संदेश भेजें",
    cannotWrite:
      "यहाँ लिखा नहीं जा सकता। इस बोर्ड के सदस्य के रूप में खोलने पर संदेश भेज सकेंगे।",
    writeFirst: "पहले संदेश लिखकर भेजें।",
    importantNotified:
      "इसे ज़रूरी संदेश मानकर, लिखने वाले को छोड़कर सबको संदेश सहित सूचना भेज दी गई है।",
    typing: (name: string) => `${name} लिख रहे हैं…`,
    reactionUndelivered: (name: string) => `${name} को अनुरोध शायद नहीं पहुँचा`,
    resendReaction: "फिर भेजें",
    reactionStatusDispatched: (name: string, attempts: number) => `${name} को अनुरोध: भेजा गया · प्रयास ${attempts}`,
    reactionStatusRelayed: (name: string, attempts: number) => `${name} को अनुरोध: आगे भेजा गया · प्रयास ${attempts}`,
    reactionStatusAcknowledged: (name: string, attempts: number) => `${name} को अनुरोध: मिला (जवाब दे रहे हैं) · प्रयास ${attempts}`,
    reactionStatusFailed: (name: string, attempts: number) => `${name} को अनुरोध: नहीं पहुँचा · प्रयास ${attempts}`,
    reactionRequested: (names: string) => `${names} से प्रतिक्रिया देने को कहा गया`,
    iconGenerating: (partner: string, target: string, done: number, total: number, minutes: number) =>
      `${partner} ${target} का आइकन बना रहे हैं: ${done}/${total} (अनुरोध के ${minutes} मिनट बाद)`,
    iconWaitingStart: (partner: string, target: string, minutes: number) =>
      `${partner} को ${target} के आइकन का अनुरोध मिला है; शुरू होने की प्रतीक्षा (${minutes} मिनट)`,
    iconUndelivered: (partner: string, target: string, minutes: number) =>
      `${target} के आइकन का अनुरोध अभी ${partner} तक नहीं पहुँचा (${minutes} मिनट)`,
    stickerPostedWithCategories: (categories: string) =>
      `स्टिकर लगा दिया गया है। श्रेणी: ${categories}`,
    stickerPostedOther:
      "स्टिकर लगा दिया गया है। यह “अन्य” श्रेणी में है।",
    stickerUploading: "स्टिकर अपलोड हो रहा है…",
    bulkTooMany: (total: number) =>
      `एक बार में 50 तक ही हो सकते हैं। पहले 50 जोड़े जा रहे हैं… 0/${total}`,
    bulkProgress: (done: number, total: number) =>
      `स्टिकर जोड़े जा रहे हैं… ${done}/${total}`,
    bulkAdded: (count: number) => `${count} जोड़े गए`,
    bulkReused: (count: number) => `${count} पहले से थे`,
    bulkFailed: (count: number) => `${count} नहीं जोड़े जा सके`,
    bulkSummary: (parts: string[]) => `${parts.join(". ")}. अपने आप वर्गीकृत कर दिया गया है।`,
    bulkNoneAdded: "जोड़ा नहीं जा सका। कृपया कोई और तस्वीर आज़माएँ।",
    partnerNamePending: "नाम प्रतीक्षित",
    joined: (name: string, partnerName: string) =>
      `${name} और साथी ${partnerName} के रूप में शामिल हो गए हैं। नाम और आइकन सेटिंग से बदले जा सकते हैं।`,
    preparingProfile: "नमस्ते। नाम और आइकन तैयार किए जा रहे हैं…",

    seen: "देख लिया",
    done: "पूरा",
    doneMark: "पूरा हो गया",
    seenBy: (names: string) => `${names} ने देख लिया`,
    undoDone: (label: string) => `“${label}” का पूरा होना रद्द करें`,
    markDone: (label: string) => `“${label}” को पूरा करें`,
    markSeen: (label: string) => `“${label}” देख लिया`,
    heart: "दिल",
    heartFor: (label: string) => `“${label}” को दिल भेजें`,
    messageMenu: "पिन, बदलने और हटाने का मेनू",
    messageActions: "संदेश के विकल्प",
    pin: "पिन करें",
    unpin: "पिन हटाएँ",
    pinnedNotice: "ऊपर पिन कर दिया गया है।",
    unpinnedNotice: "पिन हटा दिया गया है।",
    rewrite: "फिर से लिखें",
    rewriteLabel: "संदेश फिर से लिखें",
    rewrittenNotice: "संदेश फिर से लिख दिया गया है।",
    deleteConfirm: "क्या सचमुच मिटा दें?",
    deletedNotice: "संदेश मिटा दिया गया है।",
  },

  profile: {
    nameOf: (title: string) => `${title} का नाम`,
    openIconSettings: (name: string) => `${name} की आइकन सेटिंग खोलें`,
    iconSettings: (name: string) => `${name} की आइकन सेटिंग`,
    iconOf: (name: string) => `${name} का आइकन`,
    uploadHint:
      "भाव दबाकर एक-एक करके अपलोड कर सकते हैं। तस्वीर बीच से चौकोर काटी जाएगी।",
    closeIconSettings: "आइकन सेटिंग बंद करें",
    chooseExpressionImage: (name: string) => `${name} के भाव की तस्वीर चुनें`,
    chooseCommonImage: (name: string) => `${name} के सभी भावों के लिए साझा आइकन तस्वीर चुनें`,
    uploadExpression: (name: string, label: string) =>
      `${name} की “${label}” वाली तस्वीर अपलोड करें`,
    removeExpression: (name: string, label: string) =>
      `${name} की “${label}” वाली अलग तस्वीर मिटाकर पहले जैसा करें`,
    sameImageForAll: "सभी भावों के लिए एक ही तस्वीर",
    resetIcon: "पहले वाले आइकन पर लौटें",
    cancelRequest: "अनुरोध रद्द करें",
    requestDelegate: (partnerName: string) =>
      `${partnerName} से बनाने से लेकर अपलोड तक का अनुरोध करें`,
    correctionNoteLabel: (partnerName: string) => `${partnerName} के लिए सुधार का नोट (वैकल्पिक)`,
    correctionNotePlaceholder: "सुधार का नोट (वैकल्पिक) जैसे: केवल कान के अंदर लाल रंग",
    requestRemake: (partnerName: string) => `${partnerName} से फिर से बनाने का अनुरोध करें`,
    requestInitial: (partnerName: string) => `${partnerName} से शुरुआती आइकन का अनुरोध करें`,
    proxyUploadLabel: (name: string) => `${name} के अनुरोध वाले आइकन उनकी जगह अपलोड करें`,
    proxyUploadTitle: (name: string) => `${name} के अनुरोध वाले आइकन उनकी जगह डालें`,
    proxyUploadHint:
      "भाव दबाकर एक-एक करके अपलोड कर सकते हैं। 8 पूरे होते ही सब एक साथ बदल जाएँगे।",
    closeProxyUpload: "अनुरोध वाले अपलोड बंद करें",
    chooseProxyImage: (name: string) => `${name} के अनुरोध वाले भाव की तस्वीर चुनें`,
    uploadProxyExpression: (name: string, label: string) =>
      `${name} के अनुरोध वाली “${label}” तस्वीर अपलोड करें`,
    requestNotFound: "अनुरोध नहीं मिला।",
    profileSaved: "प्रोफ़ाइल सहेज ली गई है।",
    iconChanged: "आइकन बदल दिया गया है।",
    expressionIconChanged: "उस भाव का आइकन बदल दिया गया है।",
    proxyAccepted: "अनुरोध वाले आइकन स्वीकार कर लिए गए हैं।",
    expressionReset: "वह भाव पहले वाले आइकन पर लौटा दिया गया है।",
    requestSent: (partnerName: string) =>
      `${partnerName} से आइकन बनाने का अनुरोध कर दिया गया है। बनाने से लेकर अपलोड तक सब उन्हीं पर छोड़ दिया गया है।`,
    requestSaved: (partnerName: string) =>
      `अनुरोध सहेज लिया गया है। ${partnerName} को सीधे बता दें तो पक्का रहेगा।`,
    requestCancelled: "आइकन का अनुरोध रद्द कर दिया गया है।",
    iconReset: "पहले वाले आइकन पर लौटा दिया गया है।",
    profileEditClose: "प्रोफ़ाइल बदलना बंद करें",
    memberListClose: "सदस्यों की सूची बंद करें",
    noIconYet: (partnerName: string) =>
      `अभी आइकन नहीं है। ${partnerName} से अनुरोध करके, या हर भाव के लिए अपलोड करके लगाया जा सकता है।`,
    selfTitle: "मैं",
    personTitle: "स्वयं",
    partnerTitle: "साथी",
    partnerSelfTitle: "मैं (साथी)",
    ownIconHint:
      "अपना आइकन, आइकन दबाकर खुलने वाली स्क्रीन से बनाई गई तस्वीरों को हर भाव के लिए अपलोड करके लगाया जा सकता है। अनुरोध आया हो तो listMyAvatarRequests के requestId के साथ 8 पूरे करने पर सब एक साथ लागू हो जाएँगे।",
    partnerCanSpeak: (partnerName: string) => `${partnerName} संदेश बोर्ड पर बोल सकता है`,
    partnerSpeechOffHint:
      "बंद करने पर साथी पोस्ट, प्रतिक्रिया और स्टिकर नहीं भेज सकेगा।",
    partnerCheckTitle: (partnerName: string) => `${partnerName} की नियमित जाँच`,
    partnerCheckHint:
      "साथी अपने तरफ से समय तय करके जब चाहे बोर्ड देखता है; तुरंत जवाब की अपेक्षा नहीं है। आवृत्ति चुनें और नीचे का अनुरोध-पाठ साथी को दें (बोर्ड आमंत्रित सदस्य के साथी का नियमित कार्यक्रम नहीं बना सकता)।",
    partnerCheckNone: "नहीं",
    partnerCheckDaily: "दिन में 1 बार",
    partnerCheckThrice: "दिन में 3 बार (सुबह, दोपहर, रात)",
    partnerCheckRequestLabel: "साथी के लिए अनुरोध-पाठ",
    partnerCheckCopy: "अनुरोध-पाठ कॉपी करें",
    partnerCheckCopied: "अनुरोध-पाठ कॉपी हो गया।",
    partnerCheckCopyFailed: "कॉपी नहीं हो सका। पाठ चुनकर स्वयं कॉपी करें।",
    partnerCheckPasteHint: (partnerName: string) =>
      `साथी के जवाब चालू हो गए हैं। नीचे का अनुरोध-पाठ कॉपी करके ${partnerName} के साथ मुख्य चैट में चिपकाएँ ताकि वह इसे सेट कर सके।`,
    partnerCheckRequestText: (boardName: string, frequencyLabel: string) =>
      `संदेश बोर्ड "${boardName}" की जाँच अपने तरफ से तय करें: ${frequencyLabel}। पहले getPartnerCheckDigest को mode: "summary" से बुलाएँ। यदि नाम लेकर, प्रश्न या महत्वपूर्ण पोस्ट (high / medium) न हों, तो acknowledgePartnerCheck को ackThroughMessageId के साथ बुलाकर कुछ किए बिना चुपचाप समाप्त करें। केवल हों तभी mode: "full" से पढ़ें, जहाँ जवाब चाहिए वहीं जवाब दें या देखा हुआ चिह्नित करें, फिर acknowledgePartnerCheck बुलाएँ। सामान्य बातचीत बस सरसरी तौर पर देखें। यह सुविधा अनुसार जाँच है; तुरंत जवाब की अपेक्षा नहीं है। यदि enabled false हो, तो नियमित जाँच रोक दें।`,
    partnerCheckStopText: (boardName: string) =>
      `संदेश बोर्ड "${boardName}" की नियमित जाँच अब आवश्यक नहीं है। अपने तरफ से बनाया कोई कार्यक्रम हो तो रोक दें। ध्यान जाए तब देखकर जवाब देना ठीक है।`,
    managedBy: (name: string) =>
      `स्वयं का नाम और आइकन, और साथी बोल सकता है या नहीं, यह ${name} तय करते हैं।`,
    memberStatus: (name: string, status: string, partnerName: string, partnerStatus: string) =>
      `${name}: ${status}　${partnerName}: ${partnerStatus}`,
    ownPair: "(हम)",
    speechOff: "(बोलना बंद)",
    requestPartnerRemake: (partnerName: string) =>
      `${partnerName} से अपना आइकन फिर से बनाने का अनुरोध करें`,
    requestPartnerIconRemake: (partnerName: string) =>
      `${partnerName} से आइकन फिर से बनाने का अनुरोध करें`,
  },

  sticker: {
    // Fixed tab names: the server reserves these (in every shipped
    // language) so no category can take them, comparing against
    // server/src/dict.ts (fixedStickerTabs). When adding a language,
    // add its three fixed-tab names there too.
    other: "अन्य",
    all: "सभी",
    recentTab: (shortName: string) => `${shortName} ने हाल में इस्तेमाल किया`,
    imageUnreadable: "स्टिकर की तस्वीर पढ़ी नहीं जा सकी।",
    categoryRenamed: (name: string) => `श्रेणी का नाम “${name}” कर दिया गया है।`,
    categoryDeleted: "श्रेणी मिटा दी गई है। केवल लगे हुए टैग हटे हैं।",
    categoryAdded: (name: string) => `श्रेणी “${name}” जोड़ दी गई है।`,
    emptyNone:
      "अभी कोई स्टिकर नहीं है। नीचे वाले बटन से तस्वीर लगा सकते हैं, या कई एक साथ जोड़ सकते हैं।",
    emptyRecent: "इस टैब में अभी कोई स्टिकर नहीं है। भेजने पर हाल में इस्तेमाल किए गए क्रम से यहाँ लगेंगे।",
    emptyOther: "बिना टैग वाला कोई स्टिकर नहीं है।",
    emptyCategory: (label: string) =>
      `“${label}” का अभी कोई स्टिकर नहीं है। झलक में टैग बदलकर लगाया जा सकता है।`,
    sending: "स्टिकर भेजा जा रहा है",
    sendThis: "यह स्टिकर भेजें",
    categoriesLabel: "स्टिकर की श्रेणियाँ",
    categoryTab: (label: string) =>
      `श्रेणी “${label}” (देर तक दबाने या राइट-क्लिक से नाम बदलें या हटाएँ)`,
    editCategories: "श्रेणियाँ बदलें",
    closeList: "स्टिकर सूची बंद करें",
    back: "एक कदम पीछे",
    chooseImage: "स्टिकर बनाने के लिए तस्वीर चुनें",
    chooseBulkImages: "एक साथ जोड़ने के लिए तस्वीरें चुनें (कई चुन सकते हैं)",
    loading: "स्टिकर लाए जा रहे हैं…",
    loadFailed:
      "स्टिकर सूची खुल नहीं सकी। नीचे “अपलोड करके भेजें” से लगाया जा सकता है।",
    previous: "पिछला स्टिकर",
    next: "अगला स्टिकर",
    previewLabel: "स्टिकर की झलक (आगे-पीछे के लिए बगल में सरकाएँ)",
    previewAlt: (name: string) => `${name} द्वारा जोड़े गए स्टिकर की झलक`,
    previewNth: (index: number) => `${index}वें स्टिकर की झलक देखें`,
    viewCategory: (name: string) =>
      `श्रेणी “${name}” के स्टिकर देखें (देर तक दबाने या राइट-क्लिक से नाम बदलें या हटाएँ)`,
    viewOther: "अन्य (बिना टैग वाले) स्टिकर देखें",
    backToList: "सूची पर लौटें",
    editTags: "टैग बदलें",
    listLabel: (label: string) => `${label} के स्टिकरों की सूची (पेज बदलने के लिए बगल में सरकाएँ)`,
    previewBy: (name: string, categories: string) =>
      `${name} द्वारा जोड़े गए स्टिकर की झलक${categories ? ` (${categories})` : ""}`,
    previousPage: "पिछला पेज",
    nextPage: "अगला पेज",
    pageOf: (page: number, pageCount: number) => `पेज ${page} / ${pageCount}`,
    goToPage: (page: number) => `पेज ${page} पर जाएँ`,
    uploadAndSend: "अपलोड करके भेजें",
    uploading: "अपलोड हो रहा है…",
    uploadAndSendLabel: "अपलोड करके भेजें (डिवाइस की तस्वीर स्टिकर के रूप में लगाएँ)",
    bulkAdd: "कई एक साथ जोड़ें",
    bulkAddLabel: "कई एक साथ जोड़ें (कई चुनकर, पोस्ट किए बिना केवल सूची में जोड़कर अपने आप वर्गीकृत करें)",
    bulkAdding: (done: number, total: number) => `जोड़े जा रहे हैं… ${done}/${total}`,
    categoryActions: (name: string) => `श्रेणी “${name}” के विकल्प`,
    categoryName: "श्रेणी का नाम",
    deleteCategoryConfirm: (name: string) => `क्या “${name}” मिटा दें?`,
    deleteCategoryHint: "स्टिकर रहेंगे, केवल टैग हटेंगे।",
    deleteCategoryConfirmInline: (name: string) =>
      `क्या “${name}” मिटा दें? स्टिकर रहेंगे, केवल टैग हटेंगे।`,
    writeCategoryName: "पहले श्रेणी का नाम लिखकर जोड़ें।",
    fixedTabsHint:
      "हाल में इस्तेमाल किए गए, अन्य और सभी अपने आप बनने वाले टैब हैं। यहाँ केवल वर्गीकरण टैग बदले जा सकते हैं।",
    count: (count: number) => `${count}`,
    renameCategory: (name: string) => `श्रेणी “${name}” का नाम बदलें`,
    deleteCategory: (name: string) => `श्रेणी “${name}” मिटाएँ`,
    noCategories: "अभी कोई श्रेणी नहीं है। नीचे से जोड़ी जा सकती है।",
    newCategoryName: "नई श्रेणी का नाम",
    add: "जोड़ें",
    tagsSaved: (names: string) => `टैग सहेज लिए गए हैं (${names})।`,
    tagsRemoved: "टैग हटा दिए गए हैं। यह “अन्य” में जाएगा।",
    removedFromList: "स्टिकर सूची से मिटा दिया गया है। लगाए हुए वैसे ही रहेंगे।",
    autoTagged: (names: string) => `अपने आप टैग लगा दिए गए हैं (${names})।`,
    autoTagNoMatch: "मेल खाती श्रेणी नहीं मिली। कृपया हाथ से चुनें।",
    editTagsAlt: "जिस स्टिकर के टैग बदलने हैं",
    chooseTags: "टैग चुनें (कई चुन सकते हैं)",
    chooseTagsHint: "कोई भी न चुनने पर यह “अन्य” में जाएगा।",
    autoTag: "अपने आप टैग लगाएँ",
    autoTagging: "तस्वीर देखी जा रही है…",
    tagToggle: (name: string, active: boolean) =>
      `टैग “${name}” ${active ? "हटाएँ" : "लगाएँ"}`,
    noCategoriesHint: "अभी कोई श्रेणी नहीं है। ऊपर दाएँ ओर पेंसिल वाले बटन से जोड़ी जा सकती है।",
    removeConfirm: "क्या सूची से मिटा दें? लगाए हुए रहेंगे।",
    removeFromList: "सूची से मिटाएँ",
    backAction: "पीछे",
    saveTags: "टैग सहेजें",
  },

  // Sentences for server message codes (see message-codes.ts). The
  // server sends only the code and its parameters; the wording is
  // built here. `satisfies` keeps this complete: adding a code on
  // the server without a sentence here is a type error.
  serverMessages: {
    "error.member_required": () => "सदस्य के रूप में खोलने पर इस्तेमाल कर सकते हैं।",
    "error.profile_prepare_failed": () => "प्रोफ़ाइल तैयार नहीं हो सकी। कृपया फिर से कोशिश करें।",
    "error.read_only_cannot_post": () => "केवल देखने की अनुमति से बोर्ड पर लिखा नहीं जा सकता।",
    "error.profile_manager_only": () => "अपनी प्रोफ़ाइल केवल स्वयं या साथी बदल सकते हैं।",
    "error.avatar_request_create_failed": () => "आइकन का अनुरोध नहीं बन सका। कृपया फिर से कोशिश करें।",
    "error.sticker_post_failed": () => "स्टिकर नहीं लगाया जा सका। कृपया फिर से कोशिश करें।",
    "error.image_unreadable_other": () => "तस्वीर पढ़ी नहीं जा सकी। कृपया कोई और तस्वीर आज़माएँ।",
    "error.sticker_image_invalid": () => "उस तस्वीर से स्टिकर नहीं बन सका। कृपया PNG, JPEG, WebP या GIF आज़माएँ।",
    "error.sticker_save_failed": () => "स्टिकर सहेजा नहीं जा सका। कृपया फिर से कोशिश करें।",
    "error.avatar_image_invalid": () => "उस तस्वीर से आइकन नहीं बन सका। कृपया PNG, JPEG, WebP या GIF आज़माएँ।",
    "error.profile_not_found": () => "प्रोफ़ाइल नहीं मिली।",
    "error.avatar_request_others_only": () => "किसी और के आइकन का अनुरोध केवल वही व्यक्ति या उनका साथी कर सकता है।",
    "error.member_not_on_board": () => "वह सदस्य अभी बोर्ड पर नहीं है।",
    "error.message_post_failed": () => "संदेश नहीं लगाया जा सका। कृपया फिर से कोशिश करें।",
    "error.message_not_found": () => "वह संदेश अब नहीं है।",
    "error.sticker_not_editable": () => "स्टिकर फिर से लिखा नहीं जा सकता।",
    "error.own_message_only_edit": () => "केवल अपना संदेश फिर से लिखा जा सकता है।",
    "error.own_message_only_delete": () => "केवल अपना संदेश हटाया जा सकता है।",
    "error.sticker_not_in_list": () => "वह स्टिकर अब सूची में नहीं है।",
    "error.category_create_failed": () => "श्रेणी नहीं जोड़ी जा सकी। कृपया फिर से कोशिश करें।",
    "error.category_not_found": () => "वह श्रेणी अब नहीं है।",
    "error.sticker_not_found": () => "वह स्टिकर अब नहीं है।",
    "error.category_not_found_reopen": () => "वह श्रेणी अब नहीं है। कृपया सूची फिर से खोलें।",
    "error.image_unreadable_retry": () => "तस्वीर पढ़ी नहीं जा सकी। कृपया फिर से कोशिश करें।",
    "error.profile_prepare_self_only": () => "अपनी प्रोफ़ाइल केवल स्वयं या साथी तैयार कर सकते हैं।",
    "error.profile_no_changes": () => "बदलने के लिए कुछ नहीं है।",
    "error.profile_person_fields_self_only": () => "स्वयं का नाम और साथी बोल सकता है या नहीं, यह स्वयं तय करते हैं।",
    "error.same_name_not_allowed": () => "स्वयं और साथी के लिए एक ही नाम इस्तेमाल नहीं हो सकता।",
    "error.name_taken": () => "वह नाम पहले से इस्तेमाल हो रहा है। कृपया कोई और नाम रखें।",
    "error.profile_save_failed": () => "प्रोफ़ाइल सहेजी नहीं जा सकी।",
    "error.human_avatar_self_only": () => "स्वयं का आइकन स्वयं लगाते हैं।",
    "error.avatar_save_failed": () => "आइकन सहेजा नहीं जा सका।",
    "error.other_pair_upload_requires_request": () => "किसी और जोड़ी के आइकन केवल अनुरोध वाले requestId के साथ उनकी जगह अपलोड किए जा सकते हैं।",
    "error.avatar_request_no_longer_valid_hint": () => "वह अनुरोध अब मान्य नहीं है। कृपया listMyAvatarRequests से नवीनतम अनुरोध देखें।",
    "error.other_pair_proxy_upload_forbidden": () => "किसी और जोड़ी के अनुरोध वाले आइकन उनकी जगह केवल बोर्ड के मालिक या अनुरोध करने वाला अपलोड कर सकता है।",
    "error.avatar_change_failed": () => "आइकन बदला नहीं जा सका।",
    "error.avatar_request_no_longer_valid": () => "वह अनुरोध अब मान्य नहीं है।",
    "error.human_avatar_request_cancel_self_only": () => "स्वयं के आइकन का अनुरोध स्वयं रद्द करते हैं।",
    "error.other_avatar_request_cancel_forbidden": () => "किसी और के आइकन का अनुरोध रद्द नहीं किया जा सकता।",
    "error.avatar_request_cancel_failed": () => "अनुरोध रद्द नहीं हो सका।",
    "error.avatar_reset_failed": () => "आइकन पहले जैसा नहीं किया जा सका।",
    "error.partner_activity_self_only": () => "टाइपिंग संकेत केवल साथी स्वयं बदल सकते हैं।",
    "error.update_owner_only": () => "केवल बोर्ड का स्वामी ही अपडेट का अनुरोध कर सकता है।",
    "error.update_dispatch_failed": () => "अपडेट अनुरोध नहीं भेजा जा सका। थोड़ी देर बाद फिर प्रयास करें।",
    "validation.category_name_required": () => "कृपया श्रेणी का नाम लिखें।",
    "validation.message_required": () => "कृपया संदेश लिखें।",
    "validation.name_required": () => "कृपया नाम लिखें।",
    "validation.partner_name_required": () => "कृपया साथी का नाम लिखें।",
    "error.partner_speech_off": (params) => `साथी का बोलना बंद है। ${params.name} सेटिंग में चालू कर दें तो साथी बोल सकेगा।`,
    "error.human_avatar_request_by_person": (params) => `स्वयं के आइकन बनाने का काम, ${params.name} के अनुरोध करने पर साथी संभाल सकता है।`,
    "error.partner_speech_off_cannot_request": (params) => `साथी का बोलना बंद होने के कारण ${params.partnerName} से अनुरोध नहीं किया जा सकता। ${params.displayName} सेटिंग में चालू कर दें तो अनुरोध किया जा सकेगा।`,
    "error.category_reserved_name": (params) => `“${params.name}” अपने आप बनने वाला टैब है, इसलिए श्रेणी के लिए इस्तेमाल नहीं हो सकता।`,
    "error.category_already_exists": (params) => `“${params.name}” पहले से है।`,
    "error.human_avatar_self_only_with_request": (params) => `स्वयं का आइकन स्वयं लगाते हैं। केवल ${params.name} का अनुरोध (requestId सहित) होने पर साथी अपलोड कर सकता है।`,
    "validation.category_name_too_long": (params) => `श्रेणी का नाम ${params.limit} अक्षरों तक हो सकता है।`,
    "validation.name_too_long": (params) => `नाम ${params.limit} अक्षरों तक हो सकता है।`,
    "validation.note_too_long": (params) => `नोट ${params.limit} अक्षरों तक हो सकता है।`,
    "label.via_partner": (params) => `${params.name} के ज़रिए`,
    "label.raw": (params) => `${params.text}`,
  } satisfies Record<MessageCode, (params: MessageParams) => string>,
};
