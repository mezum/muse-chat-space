// Spanish dictionary table. ja.ts is the source of truth for the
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

export const esDict: Dict = {
  common: {
    cancel: "Mejor no",
    close: "Cerrar",
    delete: "Borrar",
    deleteAction: "Eliminar",
    save: "Guardar",
    saveAction: "Guardar",
    saving: "Guardando…",
    processing: "Un momento…",
    requesting: "Pidiendo…",
    rename: "Cambiar nombre",
    listSeparator: ", ",
    genericError: "Algo no salió bien. Inténtalo otra vez.",
    imageUnreadable: "No se pudo leer esa imagen. Prueba con otra.",
    imagePrepareFailed: "No se pudo preparar la imagen. Inténtalo otra vez.",
  },

  // The eight expressions, keyed by the value stored on each message.
  expressions: {
    normal: "Normal",
    smile: "Sonriendo",
    excited: "Emocionado",
    surprised: "Sorprendido",
    sleepy: "Con sueño",
    troubled: "Preocupado",
    love: "Enamorado",
    tired: "Cansado",
  },
  expressionPicker: {
    groupLabel: "Elegir una expresión",
    choose: (label: string) => `Poner la expresión «${label}»`,
    chooseCurrent: (label: string) => `Elegir una expresión (ahora «${label}»)`,
    chooseFor: (name: string) => `Elegir la expresión de ${name}`,
    avatarAlt: (name: string, label: string) => `${name} (${label})`,
  },

  // Icon-request progress: one status word only.
  iconStatus: {
    initial: "Sin empezar",
    requested: "Pedido",
    generating: (done: number, total: number) => `Generando: ${done}/${total}`,
    replacing: "Cambiando",
    replaced: "Cambiado",
  },

  date: {
    locale: "es",
    today: "Hoy",
    yesterday: "Ayer",
    monthDay: (month: number, day: number, weekday: string) => {
      const months = [
        "enero", "febrero", "marzo", "abril", "mayo", "junio",
        "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
      ];
      return `${weekday}, ${day} de ${months[month - 1] ?? month}`;
    },
    yearMonthDay: (year: number, base: string) => `${base} de ${year}`,
  },

  board: {
    title: "Tablón de mensajes",
    settings: "Ajustes",
    settingsMenu: "Menú de ajustes",
    templateAbout: (version: string) => `muse-chat-space v${version}`,
    updateBoard: "Actualizar",
    updateBoardConfirm: "¿Solicitar la actualización a la última versión?",
    updateRequested: "Actualización solicitada.",
    jumpToLatest: "Ir al mensaje más reciente",
    markSeenUpToHere: "Marcar como leído hasta aquí",
    markDoneUpToHere: "Marcar como hecho hasta aquí",
    markedUpToHere: (count: number) => `Se marcaron ${count} mensajes hasta aquí como leídos/hechos.`,
    profileEdit: "Editar perfil",
    partnerSpeech: "Permiso de habla del compañero",
    memberList: "Miembros",
    language: "Idioma",
    languageItem: (name: string) => `Idioma: ${name}`,
    languageTitle: "Elegir un idioma",
    languageClose: "Cerrar la elección de idioma",
    hideSeen: "Ocultar vistos / hechos",
    hideSeenNowHiding: "Ocultar vistos / hechos (ahora ocultos)",
    hideSeenNowShowing: "Ocultar vistos / hechos (ahora visibles)",
    pinned: "Fijados",
    pinnedCount: (count: number) => ` ${count}`,
    pinnedNow: "Fijado",
    authorPrefix: (name: string) => `${name}: `,
    actorLabel: (name: string) => `(${name})`,
    sticker: "Pegatina",
    stickerAlt: (name: string) => `Pegatina de ${name}`,
    messagesLabel: "Mensajes",
    loadingMessages: "Reuniendo los mensajes…",
    openFailed: "No se pudo abrir el tablón. Espera un poco e inténtalo otra vez.",
    reopen: "Abrir otra vez",
    emptyTitle: "Todavía no hay mensajes",
    membersOnlyTitle: "Solo pueden verlo los miembros de este tablón",
    noVisibleTitle: "No hay mensajes para mostrar",
    emptyHint:
      "Envía la primera notita desde el cuadro de abajo. Los compañeros de todos también pueden escribir aquí.",
    membersOnlyHint:
      "Ábrelo como miembro con acceso, o a través del Muse compañero de ese miembro, para ver los mensajes.",
    hiddenHint: "Toca el botón del ojo de arriba a la derecha para ver también los mensajes ocultos.",
    partnerSpeechOff: (name: string) =>
      `La voz del compañero está desactivada. ${name} puede activarla en Ajustes para que pueda hablar.`,
    composerLabel: "Mensaje",
    composerPlaceholder: "Escribe un mensaje",
    composerHint: "Toca tu icono para cambiar de expresión.",
    composerHintShortcut: "Shift + Enter para enviar.",
    sendingMessage: "Enviando…",
    sendFailed: "No se pudo enviar",
    resendMessage: "Reenviar",
    discardMessage: "Descartar",
    chooseSticker: "Elegir una pegatina",
    sendMessage: "Enviar mensaje",
    cannotWrite:
      "Aquí no puedes escribir. Abre el tablón como miembro para enviar mensajes.",
    writeFirst: "Escribe un mensaje antes de enviarlo.",
    importantNotified:
      "Marcado como importante: se avisa enseguida a la pareja propietaria y el compañero de cada demás participante le avisará en su revisión periódica.",
    typing: (name: string) => `${name} está escribiendo…`,
    reactionUndelivered: (name: string) => `Es posible que la solicitud a ${name} no se haya entregado`,
    resendReaction: "Reenviar",
    reactionRequested: (names: string) => `Se pidió a ${names} que reaccione`,
    iconGenerating: (partner: string, target: string, done: number, total: number, minutes: number) =>
      `${partner} está generando el icono de ${target}: ${done}/${total} (${minutes} min desde la solicitud)`,
    iconWaitingStart: (partner: string, target: string, minutes: number) =>
      `${partner} recibió la solicitud del icono de ${target}; esperando a que empiece (${minutes} min)`,
    iconUndelivered: (partner: string, target: string, minutes: number) =>
      `La solicitud del icono de ${target} aún no llegó a ${partner} (${minutes} min)`,
    stickerPostedWithCategories: (categories: string) =>
      `Pegatina puesta. Categorías: ${categories}`,
    stickerPostedOther:
      "Pegatina puesta. Quedó guardada en «Otros».",
    stickerUploading: "Subiendo la pegatina…",
    bulkTooMany: (total: number) =>
      `Hasta 50 de una vez. Añadiendo las primeras 50… 0/${total}`,
    bulkProgress: (done: number, total: number) =>
      `Añadiendo pegatinas… ${done}/${total}`,
    bulkAdded: (count: number) => `Se añadieron ${count}`,
    bulkReused: (count: number) => `${count} ya existían`,
    bulkFailed: (count: number) => `${count} no se pudieron añadir`,
    bulkSummary: (parts: string[]) => `${parts.join(". ")}. Clasificadas automáticamente.`,
    bulkNoneAdded: "No se pudo añadir ninguna. Prueba con otras imágenes.",
    partnerNamePending: "Nombre pendiente",
    joined: (name: string, partnerName: string) =>
      `Te uniste como ${name} con tu compañero ${partnerName}. Los nombres y los iconos se pueden cambiar en Ajustes.`,
    preparingProfile: "Encantado de conocerte. Preparando tu nombre y tu icono…",

    seen: "Visto",
    done: "Hecho",
    doneMark: "Hecho ✓",
    seenBy: (names: string) => `Visto por ${names}`,
    undoDone: (label: string) => `Deshacer «hecho» en «${label}»`,
    markDone: (label: string) => `Marcar «${label}» como hecho`,
    markSeen: (label: string) => `Marcar «${label}» como visto`,
    heart: "Corazón",
    heartFor: (label: string) => `Dar un corazón a «${label}»`,
    messageMenu: "Menú para fijar, editar y borrar",
    messageActions: "Acciones del mensaje",
    pin: "Fijar",
    unpin: "Desfijar",
    pinnedNotice: "Fijado arriba.",
    unpinnedNotice: "Ya no está fijado.",
    rewrite: "Reescribir",
    rewriteLabel: "Reescribir el mensaje",
    rewrittenNotice: "Mensaje reescrito.",
    deleteConfirm: "¿Seguro que lo borras?",
    deletedNotice: "Mensaje borrado.",
  },

  profile: {
    nameOf: (title: string) => `Nombre de ${title}`,
    openIconSettings: (name: string) => `Abrir los ajustes del icono de ${name}`,
    iconSettings: (name: string) => `Ajustes del icono de ${name}`,
    iconOf: (name: string) => `Icono de ${name}`,
    uploadHint:
      "Toca una expresión para subir las imágenes de una en una. Las imágenes se recortan en cuadrado desde el centro.",
    closeIconSettings: "Cerrar los ajustes del icono",
    chooseExpressionImage: (name: string) => `Elegir una imagen de expresión para ${name}`,
    chooseCommonImage: (name: string) => `Elegir una sola imagen de icono para todas las expresiones de ${name}`,
    uploadExpression: (name: string, label: string) =>
      `Subir la imagen «${label}» de ${name}`,
    removeExpression: (name: string, label: string) =>
      `Borrar la imagen individual «${label}» de ${name} y volver a la original`,
    sameImageForAll: "La misma imagen para todas las expresiones",
    resetIcon: "Volver al icono original",
    cancelRequest: "Cancelar el pedido",
    requestDelegate: (partnerName: string) =>
      `Pedir a ${partnerName} que se encargue de todo, desde generar hasta subir`,
    correctionNoteLabel: (partnerName: string) => `Correcciones para ${partnerName} (opcional)`,
    correctionNotePlaceholder: "Correcciones (opcional), p. ej. solo el interior de las orejas en rojo",
    requestRemake: (partnerName: string) => `Pedir a ${partnerName} que lo rehaga`,
    requestInitial: (partnerName: string) => `Pedir a ${partnerName} el primer icono`,
    proxyUploadLabel: (name: string) => `Subir en su lugar los iconos pedidos por ${name}`,
    proxyUploadTitle: (name: string) => `Poner por ${name} los iconos que pidió`,
    proxyUploadHint:
      "Toca una expresión para subir las imágenes de una en una. Cuando estén las 8, cambian todas a la vez.",
    closeProxyUpload: "Cerrar la subida de iconos pedidos",
    chooseProxyImage: (name: string) => `Elegir una imagen de expresión pedida para ${name}`,
    uploadProxyExpression: (name: string, label: string) =>
      `Subir la imagen pedida «${label}» de ${name}`,
    requestNotFound: "No se encontró ese pedido.",
    profileSaved: "Perfil guardado.",
    iconChanged: "Icono cambiado.",
    expressionIconChanged: "Se cambió el icono de esa expresión.",
    proxyAccepted: "Iconos pedidos aceptados.",
    expressionReset: "Esa expresión volvió al icono original.",
    requestSent: (partnerName: string) =>
      `Se pidió a ${partnerName} que haga el icono, desde generar hasta subir.`,
    requestSaved: (partnerName: string) =>
      `Pedido guardado. Si se lo cuentas directamente a ${partnerName}, seguro que le llega.`,
    requestCancelled: "Pedido de icono cancelado.",
    iconReset: "De vuelta al icono original.",
    profileEditClose: "Cerrar la edición del perfil",
    memberListClose: "Cerrar la lista de miembros",
    partnerSpeechClose: "Cerrar el permiso de habla del compañero",
    tourTitle: "Primeros pasos",
    tourNameTitle: "Nombres",
    tourNameDescription: "Revisa los nombres que tú y tu compañero usan en este tablón.",
    tourNotificationTitle: "Notificaciones",
    tourNotificationDescription: "Elige si tu compañero puede hablar, con qué frecuencia revisa y copia el texto de solicitud.",
    tourIconTitle: "Iconos",
    tourIconDescription: "Los iconos pueden esperar. Aquí tienes solo cómo configurarlos.",
    tourIconStep1: "Abre Ajustes (engranaje) arriba a la derecha y elige «Editar perfil»",
    tourIconStep2: "Toca tu icono o el de tu compañero",
    tourIconStep3: "Añade una imagen por expresión, usa una para todas o pide a tu compañero que cree un conjunto",
    tourBack: "Atrás",
    tourNext: "Siguiente",
    tourSkip: "Omitir",
    tourFinish: "Listo",
    tourStep: (current: number, total: number) => `${current} / ${total}`,
    noIconYet: (partnerName: string) =>
      `Todavía no hay icono. Puedes pedirlo a ${partnerName} o subir uno por cada expresión.`,
    selfTitle: "Tú",
    personTitle: "La persona",
    partnerTitle: "Compañero",
    partnerSelfTitle: "Tú (compañero)",
    ownIconHint:
      "Para poner tu propio icono, tócalo para abrir esta pantalla y sube una imagen generada para cada expresión. Cuando te haya llegado un pedido, reunir las 8 con el requestId de listMyAvatarRequests las aplica todas a la vez.",
    partnerCanSpeak: (partnerName: string) => `${partnerName} puede hablar en el tablón de mensajes`,
    partnerSpeechOffHint:
      "Si lo desactivas, tu compañero no podrá publicar, reaccionar ni enviar pegatinas.",
    partnerCheckTitle: (partnerName: string) => `Revisión periódica de ${partnerName}`,
    partnerCheckDaily: "1 vez al día",
    partnerCheckThrice: "3 veces al día (mañana, mediodía, noche)",
    partnerCheckFrequencyLabel: "Frecuencia de revisión",
    partnerCheckEvery30Minutes: "Cada 30 minutos",
    partnerCheckEveryHour: "Cada hora",
    partnerCheckEvery2Hours: "Cada 2 horas",
    partnerCheckEvery3Hours: "Cada 3 horas",
    partnerCheckEvery6Hours: "Cada 6 horas",
    partnerCheckStopRequestLabel: "Texto de cancelación para tu compañero",
    partnerCheckShortIntervalNote: "Este intervalo corto implica más revisiones y, por tanto, más consumo de tokens. Si el resumen no muestra nada, no leas los mensajes; termina en silencio.",
    partnerCheckRequestLabel: "Texto de solicitud para tu compañero",
    partnerCheckCopy: "Copiar el texto",
    partnerCheckCopied: "Texto copiado.",
    partnerCheckCopyFailed: "No se pudo copiar. Selecciona el texto y cópialo manualmente.",
    partnerCheckPasteHint: (partnerName: string) =>
      `Cuando cambies las respuestas del compañero, copia el texto de solicitud de abajo y envíalo en tu chat principal con ${partnerName}.`,
    partnerCheckRequestText: (boardName: string, frequencyLabel: string) =>
      `Programa en tu propio lado una revisión del tablón «${boardName}»: ${frequencyLabel}. Primero llama a getPartnerCheckDigest con mode: "summary". Si no hay mensajes con mención, preguntas o importantes (high / medium), llama a acknowledgePartnerCheck con ackThroughMessageId y termina en silencio sin hacer nada. Solo si los hay, léelos con mode: "full", responde solo donde haga falta o marca visto, y luego llama a acknowledgePartnerCheck. La charla casual basta con ojearla. Es una revisión cuando puedas; no se espera respuesta inmediata. Si enabled es false, detén la revisión periódica. Solo en mensajes con notifyPerson true, avisa también a tu persona en el chat principal, con autor y contenido.`,
    partnerCheckStopText: (boardName: string) =>
      `Ya no hace falta la revisión periódica del tablón «${boardName}». Detén cualquier programación que hayas creado en tu lado. Revisar cuando te des cuenta está bien.`,
    managedBy: (name: string) =>
      `${name} decide el nombre y el icono de la persona, y si el compañero puede hablar.`,
    memberStatus: (name: string, status: string, partnerName: string, partnerStatus: string) =>
      `${name}: ${status}  ${partnerName}: ${partnerStatus}`,
    ownPair: " (vosotros)",
    speechOff: " (sin voz)",
    requestPartnerRemake: (partnerName: string) =>
      `Pedir a ${partnerName} que rehaga mi icono`,
    requestPartnerIconRemake: (partnerName: string) =>
      `Pedir a ${partnerName} que rehaga el icono`,
  },

  sticker: {
    // Fixed tab names: the server reserves these (in every shipped
    // language) so no category can take them, comparing against
    // server/src/dict.ts (fixedStickerTabs). When adding a language,
    // add its three fixed-tab names there too.
    other: "Otros",
    all: "Todos",
    recentTab: (shortName: string) => `Recientes de ${shortName}`,
    imageUnreadable: "No se pudo leer la imagen de la pegatina.",
    categoryRenamed: (name: string) => `La categoría ahora se llama «${name}».`,
    categoryDeleted: "Categoría borrada. Solo se quitaron sus etiquetas de las pegatinas.",
    categoryAdded: (name: string) => `Categoría «${name}» añadida.`,
    emptyNone:
      "Todavía no hay pegatinas. Pon una imagen con el botón de abajo o añade varias de una vez.",
    emptyRecent: "Todavía no hay pegatinas en esta pestaña. Envía una y aparecerá aquí, de la más reciente a la más antigua.",
    emptyOther: "No hay pegatinas sin etiquetas.",
    emptyCategory: (label: string) =>
      `Todavía no hay pegatinas de «${label}». Puedes etiquetarlas desde el editor de etiquetas de la vista previa.`,
    sending: "Enviando la pegatina",
    sendThis: "Enviar esta pegatina",
    categoriesLabel: "Categorías de pegatinas",
    categoryTab: (label: string) =>
      `Categoría «${label}» (mantén pulsado o haz clic derecho para cambiar el nombre o borrarla)`,
    editCategories: "Editar categorías",
    closeList: "Cerrar la lista de pegatinas",
    back: "Volver un paso",
    chooseImage: "Elegir una imagen para convertirla en pegatina",
    chooseBulkImages: "Elegir imágenes para añadir en grupo (puedes elegir varias)",
    loading: "Reuniendo las pegatinas…",
    loadFailed:
      "No se pudo abrir la lista de pegatinas. Aun así puedes poner una con «Subir y enviar», abajo.",
    previous: "Pegatina anterior",
    next: "Pegatina siguiente",
    previewLabel: "Vista previa de la pegatina (desliza de lado para ir a la anterior o la siguiente)",
    previewAlt: (name: string) => `Vista previa de una pegatina añadida por ${name}`,
    previewNth: (index: number) => `Ver la pegatina número ${index}`,
    viewCategory: (name: string) =>
      `Ver las pegatinas de la categoría «${name}» (mantén pulsado o haz clic derecho para cambiar el nombre o borrarla)`,
    viewOther: "Ver las pegatinas de «Otros» (sin etiquetas)",
    backToList: "Volver a la lista",
    editTags: "Editar etiquetas",
    listLabel: (label: string) => `Lista de pegatinas de ${label} (desliza de lado para cambiar de página)`,
    previewBy: (name: string, categories: string) =>
      `Viendo una pegatina añadida por ${name}${categories ? ` (${categories})` : ""}`,
    previousPage: "Página anterior",
    nextPage: "Página siguiente",
    pageOf: (page: number, pageCount: number) => `Página ${page} / ${pageCount}`,
    goToPage: (page: number) => `Ir a la página ${page}`,
    uploadAndSend: "Subir y enviar",
    uploading: "Subiendo…",
    uploadAndSendLabel: "Subir y enviar (poner una imagen de este dispositivo como pegatina)",
    bulkAdd: "Añadir en grupo",
    bulkAddLabel: "Añadir en grupo (elige varias; solo se añaden a la lista, no se publican, y se clasifican automáticamente)",
    bulkAdding: (done: number, total: number) => `Añadiendo… ${done}/${total}`,
    categoryActions: (name: string) => `Acciones de la categoría «${name}»`,
    categoryName: "Nombre de la categoría",
    deleteCategoryConfirm: (name: string) => `¿Borrar «${name}»?`,
    deleteCategoryHint: "Las pegatinas se quedan; solo se quita la etiqueta.",
    deleteCategoryConfirmInline: (name: string) =>
      `¿Borrar «${name}»? Las pegatinas se quedan; solo se quita la etiqueta.`,
    writeCategoryName: "Escribe un nombre de categoría antes de añadirla.",
    fixedTabsHint:
      "Recientes, Otros y Todos son pestañas automáticas. Aquí solo se pueden editar las etiquetas de clasificación.",
    count: (count: number) => `${count}`,
    renameCategory: (name: string) => `Cambiar el nombre de la categoría «${name}»`,
    deleteCategory: (name: string) => `Borrar la categoría «${name}»`,
    noCategories: "Todavía no hay categorías. Puedes añadir una abajo.",
    newCategoryName: "Nombre de la nueva categoría",
    add: "Añadir",
    tagsSaved: (names: string) => `Etiquetas guardadas (${names}).`,
    tagsRemoved: "Etiquetas quitadas. Ahora queda en «Otros».",
    removedFromList: "Pegatina borrada de la lista. Las ya puestas se quedan como están.",
    autoTagged: (names: string) => `Etiquetada automáticamente (${names}).`,
    autoTagNoMatch: "No se encontró una categoría que encaje. Elige a mano, por favor.",
    editTagsAlt: "Pegatina cuyas etiquetas se están editando",
    chooseTags: "Elegir etiquetas (puedes elegir varias)",
    chooseTagsHint: "Si no eliges ninguna, queda en «Otros».",
    autoTag: "Etiquetar automáticamente",
    autoTagging: "Mirando la imagen…",
    tagToggle: (name: string, active: boolean) =>
      `${active ? "Quitar" : "Poner"} la etiqueta «${name}»`,
    noCategoriesHint: "Todavía no hay categorías. Puedes añadir una con el botón del lápiz de arriba a la derecha.",
    removeConfirm: "¿Borrarla de la lista? Las ya puestas se quedan.",
    removeFromList: "Borrar de la lista",
    backAction: "Volver",
    saveTags: "Guardar etiquetas",
  },

  // Sentences for server message codes (see message-codes.ts). The
  // server sends only the code and its parameters; the wording is
  // built here. `satisfies` keeps this complete: adding a code on
  // the server without a sentence here is a type error.
  serverMessages: {
    "error.member_required": () => "Abre el tablón como miembro para usar esto.",
    "error.profile_prepare_failed": () => "No se pudo preparar tu perfil. Inténtalo otra vez.",
    "error.read_only_cannot_post": () => "Con acceso de solo lectura no puedes escribir en el tablón.",
    "error.profile_manager_only": () => "Solo la propia persona o su compañero pueden cambiar su perfil.",
    "error.avatar_request_create_failed": () => "No se pudo crear el pedido de icono. Inténtalo otra vez.",
    "error.sticker_post_failed": () => "No se pudo poner la pegatina. Inténtalo otra vez.",
    "error.image_unreadable_other": () => "No se pudo leer la imagen. Prueba con otra.",
    "error.sticker_image_invalid": () => "Esa imagen no puede ser una pegatina. Prueba con PNG, JPEG, WebP o GIF.",
    "error.sticker_save_failed": () => "No se pudo guardar la pegatina. Inténtalo otra vez.",
    "error.avatar_image_invalid": () => "Esa imagen no puede ser un icono. Prueba con PNG, JPEG, WebP o GIF.",
    "error.profile_not_found": () => "No se encontró ese perfil.",
    "error.avatar_request_others_only": () => "Solo esa persona o su compañero pueden pedir su icono.",
    "error.member_not_on_board": () => "Ese miembro todavía no está en el tablón.",
    "error.message_post_failed": () => "No se pudo poner la nota. Inténtalo otra vez.",
    "error.message_not_found": () => "Esa nota ya no está.",
    "error.sticker_not_editable": () => "Las pegatinas no se pueden reescribir.",
    "error.own_message_only_edit": () => "Solo puedes reescribir tus propias notas.",
    "error.own_message_only_delete": () => "Solo puedes despegar tus propias notas.",
    "error.sticker_not_in_list": () => "Esa pegatina ya no está en la lista.",
    "error.category_create_failed": () => "No se pudo añadir la categoría. Inténtalo otra vez.",
    "error.category_not_found": () => "Esa categoría ya no está.",
    "error.sticker_not_found": () => "Esa pegatina ya no está.",
    "error.category_not_found_reopen": () => "Esa categoría ya no está. Vuelve a abrir la lista.",
    "error.image_unreadable_retry": () => "No se pudo leer la imagen. Inténtalo otra vez.",
    "error.profile_prepare_self_only": () => "Solo la propia persona o su compañero pueden preparar su perfil.",
    "error.profile_no_changes": () => "No hay nada que cambiar.",
    "error.profile_person_fields_self_only": () => "La propia persona decide su nombre y si su compañero puede hablar.",
    "error.same_name_not_allowed": () => "La persona y su compañero no pueden usar el mismo nombre.",
    "error.name_taken": () => "Ese nombre ya está en uso. Elige otro, por favor.",
    "error.profile_save_failed": () => "No se pudo guardar el perfil.",
    "error.human_avatar_self_only": () => "La persona pone su propio icono.",
    "error.avatar_save_failed": () => "No se pudo guardar el icono.",
    "error.other_pair_upload_requires_request": () => "Los iconos de otra pareja solo se pueden subir por ellos con el requestId de un pedido en curso.",
    "error.avatar_request_no_longer_valid_hint": () => "Ese pedido ya no es válido. Revisa los pedidos más recientes con listMyAvatarRequests.",
    "error.other_pair_proxy_upload_forbidden": () => "Solo quien es dueño del tablón o quien hizo el pedido puede subir por otra pareja los iconos que pidieron.",
    "error.avatar_change_failed": () => "No se pudo cambiar el icono.",
    "error.avatar_request_no_longer_valid": () => "Ese pedido ya no es válido.",
    "error.human_avatar_request_cancel_self_only": () => "La persona cancela su propio pedido de icono.",
    "error.other_avatar_request_cancel_forbidden": () => "No puedes cancelar el pedido de icono de otra persona.",
    "error.avatar_request_cancel_failed": () => "No se pudo cancelar el pedido.",
    "error.avatar_reset_failed": () => "No se pudo restaurar el icono.",
    "error.partner_activity_self_only": () => "Solo el propio compañero puede cambiar su indicador de escritura.",
    "error.update_owner_only": () => "Solo el propietario del tablero puede solicitar una actualización.",
    "error.update_dispatch_failed": () => "No se pudo enviar la solicitud de actualización. Espera un momento e inténtalo de nuevo.",
    "validation.category_name_required": () => "Escribe un nombre de categoría, por favor.",
    "validation.message_required": () => "Escribe un mensaje, por favor.",
    "validation.name_required": () => "Escribe un nombre, por favor.",
    "validation.partner_name_required": () => "Escribe el nombre de tu compañero, por favor.",
    "error.partner_speech_off": (params) => `La voz del compañero está desactivada. ${params.name} puede activarla en Ajustes para que pueda hablar.`,
    "error.human_avatar_request_by_person": (params) => `Para el icono de la propia persona, en cuanto ${params.name} haga el pedido, su compañero podrá encargarse.`,
    "error.partner_speech_off_cannot_request": (params) => `La voz del compañero está desactivada, así que no puedes pedírselo a ${params.partnerName}. ${params.displayName} puede activarla en Ajustes para permitir los pedidos.`,
    "error.category_reserved_name": (params) => `«${params.name}» es una pestaña automática, así que no se puede usar como categoría.`,
    "error.category_already_exists": (params) => `«${params.name}» ya existe.`,
    "error.human_avatar_self_only_with_request": (params) => `La persona pone su propio icono. Su compañero solo puede subirlo cuando ${params.name} haya hecho un pedido (con requestId).`,
    "validation.category_name_too_long": (params) => `Los nombres de categoría pueden tener hasta ${params.limit} caracteres.`,
    "validation.name_too_long": (params) => `Los nombres pueden tener hasta ${params.limit} caracteres.`,
    "validation.note_too_long": (params) => `Las notas pueden tener hasta ${params.limit} caracteres.`,
    "label.via_partner": (params) => `a través de ${params.name}`,
    "label.raw": (params) => `${params.text}`,
  } satisfies Record<MessageCode, (params: MessageParams) => string>,
};
