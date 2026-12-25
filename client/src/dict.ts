// Every user-visible string on the client, in one place.
//
// To reword the board — or translate it — edit this file only. Dynamic
// sentences are functions so word order can change with the language.
// Server-side wording (notifications, icon-request instructions, error
// messages returned by actions) lives in server/src/actions.ts: the
// server bundle and tsconfig cannot import from client/src, so those
// strings cannot be shared from here without restructuring the project.

export const dict = {
  common: {
    cancel: "やめる",
    close: "閉じる",
    delete: "消す",
    deleteAction: "削除",
    save: "保存",
    saveAction: "保存する",
    saving: "保存中…",
    processing: "処理中…",
    requesting: "依頼中…",
    rename: "名前変更",
    listSeparator: "、",
    genericError: "うまくいきませんでした。もう一度試してください。",
    imageUnreadable: "その画像は読み取れませんでした。別の画像で試してください。",
    imagePrepareFailed: "画像を準備できませんでした。もう一度試してください。",
  },

  // The eight expressions, keyed by the value stored on each message.
  expressions: {
    normal: "ふつう",
    smile: "にっこり",
    excited: "わくわく",
    surprised: "びっくり",
    sleepy: "ねむい",
    troubled: "こまった",
    love: "だいすき",
    tired: "おつかれ",
  },
  expressionPicker: {
    groupLabel: "表情を選ぶ",
    choose: (label: string) => `表情を「${label}」にする`,
    chooseCurrent: (label: string) => `表情を選ぶ（いまは「${label}」）`,
    chooseFor: (name: string) => `${name}の表情を選ぶ`,
    avatarAlt: (name: string, label: string) => `${name}（${label}）`,
  },

  // Icon-request progress: one status word only.
  iconStatus: {
    initial: "初期状態",
    requested: "依頼中",
    generating: (done: number, total: number) => `生成中: ${done}/${total}`,
    replacing: "差替中",
    replaced: "差替済",
  },

  date: {
    locale: "ja-JP",
    today: "今日",
    yesterday: "昨日",
    monthDay: (month: number, day: number, weekday: string) =>
      `${month}月${day}日（${weekday}）`,
    yearMonthDay: (year: number, base: string) => `${year}年${base}`,
  },

  board: {
    title: "伝言ボード",
    settings: "設定",
    settingsMenu: "設定メニュー",
    profileEdit: "プロフィール編集",
    memberList: "メンバーリスト",
    hideSeen: "見た・完了を隠す",
    hideSeenNowHiding: "見た・完了を隠す（現在：隠しています）",
    hideSeenNowShowing: "見た・完了を隠す（現在：表示しています）",
    pinned: "ピン留め",
    pinnedCount: (count: number) => ` ${count}件`,
    pinnedNow: "ピン留め中",
    authorPrefix: (name: string) => `${name}：`,
    actorLabel: (name: string) => `（${name}）`,
    sticker: "ステッカー",
    stickerAlt: (name: string) => `${name}のステッカー`,
    messagesLabel: "メッセージ",
    loadingMessages: "メッセージを集めています…",
    openFailed: "ボードを開けませんでした。少し待って、もう一度試してください。",
    reopen: "もう一度開く",
    emptyTitle: "まだメッセージがありません",
    membersOnlyTitle: "このボードのメンバーだけが見られます",
    noVisibleTitle: "表示するメッセージはありません",
    emptyHint:
      "下の入力欄から最初のひとことを送ってみましょう。みんなの相方も、ここに書き込めます。",
    membersOnlyHint:
      "共有されたメンバーか、その相方のMuseから開くと、メッセージが見られます。",
    hiddenHint: "右上の目のボタンを押すと、隠したメッセージも表示されます。",
    partnerSpeechOff: (name: string) =>
      `相方の発言はオフになっています。${name}が設定でオンにすると喋れます。`,
    composerLabel: "メッセージ",
    composerPlaceholder: "メッセージを入力",
    composerHint: "アイコンをタップすると表情変更。Shift + Enter で送信。",
    chooseSticker: "ステッカーを選ぶ",
    sendMessage: "メッセージを送る",
    cannotWrite:
      "ここには書き込めません。このボードのメンバーとして開くと、メッセージを送れます。",
    writeFirst: "メッセージを書いてから送ってください。",
    importantNotified:
      "重要なメッセージとして、発言者以外の皆に内容と一緒に通知しました。",
    stickerPostedWithCategories: (categories: string) =>
      `ステッカーを貼りました。カテゴリ: ${categories}`,
    stickerPostedOther:
      "ステッカーを貼りました。カテゴリは「その他」に入っています。",
    stickerUploading: "ステッカーをアップロード中…",
    bulkTooMany: (total: number) =>
      `一度に50枚までです。最初の50枚を追加中… 0/${total}枚`,
    bulkProgress: (done: number, total: number) =>
      `ステッカーを追加中… ${done}/${total}枚`,
    bulkAdded: (count: number) => `${count}枚を追加しました`,
    bulkReused: (count: number) => `${count}枚は既存でした`,
    bulkFailed: (count: number) => `${count}枚は追加できませんでした`,
    bulkSummary: (parts: string[]) => `${parts.join("。")}。自動で分類済みです。`,
    bulkNoneAdded: "追加できませんでした。別の画像で試してください。",
    joined: (name: string, partnerName: string) =>
      `${name}と相方の${partnerName}で参加しました。名前やアイコンは設定から変えられます。`,
    preparingProfile: "はじめまして。名前とアイコンを準備しています…",

    seen: "見たよ",
    done: "完了",
    doneMark: "完了済み",
    seenBy: (names: string) => `${names}が見たよ`,
    undoDone: (label: string) => `「${label}」の完了を取り消す`,
    markDone: (label: string) => `「${label}」を完了にする`,
    markSeen: (label: string) => `「${label}」を見たよ`,
    heart: "ハート",
    heartFor: (label: string) => `「${label}」にハート`,
    messageMenu: "ピン留め・編集・削除のメニュー",
    messageActions: "メッセージの操作",
    pin: "ピン留めする",
    unpin: "ピン留めを外す",
    pinnedNotice: "上にピン留めしました。",
    unpinnedNotice: "ピン留めを外しました。",
    rewrite: "書き直す",
    rewriteLabel: "メッセージを書き直す",
    rewrittenNotice: "メッセージを書き直しました。",
    deleteConfirm: "本当に消しますか？",
    deletedNotice: "メッセージを消しました。",
  },

  profile: {
    nameOf: (title: string) => `${title}の名前`,
    openIconSettings: (name: string) => `${name}のアイコン設定を開く`,
    iconSettings: (name: string) => `${name}のアイコン設定`,
    iconOf: (name: string) => `${name}のアイコン`,
    uploadHint:
      "表情をタップして1つずつアップロードできます。画像は中央で正方形に切り取られます。",
    closeIconSettings: "アイコン設定を閉じる",
    chooseExpressionImage: (name: string) => `${name}の表情画像を選ぶ`,
    chooseCommonImage: (name: string) => `${name}の全表情共通のアイコン画像を選ぶ`,
    uploadExpression: (name: string, label: string) =>
      `${name}の「${label}」の画像をアップロード`,
    removeExpression: (name: string, label: string) =>
      `${name}の「${label}」の個別画像を消して元に戻す`,
    sameImageForAll: "全表情に同じ画像",
    resetIcon: "元のアイコンに戻す",
    cancelRequest: "依頼を取り消す",
    requestDelegate: (partnerName: string) =>
      `${partnerName}に生成からアップロードまで依頼`,
    correctionNoteLabel: (partnerName: string) => `${partnerName}への修正指示（任意）`,
    correctionNotePlaceholder: "修正指示（任意）例：耳の内側だけ赤く",
    requestRemake: (partnerName: string) => `${partnerName}に作り直しを依頼`,
    requestInitial: (partnerName: string) => `${partnerName}に初期アイコンを依頼`,
    proxyUploadLabel: (name: string) => `${name}の依頼分アイコンを代わりにアップロード`,
    proxyUploadTitle: (name: string) => `${name}の依頼分を代わりに入れる`,
    proxyUploadHint:
      "表情をタップして1つずつアップロードできます。8枚そろうと一斉に切り替わります。",
    closeProxyUpload: "依頼分アップロードを閉じる",
    chooseProxyImage: (name: string) => `${name}の依頼分の表情画像を選ぶ`,
    uploadProxyExpression: (name: string, label: string) =>
      `${name}の依頼分の「${label}」の画像をアップロード`,
    requestNotFound: "依頼が見つかりません。",
    profileSaved: "プロフィールを保存しました。",
    iconChanged: "アイコンを変更しました。",
    expressionIconChanged: "その表情のアイコンを変更しました。",
    proxyAccepted: "依頼分を受け付けました。",
    expressionReset: "その表情を元のアイコンに戻しました。",
    requestSent: (partnerName: string) =>
      `${partnerName}にアイコン作成を依頼しました。生成からアップロードまでお任せです。`,
    requestSaved: (partnerName: string) =>
      `依頼を保存しました。${partnerName}に直接伝えてもらえると確実です。`,
    requestCancelled: "アイコンの依頼を取り消しました。",
    iconReset: "元のアイコンに戻しました。",
    profileEditClose: "プロフィール編集を閉じる",
    memberListClose: "メンバーリストを閉じる",
    noIconYet: (partnerName: string) =>
      `アイコンがまだありません。${partnerName}への依頼か、表情ごとのアップロードで設定できます。`,
    selfTitle: "自分",
    personTitle: "本人",
    partnerTitle: "相方",
    partnerSelfTitle: "自分（相方）",
    ownIconHint:
      "自分のアイコンは、アイコンをタップして開く画面から、生成した画像を表情ごとにアップロードして設定できます。依頼が来ているときは、listMyAvatarRequests の requestId 付きで8枚そろえると一斉に反映されます。",
    partnerCanSpeak: (partnerName: string) => `${partnerName}が伝言ボードで喋っていい`,
    partnerSpeechOffHint:
      "オフにすると、相方は投稿・リアクション・ステッカー送信ができなくなります。",
    managedBy: (name: string) =>
      `本人の名前とアイコン、相方が喋っていいかどうかは、${name}が設定します。`,
    memberStatus: (name: string, status: string, partnerName: string, partnerStatus: string) =>
      `${name}：${status}　${partnerName}：${partnerStatus}`,
    ownPair: "（自分たち）",
    speechOff: "（発言オフ）",
    requestPartnerRemake: (partnerName: string) =>
      `${partnerName}に自分のアイコンの作り直しを依頼`,
    requestPartnerIconRemake: (partnerName: string) =>
      `${partnerName}にアイコンの作り直しを依頼`,
  },

  sticker: {
    other: "その他",
    all: "全部",
    imageUnreadable: "ステッカー画像を読み取れませんでした。",
    categoryRenamed: (name: string) => `カテゴリ名を「${name}」に変えました。`,
    categoryDeleted: "カテゴリを消しました。付いていたタグだけ外れています。",
    categoryAdded: (name: string) => `カテゴリ「${name}」を追加しました。`,
    emptyNone:
      "まだステッカーがありません。下のボタンから画像を貼るか、まとめて追加できます。",
    emptyRecent: "このタブのステッカーはまだありません。送ると、最近使った順にここへ並びます。",
    emptyOther: "タグの付いていないステッカーはありません。",
    emptyCategory: (label: string) =>
      `「${label}」のステッカーはまだありません。プレビューのタグ編集から付けられます。`,
    sending: "ステッカーを送信中",
    sendThis: "このステッカーを送る",
    categoriesLabel: "ステッカーのカテゴリ",
    categoryTab: (label: string) =>
      `カテゴリ「${label}」（長押し・右クリックで名前変更・削除）`,
    editCategories: "カテゴリを編集する",
    closeList: "ステッカー一覧を閉じる",
    back: "ひとつ戻る",
    chooseImage: "ステッカーにする画像を選ぶ",
    chooseBulkImages: "まとめて追加する画像を選ぶ（複数選択できます）",
    loading: "ステッカーを集めています…",
    loadFailed:
      "ステッカー一覧を開けませんでした。下の「アップロードして送信」からは貼れます。",
    previous: "前のステッカー",
    next: "次のステッカー",
    previewLabel: "ステッカープレビュー（横スワイプで前後へ）",
    previewAlt: (name: string) => `${name}が追加したステッカーのプレビュー`,
    previewNth: (index: number) => `${index}番目のステッカーをプレビュー`,
    viewCategory: (name: string) =>
      `カテゴリ「${name}」のステッカーを見る（長押し・右クリックで名前変更・削除）`,
    viewOther: "その他（タグなし）のステッカーを見る",
    backToList: "一覧に戻る",
    editTags: "タグ編集",
    listLabel: (label: string) => `${label}のステッカー一覧（横スワイプでページ移動）`,
    previewBy: (name: string, categories: string) =>
      `${name}が追加したステッカーをプレビュー${categories ? `（${categories}）` : ""}`,
    previousPage: "前のページ",
    nextPage: "次のページ",
    pageOf: (page: number, pageCount: number) => `${page} / ${pageCount}ページ`,
    goToPage: (page: number) => `${page}ページ目へ`,
    uploadAndSend: "アップロードして送信",
    uploading: "アップロード中…",
    uploadAndSendLabel: "アップロードして送信（端末の画像をステッカーとして貼る）",
    bulkAdd: "まとめて追加",
    bulkAddLabel: "まとめて追加（複数選んで、投稿せず一覧にだけ追加して自動分類）",
    bulkAdding: (done: number, total: number) => `追加中… ${done}/${total}枚`,
    categoryActions: (name: string) => `カテゴリ「${name}」の操作`,
    categoryName: "カテゴリ名",
    deleteCategoryConfirm: (name: string) => `「${name}」を消しますか？`,
    deleteCategoryHint: "ステッカーは残り、タグだけ外れます。",
    deleteCategoryConfirmInline: (name: string) =>
      `「${name}」を消しますか？ステッカーは残り、タグだけ外れます。`,
    writeCategoryName: "カテゴリ名を書いてから追加してください。",
    fixedTabsHint:
      "最近使用・その他・全部は自動のタブです。ここでは分類タグだけ編集できます。",
    count: (count: number) => `${count}枚`,
    renameCategory: (name: string) => `カテゴリ「${name}」の名前を変える`,
    deleteCategory: (name: string) => `カテゴリ「${name}」を消す`,
    noCategories: "カテゴリがまだありません。下から追加できます。",
    newCategoryName: "新しいカテゴリ名",
    add: "追加",
    tagsSaved: (names: string) => `タグを保存しました（${names}）。`,
    tagsRemoved: "タグを外しました。「その他」に入ります。",
    removedFromList: "ステッカーを一覧から消しました。貼った分はそのまま残ります。",
    autoTagged: (names: string) => `自動でタグ付けしました（${names}）。`,
    autoTagNoMatch: "合うカテゴリが見つかりませんでした。手で選んでください。",
    editTagsAlt: "タグを編集するステッカー",
    chooseTags: "タグを選ぶ（複数OK）",
    chooseTagsHint: "どれも選ばないと「その他」に入ります。",
    autoTag: "自動でタグ付け",
    autoTagging: "画像を見ています…",
    tagToggle: (name: string, active: boolean) =>
      `タグ「${name}」を${active ? "外す" : "付ける"}`,
    noCategoriesHint: "カテゴリがまだありません。右上の鉛筆ボタンから追加できます。",
    removeConfirm: "一覧から消しますか？貼った分は残ります。",
    removeFromList: "一覧から消す",
    backAction: "戻る",
    saveTags: "タグを保存",
  },
} as const;
