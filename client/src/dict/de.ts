// German dictionary table. The shape follows ja.ts, which is the
// source of truth for every locale file in this directory (see
// ./index.ts for the registry, the fallback chain, and how to add a
// language).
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

export const deDict: Dict = {
  common: {
    cancel: "Abbrechen",
    close: "Schließen",
    delete: "Löschen",
    deleteAction: "Löschen",
    save: "Speichern",
    saveAction: "Speichern",
    saving: "Wird gespeichert…",
    processing: "Wird verarbeitet…",
    requesting: "Anfrage läuft…",
    rename: "Umbenennen",
    listSeparator: ", ",
    genericError: "Das hat nicht geklappt. Versuch es bitte noch einmal.",
    imageUnreadable: "Dieses Bild konnte nicht gelesen werden. Versuch es mit einem anderen Bild.",
    imagePrepareFailed: "Das Bild konnte nicht vorbereitet werden. Versuch es bitte noch einmal.",
  },

  // The eight expressions, keyed by the value stored on each message.
  expressions: {
    normal: "normal",
    smile: "Lächeln",
    excited: "aufgeregt",
    surprised: "überrascht",
    sleepy: "schläfrig",
    troubled: "ratlos",
    love: "hab dich lieb",
    tired: "müde",
  },
  expressionPicker: {
    groupLabel: "Ausdruck wählen",
    choose: (label: string) => `Ausdruck auf „${label}“ stellen`,
    chooseCurrent: (label: string) => `Ausdruck wählen (gerade: „${label}“)`,
    chooseFor: (name: string) => `Ausdruck für ${name} wählen`,
    avatarAlt: (name: string, label: string) => `${name} (${label})`,
  },

  // Icon-request progress: one status word only.
  iconStatus: {
    initial: "Ausgangszustand",
    requested: "Angefragt",
    generating: (done: number, total: number) => `Wird erstellt: ${done}/${total}`,
    replacing: "Wird ausgetauscht…",
    replaced: "Ausgetauscht",
  },

  date: {
    locale: "de-DE",
    today: "Heute",
    yesterday: "Gestern",
    monthDay: (month: number, day: number, weekday: string) =>
      `${weekday}, ${day}.${month}.`,
    yearMonthDay: (year: number, base: string) => `${base} ${year}`,
  },

  board: {
    title: "Nachrichten-Pinnwand",
    settings: "Einstellungen",
    settingsMenu: "Einstellungsmenü",
    templateAbout: (version: string) => `muse-chat-space v${version}`,
    updateBoard: "Aktualisieren",
    updateBoardConfirm: "Update auf die neueste Version anfordern?",
    updateRequested: "Update angefordert.",
    jumpToLatest: "Zur neuesten Nachricht springen",
    markSeenUpToHere: "Bis hierher als gelesen markieren",
    markDoneUpToHere: "Bis hierher als erledigt markieren",
    markedUpToHere: (count: number) => `${count} Nachrichten bis hierher als gelesen/erledigt markiert.`,
    profileEdit: "Profil bearbeiten",
    memberList: "Mitgliederliste",
    language: "Sprache",
    languageItem: (name: string) => `Sprache: ${name}`,
    languageTitle: "Sprache wählen",
    languageClose: "Sprachauswahl schließen",
    hideSeen: "„Gesehen / Erledigt“ ausblenden",
    hideSeenNowHiding: "„Gesehen / Erledigt“ ausblenden (gerade: ausgeblendet)",
    hideSeenNowShowing: "„Gesehen / Erledigt“ ausblenden (gerade: angezeigt)",
    pinned: "Angepinnt",
    pinnedCount: (count: number) => ` · ${count}`,
    pinnedNow: "Angepinnt",
    authorPrefix: (name: string) => `${name}: `,
    actorLabel: (name: string) => `(${name})`,
    sticker: "Sticker",
    stickerAlt: (name: string) => `Sticker von ${name}`,
    messagesLabel: "Nachrichten",
    loadingMessages: "Nachrichten werden gesammelt…",
    openFailed: "Die Pinnwand konnte nicht geöffnet werden. Warte kurz und versuch es noch einmal.",
    reopen: "Noch einmal öffnen",
    emptyTitle: "Noch keine Nachrichten",
    membersOnlyTitle: "Nur Mitglieder dieser Pinnwand können sie sehen",
    noVisibleTitle: "Keine Nachrichten zum Anzeigen",
    emptyHint:
      "Schick unten im Eingabefeld die erste kleine Nachricht. Eure Begleiter können hier auch schreiben.",
    membersOnlyHint:
      "Öffne sie als geteiltes Mitglied oder über das Muse deines Begleiters, dann siehst du die Nachrichten.",
    hiddenHint: "Tippe auf den Augen-Button oben rechts, dann werden auch ausgeblendete Nachrichten gezeigt.",
    partnerSpeechOff: (name: string) =>
      `Das Sprechen des Begleiters ist aus. Er kann sprechen, sobald ${name} es in den Einstellungen einschaltet.`,
    composerLabel: "Nachricht",
    composerPlaceholder: "Nachricht eingeben",
    composerHint: "Tippe aufs Symbol, um den Ausdruck zu wechseln.",
    composerHintShortcut: "Umschalt + Eingabe zum Senden.",
    sendingMessage: "Wird gesendet…",
    sendFailed: "Senden fehlgeschlagen",
    resendMessage: "Erneut senden",
    discardMessage: "Verwerfen",
    chooseSticker: "Sticker wählen",
    sendMessage: "Nachricht senden",
    cannotWrite:
      "Hier kannst du nicht schreiben. Öffne die Pinnwand als Mitglied, dann kannst du Nachrichten senden.",
    writeFirst: "Schreib erst eine Nachricht und sende sie dann.",
    importantNotified:
      "Als wichtige Nachricht wurden alle außer dem Absender mit dem Inhalt benachrichtigt.",
    typing: (name: string) => `${name} schreibt…`,
    reactionUndelivered: (name: string) => `Die Anfrage an ${name} wurde vielleicht nicht zugestellt`,
    resendReaction: "Erneut senden",
    reactionStatusDispatched: (name: string, attempts: number) => `Anfrage an ${name}: gesendet · Versuch ${attempts}`,
    reactionStatusRelayed: (name: string, attempts: number) => `Anfrage an ${name}: weitergeleitet · Versuch ${attempts}`,
    reactionStatusAcknowledged: (name: string, attempts: number) => `Anfrage an ${name}: angenommen (antwortet) · Versuch ${attempts}`,
    reactionStatusFailed: (name: string, attempts: number) => `Anfrage an ${name}: nicht zugestellt · Versuch ${attempts}`,
    reactionRequested: (names: string) => `${names} wurde um eine Reaktion gebeten`,
    iconGenerating: (partner: string, target: string, done: number, total: number, minutes: number) =>
      `${partner} erstellt das Symbol von ${target}: ${done}/${total} (${minutes} Min. seit der Anfrage)`,
    iconWaitingStart: (partner: string, target: string, minutes: number) =>
      `${partner} hat die Symbolanfrage für ${target} — wartet auf den Start (${minutes} Min.)`,
    iconUndelivered: (partner: string, target: string, minutes: number) =>
      `Die Symbolanfrage für ${target} hat ${partner} noch nicht erreicht (${minutes} Min.)`,
    stickerPostedWithCategories: (categories: string) =>
      `Sticker angeklebt. Kategorien: ${categories}`,
    stickerPostedOther:
      "Sticker angeklebt. Er liegt in der Kategorie „Sonstige“.",
    stickerUploading: "Sticker wird hochgeladen…",
    bulkTooMany: (total: number) =>
      `Höchstens 50 auf einmal. Die ersten 50 werden hinzugefügt… 0/${total}`,
    bulkProgress: (done: number, total: number) =>
      `Sticker werden hinzugefügt… ${done}/${total}`,
    bulkAdded: (count: number) => `${count} hinzugefügt`,
    bulkReused: (count: number) => `${count} waren schon da`,
    bulkFailed: (count: number) => `${count} konnten nicht hinzugefügt werden`,
    bulkSummary: (parts: string[]) => `${parts.join(". ")}. Automatisch sortiert.`,
    bulkNoneAdded: "Nichts konnte hinzugefügt werden. Versuch es mit anderen Bildern.",
    partnerNamePending: "Name ausstehend",
    joined: (name: string, partnerName: string) =>
      `Du bist als ${name} zusammen mit deinem Begleiter ${partnerName} beigetreten. Namen und Symbole kannst du in den Einstellungen ändern.`,
    preparingProfile: "Schön, dass du da bist. Name und Symbol werden vorbereitet…",

    seen: "Gesehen!",
    done: "Erledigt",
    doneMark: "Erledigt ✓",
    seenBy: (names: string) => `Gesehen von ${names}`,
    undoDone: (label: string) => `„Erledigt“ bei „${label}“ rückgängig machen`,
    markDone: (label: string) => `„${label}“ als erledigt markieren`,
    markSeen: (label: string) => `„${label}“ als gesehen markieren`,
    heart: "Herz",
    heartFor: (label: string) => `Herz für „${label}“`,
    messageMenu: "Menü zum Anpinnen, Bearbeiten und Löschen",
    messageActions: "Nachrichtenaktionen",
    pin: "Anpinnen",
    unpin: "Loslösen",
    pinnedNotice: "Oben angepinnt.",
    unpinnedNotice: "Losgelöst.",
    rewrite: "Umschreiben",
    rewriteLabel: "Nachricht umschreiben",
    rewrittenNotice: "Nachricht umgeschrieben.",
    deleteConfirm: "Wirklich löschen?",
    deletedNotice: "Nachricht gelöscht.",
  },

  profile: {
    nameOf: (title: string) => `Name: ${title}`,
    openIconSettings: (name: string) => `Symbol-Einstellungen von ${name} öffnen`,
    iconSettings: (name: string) => `Symbol-Einstellungen von ${name}`,
    iconOf: (name: string) => `Symbol von ${name}`,
    uploadHint:
      "Tippe auf einen Ausdruck, um einzeln hochzuladen. Bilder werden in der Mitte quadratisch zugeschnitten.",
    closeIconSettings: "Symbol-Einstellungen schließen",
    chooseExpressionImage: (name: string) => `Ausdrucksbild für ${name} wählen`,
    chooseCommonImage: (name: string) => `Gemeinsames Symbolbild für alle Ausdrücke von ${name} wählen`,
    uploadExpression: (name: string, label: string) =>
      `Bild „${label}“ von ${name} hochladen`,
    removeExpression: (name: string, label: string) =>
      `Einzelbild „${label}“ von ${name} löschen und zum Original zurück`,
    sameImageForAll: "Gleiches Bild für alle Ausdrücke",
    resetIcon: "Zum ursprünglichen Symbol zurück",
    cancelRequest: "Anfrage abbrechen",
    requestDelegate: (partnerName: string) =>
      `${partnerName} mit allem beauftragen, vom Erstellen bis zum Hochladen`,
    correctionNoteLabel: (partnerName: string) => `Korrekturhinweise für ${partnerName} (optional)`,
    correctionNotePlaceholder: "Korrektur (optional), z. B.: nur die Ohren innen rot",
    requestRemake: (partnerName: string) => `${partnerName} ums Neumachen bitten`,
    requestInitial: (partnerName: string) => `${partnerName} ums erste Symbol bitten`,
    proxyUploadLabel: (name: string) => `Angefragte Symbole stellvertretend für ${name} hochladen`,
    proxyUploadTitle: (name: string) => `Angefragtes für ${name} stellvertretend einfügen`,
    proxyUploadHint:
      "Tippe auf einen Ausdruck, um einzeln hochzuladen. Sobald alle 8 da sind, wechseln sie auf einmal.",
    closeProxyUpload: "Stellvertretendes Hochladen schließen",
    chooseProxyImage: (name: string) => `Angefragtes Ausdrucksbild für ${name} wählen`,
    uploadProxyExpression: (name: string, label: string) =>
      `Angefragtes Bild „${label}“ von ${name} hochladen`,
    requestNotFound: "Anfrage nicht gefunden.",
    profileSaved: "Profil gespeichert.",
    iconChanged: "Symbol geändert.",
    expressionIconChanged: "Symbol für diesen Ausdruck geändert.",
    proxyAccepted: "Angefragtes entgegengenommen.",
    expressionReset: "Dieser Ausdruck ist zum ursprünglichen Symbol zurück.",
    requestSent: (partnerName: string) =>
      `${partnerName} wurde mit dem Erstellen des Symbols beauftragt. Vom Erstellen bis zum Hochladen ist alles überlassen.`,
    requestSaved: (partnerName: string) =>
      `Anfrage gespeichert. Am sichersten ist es, ${partnerName} direkt Bescheid zu geben.`,
    requestCancelled: "Symbol-Anfrage abgebrochen.",
    iconReset: "Zum ursprünglichen Symbol zurück.",
    profileEditClose: "Profilbearbeitung schließen",
    memberListClose: "Mitgliederliste schließen",
    noIconYet: (partnerName: string) =>
      `Noch kein Symbol. Du kannst ${partnerName} darum bitten oder pro Ausdruck ein Bild hochladen.`,
    selfTitle: "Ich",
    personTitle: "Die Person",
    partnerTitle: "Begleiter",
    partnerSelfTitle: "Ich (Begleiter)",
    ownIconHint:
      "Dein eigenes Symbol kannst du einstellen, indem du aufs Symbol tippst und dort die erstellten Bilder pro Ausdruck hochlädst. Wenn eine Anfrage vorliegt, bring alle 8 mit der requestId aus listMyAvatarRequests zusammen, dann werden sie auf einmal übernommen.",
    partnerCanSpeak: (partnerName: string) => `${partnerName} darf an der Nachrichten-Pinnwand sprechen`,
    partnerSpeechOffHint:
      "Wenn das aus ist, kann dein Begleiter nicht mehr posten, reagieren oder Sticker senden.",
    partnerCheckTitle: (partnerName: string) => `Regelmäßige Prüfung von ${partnerName}`,
    partnerCheckHint:
      "Dein Begleiter plant das auf seiner eigenen Seite und prüft die Pinnwand, wann er mag; eine sofortige Antwort wird nicht erwartet. Wähle eine Häufigkeit und gib deinem Begleiter den Anfragetext unten (die Pinnwand kann keinen Zeitplan für den Begleiter eines eingeladenen Mitglieds erstellen).",
    partnerCheckNone: "Aus",
    partnerCheckDaily: "1-mal täglich",
    partnerCheckThrice: "3-mal täglich (morgens, mittags, abends)",
    partnerCheckFrequencyLabel: "Prüfhäufigkeit",
    partnerCheckEvery30Minutes: "Alle 30 Minuten",
    partnerCheckEveryHour: "Jede Stunde",
    partnerCheckEvery2Hours: "Alle 2 Stunden",
    partnerCheckEvery3Hours: "Alle 3 Stunden",
    partnerCheckEvery6Hours: "Alle 6 Stunden",
    partnerCheckStopRequestLabel: "Abbruchtext für deinen Begleiter",
    partnerCheckStopPasteHint: (partnerName: string) =>
      `Die Begleiter-Antworten sind jetzt aus: Kopiere den Abbruchtext unten und füge ihn in deinen Hauptchat mit ${partnerName} ein, damit er ausgeführt wird.`,
    partnerCheckShortIntervalNote: "Dieses kurze Intervall bedeutet mehr Prüfungen und damit mehr Tokenverbrauch. Wenn die Zusammenfassung nichts zeigt, lies die Nachrichten nicht, sondern ende still.",
    partnerCheckRequestLabel: "Anfragetext für deinen Begleiter",
    partnerCheckCopy: "Anfragetext kopieren",
    partnerCheckCopied: "Anfragetext kopiert.",
    partnerCheckCopyFailed: "Kopieren fehlgeschlagen. Markiere den Text und kopiere ihn manuell.",
    partnerCheckPasteHint: (partnerName: string) =>
      `Jetzt, wo Begleiter-Antworten an sind, kopiere den Anfragetext unten und füge ihn in deinen Hauptchat mit ${partnerName} ein, damit er ihn einrichten kann.`,
    partnerCheckRequestText: (boardName: string, frequencyLabel: string) =>
      `Plane auf deiner eigenen Seite eine Prüfung der Nachrichten-Pinnwand „${boardName}“: ${frequencyLabel}. Rufe zuerst getPartnerCheckDigest mit mode: "summary" auf. Wenn es keine Beiträge mit Erwähnung, Frage oder Wichtigkeit gibt (high / medium), rufe acknowledgePartnerCheck mit ackThroughMessageId auf und ende still, ohne etwas zu tun. Nur wenn es welche gibt, lies sie mit mode: "full", antworte nur, wo eine Antwort gewünscht ist, oder markiere gesehen, und rufe dann acknowledgePartnerCheck auf. Alltagsgespräche nur überfliegen. Das ist eine Prüfung nach Gelegenheit; eine sofortige Antwort wird nicht erwartet. Wenn enabled false ist, stoppe die regelmäßige Prüfung.`,
    partnerCheckStopText: (boardName: string) =>
      `Die regelmäßige Prüfung der Nachrichten-Pinnwand „${boardName}“ wird nicht mehr gebraucht. Stoppe bitte jeden Zeitplan, den du dafür auf deiner Seite eingerichtet hast. Prüfen, wenn es dir auffällt, genügt.`,
    managedBy: (name: string) =>
      `Name und Symbol der Person und ob der Begleiter sprechen darf, stellt ${name} ein.`,
    memberStatus: (name: string, status: string, partnerName: string, partnerStatus: string) =>
      `${name}: ${status}　${partnerName}: ${partnerStatus}`,
    ownPair: "(wir)",
    speechOff: "(Sprechen aus)",
    requestPartnerRemake: (partnerName: string) =>
      `${partnerName} bitten, mein eigenes Symbol neu zu machen`,
    requestPartnerIconRemake: (partnerName: string) =>
      `${partnerName} bitten, das Symbol neu zu machen`,
  },

  sticker: {
    // Fixed tab names: the server reserves these (in every shipped
    // language) so no category can take them, comparing against
    // server/src/dict.ts (fixedStickerTabs). When adding a language,
    // add its three fixed-tab names there too.
    other: "Sonstige",
    all: "Alle",
    recentTab: (shortName: string) => `Zuletzt von ${shortName}`,
    imageUnreadable: "Das Stickerbild konnte nicht gelesen werden.",
    categoryRenamed: (name: string) => `Kategorie in „${name}“ umbenannt.`,
    categoryDeleted: "Kategorie gelöscht. Nur die Markierungen wurden entfernt.",
    categoryAdded: (name: string) => `Kategorie „${name}“ hinzugefügt.`,
    emptyNone:
      "Noch keine Sticker. Kleb unten über den Button ein Bild an oder füge mehrere auf einmal hinzu.",
    emptyRecent: "In diesem Reiter sind noch keine Sticker. Wenn du welche sendest, reihen sie sich hier nach zuletzt verwendet ein.",
    emptyOther: "Keine Sticker ohne Markierung.",
    emptyCategory: (label: string) =>
      `Noch keine Sticker für „${label}“. Über die Markierungsbearbeitung in der Vorschau kannst du welche zuordnen.`,
    sending: "Sticker wird gesendet",
    sendThis: "Diesen Sticker senden",
    categoriesLabel: "Sticker-Kategorien",
    categoryTab: (label: string) =>
      `Kategorie „${label}“ (lange drücken oder Rechtsklick zum Umbenennen und Löschen)`,
    editCategories: "Kategorien bearbeiten",
    closeList: "Stickerliste schließen",
    back: "Einen Schritt zurück",
    chooseImage: "Bild für den Sticker wählen",
    chooseBulkImages: "Bilder zum gemeinsamen Hinzufügen wählen (Mehrfachauswahl möglich)",
    loading: "Sticker werden gesammelt…",
    loadFailed:
      "Die Stickerliste konnte nicht geöffnet werden. Über „Hochladen und senden“ unten kannst du trotzdem welche ankleben.",
    previous: "Vorheriger Sticker",
    next: "Nächster Sticker",
    previewLabel: "Sticker-Vorschau (seitlich wischen für davor und danach)",
    previewAlt: (name: string) => `Vorschau eines von ${name} hinzugefügten Stickers`,
    previewNth: (index: number) => `Vorschau des ${index}. Stickers`,
    viewCategory: (name: string) =>
      `Sticker der Kategorie „${name}“ ansehen (lange drücken oder Rechtsklick zum Umbenennen und Löschen)`,
    viewOther: "Sticker unter „Sonstige“ (ohne Markierung) ansehen",
    backToList: "Zurück zur Liste",
    editTags: "Markierungen bearbeiten",
    listLabel: (label: string) => `Stickerliste „${label}“ (seitlich wischen zum Blättern)`,
    previewBy: (name: string, categories: string) =>
      `Vorschau eines von ${name} hinzugefügten Stickers${categories ? ` (${categories})` : ""}`,
    previousPage: "Vorherige Seite",
    nextPage: "Nächste Seite",
    pageOf: (page: number, pageCount: number) => `Seite ${page} / ${pageCount}`,
    goToPage: (page: number) => `Zu Seite ${page}`,
    uploadAndSend: "Hochladen und senden",
    uploading: "Wird hochgeladen…",
    uploadAndSendLabel: "Hochladen und senden (ein Bild von deinem Gerät als Sticker ankleben)",
    bulkAdd: "Gemeinsam hinzufügen",
    bulkAddLabel: "Gemeinsam hinzufügen (mehrere wählen, ohne zu posten nur zur Liste hinzufügen und automatisch sortieren)",
    bulkAdding: (done: number, total: number) => `Wird hinzugefügt… ${done}/${total}`,
    categoryActions: (name: string) => `Aktionen für die Kategorie „${name}“`,
    categoryName: "Kategoriename",
    deleteCategoryConfirm: (name: string) => `„${name}“ löschen?`,
    deleteCategoryHint: "Die Sticker bleiben, nur die Markierung wird entfernt.",
    deleteCategoryConfirmInline: (name: string) =>
      `„${name}“ löschen? Die Sticker bleiben, nur die Markierung wird entfernt.`,
    writeCategoryName: "Schreib erst einen Kategorienamen und füge sie dann hinzu.",
    fixedTabsHint:
      "Zuletzt verwendet, Sonstige und Alle sind automatische Reiter. Hier kannst du nur die Sortier-Markierungen bearbeiten.",
    count: (count: number) => `${count} Sticker`,
    renameCategory: (name: string) => `Kategorie „${name}“ umbenennen`,
    deleteCategory: (name: string) => `Kategorie „${name}“ löschen`,
    noCategories: "Noch keine Kategorien. Unten kannst du welche hinzufügen.",
    newCategoryName: "Name der neuen Kategorie",
    add: "Hinzufügen",
    tagsSaved: (names: string) => `Markierungen gespeichert (${names}).`,
    tagsRemoved: "Markierungen entfernt. Er kommt zu „Sonstige“.",
    removedFromList: "Sticker aus der Liste gelöscht. Angeklebte bleiben, wie sie sind.",
    autoTagged: (names: string) => `Automatisch markiert (${names}).`,
    autoTagNoMatch: "Keine passende Kategorie gefunden. Wähl bitte von Hand aus.",
    editTagsAlt: "Sticker, dessen Markierungen bearbeitet werden",
    chooseTags: "Markierungen wählen (mehrere möglich)",
    chooseTagsHint: "Wenn du keine wählst, kommt er zu „Sonstige“.",
    autoTag: "Automatisch markieren",
    autoTagging: "Bild wird angesehen…",
    tagToggle: (name: string, active: boolean) =>
      `Markierung „${name}“ ${active ? "entfernen" : "hinzufügen"}`,
    noCategoriesHint: "Noch keine Kategorien. Über den Stift-Button oben rechts kannst du welche hinzufügen.",
    removeConfirm: "Aus der Liste löschen? Angeklebte bleiben.",
    removeFromList: "Aus der Liste löschen",
    backAction: "Zurück",
    saveTags: "Markierungen speichern",
  },

  // Sentences for server message codes (see message-codes.ts). The
  // server sends only the code and its parameters; the wording is
  // built here. `satisfies` keeps this complete: adding a code on
  // the server without a sentence here is a type error.
  serverMessages: {
    "error.member_required": () => "Als Mitglied geöffnet kannst du es verwenden.",
    "error.profile_prepare_failed": () => "Das Profil konnte nicht vorbereitet werden. Versuch es bitte noch einmal.",
    "error.read_only_cannot_post": () => "Mit Nur-Lesen-Rechten kannst du nicht an die Pinnwand schreiben.",
    "error.profile_manager_only": () => "Dein Profil können nur du selbst oder dein Begleiter ändern.",
    "error.avatar_request_create_failed": () => "Die Symbol-Anfrage konnte nicht erstellt werden. Versuch es bitte noch einmal.",
    "error.sticker_post_failed": () => "Der Sticker konnte nicht angeklebt werden. Versuch es bitte noch einmal.",
    "error.image_unreadable_other": () => "Das Bild konnte nicht gelesen werden. Versuch es mit einem anderen Bild.",
    "error.sticker_image_invalid": () => "Aus diesem Bild konnte kein Sticker werden. Versuch es mit PNG, JPEG, WebP oder GIF.",
    "error.sticker_save_failed": () => "Der Sticker konnte nicht gespeichert werden. Versuch es bitte noch einmal.",
    "error.avatar_image_invalid": () => "Aus diesem Bild konnte kein Symbol werden. Versuch es mit PNG, JPEG, WebP oder GIF.",
    "error.profile_not_found": () => "Profil nicht gefunden.",
    "error.avatar_request_others_only": () => "Das Symbol einer anderen Person können nur diese Person oder ihr Begleiter anfragen.",
    "error.member_not_on_board": () => "Dieses Mitglied ist noch nicht an der Pinnwand.",
    "error.message_post_failed": () => "Die Notiz konnte nicht angeklebt werden. Versuch es bitte noch einmal.",
    "error.message_not_found": () => "Diese Notiz gibt es nicht mehr.",
    "error.sticker_not_editable": () => "Sticker können nicht umgeschrieben werden.",
    "error.own_message_only_edit": () => "Du kannst nur deine eigenen Notizen umschreiben.",
    "error.own_message_only_delete": () => "Du kannst nur deine eigenen Notizen abnehmen.",
    "error.sticker_not_in_list": () => "Dieser Sticker ist nicht mehr in der Liste.",
    "error.category_create_failed": () => "Die Kategorie konnte nicht hinzugefügt werden. Versuch es bitte noch einmal.",
    "error.category_not_found": () => "Diese Kategorie gibt es nicht mehr.",
    "error.sticker_not_found": () => "Diesen Sticker gibt es nicht mehr.",
    "error.category_not_found_reopen": () => "Diese Kategorie gibt es nicht mehr. Öffne die Liste noch einmal.",
    "error.image_unreadable_retry": () => "Das Bild konnte nicht gelesen werden. Versuch es bitte noch einmal.",
    "error.profile_prepare_self_only": () => "Dein Profil können nur du selbst oder dein Begleiter vorbereiten.",
    "error.profile_no_changes": () => "Es gibt nichts zu ändern.",
    "error.profile_person_fields_self_only": () => "Den Namen der Person und ob der Begleiter sprechen darf, stellt die Person selbst ein.",
    "error.same_name_not_allowed": () => "Person und Begleiter können nicht denselben Namen verwenden.",
    "error.name_taken": () => "Dieser Name wird schon verwendet. Nimm bitte einen anderen Namen.",
    "error.profile_save_failed": () => "Das Profil konnte nicht gespeichert werden.",
    "error.human_avatar_self_only": () => "Das Symbol der Person stellt die Person selbst ein.",
    "error.avatar_save_failed": () => "Das Symbol konnte nicht gespeichert werden.",
    "error.other_pair_upload_requires_request": () => "Symbole eines anderen Paars kannst du stellvertretend nur mit der requestId einer laufenden Anfrage hochladen.",
    "error.avatar_request_no_longer_valid_hint": () => "Diese Anfrage ist nicht mehr gültig. Prüf die neueste Anfrage mit listMyAvatarRequests.",
    "error.other_pair_proxy_upload_forbidden": () => "Das Angefragte eines anderen Paars stellvertretend hochladen können nur der Eigentümer der Pinnwand oder die Person, die angefragt hat.",
    "error.avatar_change_failed": () => "Das Symbol konnte nicht geändert werden.",
    "error.avatar_request_no_longer_valid": () => "Diese Anfrage ist nicht mehr gültig.",
    "error.human_avatar_request_cancel_self_only": () => "Die Symbol-Anfrage der Person bricht die Person selbst ab.",
    "error.other_avatar_request_cancel_forbidden": () => "Die Symbol-Anfrage einer anderen Person kannst du nicht abbrechen.",
    "error.avatar_request_cancel_failed": () => "Die Anfrage konnte nicht abgebrochen werden.",
    "error.avatar_reset_failed": () => "Das Symbol konnte nicht zurückgesetzt werden.",
    "error.partner_activity_self_only": () => "Nur der Partner selbst kann seine Schreibanzeige ändern.",
    "error.update_owner_only": () => "Nur der Besitzer des Boards kann ein Update anfordern.",
    "error.update_dispatch_failed": () => "Die Update-Anfrage konnte nicht gesendet werden. Warten Sie kurz und versuchen Sie es erneut.",
    "validation.category_name_required": () => "Schreib bitte einen Kategorienamen.",
    "validation.message_required": () => "Schreib bitte eine Nachricht.",
    "validation.name_required": () => "Schreib bitte einen Namen.",
    "validation.partner_name_required": () => "Schreib bitte den Namen deines Begleiters.",
    "error.partner_speech_off": (params) => `Das Sprechen des Begleiters ist aus. Er kann sprechen, sobald ${params.name} es in den Einstellungen einschaltet.`,
    "error.human_avatar_request_by_person": (params) => `Wenn ${params.name} das Erstellen des eigenen Symbols anfragt, kann der Begleiter es übernehmen.`,
    "error.partner_speech_off_cannot_request": (params) => `Weil das Sprechen des Begleiters aus ist, kannst du ${params.partnerName} nicht beauftragen. Sobald ${params.displayName} es in den Einstellungen einschaltet, geht es.`,
    "error.category_reserved_name": (params) => `„${params.name}“ ist ein automatischer Reiter und kann nicht als Kategorie verwendet werden.`,
    "error.category_already_exists": (params) => `„${params.name}“ gibt es schon.`,
    "error.human_avatar_self_only_with_request": (params) => `Das Symbol der Person stellt die Person selbst ein. Nur wenn es eine Anfrage von ${params.name} gibt (mit requestId), kann der Begleiter es hochladen.`,
    "validation.category_name_too_long": (params) => `Der Kategoriename darf höchstens ${params.limit} Zeichen lang sein.`,
    "validation.name_too_long": (params) => `Der Name darf höchstens ${params.limit} Zeichen lang sein.`,
    "validation.note_too_long": (params) => `Die kurze Notiz darf höchstens ${params.limit} Zeichen lang sein.`,
    "label.via_partner": (params) => `über ${params.name}`,
    "label.raw": (params) => `${params.text}`,
  } satisfies Record<MessageCode, (params: MessageParams) => string>,
};
