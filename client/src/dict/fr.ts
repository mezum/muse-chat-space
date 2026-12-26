// French dictionary table. The shape follows ja.ts, which is the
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

export const frDict: Dict = {
  common: {
    cancel: "Annuler",
    close: "Fermer",
    delete: "Supprimer",
    deleteAction: "Suppression",
    save: "Enregistrer",
    saveAction: "Enregistrer",
    saving: "Enregistrement…",
    processing: "Traitement…",
    requesting: "Demande en cours…",
    rename: "Renommer",
    listSeparator: ", ",
    genericError: "Ça n'a pas marché. Réessaie, s'il te plaît.",
    imageUnreadable: "Cette image n'a pas pu être lue. Essaie avec une autre image.",
    imagePrepareFailed: "L'image n'a pas pu être préparée. Réessaie, s'il te plaît.",
  },

  // The eight expressions, keyed by the value stored on each message.
  expressions: {
    normal: "normal",
    smile: "sourire",
    excited: "tout excité",
    surprised: "surpris",
    sleepy: "somnolent",
    troubled: "embêté",
    love: "je t'aime",
    tired: "fatigué",
  },
  expressionPicker: {
    groupLabel: "Choisir une expression",
    choose: (label: string) => `Mettre l'expression « ${label} »`,
    chooseCurrent: (label: string) => `Choisir une expression (actuelle : « ${label} »)`,
    chooseFor: (name: string) => `Choisir l'expression de ${name}`,
    avatarAlt: (name: string, label: string) => `${name} (${label})`,
  },

  // Icon-request progress: one status word only.
  iconStatus: {
    initial: "État initial",
    requested: "Demande en cours",
    generating: (done: number, total: number) => `Génération : ${done}/${total}`,
    replacing: "Remplacement…",
    replaced: "Remplacé",
  },

  date: {
    locale: "fr-FR",
    today: "Aujourd'hui",
    yesterday: "Hier",
    monthDay: (month: number, day: number, weekday: string) =>
      `${weekday} ${day}/${month}`,
    yearMonthDay: (year: number, base: string) => `${base} ${year}`,
  },

  board: {
    title: "Tableau de messages",
    settings: "Réglages",
    settingsMenu: "Menu des réglages",
    templateAbout: (version: string) => `muse-chat-space v${version}`,
    updateBoard: "Mettre à jour",
    updateBoardConfirm: "Demander la mise à jour vers la dernière version ?",
    updateRequested: "Mise à jour demandée.",
    jumpToLatest: "Aller au dernier message",
    markSeenUpToHere: "Marquer comme lu jusqu'ici",
    markDoneUpToHere: "Marquer comme fait jusqu'ici",
    markedUpToHere: (count: number) => `${count} messages marqués comme lus/faits jusqu'ici.`,
    profileEdit: "Modifier le profil",
    memberList: "Liste des membres",
    language: "Langue",
    languageItem: (name: string) => `Langue : ${name}`,
    languageTitle: "Choisir la langue",
    languageClose: "Fermer le choix de la langue",
    hideSeen: "Masquer les « vu / terminé »",
    hideSeenNowHiding: "Masquer les « vu / terminé » (actuellement : masqués)",
    hideSeenNowShowing: "Masquer les « vu / terminé » (actuellement : affichés)",
    pinned: "Épinglés",
    pinnedCount: (count: number) => ` · ${count}`,
    pinnedNow: "Épinglé",
    authorPrefix: (name: string) => `${name} : `,
    actorLabel: (name: string) => `(${name})`,
    sticker: "Autocollant",
    stickerAlt: (name: string) => `Autocollant de ${name}`,
    messagesLabel: "Messages",
    loadingMessages: "On rassemble les messages…",
    openFailed: "Le tableau n'a pas pu s'ouvrir. Attends un peu et réessaie.",
    reopen: "Rouvrir",
    emptyTitle: "Pas encore de message",
    membersOnlyTitle: "Seuls les membres de ce tableau peuvent le voir",
    noVisibleTitle: "Aucun message à afficher",
    emptyHint:
      "Envoie un premier petit mot depuis le champ ci-dessous. Vos compagnons peuvent aussi écrire ici.",
    membersOnlyHint:
      "Ouvre-le en tant que membre partagé, ou depuis le Muse de ton compagnon, pour voir les messages.",
    hiddenHint: "Appuie sur le bouton œil en haut à droite pour afficher aussi les messages masqués.",
    partnerSpeechOff: (name: string) =>
      `La parole du compagnon est désactivée. Il pourra parler quand ${name} l'activera dans les réglages.`,
    composerLabel: "Message",
    composerPlaceholder: "Écris un message",
    composerHint: "Touche l'icône pour changer d'expression.",
    composerHintShortcut: "Maj + Entrée pour envoyer.",
    sendingMessage: "Envoi…",
    sendFailed: "Échec de l'envoi",
    resendMessage: "Renvoyer",
    discardMessage: "Supprimer",
    chooseSticker: "Choisir un autocollant",
    sendMessage: "Envoyer le message",
    cannotWrite:
      "Tu ne peux pas écrire ici. Ouvre le tableau en tant que membre pour envoyer des messages.",
    writeFirst: "Écris d'abord ton message, puis envoie-le.",
    importantNotified:
      "Message important : tout le monde sauf l'auteur a été prévenu, avec son contenu.",
    typing: (name: string) => `${name} est en train d'écrire…`,
    reactionUndelivered: (name: string) => `La demande à ${name} n\u2019a peut-être pas été livrée`,
    resendReaction: "Renvoyer",
    reactionStatusDispatched: (name: string, attempts: number) => `Demande à ${name} : envoyée · tentative ${attempts}`,
    reactionStatusRelayed: (name: string, attempts: number) => `Demande à ${name} : transmise · tentative ${attempts}`,
    reactionStatusAcknowledged: (name: string, attempts: number) => `Demande à ${name} : reçue (en cours de réponse) · tentative ${attempts}`,
    reactionStatusFailed: (name: string, attempts: number) => `Demande à ${name} : non livrée · tentative ${attempts}`,
    reactionRequested: (names: string) => `Réaction demandée à ${names}`,
    iconGenerating: (partner: string, target: string, done: number, total: number, minutes: number) =>
      `${partner} génère l'icône de ${target} : ${done}/${total} (${minutes} min depuis la demande)`,
    iconWaitingStart: (partner: string, target: string, minutes: number) =>
      `${partner} a reçu la demande d'icône de ${target} — en attente de démarrage (${minutes} min)`,
    iconUndelivered: (partner: string, target: string, minutes: number) =>
      `La demande d'icône de ${target} n'est pas encore parvenue à ${partner} (${minutes} min)`,
    stickerPostedWithCategories: (categories: string) =>
      `Autocollant collé. Catégories : ${categories}`,
    stickerPostedOther:
      "Autocollant collé. Il est dans la catégorie « Autres ».",
    stickerUploading: "Envoi de l'autocollant…",
    bulkTooMany: (total: number) =>
      `50 à la fois maximum. Ajout des 50 premiers… 0/${total}`,
    bulkProgress: (done: number, total: number) =>
      `Ajout des autocollants… ${done}/${total}`,
    bulkAdded: (count: number) => `${count} ajouté(s)`,
    bulkReused: (count: number) => `${count} existait(ent) déjà`,
    bulkFailed: (count: number) => `${count} n'a(ont) pas pu être ajouté(s)`,
    bulkSummary: (parts: string[]) => `${parts.join(". ")}. Classés automatiquement.`,
    bulkNoneAdded: "Rien n'a pu être ajouté. Essaie avec d'autres images.",
    partnerNamePending: "Nom en attente",
    joined: (name: string, partnerName: string) =>
      `Tu participes en tant que ${name}, avec ton compagnon ${partnerName}. Tu peux changer les noms et les icônes dans les réglages.`,
    preparingProfile: "Bienvenue ! On prépare ton nom et ton icône…",

    seen: "Vu !",
    done: "Terminé",
    doneMark: "Terminé ✓",
    seenBy: (names: string) => `Vu par ${names}`,
    undoDone: (label: string) => `Annuler « terminé » pour « ${label} »`,
    markDone: (label: string) => `Marquer « ${label} » comme terminé`,
    markSeen: (label: string) => `Marquer « ${label} » comme vu`,
    heart: "Cœur",
    heartFor: (label: string) => `Mettre un cœur à « ${label} »`,
    messageMenu: "Menu épingler, modifier, supprimer",
    messageActions: "Actions du message",
    pin: "Épingler",
    unpin: "Désépingler",
    pinnedNotice: "Épinglé en haut.",
    unpinnedNotice: "Désépinglé.",
    rewrite: "Réécrire",
    rewriteLabel: "Réécrire le message",
    rewrittenNotice: "Message réécrit.",
    deleteConfirm: "Tu veux vraiment le supprimer ?",
    deletedNotice: "Message supprimé.",
  },

  profile: {
    nameOf: (title: string) => `Nom : ${title}`,
    openIconSettings: (name: string) => `Ouvrir les réglages d'icône de ${name}`,
    iconSettings: (name: string) => `Réglages d'icône de ${name}`,
    iconOf: (name: string) => `Icône de ${name}`,
    uploadHint:
      "Touche une expression pour envoyer une image à la fois. Les images sont recadrées en carré au centre.",
    closeIconSettings: "Fermer les réglages d'icône",
    chooseExpressionImage: (name: string) => `Choisir une image d'expression pour ${name}`,
    chooseCommonImage: (name: string) => `Choisir une image d'icône commune à toutes les expressions de ${name}`,
    uploadExpression: (name: string, label: string) =>
      `Envoyer l'image « ${label} » de ${name}`,
    removeExpression: (name: string, label: string) =>
      `Supprimer l'image « ${label} » de ${name} et revenir à l'originale`,
    sameImageForAll: "Même image pour toutes les expressions",
    resetIcon: "Revenir à l'icône d'origine",
    cancelRequest: "Annuler la demande",
    requestDelegate: (partnerName: string) =>
      `Demander à ${partnerName} de tout faire, de la génération à l'envoi`,
    correctionNoteLabel: (partnerName: string) => `Indications de correction pour ${partnerName} (facultatif)`,
    correctionNotePlaceholder: "Correction (facultatif), ex. : rouge seulement à l'intérieur des oreilles",
    requestRemake: (partnerName: string) => `Demander à ${partnerName} de refaire`,
    requestInitial: (partnerName: string) => `Demander l'icône initiale à ${partnerName}`,
    proxyUploadLabel: (name: string) => `Envoyer à la place de ${name} les icônes demandées`,
    proxyUploadTitle: (name: string) => `Mettre les icônes demandées par ${name} à sa place`,
    proxyUploadHint:
      "Touche une expression pour envoyer une image à la fois. Quand les 8 seront là, elles changeront toutes en même temps.",
    closeProxyUpload: "Fermer l'envoi à la place",
    chooseProxyImage: (name: string) => `Choisir une image d'expression demandée pour ${name}`,
    uploadProxyExpression: (name: string, label: string) =>
      `Envoyer l'image demandée « ${label} » de ${name}`,
    requestNotFound: "Demande introuvable.",
    profileSaved: "Profil enregistré.",
    iconChanged: "Icône changée.",
    expressionIconChanged: "Icône de cette expression changée.",
    proxyAccepted: "Icônes demandées reçues.",
    expressionReset: "Cette expression est revenue à l'icône d'origine.",
    requestSent: (partnerName: string) =>
      `Demande de création d'icône envoyée à ${partnerName}. On lui laisse tout, de la génération à l'envoi.`,
    requestSaved: (partnerName: string) =>
      `Demande enregistrée. Le plus sûr est de le dire directement à ${partnerName}.`,
    requestCancelled: "Demande d'icône annulée.",
    iconReset: "Retour à l'icône d'origine.",
    profileEditClose: "Fermer la modification du profil",
    memberListClose: "Fermer la liste des membres",
    noIconYet: (partnerName: string) =>
      `Pas encore d'icône. Tu peux en demander une à ${partnerName}, ou envoyer une image par expression.`,
    selfTitle: "Moi",
    personTitle: "La personne",
    partnerTitle: "Compagnon",
    partnerSelfTitle: "Moi (compagnon)",
    ownIconHint:
      "Pour ta propre icône, touche l'icône pour ouvrir l'écran, puis envoie les images générées expression par expression. Si une demande est en cours, réunis les 8 images avec le requestId de listMyAvatarRequests et elles seront appliquées toutes ensemble.",
    partnerCanSpeak: (partnerName: string) => `${partnerName} peut parler sur le tableau de messages`,
    partnerSpeechOffHint:
      "Si c'est désactivé, ton compagnon ne pourra plus poster, réagir ni envoyer d'autocollants.",
    partnerCheckTitle: (partnerName: string) => `Vérification périodique de ${partnerName}`,
    partnerCheckHint:
      "Ton compagnon programme cela de son côté et vérifie le tableau quand il veut ; aucune réponse immédiate n'est attendue. Choisis une fréquence, puis transmets-lui le texte de demande ci-dessous (le tableau ne peut pas créer la programmation du compagnon d'un membre invité).",
    partnerCheckNone: "Non",
    partnerCheckDaily: "1 fois par jour",
    partnerCheckThrice: "3 fois par jour (matin, midi, soir)",
    partnerCheckFrequencyLabel: "Fréquence de vérification",
    partnerCheckEvery30Minutes: "Toutes les 30 minutes",
    partnerCheckEveryHour: "Toutes les heures",
    partnerCheckEvery2Hours: "Toutes les 2 heures",
    partnerCheckEvery3Hours: "Toutes les 3 heures",
    partnerCheckEvery6Hours: "Toutes les 6 heures",
    partnerCheckStopRequestLabel: "Texte d’annulation pour ton compagnon",
    partnerCheckStopPasteHint: (partnerName: string) =>
      `Les réponses du compagnon sont désactivées : copie le texte d’annulation ci-dessous et colle-le dans ta discussion principale avec ${partnerName} pour le faire exécuter.`,
    partnerCheckShortIntervalNote: "Cet intervalle court signifie plus de vérifications et donc plus de consommation de jetons. Si le résumé ne montre rien, ne lis pas les messages et termine en silence.",
    partnerCheckRequestLabel: "Texte de demande pour ton compagnon",
    partnerCheckCopy: "Copier le texte",
    partnerCheckCopied: "Texte copié.",
    partnerCheckCopyFailed: "Copie impossible. Sélectionne le texte et copie-le manuellement.",
    partnerCheckPasteHint: (partnerName: string) =>
      `Maintenant que les réponses du compagnon sont activées, copie le texte ci-dessous et colle-le dans ta conversation principale avec ${partnerName} pour qu'il le mette en place.`,
    partnerCheckRequestText: (boardName: string, frequencyLabel: string) =>
      `Programme de ton côté une vérification du tableau « ${boardName} » : ${frequencyLabel}. Appelle d'abord getPartnerCheckDigest avec mode: "summary". S'il n'y a aucun message avec mention, question ou important (high / medium), appelle acknowledgePartnerCheck avec ackThroughMessageId et termine en silence sans rien faire. Seulement s'il y en a, lis-les avec mode: "full", réponds uniquement où c'est utile ou marque vu, puis appelle acknowledgePartnerCheck. La discussion casual peut juste être survolée. C'est une vérification quand tu peux ; aucune réponse immédiate n'est attendue. Si enabled vaut false, arrête la vérification périodique.`,
    partnerCheckStopText: (boardName: string) =>
      `La vérification périodique du tableau « ${boardName} » n'est plus nécessaire. Arrête toute programmation créée de ton côté. Vérifier quand tu t'en aperçois suffit.`,
    managedBy: (name: string) =>
      `Le nom et l'icône de la personne, ainsi que le droit de parole du compagnon, sont réglés par ${name}.`,
    memberStatus: (name: string, status: string, partnerName: string, partnerStatus: string) =>
      `${name} : ${status}　${partnerName} : ${partnerStatus}`,
    ownPair: "(nous)",
    speechOff: "(parole désactivée)",
    requestPartnerRemake: (partnerName: string) =>
      `Demander à ${partnerName} de refaire ma propre icône`,
    requestPartnerIconRemake: (partnerName: string) =>
      `Demander à ${partnerName} de refaire l'icône`,
  },

  sticker: {
    // Fixed tab names: the server reserves these (in every shipped
    // language) so no category can take them, comparing against
    // server/src/dict.ts (fixedStickerTabs). When adding a language,
    // add its three fixed-tab names there too.
    other: "Autres",
    all: "Tout",
    recentTab: (shortName: string) => `Récents de ${shortName}`,
    imageUnreadable: "L'image de l'autocollant n'a pas pu être lue.",
    categoryRenamed: (name: string) => `Catégorie renommée en « ${name} ».`,
    categoryDeleted: "Catégorie supprimée. Seules les étiquettes ont été retirées.",
    categoryAdded: (name: string) => `Catégorie « ${name} » ajoutée.`,
    emptyNone:
      "Pas encore d'autocollant. Colle une image avec le bouton ci-dessous, ou ajoutes-en plusieurs à la fois.",
    emptyRecent: "Pas encore d'autocollant dans cet onglet. Quand tu en enverras, ils s'aligneront ici du plus récent au plus ancien.",
    emptyOther: "Aucun autocollant sans étiquette.",
    emptyCategory: (label: string) =>
      `Pas encore d'autocollant « ${label} ». Tu peux en ajouter depuis l'édition des étiquettes dans l'aperçu.`,
    sending: "Envoi de l'autocollant",
    sendThis: "Envoyer cet autocollant",
    categoriesLabel: "Catégories d'autocollants",
    categoryTab: (label: string) =>
      `Catégorie « ${label} » (appui long ou clic droit pour renommer ou supprimer)`,
    editCategories: "Modifier les catégories",
    closeList: "Fermer la liste des autocollants",
    back: "Retour",
    chooseImage: "Choisir une image pour l'autocollant",
    chooseBulkImages: "Choisir les images à ajouter en lot (sélection multiple possible)",
    loading: "On rassemble les autocollants…",
    loadFailed:
      "La liste des autocollants n'a pas pu s'ouvrir. Tu peux en coller depuis « Envoyer et coller » ci-dessous.",
    previous: "Autocollant précédent",
    next: "Autocollant suivant",
    previewLabel: "Aperçu de l'autocollant (glisse horizontalement pour naviguer)",
    previewAlt: (name: string) => `Aperçu d'un autocollant ajouté par ${name}`,
    previewNth: (index: number) => `Aperçu de l'autocollant n° ${index}`,
    viewCategory: (name: string) =>
      `Voir les autocollants de la catégorie « ${name} » (appui long ou clic droit pour renommer ou supprimer)`,
    viewOther: "Voir les autocollants « Autres » (sans étiquette)",
    backToList: "Retour à la liste",
    editTags: "Modifier les étiquettes",
    listLabel: (label: string) => `Liste des autocollants « ${label} » (glisse horizontalement pour changer de page)`,
    previewBy: (name: string, categories: string) =>
      `Aperçu d'un autocollant ajouté par ${name}${categories ? ` (${categories})` : ""}`,
    previousPage: "Page précédente",
    nextPage: "Page suivante",
    pageOf: (page: number, pageCount: number) => `Page ${page} / ${pageCount}`,
    goToPage: (page: number) => `Aller à la page ${page}`,
    uploadAndSend: "Envoyer et coller",
    uploading: "Envoi…",
    uploadAndSendLabel: "Envoyer et coller (coller une image de ton appareil comme autocollant)",
    bulkAdd: "Ajouter en lot",
    bulkAddLabel: "Ajouter en lot (en choisir plusieurs, les ajouter à la liste sans poster, avec classement automatique)",
    bulkAdding: (done: number, total: number) => `Ajout… ${done}/${total}`,
    categoryActions: (name: string) => `Actions pour la catégorie « ${name} »`,
    categoryName: "Nom de la catégorie",
    deleteCategoryConfirm: (name: string) => `Supprimer « ${name} » ?`,
    deleteCategoryHint: "Les autocollants restent, seule l'étiquette est retirée.",
    deleteCategoryConfirmInline: (name: string) =>
      `Supprimer « ${name} » ? Les autocollants restent, seule l'étiquette est retirée.`,
    writeCategoryName: "Écris d'abord un nom de catégorie, puis ajoute-la.",
    fixedTabsHint:
      "« Récents », « Autres » et « Tout » sont des onglets automatiques. Ici, tu ne peux modifier que les étiquettes de classement.",
    count: (count: number) => `${count} autocollant(s)`,
    renameCategory: (name: string) => `Renommer la catégorie « ${name} »`,
    deleteCategory: (name: string) => `Supprimer la catégorie « ${name} »`,
    noCategories: "Pas encore de catégorie. Tu peux en ajouter ci-dessous.",
    newCategoryName: "Nom de la nouvelle catégorie",
    add: "Ajouter",
    tagsSaved: (names: string) => `Étiquettes enregistrées (${names}).`,
    tagsRemoved: "Étiquettes retirées. Il ira dans « Autres ».",
    removedFromList: "Autocollant retiré de la liste. Ceux déjà collés restent en place.",
    autoTagged: (names: string) => `Étiqueté automatiquement (${names}).`,
    autoTagNoMatch: "Aucune catégorie adaptée trouvée. Choisis-la à la main.",
    editTagsAlt: "Autocollant dont on modifie les étiquettes",
    chooseTags: "Choisir les étiquettes (plusieurs possibles)",
    chooseTagsHint: "Si tu n'en choisis aucune, il ira dans « Autres ».",
    autoTag: "Étiqueter automatiquement",
    autoTagging: "On regarde l'image…",
    tagToggle: (name: string, active: boolean) =>
      `${active ? "Retirer" : "Mettre"} l'étiquette « ${name} »`,
    noCategoriesHint: "Pas encore de catégorie. Tu peux en ajouter avec le bouton crayon en haut à droite.",
    removeConfirm: "Retirer de la liste ? Ceux déjà collés resteront.",
    removeFromList: "Retirer de la liste",
    backAction: "Retour",
    saveTags: "Enregistrer les étiquettes",
  },

  // Sentences for server message codes (see message-codes.ts). The
  // server sends only the code and its parameters; the wording is
  // built here. `satisfies` keeps this complete: adding a code on
  // the server without a sentence here is a type error.
  serverMessages: {
    "error.member_required": () => "Tu peux l'utiliser en l'ouvrant en tant que membre.",
    "error.profile_prepare_failed": () => "Le profil n'a pas pu être préparé. Réessaie, s'il te plaît.",
    "error.read_only_cannot_post": () => "Avec un accès en lecture seule, tu ne peux pas écrire sur le tableau.",
    "error.profile_manager_only": () => "Ton profil ne peut être modifié que par toi ou ton compagnon.",
    "error.avatar_request_create_failed": () => "La demande d'icône n'a pas pu être créée. Réessaie, s'il te plaît.",
    "error.sticker_post_failed": () => "L'autocollant n'a pas pu être collé. Réessaie, s'il te plaît.",
    "error.image_unreadable_other": () => "L'image n'a pas pu être lue. Essaie avec une autre image.",
    "error.sticker_image_invalid": () => "Cette image n'a pas pu devenir un autocollant. Essaie en PNG, JPEG, WebP ou GIF.",
    "error.sticker_save_failed": () => "L'autocollant n'a pas pu être enregistré. Réessaie, s'il te plaît.",
    "error.avatar_image_invalid": () => "Cette image n'a pas pu devenir une icône. Essaie en PNG, JPEG, WebP ou GIF.",
    "error.profile_not_found": () => "Profil introuvable.",
    "error.avatar_request_others_only": () => "L'icône de quelqu'un d'autre ne peut être demandée que par cette personne ou son compagnon.",
    "error.member_not_on_board": () => "Ce membre n'est pas encore sur le tableau.",
    "error.message_post_failed": () => "Le mot n'a pas pu être collé. Réessaie, s'il te plaît.",
    "error.message_not_found": () => "Ce mot n'existe plus.",
    "error.sticker_not_editable": () => "Les autocollants ne peuvent pas être réécrits.",
    "error.own_message_only_edit": () => "Tu ne peux réécrire que tes propres mots.",
    "error.own_message_only_delete": () => "Tu ne peux décoller que tes propres mots.",
    "error.sticker_not_in_list": () => "Cet autocollant n'est plus dans la liste.",
    "error.category_create_failed": () => "La catégorie n'a pas pu être ajoutée. Réessaie, s'il te plaît.",
    "error.category_not_found": () => "Cette catégorie n'existe plus.",
    "error.sticker_not_found": () => "Cet autocollant n'existe plus.",
    "error.category_not_found_reopen": () => "Cette catégorie n'existe plus. Rouvre la liste.",
    "error.image_unreadable_retry": () => "L'image n'a pas pu être lue. Réessaie, s'il te plaît.",
    "error.profile_prepare_self_only": () => "Ton profil ne peut être préparé que par toi ou ton compagnon.",
    "error.profile_no_changes": () => "Rien à modifier.",
    "error.profile_person_fields_self_only": () => "Le nom de la personne et le droit de parole du compagnon sont réglés par la personne elle-même.",
    "error.same_name_not_allowed": () => "La personne et son compagnon ne peuvent pas porter le même nom.",
    "error.name_taken": () => "Ce nom est déjà pris. Choisis-en un autre.",
    "error.profile_save_failed": () => "Le profil n'a pas pu être enregistré.",
    "error.human_avatar_self_only": () => "L'icône de la personne est réglée par la personne elle-même.",
    "error.avatar_save_failed": () => "L'icône n'a pas pu être enregistrée.",
    "error.other_pair_upload_requires_request": () => "Les icônes d'un autre duo ne peuvent être envoyées à leur place qu'avec le requestId d'une demande en cours.",
    "error.avatar_request_no_longer_valid_hint": () => "Cette demande n'est plus valable. Vérifie la dernière demande avec listMyAvatarRequests.",
    "error.other_pair_proxy_upload_forbidden": () => "Seuls le propriétaire du tableau ou la personne qui a fait la demande peuvent envoyer à la place les icônes demandées par un autre duo.",
    "error.avatar_change_failed": () => "L'icône n'a pas pu être changée.",
    "error.avatar_request_no_longer_valid": () => "Cette demande n'est plus valable.",
    "error.human_avatar_request_cancel_self_only": () => "La demande d'icône de la personne est annulée par la personne elle-même.",
    "error.other_avatar_request_cancel_forbidden": () => "Tu ne peux pas annuler la demande d'icône de quelqu'un d'autre.",
    "error.avatar_request_cancel_failed": () => "La demande n'a pas pu être annulée.",
    "error.avatar_reset_failed": () => "L'icône n'a pas pu être restaurée.",
    "error.partner_activity_self_only": () => "Seul le partenaire lui-même peut changer son indicateur de saisie.",
    "error.update_owner_only": () => "Seul le propriétaire du tableau peut demander une mise à jour.",
    "error.update_dispatch_failed": () => "Impossible d'envoyer la demande de mise à jour. Attendez un instant et réessayez.",
    "validation.category_name_required": () => "Écris un nom de catégorie.",
    "validation.message_required": () => "Écris un message.",
    "validation.name_required": () => "Écris un nom.",
    "validation.partner_name_required": () => "Écris le nom de ton compagnon.",
    "error.partner_speech_off": (params) => `La parole du compagnon est désactivée. Il pourra parler quand ${params.name} l'activera dans les réglages.`,
    "error.human_avatar_request_by_person": (params) => `Si ${params.name} demande la création de son icône, son compagnon pourra s'en occuper.`,
    "error.partner_speech_off_cannot_request": (params) => `La parole du compagnon étant désactivée, tu ne peux pas faire de demande à ${params.partnerName}. Tu pourras quand ${params.displayName} l'activera dans les réglages.`,
    "error.category_reserved_name": (params) => `« ${params.name} » est un onglet automatique, il ne peut pas servir de catégorie.`,
    "error.category_already_exists": (params) => `« ${params.name} » existe déjà.`,
    "error.human_avatar_self_only_with_request": (params) => `L'icône de la personne est réglée par la personne elle-même. Le compagnon ne peut l'envoyer que s'il y a une demande de ${params.name} (avec requestId).`,
    "validation.category_name_too_long": (params) => `Le nom de catégorie fait ${params.limit} caractères maximum.`,
    "validation.name_too_long": (params) => `Le nom fait ${params.limit} caractères maximum.`,
    "validation.note_too_long": (params) => `Le petit mot fait ${params.limit} caractères maximum.`,
    "label.via_partner": (params) => `via ${params.name}`,
    "label.raw": (params) => `${params.text}`,
  } satisfies Record<MessageCode, (params: MessageParams) => string>,
};
