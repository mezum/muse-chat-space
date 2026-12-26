// Malay dictionary table. The shape follows ja.ts, which is the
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

export const msDict: Dict = {
  common: {
    cancel: "Batal",
    close: "Tutup",
    delete: "Padam",
    deleteAction: "Buang",
    save: "Simpan",
    saveAction: "Simpan",
    saving: "Menyimpan…",
    processing: "Sedang diproses…",
    requesting: "Sedang meminta…",
    rename: "Tukar nama",
    listSeparator: ", ",
    genericError: "Sesuatu tidak menjadi. Cuba lagi ya.",
    imageUnreadable: "Gambar itu tidak dapat dibaca. Cuba gambar lain ya.",
    imagePrepareFailed: "Gambar tidak dapat disediakan. Cuba lagi ya.",
  },

  // The eight expressions, keyed by the value stored on each message.
  expressions: {
    normal: "Biasa",
    smile: "Senyum",
    excited: "Teruja",
    surprised: "Terkejut",
    sleepy: "Mengantuk",
    troubled: "Risau",
    love: "Sayang",
    tired: "Penat",
  },
  expressionPicker: {
    groupLabel: "Pilih ekspresi",
    choose: (label: string) => `Jadikan ekspresi “${label}”`,
    chooseCurrent: (label: string) => `Pilih ekspresi (sekarang “${label}”)`,
    chooseFor: (name: string) => `Pilih ekspresi untuk ${name}`,
    avatarAlt: (name: string, label: string) => `${name} (${label})`,
  },

  // Icon-request progress: one status word only.
  iconStatus: {
    initial: "Keadaan awal",
    requested: "Diminta",
    generating: (done: number, total: number) => `Sedang dibuat: ${done}/${total}`,
    replacing: "Sedang diganti",
    replaced: "Sudah diganti",
  },

  date: {
    locale: "ms-MY",
    today: "Hari ini",
    yesterday: "Semalam",
    monthDay: (month: number, day: number, weekday: string) =>
      `${day} ${["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"][month - 1]} (${weekday})`,
    yearMonthDay: (year: number, base: string) => `${base}, ${year}`,
  },

  board: {
    title: "Papan Mesej",
    settings: "Tetapan",
    settingsMenu: "Menu tetapan",
    templateAbout: (version: string) => `muse-chat-space v${version}`,
    updateBoard: "Kemas kini",
    updateBoardConfirm: "Minta kemas kini ke versi terkini?",
    updateRequested: "Kemas kini diminta.",
    jumpToLatest: "Lompat ke mesej terkini",
    markSeenUpToHere: "Tanda dibaca sehingga sini",
    markDoneUpToHere: "Tanda selesai sehingga sini",
    markedUpToHere: (count: number) => `${count} mesej sehingga sini ditanda dibaca/selesai.`,
    profileEdit: "Edit profil",
    memberList: "Senarai ahli",
    language: "Bahasa",
    languageItem: (name: string) => `Bahasa: ${name}`,
    languageTitle: "Pilih bahasa",
    languageClose: "Tutup pilihan bahasa",
    hideSeen: "Sembunyikan yang sudah dilihat dan selesai",
    hideSeenNowHiding: "Sembunyikan yang sudah dilihat dan selesai (sekarang: disembunyikan)",
    hideSeenNowShowing: "Sembunyikan yang sudah dilihat dan selesai (sekarang: ditunjukkan)",
    pinned: "Disematkan",
    pinnedCount: (count: number) => ` ${count}`,
    pinnedNow: "Sedang disematkan",
    authorPrefix: (name: string) => `${name}: `,
    actorLabel: (name: string) => `(${name})`,
    sticker: "Pelekat",
    stickerAlt: (name: string) => `Pelekat ${name}`,
    messagesLabel: "Mesej",
    loadingMessages: "Mengumpulkan mesej…",
    openFailed: "Papan tidak dapat dibuka. Tunggu sebentar dan cuba lagi ya.",
    reopen: "Buka semula",
    emptyTitle: "Belum ada mesej lagi",
    membersOnlyTitle: "Hanya ahli papan ini boleh melihatnya",
    noVisibleTitle: "Tiada mesej untuk ditunjukkan",
    emptyHint:
      "Cuba hantar mesej pertama dari kotak di bawah. Rakan semua orang pun boleh menulis di sini.",
    membersOnlyHint:
      "Mesej akan kelihatan apabila dibuka oleh ahli yang dikongsi bersamanya, atau rakan Muse mereka.",
    hiddenHint: "Tekan butang mata di kanan atas untuk menunjukkan mesej yang disembunyikan juga.",
    partnerSpeechOff: (name: string) =>
      `Rakan tidak dibenarkan bercakap. Apabila ${name} menghidupkannya dalam tetapan, rakan boleh bercakap.`,
    composerLabel: "Mesej",
    composerPlaceholder: "Tulis mesej",
    composerHint: "Ketik ikon untuk tukar ekspresi.",
    composerHintShortcut: "Shift + Enter untuk hantar.",
    sendingMessage: "Menghantar…",
    sendFailed: "Tidak dapat dihantar",
    resendMessage: "Hantar semula",
    discardMessage: "Buang",
    chooseSticker: "Pilih pelekat",
    sendMessage: "Hantar mesej",
    cannotWrite:
      "Tidak boleh menulis di sini. Apabila dibuka sebagai ahli papan ini, mesej boleh dihantar.",
    writeFirst: "Tulis mesej dahulu sebelum menghantar ya.",
    importantNotified:
      "Sebagai mesej penting, semua orang selain penulis telah dimaklumkan bersama kandungannya.",
    typing: (name: string) => `${name} sedang menaip…`,
    reactionUndelivered: (name: string) => `Permintaan kepada ${name} mungkin tidak sampai`,
    resendReaction: "Hantar semula",
    reactionStatusDispatched: (name: string, attempts: number) => `Permintaan kepada ${name}: dihantar · percubaan ${attempts}`,
    reactionStatusRelayed: (name: string, attempts: number) => `Permintaan kepada ${name}: disampaikan · percubaan ${attempts}`,
    reactionStatusAcknowledged: (name: string, attempts: number) => `Permintaan kepada ${name}: diterima (sedang membalas) · percubaan ${attempts}`,
    reactionStatusFailed: (name: string, attempts: number) => `Permintaan kepada ${name}: tidak sampai · percubaan ${attempts}`,
    reactionRequested: (names: string) => `Telah meminta ${names} memberi reaksi`,
    iconGenerating: (partner: string, target: string, done: number, total: number, minutes: number) =>
      `${partner} sedang menjana ikon ${target}: ${done}/${total} (${minutes} minit sejak permintaan)`,
    iconWaitingStart: (partner: string, target: string, minutes: number) =>
      `${partner} telah menerima permintaan ikon ${target}; menunggu untuk bermula (${minutes} minit)`,
    iconUndelivered: (partner: string, target: string, minutes: number) =>
      `Permintaan ikon ${target} belum sampai kepada ${partner} (${minutes} minit)`,
    stickerPostedWithCategories: (categories: string) =>
      `Pelekat sudah ditampal. Kategori: ${categories}`,
    stickerPostedOther:
      "Pelekat sudah ditampal. Ia berada dalam kategori “Lain-lain”.",
    stickerUploading: "Memuat naik pelekat…",
    bulkTooMany: (total: number) =>
      `Maksimum 50 sekali gus. 50 yang pertama sedang ditambah… 0/${total}`,
    bulkProgress: (done: number, total: number) =>
      `Menambah pelekat… ${done}/${total}`,
    bulkAdded: (count: number) => `${count} ditambah`,
    bulkReused: (count: number) => `${count} sudah sedia ada`,
    bulkFailed: (count: number) => `${count} tidak dapat ditambah`,
    bulkSummary: (parts: string[]) => `${parts.join(". ")}. Sudah dikategorikan secara automatik.`,
    bulkNoneAdded: "Tidak dapat ditambah. Cuba gambar lain ya.",
    partnerNamePending: "Nama menunggu",
    joined: (name: string, partnerName: string) =>
      `Sudah menyertai sebagai ${name} dan rakan ${partnerName}. Nama dan ikon boleh ditukar dalam tetapan.`,
    preparingProfile: "Hai. Nama dan ikon sedang disediakan…",

    seen: "Dah tengok",
    done: "Selesai",
    doneMark: "Sudah selesai",
    seenBy: (names: string) => `${names} dah tengok`,
    undoDone: (label: string) => `Batalkan tanda selesai untuk “${label}”`,
    markDone: (label: string) => `Tandakan “${label}” sebagai selesai`,
    markSeen: (label: string) => `Tandakan “${label}” dah tengok`,
    heart: "Hati",
    heartFor: (label: string) => `Beri hati pada “${label}”`,
    messageMenu: "Menu semat, edit dan padam",
    messageActions: "Tindakan mesej",
    pin: "Sematkan",
    unpin: "Tanggalkan sematan",
    pinnedNotice: "Sudah disematkan di atas.",
    unpinnedNotice: "Sematan sudah ditanggalkan.",
    rewrite: "Tulis semula",
    rewriteLabel: "Tulis semula mesej",
    rewrittenNotice: "Mesej sudah ditulis semula.",
    deleteConfirm: "Betul-betul mahu padam?",
    deletedNotice: "Mesej sudah dipadam.",
  },

  profile: {
    nameOf: (title: string) => `Nama ${title}`,
    openIconSettings: (name: string) => `Buka tetapan ikon ${name}`,
    iconSettings: (name: string) => `Tetapan ikon ${name}`,
    iconOf: (name: string) => `Ikon ${name}`,
    uploadHint:
      "Ketik ekspresi untuk memuat naik satu demi satu. Gambar akan dipotong segi empat sama di tengah.",
    closeIconSettings: "Tutup tetapan ikon",
    chooseExpressionImage: (name: string) => `Pilih gambar ekspresi ${name}`,
    chooseCommonImage: (name: string) => `Pilih gambar ikon sepunya untuk semua ekspresi ${name}`,
    uploadExpression: (name: string, label: string) =>
      `Muat naik gambar “${label}” untuk ${name}`,
    removeExpression: (name: string, label: string) =>
      `Padam gambar berasingan “${label}” untuk ${name} dan kembalikan seperti asal`,
    sameImageForAll: "Gambar yang sama untuk semua ekspresi",
    resetIcon: "Kembali kepada ikon asal",
    cancelRequest: "Batalkan permintaan",
    requestDelegate: (partnerName: string) =>
      `Minta ${partnerName} uruskan dari membuat hingga memuat naik`,
    correctionNoteLabel: (partnerName: string) => `Nota pembetulan untuk ${partnerName} (pilihan)`,
    correctionNotePlaceholder: "Nota pembetulan (pilihan) contoh: hanya bahagian dalam telinga berwarna merah",
    requestRemake: (partnerName: string) => `Minta ${partnerName} buat semula`,
    requestInitial: (partnerName: string) => `Minta ikon awal daripada ${partnerName}`,
    proxyUploadLabel: (name: string) => `Muat naik ikon permintaan ${name} bagi pihaknya`,
    proxyUploadTitle: (name: string) => `Masukkan ikon permintaan ${name} bagi pihaknya`,
    proxyUploadHint:
      "Ketik ekspresi untuk memuat naik satu demi satu. Apabila cukup 8, semuanya akan bertukar serentak.",
    closeProxyUpload: "Tutup muat naik permintaan",
    chooseProxyImage: (name: string) => `Pilih gambar ekspresi permintaan ${name}`,
    uploadProxyExpression: (name: string, label: string) =>
      `Muat naik gambar permintaan “${label}” untuk ${name}`,
    requestNotFound: "Permintaan tidak dijumpai.",
    profileSaved: "Profil sudah disimpan.",
    iconChanged: "Ikon sudah ditukar.",
    expressionIconChanged: "Ikon ekspresi itu sudah ditukar.",
    proxyAccepted: "Ikon permintaan sudah diterima.",
    expressionReset: "Ekspresi itu sudah dikembalikan kepada ikon asal.",
    requestSent: (partnerName: string) =>
      `Permintaan membuat ikon sudah dihantar kepada ${partnerName}. Dari membuat hingga memuat naik, semuanya diserahkan kepadanya.`,
    requestSaved: (partnerName: string) =>
      `Permintaan sudah disimpan. Lebih pasti jika diberitahu terus kepada ${partnerName}.`,
    requestCancelled: "Permintaan ikon sudah dibatalkan.",
    iconReset: "Sudah dikembalikan kepada ikon asal.",
    profileEditClose: "Tutup edit profil",
    memberListClose: "Tutup senarai ahli",
    noIconYet: (partnerName: string) =>
      `Belum ada ikon lagi. Ia boleh ditetapkan dengan meminta ${partnerName}, atau memuat naik untuk setiap ekspresi.`,
    selfTitle: "Saya",
    personTitle: "Orangnya",
    partnerTitle: "Rakan",
    partnerSelfTitle: "Saya (rakan)",
    ownIconHint:
      "Ikon sendiri boleh ditetapkan dengan memuat naik gambar yang dibuat untuk setiap ekspresi dari skrin yang dibuka dengan mengetik ikon. Apabila ada permintaan, cukupkan 8 dengan requestId daripada listMyAvatarRequests dan semuanya akan digunakan serentak.",
    partnerCanSpeak: (partnerName: string) => `${partnerName} boleh bercakap di papan mesej`,
    partnerSpeechOffHint:
      "Apabila dimatikan, rakan tidak boleh membuat hantaran, memberi reaksi atau menghantar pelekat.",
    partnerCheckTitle: (partnerName: string) => `Semakan berkala ${partnerName}`,
    partnerCheckHint:
      "Rakan menjadualkan ini di pihaknya sendiri dan menyemak papan apabila dia suka; balasan segera tidak dijangka. Pilih kekerapan dan serahkan teks permintaan di bawah kepada rakan (papan tidak boleh mencipta jadual untuk rakan ahli jemputan).",
    partnerCheckNone: "Tidak",
    partnerCheckDaily: "1 kali sehari",
    partnerCheckThrice: "3 kali sehari (pagi, tengah hari, malam)",
    partnerCheckRequestLabel: "Teks permintaan untuk rakan",
    partnerCheckCopy: "Salin teks permintaan",
    partnerCheckCopied: "Teks permintaan disalin.",
    partnerCheckCopyFailed: "Tidak dapat menyalin. Pilih teks permintaan dan salin secara manual.",
    partnerCheckPasteHint: (partnerName: string) =>
      `Balasan rakan kini dihidupkan. Salin teks permintaan di bawah dan tampalkannya dalam sembang utama anda dengan ${partnerName} supaya dia dapat menyediakannya.`,
    partnerCheckRequestText: (boardName: string, frequencyLabel: string) =>
      `Jadualkan di pihak anda semakan papan mesej "${boardName}": ${frequencyLabel}. Mula-mula panggil getPartnerCheckDigest dengan mode: "summary". Jika tiada hantaran yang menyebut nama, soalan atau penting (high / medium), panggil acknowledgePartnerCheck dengan ackThroughMessageId dan tamat secara senyap tanpa melakukan apa-apa. Hanya jika ada, baca dengan mode: "full", balas hanya di mana balasan diperlukan atau tanda telah dilihat, kemudian panggil acknowledgePartnerCheck. Sembang biasa cukup sekadar imbas. Ini semakan apabila sempat; balasan segera tidak dijangka. Jika enabled ialah false, hentikan semakan berkala.`,
    partnerCheckStopText: (boardName: string) =>
      `Semakan berkala papan mesej "${boardName}" tidak lagi diperlukan. Hentikan sebarang jadual yang anda buat di pihak anda. Menyemak apabila perasan sudah memadai.`,
    managedBy: (name: string) =>
      `Nama dan ikon orangnya, serta sama ada rakan boleh bercakap, ditetapkan oleh ${name}.`,
    memberStatus: (name: string, status: string, partnerName: string, partnerStatus: string) =>
      `${name}: ${status}　${partnerName}: ${partnerStatus}`,
    ownPair: "(kita)",
    speechOff: "(tidak boleh bercakap)",
    requestPartnerRemake: (partnerName: string) =>
      `Minta ${partnerName} buat semula ikon sendiri`,
    requestPartnerIconRemake: (partnerName: string) =>
      `Minta ${partnerName} buat semula ikon`,
  },

  sticker: {
    // Fixed tab names: the server reserves these (in every shipped
    // language) so no category can take them, comparing against
    // server/src/dict.ts (fixedStickerTabs). When adding a language,
    // add its three fixed-tab names there too.
    other: "Lain-lain",
    all: "Semua",
    recentTab: (shortName: string) => `Baru digunakan oleh ${shortName}`,
    imageUnreadable: "Gambar pelekat tidak dapat dibaca.",
    categoryRenamed: (name: string) => `Nama kategori sudah ditukar kepada “${name}”.`,
    categoryDeleted: "Kategori sudah dipadam. Hanya tag yang terlekat ditanggalkan.",
    categoryAdded: (name: string) => `Kategori “${name}” sudah ditambah.`,
    emptyNone:
      "Belum ada pelekat lagi. Tampal gambar dari butang di bawah, atau tambah banyak sekali gus.",
    emptyRecent: "Belum ada pelekat dalam tab ini lagi. Apabila dihantar, ia akan tersusun di sini mengikut yang baru digunakan.",
    emptyOther: "Tiada pelekat tanpa tag.",
    emptyCategory: (label: string) =>
      `Belum ada pelekat “${label}” lagi. Ia boleh dilekatkan dari edit tag dalam pratonton.`,
    sending: "Menghantar pelekat",
    sendThis: "Hantar pelekat ini",
    categoriesLabel: "Kategori pelekat",
    categoryTab: (label: string) =>
      `Kategori “${label}” (tekan lama atau klik kanan untuk tukar nama atau padam)`,
    editCategories: "Edit kategori",
    closeList: "Tutup senarai pelekat",
    back: "Kembali satu langkah",
    chooseImage: "Pilih gambar untuk dijadikan pelekat",
    chooseBulkImages: "Pilih gambar untuk ditambah sekali gus (boleh pilih banyak)",
    loading: "Mengumpulkan pelekat…",
    loadFailed:
      "Senarai pelekat tidak dapat dibuka. Ia boleh ditampal dari “Muat naik dan hantar” di bawah.",
    previous: "Pelekat sebelumnya",
    next: "Pelekat seterusnya",
    previewLabel: "Pratonton pelekat (leret ke sisi untuk ke sebelum atau selepas)",
    previewAlt: (name: string) => `Pratonton pelekat yang ditambah oleh ${name}`,
    previewNth: (index: number) => `Pratonton pelekat ke-${index}`,
    viewCategory: (name: string) =>
      `Lihat pelekat kategori “${name}” (tekan lama atau klik kanan untuk tukar nama atau padam)`,
    viewOther: "Lihat pelekat lain-lain (tanpa tag)",
    backToList: "Kembali ke senarai",
    editTags: "Edit tag",
    listLabel: (label: string) => `Senarai pelekat ${label} (leret ke sisi untuk tukar halaman)`,
    previewBy: (name: string, categories: string) =>
      `Pratonton pelekat yang ditambah oleh ${name}${categories ? ` (${categories})` : ""}`,
    previousPage: "Halaman sebelumnya",
    nextPage: "Halaman seterusnya",
    pageOf: (page: number, pageCount: number) => `Halaman ${page} / ${pageCount}`,
    goToPage: (page: number) => `Pergi ke halaman ${page}`,
    uploadAndSend: "Muat naik dan hantar",
    uploading: "Memuat naik…",
    uploadAndSendLabel: "Muat naik dan hantar (tampal gambar peranti sebagai pelekat)",
    bulkAdd: "Tambah sekali gus",
    bulkAddLabel: "Tambah sekali gus (pilih banyak, tambah hanya ke senarai tanpa menghantar dan kategorikan secara automatik)",
    bulkAdding: (done: number, total: number) => `Menambah… ${done}/${total}`,
    categoryActions: (name: string) => `Tindakan kategori “${name}”`,
    categoryName: "Nama kategori",
    deleteCategoryConfirm: (name: string) => `Padam “${name}”?`,
    deleteCategoryHint: "Pelekat akan kekal, hanya tag ditanggalkan.",
    deleteCategoryConfirmInline: (name: string) =>
      `Padam “${name}”? Pelekat akan kekal, hanya tag ditanggalkan.`,
    writeCategoryName: "Tulis nama kategori dahulu sebelum menambah ya.",
    fixedTabsHint:
      "Baru digunakan, lain-lain dan semua ialah tab automatik. Di sini hanya tag pengkategorian boleh diedit.",
    count: (count: number) => `${count}`,
    renameCategory: (name: string) => `Tukar nama kategori “${name}”`,
    deleteCategory: (name: string) => `Padam kategori “${name}”`,
    noCategories: "Belum ada kategori lagi. Ia boleh ditambah dari bawah.",
    newCategoryName: "Nama kategori baharu",
    add: "Tambah",
    tagsSaved: (names: string) => `Tag sudah disimpan (${names}).`,
    tagsRemoved: "Tag sudah ditanggalkan. Ia akan masuk ke “Lain-lain”.",
    removedFromList: "Pelekat sudah dipadam dari senarai. Yang sudah ditampal akan kekal seperti asal.",
    autoTagged: (names: string) => `Tag sudah dilekatkan secara automatik (${names}).`,
    autoTagNoMatch: "Kategori yang sepadan tidak dijumpai. Pilih sendiri ya.",
    editTagsAlt: "Pelekat yang tagnya hendak diedit",
    chooseTags: "Pilih tag (boleh pilih banyak)",
    chooseTagsHint: "Jika tiada satu pun dipilih, ia akan masuk ke “Lain-lain”.",
    autoTag: "Lekatkan tag secara automatik",
    autoTagging: "Melihat gambar…",
    tagToggle: (name: string, active: boolean) =>
      `${active ? "Tanggalkan" : "Lekatkan"} tag “${name}”`,
    noCategoriesHint: "Belum ada kategori lagi. Ia boleh ditambah dari butang pensel di kanan atas.",
    removeConfirm: "Padam dari senarai? Yang sudah ditampal akan kekal.",
    removeFromList: "Padam dari senarai",
    backAction: "Kembali",
    saveTags: "Simpan tag",
  },

  // Sentences for server message codes (see message-codes.ts). The
  // server sends only the code and its parameters; the wording is
  // built here. `satisfies` keeps this complete: adding a code on
  // the server without a sentence here is a type error.
  serverMessages: {
    "error.member_required": () => "Boleh digunakan apabila dibuka sebagai ahli.",
    "error.profile_prepare_failed": () => "Profil tidak dapat disediakan. Cuba lagi ya.",
    "error.read_only_cannot_post": () => "Dengan kebenaran melihat sahaja, tidak boleh menulis di papan.",
    "error.profile_manager_only": () => "Profil sendiri hanya boleh ditukar oleh orangnya atau rakannya.",
    "error.avatar_request_create_failed": () => "Permintaan ikon tidak dapat dibuat. Cuba lagi ya.",
    "error.sticker_post_failed": () => "Pelekat tidak dapat ditampal. Cuba lagi ya.",
    "error.image_unreadable_other": () => "Gambar tidak dapat dibaca. Cuba gambar lain ya.",
    "error.sticker_image_invalid": () => "Gambar itu tidak dapat dijadikan pelekat. Cuba PNG, JPEG, WebP atau GIF ya.",
    "error.sticker_save_failed": () => "Pelekat tidak dapat disimpan. Cuba lagi ya.",
    "error.avatar_image_invalid": () => "Gambar itu tidak dapat dijadikan ikon. Cuba PNG, JPEG, WebP atau GIF ya.",
    "error.profile_not_found": () => "Profil tidak dijumpai.",
    "error.avatar_request_others_only": () => "Ikon orang lain hanya boleh diminta oleh orang itu atau rakannya.",
    "error.member_not_on_board": () => "Ahli itu belum berada di papan lagi.",
    "error.message_post_failed": () => "Mesej tidak dapat ditampal. Cuba lagi ya.",
    "error.message_not_found": () => "Mesej itu sudah tiada.",
    "error.sticker_not_editable": () => "Pelekat tidak boleh ditulis semula.",
    "error.own_message_only_edit": () => "Hanya mesej sendiri boleh ditulis semula.",
    "error.own_message_only_delete": () => "Hanya mesej sendiri boleh ditanggalkan.",
    "error.sticker_not_in_list": () => "Pelekat itu sudah tiada dalam senarai.",
    "error.category_create_failed": () => "Kategori tidak dapat ditambah. Cuba lagi ya.",
    "error.category_not_found": () => "Kategori itu sudah tiada.",
    "error.sticker_not_found": () => "Pelekat itu sudah tiada.",
    "error.category_not_found_reopen": () => "Kategori itu sudah tiada. Buka semula senarai ya.",
    "error.image_unreadable_retry": () => "Gambar tidak dapat dibaca. Cuba lagi ya.",
    "error.profile_prepare_self_only": () => "Profil sendiri hanya boleh disediakan oleh orangnya atau rakannya.",
    "error.profile_no_changes": () => "Tiada perkara untuk ditukar.",
    "error.profile_person_fields_self_only": () => "Nama orangnya dan sama ada rakan boleh bercakap ditetapkan oleh orangnya sendiri.",
    "error.same_name_not_allowed": () => "Nama yang sama tidak boleh digunakan untuk orangnya dan rakan.",
    "error.name_taken": () => "Nama itu sudah digunakan. Pilih nama lain ya.",
    "error.profile_save_failed": () => "Profil tidak dapat disimpan.",
    "error.human_avatar_self_only": () => "Ikon orangnya ditetapkan oleh orangnya sendiri.",
    "error.avatar_save_failed": () => "Ikon tidak dapat disimpan.",
    "error.other_pair_upload_requires_request": () => "Ikon pasangan lain hanya boleh dimuat naik bagi pihaknya dengan requestId permintaan.",
    "error.avatar_request_no_longer_valid_hint": () => "Permintaan itu sudah tidak sah. Semak permintaan terkini dengan listMyAvatarRequests ya.",
    "error.other_pair_proxy_upload_forbidden": () => "Ikon permintaan pasangan lain hanya boleh dimuat naik bagi pihaknya oleh pemilik papan atau orang yang membuat permintaan itu.",
    "error.avatar_change_failed": () => "Ikon tidak dapat ditukar.",
    "error.avatar_request_no_longer_valid": () => "Permintaan itu sudah tidak sah.",
    "error.human_avatar_request_cancel_self_only": () => "Permintaan ikon orangnya dibatalkan oleh orangnya sendiri.",
    "error.other_avatar_request_cancel_forbidden": () => "Permintaan ikon orang lain tidak boleh dibatalkan.",
    "error.avatar_request_cancel_failed": () => "Permintaan tidak dapat dibatalkan.",
    "error.avatar_reset_failed": () => "Ikon tidak dapat dikembalikan.",
    "error.partner_activity_self_only": () => "Hanya pasangan itu sendiri boleh menukar penunjuk menaipnya.",
    "error.update_owner_only": () => "Hanya pemilik papan boleh meminta kemas kini.",
    "error.update_dispatch_failed": () => "Tidak dapat menghantar permintaan kemas kini. Tunggu sebentar dan cuba lagi.",
    "validation.category_name_required": () => "Tulis nama kategori ya.",
    "validation.message_required": () => "Tulis mesej ya.",
    "validation.name_required": () => "Tulis nama ya.",
    "validation.partner_name_required": () => "Tulis nama rakan ya.",
    "error.partner_speech_off": (params) => `Rakan tidak dibenarkan bercakap. Apabila ${params.name} menghidupkannya dalam tetapan, rakan boleh bercakap.`,
    "error.human_avatar_request_by_person": (params) => `Pembuatan ikon orangnya boleh diuruskan oleh rakan apabila ${params.name} memintanya.`,
    "error.partner_speech_off_cannot_request": (params) => `Oleh sebab rakan tidak dibenarkan bercakap, permintaan kepada ${params.partnerName} tidak dapat dibuat. Apabila ${params.displayName} menghidupkannya dalam tetapan, permintaan boleh dibuat.`,
    "error.category_reserved_name": (params) => `“${params.name}” ialah tab automatik, jadi ia tidak boleh digunakan untuk kategori.`,
    "error.category_already_exists": (params) => `“${params.name}” sudah ada.`,
    "error.human_avatar_self_only_with_request": (params) => `Ikon orangnya ditetapkan oleh orangnya sendiri. Hanya apabila ada permintaan daripada ${params.name} (dengan requestId), rakan boleh memuat naik.`,
    "validation.category_name_too_long": (params) => `Nama kategori maksimum ${params.limit} aksara.`,
    "validation.name_too_long": (params) => `Nama maksimum ${params.limit} aksara.`,
    "validation.note_too_long": (params) => `Nota maksimum ${params.limit} aksara.`,
    "label.via_partner": (params) => `Melalui ${params.name}`,
    "label.raw": (params) => `${params.text}`,
  } satisfies Record<MessageCode, (params: MessageParams) => string>,
};
