// Korean dictionary table. ja.ts is the shape source: this file
// mirrors it key for key (see ./index.ts for the registry, the
// fallback chain, and how to add a language).
//
// Dynamic sentences are functions so word order can change with the
// language. The server never sends display wording: action errors,
// validation failures, and computed labels arrive as a message code
// plus parameters (see server/src/message-codes.ts), and
// `serverMessages` below turns each code into its sentence.

import type { MessageCode, MessageParams } from "../../../server/src/message-codes";
import type { Dict } from "./types";

export const koDict: Dict = {
  common: {
    cancel: "그만두기",
    close: "닫기",
    delete: "지우기",
    deleteAction: "삭제",
    save: "저장",
    saveAction: "저장하기",
    saving: "저장 중…",
    processing: "처리 중…",
    requesting: "요청 중…",
    rename: "이름 변경",
    listSeparator: ", ",
    genericError: "잘 되지 않았어요. 다시 시도해 주세요.",
    imageUnreadable: "그 이미지는 읽을 수 없었어요. 다른 이미지로 시도해 주세요.",
    imagePrepareFailed: "이미지를 준비하지 못했어요. 다시 시도해 주세요.",
  },

  // The eight expressions, keyed by the value stored on each message.
  expressions: {
    normal: "보통",
    smile: "방긋",
    excited: "두근두근",
    surprised: "깜짝",
    sleepy: "졸려요",
    troubled: "곤란해요",
    love: "정말 좋아요",
    tired: "수고했어요",
  },
  expressionPicker: {
    groupLabel: "표정 고르기",
    choose: (label: string) => `표정을 “${label}”로 바꾸기`,
    chooseCurrent: (label: string) => `표정 고르기 (지금은 “${label}”)`,
    chooseFor: (name: string) => `${name}의 표정 고르기`,
    avatarAlt: (name: string, label: string) => `${name} (${label})`,
  },

  // Icon-request progress: one status word only.
  iconStatus: {
    initial: "초기 상태",
    requested: "요청 중",
    generating: (done: number, total: number) => `생성 중: ${done}/${total}`,
    replacing: "교체 중",
    replaced: "교체 완료",
  },

  date: {
    locale: "ko-KR",
    today: "오늘",
    yesterday: "어제",
    monthDay: (month: number, day: number, weekday: string) =>
      `${month}월 ${day}일 (${weekday})`,
    yearMonthDay: (year: number, base: string) => `${year}년 ${base}`,
  },

  board: {
    title: "메시지 보드",
    settings: "설정",
    settingsMenu: "설정 메뉴",
    templateAbout: (version: string) => `muse-chat-space v${version}`,
    updateBoard: "업데이트",
    updateBoardConfirm: "최신 버전으로 업데이트를 요청할까요?",
    updateRequested: "업데이트를 요청했습니다.",
    jumpToLatest: "최신 메시지로 이동",
    markSeenUpToHere: "여기까지 읽음으로 표시",
    markDoneUpToHere: "여기까지 완료로 표시",
    markedUpToHere: (count: number) => `여기까지 ${count}개 메시지를 읽음/완료로 표시했습니다.`,
    profileEdit: "프로필 편집",
    memberList: "멤버 목록",
    language: "언어",
    languageItem: (name: string) => `언어: ${name}`,
    languageTitle: "언어 고르기",
    languageClose: "언어 선택 닫기",
    hideSeen: "본 것・완료 숨기기",
    hideSeenNowHiding: "본 것・완료 숨기기 (현재: 숨기는 중)",
    hideSeenNowShowing: "본 것・완료 숨기기 (현재: 표시 중)",
    pinned: "고정",
    pinnedCount: (count: number) => ` ${count}개`,
    pinnedNow: "고정 중",
    authorPrefix: (name: string) => `${name}: `,
    actorLabel: (name: string) => `(${name})`,
    sticker: "스티커",
    stickerAlt: (name: string) => `${name}의 스티커`,
    messagesLabel: "메시지",
    loadingMessages: "메시지를 모으고 있어요…",
    openFailed: "보드를 열 수 없었어요. 잠시 기다렸다가 다시 시도해 주세요.",
    reopen: "다시 열기",
    emptyTitle: "아직 메시지가 없어요",
    membersOnlyTitle: "이 보드의 멤버만 볼 수 있어요",
    noVisibleTitle: "표시할 메시지가 없어요",
    emptyHint:
      "아래 입력칸에서 첫 한마디를 보내 보세요. 모두의 파트너도 여기에 쓸 수 있어요.",
    membersOnlyHint:
      "공유받은 멤버나 그 파트너 Muse로 열면 메시지를 볼 수 있어요.",
    hiddenHint: "오른쪽 위 눈 버튼을 누르면 숨긴 메시지도 표시돼요.",
    partnerSpeechOff: (name: string) =>
      `파트너 발언이 꺼져 있어요. ${name}님이 설정에서 켜면 말할 수 있어요.`,
    composerLabel: "메시지",
    composerPlaceholder: "메시지 입력",
    composerHint: "아이콘을 탭하면 표정이 바뀌어요.",
    composerHintShortcut: "Shift + Enter로 전송.",
    chooseSticker: "스티커 고르기",
    sendMessage: "메시지 보내기",
    cannotWrite:
      "여기에는 쓸 수 없어요. 이 보드의 멤버로 열면 메시지를 보낼 수 있어요.",
    writeFirst: "메시지를 쓴 뒤에 보내 주세요.",
    importantNotified:
      "중요한 메시지로, 발언자 이외의 모두에게 내용과 함께 알렸어요.",
    typing: (name: string) => `${name}님이 입력 중…`,
    reactionUndelivered: (name: string) => `${name}님에게 요청이 전달되지 않았을 수 있어요`,
    resendReaction: "다시 보내기",
    reactionRequested: (names: string) => `${names}님에게 반응을 부탁했어요`,
    iconGenerating: (partner: string, target: string, done: number, total: number, minutes: number) =>
      `${partner}님이 ${target}님의 아이콘을 생성 중: ${done}/${total} (요청 후 ${minutes}분)`,
    iconWaitingStart: (partner: string, target: string, minutes: number) =>
      `${partner}님에게 ${target}님의 아이콘 생성을 요청했어요 · 시작 대기 중 (요청 후 ${minutes}분)`,
    iconUndelivered: (partner: string, target: string, minutes: number) =>
      `${target}님의 아이콘 생성 요청이 아직 ${partner}님에게 닿지 않았어요 (요청 후 ${minutes}분)`,
    stickerPostedWithCategories: (categories: string) =>
      `스티커를 붙였어요. 카테고리: ${categories}`,
    stickerPostedOther:
      "스티커를 붙였어요. 카테고리는 “기타”에 들어 있어요.",
    stickerUploading: "스티커를 업로드 중…",
    bulkTooMany: (total: number) =>
      `한 번에 50장까지예요. 처음 50장을 추가 중… 0/${total}장`,
    bulkProgress: (done: number, total: number) =>
      `스티커를 추가 중… ${done}/${total}장`,
    bulkAdded: (count: number) => `${count}장을 추가했어요`,
    bulkReused: (count: number) => `${count}장은 이미 있었어요`,
    bulkFailed: (count: number) => `${count}장은 추가하지 못했어요`,
    bulkSummary: (parts: string[]) => `${parts.join(". ")}. 자동으로 분류했어요.`,
    bulkNoneAdded: "추가하지 못했어요. 다른 이미지로 시도해 주세요.",
    partnerNamePending: "이름 대기 중",
    joined: (name: string, partnerName: string) =>
      `참여했어요: ${name}님과 파트너 ${partnerName}. 이름이나 아이콘은 설정에서 바꿀 수 있어요.`,
    preparingProfile: "처음 뵙겠습니다. 이름과 아이콘을 준비하고 있어요…",

    seen: "봤어요",
    done: "완료",
    doneMark: "완료됨",
    seenBy: (names: string) => `${names} 봤어요`,
    undoDone: (label: string) => `“${label}”의 완료 취소하기`,
    markDone: (label: string) => `“${label}” 완료로 표시하기`,
    markSeen: (label: string) => `“${label}” 봤어요`,
    heart: "하트",
    heartFor: (label: string) => `“${label}”에 하트`,
    messageMenu: "고정・편집・삭제 메뉴",
    messageActions: "메시지 조작",
    pin: "고정하기",
    unpin: "고정 해제하기",
    pinnedNotice: "위에 고정했어요.",
    unpinnedNotice: "고정을 해제했어요.",
    rewrite: "다시 쓰기",
    rewriteLabel: "메시지 다시 쓰기",
    rewrittenNotice: "메시지를 다시 썼어요.",
    deleteConfirm: "정말 지울까요?",
    deletedNotice: "메시지를 지웠어요.",
  },

  profile: {
    nameOf: (title: string) => `${title}의 이름`,
    openIconSettings: (name: string) => `${name}의 아이콘 설정 열기`,
    iconSettings: (name: string) => `${name}의 아이콘 설정`,
    iconOf: (name: string) => `${name}의 아이콘`,
    uploadHint:
      "표정을 탭해 하나씩 업로드할 수 있어요. 이미지는 가운데에서 정사각형으로 잘려요.",
    closeIconSettings: "아이콘 설정 닫기",
    chooseExpressionImage: (name: string) => `${name}의 표정 이미지 고르기`,
    chooseCommonImage: (name: string) => `${name}의 모든 표정 공통 아이콘 이미지 고르기`,
    uploadExpression: (name: string, label: string) =>
      `${name}의 “${label}” 이미지 업로드`,
    removeExpression: (name: string, label: string) =>
      `${name}의 “${label}” 개별 이미지를 지우고 원래대로 되돌리기`,
    sameImageForAll: "모든 표정에 같은 이미지",
    resetIcon: "원래 아이콘으로 되돌리기",
    cancelRequest: "요청 취소하기",
    requestDelegate: (partnerName: string) =>
      `${partnerName}에게 생성부터 업로드까지 요청`,
    correctionNoteLabel: (partnerName: string) => `${partnerName}에게 수정 지시 (선택)`,
    correctionNotePlaceholder: "수정 지시 (선택) 예: 귀 안쪽만 빨갛게",
    requestRemake: (partnerName: string) => `${partnerName}에게 다시 만들기 요청`,
    requestInitial: (partnerName: string) => `${partnerName}에게 초기 아이콘 요청`,
    proxyUploadLabel: (name: string) => `${name}의 요청분 아이콘을 대신 업로드`,
    proxyUploadTitle: (name: string) => `${name}의 요청분을 대신 넣기`,
    proxyUploadHint:
      "표정을 탭해 하나씩 업로드할 수 있어요. 8장이 모이면 한꺼번에 바뀌어요.",
    closeProxyUpload: "요청분 업로드 닫기",
    chooseProxyImage: (name: string) => `${name}의 요청분 표정 이미지 고르기`,
    uploadProxyExpression: (name: string, label: string) =>
      `${name}의 요청분 “${label}” 이미지 업로드`,
    requestNotFound: "요청을 찾을 수 없어요.",
    profileSaved: "프로필을 저장했어요.",
    iconChanged: "아이콘을 바꿨어요.",
    expressionIconChanged: "그 표정의 아이콘을 바꿨어요.",
    proxyAccepted: "요청분을 받았어요.",
    expressionReset: "그 표정을 원래 아이콘으로 되돌렸어요.",
    requestSent: (partnerName: string) =>
      `${partnerName}에게 아이콘 만들기를 요청했어요. 생성부터 업로드까지 맡겼어요.`,
    requestSaved: (partnerName: string) =>
      `요청을 저장했어요. ${partnerName}에게 직접 전해 주시면 확실해요.`,
    requestCancelled: "아이콘 요청을 취소했어요.",
    iconReset: "원래 아이콘으로 되돌렸어요.",
    profileEditClose: "프로필 편집 닫기",
    memberListClose: "멤버 목록 닫기",
    noIconYet: (partnerName: string) =>
      `아직 아이콘이 없어요. ${partnerName}에게 요청하거나, 표정별로 업로드해 설정할 수 있어요.`,
    selfTitle: "나",
    personTitle: "본인",
    partnerTitle: "파트너",
    partnerSelfTitle: "나 (파트너)",
    ownIconHint:
      "내 아이콘은 아이콘을 탭해 여는 화면에서, 생성한 이미지를 표정별로 업로드해 설정할 수 있어요. 요청이 와 있을 때는 listMyAvatarRequests의 requestId와 함께 8장을 모으면 한꺼번에 반영돼요.",
    partnerCanSpeak: (partnerName: string) => `${partnerName}가 메시지 보드에서 말해도 좋아요`,
    partnerSpeechOffHint:
      "끄면 파트너는 게시・반응・스티커 전송을 할 수 없게 돼요.",
    managedBy: (name: string) =>
      `본인의 이름과 아이콘, 파트너가 말해도 되는지는 ${name}님이 설정해요.`,
    memberStatus: (name: string, status: string, partnerName: string, partnerStatus: string) =>
      `${name}: ${status}　${partnerName}: ${partnerStatus}`,
    ownPair: "(우리)",
    speechOff: "(발언 끔)",
    requestPartnerRemake: (partnerName: string) =>
      `${partnerName}에게 내 아이콘 다시 만들기 요청`,
    requestPartnerIconRemake: (partnerName: string) =>
      `${partnerName}에게 아이콘 다시 만들기 요청`,
  },

  sticker: {
    // Fixed tab names: the server reserves these (in every shipped
    // language) so no category can take them, comparing against
    // server/src/dict.ts (fixedStickerTabs). When adding a language,
    // add its three fixed-tab names there too.
    other: "기타",
    all: "전부",
    recentTab: (shortName: string) => `${shortName} 최근 사용`,
    imageUnreadable: "스티커 이미지를 읽을 수 없었어요.",
    categoryRenamed: (name: string) => `카테고리 이름을 “${name}”(으)로 바꿨어요.`,
    categoryDeleted: "카테고리를 지웠어요. 붙어 있던 태그만 떨어졌어요.",
    categoryAdded: (name: string) => `카테고리 “${name}”을(를) 추가했어요.`,
    emptyNone:
      "아직 스티커가 없어요. 아래 버튼에서 이미지를 붙이거나, 한꺼번에 추가할 수 있어요.",
    emptyRecent: "이 탭의 스티커는 아직 없어요. 보내면 최근 사용한 순서로 여기에 나열돼요.",
    emptyOther: "태그가 붙지 않은 스티커는 없어요.",
    emptyCategory: (label: string) =>
      `“${label}” 스티커는 아직 없어요. 미리보기의 태그 편집에서 붙일 수 있어요.`,
    sending: "스티커를 전송 중",
    sendThis: "이 스티커 보내기",
    categoriesLabel: "스티커 카테고리",
    categoryTab: (label: string) =>
      `카테고리 “${label}” (길게 누르기・오른쪽 클릭으로 이름 변경・삭제)`,
    editCategories: "카테고리 편집하기",
    closeList: "스티커 목록 닫기",
    back: "하나 돌아가기",
    chooseImage: "스티커로 만들 이미지 고르기",
    chooseBulkImages: "한꺼번에 추가할 이미지 고르기 (여러 개 선택할 수 있어요)",
    loading: "스티커를 모으고 있어요…",
    loadFailed:
      "스티커 목록을 열 수 없었어요. 아래 “업로드해서 전송”에서는 붙일 수 있어요.",
    previous: "이전 스티커",
    next: "다음 스티커",
    previewLabel: "스티커 미리보기 (가로로 스와이프해 앞뒤로)",
    previewAlt: (name: string) => `${name}님이 추가한 스티커 미리보기`,
    previewNth: (index: number) => `${index}번째 스티커 미리보기`,
    viewCategory: (name: string) =>
      `카테고리 “${name}”의 스티커 보기 (길게 누르기・오른쪽 클릭으로 이름 변경・삭제)`,
    viewOther: "기타 (태그 없음) 스티커 보기",
    backToList: "목록으로 돌아가기",
    editTags: "태그 편집",
    listLabel: (label: string) => `${label} 스티커 목록 (가로로 스와이프해 페이지 이동)`,
    previewBy: (name: string, categories: string) =>
      `${name}님이 추가한 스티커 미리보기${categories ? ` (${categories})` : ""}`,
    previousPage: "이전 페이지",
    nextPage: "다음 페이지",
    pageOf: (page: number, pageCount: number) => `${page} / ${pageCount}페이지`,
    goToPage: (page: number) => `${page}페이지로`,
    uploadAndSend: "업로드해서 전송",
    uploading: "업로드 중…",
    uploadAndSendLabel: "업로드해서 전송 (기기의 이미지를 스티커로 붙이기)",
    bulkAdd: "한꺼번에 추가",
    bulkAddLabel: "한꺼번에 추가 (여러 개 골라 게시하지 않고 목록에만 추가해 자동 분류)",
    bulkAdding: (done: number, total: number) => `추가 중… ${done}/${total}장`,
    categoryActions: (name: string) => `카테고리 “${name}”의 조작`,
    categoryName: "카테고리 이름",
    deleteCategoryConfirm: (name: string) => `“${name}”을(를) 지울까요?`,
    deleteCategoryHint: "스티커는 남고, 태그만 떨어져요.",
    deleteCategoryConfirmInline: (name: string) =>
      `“${name}”을(를) 지울까요? 스티커는 남고, 태그만 떨어져요.`,
    writeCategoryName: "카테고리 이름을 쓴 뒤에 추가해 주세요.",
    fixedTabsHint:
      "최근 사용・기타・전부는 자동 탭이에요. 여기에서는 분류 태그만 편집할 수 있어요.",
    count: (count: number) => `${count}장`,
    renameCategory: (name: string) => `카테고리 “${name}”의 이름 바꾸기`,
    deleteCategory: (name: string) => `카테고리 “${name}” 지우기`,
    noCategories: "카테고리가 아직 없어요. 아래에서 추가할 수 있어요.",
    newCategoryName: "새 카테고리 이름",
    add: "추가",
    tagsSaved: (names: string) => `태그를 저장했어요 (${names}).`,
    tagsRemoved: "태그를 뗐어요. “기타”에 들어가요.",
    removedFromList: "스티커를 목록에서 지웠어요. 붙인 것은 그대로 남아요.",
    autoTagged: (names: string) => `자동으로 태그를 붙였어요 (${names}).`,
    autoTagNoMatch: "맞는 카테고리를 찾지 못했어요. 손으로 골라 주세요.",
    editTagsAlt: "태그를 편집할 스티커",
    chooseTags: "태그 고르기 (여러 개 OK)",
    chooseTagsHint: "아무것도 고르지 않으면 “기타”에 들어가요.",
    autoTag: "자동으로 태그 붙이기",
    autoTagging: "이미지를 보고 있어요…",
    tagToggle: (name: string, active: boolean) =>
      `태그 “${name}”을(를) ${active ? "떼기" : "붙이기"}`,
    noCategoriesHint: "카테고리가 아직 없어요. 오른쪽 위 연필 버튼에서 추가할 수 있어요.",
    removeConfirm: "목록에서 지울까요? 붙인 것은 남아요.",
    removeFromList: "목록에서 지우기",
    backAction: "돌아가기",
    saveTags: "태그 저장",
  },

  // Sentences for server message codes (see message-codes.ts). The
  // server sends only the code and its parameters; the wording is
  // built here. `satisfies` keeps this complete: adding a code on
  // the server without a sentence here is a type error.
  serverMessages: {
    "error.member_required": () => "멤버로 열면 사용할 수 있어요.",
    "error.profile_prepare_failed": () => "프로필을 준비하지 못했어요. 다시 시도해 주세요.",
    "error.read_only_cannot_post": () => "보기만 하는 권한으로는 보드에 쓸 수 없어요.",
    "error.profile_manager_only": () => "내 프로필은 본인이나 파트너만 바꿀 수 있어요.",
    "error.avatar_request_create_failed": () => "아이콘 요청을 만들지 못했어요. 다시 시도해 주세요.",
    "error.sticker_post_failed": () => "스티커를 붙이지 못했어요. 다시 시도해 주세요.",
    "error.image_unreadable_other": () => "이미지를 읽을 수 없었어요. 다른 이미지로 시도해 주세요.",
    "error.sticker_image_invalid": () => "그 이미지는 스티커로 만들 수 없었어요. PNG・JPEG・WebP・GIF로 시도해 주세요.",
    "error.sticker_save_failed": () => "스티커를 저장하지 못했어요. 다시 시도해 주세요.",
    "error.avatar_image_invalid": () => "그 이미지는 아이콘으로 만들 수 없었어요. PNG・JPEG・WebP・GIF로 시도해 주세요.",
    "error.profile_not_found": () => "프로필을 찾을 수 없어요.",
    "error.avatar_request_others_only": () => "다른 사람의 아이콘은 그 사람이나 파트너만 요청할 수 있어요.",
    "error.member_not_on_board": () => "그 멤버는 아직 보드에 없어요.",
    "error.message_post_failed": () => "메모를 붙이지 못했어요. 다시 시도해 주세요.",
    "error.message_not_found": () => "그 메모는 이제 없어요.",
    "error.sticker_not_editable": () => "스티커는 다시 쓸 수 없어요.",
    "error.own_message_only_edit": () => "내 메모만 다시 쓸 수 있어요.",
    "error.own_message_only_delete": () => "내 메모만 뗄 수 있어요.",
    "error.sticker_not_in_list": () => "그 스티커는 이제 목록에 없어요.",
    "error.category_create_failed": () => "카테고리를 추가하지 못했어요. 다시 시도해 주세요.",
    "error.category_not_found": () => "그 카테고리는 이제 없어요.",
    "error.sticker_not_found": () => "그 스티커는 이제 없어요.",
    "error.category_not_found_reopen": () => "그 카테고리는 이제 없어요. 목록을 다시 열어 주세요.",
    "error.image_unreadable_retry": () => "이미지를 읽을 수 없었어요. 다시 시도해 주세요.",
    "error.profile_prepare_self_only": () => "내 프로필은 본인이나 파트너만 준비할 수 있어요.",
    "error.profile_no_changes": () => "바꿀 항목이 없어요.",
    "error.profile_person_fields_self_only": () => "본인의 이름과 파트너가 말해도 되는지는 본인이 설정해요.",
    "error.same_name_not_allowed": () => "본인과 파트너가 같은 이름은 쓸 수 없어요.",
    "error.name_taken": () => "그 이름은 이미 사용 중이에요. 다른 이름으로 해 주세요.",
    "error.profile_save_failed": () => "프로필을 저장하지 못했어요.",
    "error.human_avatar_self_only": () => "본인의 아이콘은 본인이 설정해요.",
    "error.avatar_save_failed": () => "아이콘을 저장하지 못했어요.",
    "error.other_pair_upload_requires_request": () => "다른 조의 아이콘은 요청 중인 requestId와 함께일 때만 대신 업로드할 수 있어요.",
    "error.avatar_request_no_longer_valid_hint": () => "그 요청은 이제 유효하지 않아요. listMyAvatarRequests로 최신 요청을 확인해 주세요.",
    "error.other_pair_proxy_upload_forbidden": () => "다른 조의 요청분을 대신 업로드할 수 있는 것은 보드 소유자나 그 요청을 한 사람뿐이에요.",
    "error.avatar_change_failed": () => "아이콘을 바꾸지 못했어요.",
    "error.avatar_request_no_longer_valid": () => "그 요청은 이제 유효하지 않아요.",
    "error.human_avatar_request_cancel_self_only": () => "본인의 아이콘 요청은 본인이 취소해요.",
    "error.other_avatar_request_cancel_forbidden": () => "다른 사람의 아이콘 요청은 취소할 수 없어요.",
    "error.avatar_request_cancel_failed": () => "요청을 취소하지 못했어요.",
    "error.avatar_reset_failed": () => "아이콘을 되돌리지 못했어요.",
    "error.partner_activity_self_only": () => "입력 중 표시는 파트너 본인만 바꿀 수 있어요.",
    "error.update_owner_only": () => "보드 소유자만 업데이트를 요청할 수 있습니다.",
    "error.update_dispatch_failed": () => "업데이트 요청을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.",
    "validation.category_name_required": () => "카테고리 이름을 써 주세요.",
    "validation.message_required": () => "메시지를 써 주세요.",
    "validation.name_required": () => "이름을 써 주세요.",
    "validation.partner_name_required": () => "파트너의 이름을 써 주세요.",
    "error.partner_speech_off": (params) => `파트너 발언이 꺼져 있어요. ${params.name}님이 설정에서 켜면 말할 수 있어요.`,
    "error.human_avatar_request_by_person": (params) => `본인의 아이콘 만들기는 ${params.name}님이 요청하면 파트너가 맡을 수 있어요.`,
    "error.partner_speech_off_cannot_request": (params) => `파트너 발언이 꺼져 있어 ${params.partnerName}에게 요청할 수 없어요. ${params.displayName}님이 설정에서 켜면 요청할 수 있어요.`,
    "error.category_reserved_name": (params) => `“${params.name}”은(는) 자동 탭이라 카테고리에는 쓸 수 없어요.`,
    "error.category_already_exists": (params) => `“${params.name}”은(는) 이미 있어요.`,
    "error.human_avatar_self_only_with_request": (params) => `본인의 아이콘은 본인이 설정해요. ${params.name}님의 요청(requestId 포함)이 있을 때만 파트너가 업로드할 수 있어요.`,
    "validation.category_name_too_long": (params) => `카테고리 이름은 ${params.limit}자까지예요.`,
    "validation.name_too_long": (params) => `이름은 ${params.limit}자까지예요.`,
    "validation.note_too_long": (params) => `한마디는 ${params.limit}자까지예요.`,
    "label.via_partner": (params) => `${params.name} 경유`,
    "label.raw": (params) => `${params.text}`,
  } satisfies Record<MessageCode, (params: MessageParams) => string>,
};
