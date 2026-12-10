import { useSyncExternalStore } from 'react'

// Idioma de la interfaz, por dispositivo (localStorage), como el tema. No toca
// el contenido de las notas ni la transcripción: Whisper detecta el idioma solo.

export type Language = 'es' | 'en'

// Cada uno con su propio nombre, para reconocerlo aunque no se entienda el idioma actual.
export const LANGUAGES: { code: Language; name: string }[] = [
  { code: 'es', name: 'Español' },
  { code: 'en', name: 'English' },
]

const es = {
  'app.loading': 'Cargando…',

  'login.tagline': 'Grabá una nota de voz y se transcribe y guarda sola.',
  'login.signIn': 'Iniciar sesión con Google',

  'common.back': 'Volver',
  'common.cancel': 'Cancelar',
  'common.gotIt': 'Entendido',
  'common.save': 'Guardar',
  'common.saving': 'Guardando…',
  'common.saveFailed': 'No se pudo guardar. Probá de nuevo.',

  'about.version': 'Versión {version}',

  'settings.title': 'Ajustes',
  'settings.language': 'Idioma',
  'settings.appearance': 'Apariencia',
  'settings.darkMode': 'Modo oscuro',
  'settings.notes': 'Notas',
  'settings.location': 'Guardar ubicación',
  'settings.mood': 'Pregunta de ánimo',
  'settings.askMood': 'Preguntar cómo estoy',
  'settings.notifications': 'Notificaciones',

  'menu.label': 'Menú',
  'menu.openSpreadsheet': 'Abrir planilla',
  'menu.settings': 'Ajustes',
  'menu.logout': 'Salir',
  'menu.about': 'Acerca de...',

  'push.disableFailed': 'No se pudieron desactivar las notificaciones. Probá de nuevo.',
  'push.unsupported':
    'Este navegador no permite notificaciones. En iPhone, agregá la app a la pantalla de inicio ' +
    '(Compartir → Agregar a inicio), abrila desde ahí y activalas de nuevo.',
  'push.enabled': 'Notificaciones activadas. Te tiene que llegar una de prueba ahora.',
  'push.blocked': 'El permiso de notificaciones está bloqueado. Habilitalo en los ajustes del teléfono para esta app.',
  'push.changeFailed': 'No se pudieron cambiar las notificaciones. Probá de nuevo.',

  'switcher.notes': 'Mis notas',
  'switcher.breathwork': 'Breathwork',

  'notes.loading': 'Cargando notas…',
  'notes.empty': 'Grabá tu primera nota 🎙️',
  'notes.today': 'Hoy',
  'notes.yesterday': 'Ayer',

  'note.archive': 'Archivar',
  'note.delete': 'Eliminar',
  'note.share': 'Compartir',
  'note.edit': 'Editar',
  'note.copy': 'Copiar',
  'note.noColor': 'Sin color',
  'note.archiveQuestion': '¿Archivar esta nota?',
  'note.deleteQuestion': '¿Eliminar esta nota?',

  'color.coral': 'Color coral',
  'color.orange': 'Color naranja',
  'color.yellow': 'Color amarillo',
  'color.lime': 'Color lima',
  'color.green': 'Color verde',
  'color.cyan': 'Color cian',
  'color.blue': 'Color azul',
  'color.violet': 'Color violeta',
  'color.fuchsia': 'Color fucsia',

  'pending.sessionExpired': 'Sesión expirada',
  'pending.tooLong': 'Nota muy larga',
  'pending.damaged': 'Audio dañado',
  'pending.uploadFailed': 'No se pudo subir',
  'pending.waiting': 'Audio pendiente',
  'pending.retry': 'Reintentar',
  'pending.discard': 'Descartar',

  'recorder.micError': 'No se pudo acceder al micrófono.',
  'recorder.tooLong': 'La nota es muy larga para subirla. Grabá una más corta.',
  'recorder.damaged': 'La grabación quedó dañada y no se pudo transcribir.',
  'recorder.sessionExpired': 'Tu sesión expiró. Volvé a iniciar sesión.',
  'recorder.saveFailed': 'No se pudo guardar la nota. Se reintentará más tarde.',
  'recorder.listening': 'Escuchando',
  'recorder.write': 'Escribir nota',
  'recorder.stop': 'Detener grabación',
  'recorder.record': 'Grabar nota',
  'recorder.tapToRetry': 'Tocá para reintentar',
  'recorder.empty': 'La nota quedó vacía, no se detectó audio.',

  'editor.newNote': 'Nueva nota',
  'editor.editNote': 'Editar nota',
  'editor.placeholder': 'Escribí tu nota…',
  'editor.discardQuestion': '¿Descartar lo que escribiste?',
  'editor.discard': 'Descartar',
  'editor.heading': 'Título',
  'editor.subheading': 'Subtítulo',
  'editor.bold': 'Negrita',
  'editor.italic': 'Cursiva',
  'editor.strike': 'Tachado',
  'editor.bulletList': 'Lista con viñetas',
  'editor.numberedList': 'Lista numerada',

  'mood.question': '¿Cómo estás?',
  'mood.veryBad': 'Muy mal',
  'mood.bad': 'Mal',
  'mood.neutral': 'Normal',
  'mood.good': 'Bien',
  'mood.veryGood': 'Muy bien',
  'mood.noSound': 'No se escuchó nada. Probá de nuevo.',
  'mood.notUnderstood': 'No se entendió lo que dijiste. Probá de nuevo.',
  'mood.transcribeFailed': 'No se pudo transcribir. Probá de nuevo o escribilo.',
  'mood.transcribing': 'Transcribiendo…',
  'mood.commentPlaceholder': '¿Querés contar algo? (opcional)',
  'mood.stopDictatingLabel': 'Terminar mensaje de voz',
  'mood.dictateLabel': 'Dictar un mensaje de voz',
  'mood.stopDictating': 'Terminar',
  'mood.dictate': 'Dictar',
  'mood.notNow': 'Ahora no',

  'breathwork.rounds': 'Rondas',
  'breathwork.breaths': 'Respiraciones por ronda',
  'breathwork.pace': 'Ritmo',
  'breathwork.paceSlow': 'Lento',
  'breathwork.paceMedium': 'Medio',
  'breathwork.paceFast': 'Rápido',
  'breathwork.decrease': 'Menos',
  'breathwork.increase': 'Más',
  'breathwork.round': 'Ronda {round} de {total}',
  'breathwork.start': 'Comenzar',
  'breathwork.inhale': 'Inhalá',
  'breathwork.exhale': 'Exhalá',
  'breathwork.retain': 'Retené el aire — doble tap cuando quieras soltar',
  'breathwork.recover': 'Inhalá y sostené',
  'breathwork.done': 'Listo',
}

export type MessageKey = keyof typeof es

// Record<MessageKey, …>: si falta una traducción, no compila.
const en: Record<MessageKey, string> = {
  'app.loading': 'Loading…',

  'login.tagline': 'Record a voice note and it gets transcribed and saved on its own.',
  'login.signIn': 'Sign in with Google',

  'common.back': 'Back',
  'common.cancel': 'Cancel',
  'common.gotIt': 'Got it',
  'common.save': 'Save',
  'common.saving': 'Saving…',
  'common.saveFailed': "Couldn't save. Please try again.",

  'about.version': 'Version {version}',

  'settings.title': 'Settings',
  'settings.language': 'Language',
  'settings.appearance': 'Appearance',
  'settings.darkMode': 'Dark mode',
  'settings.notes': 'Notes',
  'settings.location': 'Save location',
  'settings.mood': 'Mood check-in',
  'settings.askMood': "Ask how I'm doing",
  'settings.notifications': 'Notifications',

  'menu.label': 'Menu',
  'menu.openSpreadsheet': 'Open spreadsheet',
  'menu.settings': 'Settings',
  'menu.logout': 'Log out',
  'menu.about': 'About...',

  'push.disableFailed': "Couldn't turn off notifications. Please try again.",
  'push.unsupported':
    "This browser doesn't allow notifications. On iPhone, add the app to your home screen " +
    '(Share → Add to Home Screen), open it from there and turn them on again.',
  'push.enabled': 'Notifications are on. You should get a test one now.',
  'push.blocked': 'Notification permission is blocked. Allow it for this app in your phone settings.',
  'push.changeFailed': "Couldn't change notifications. Please try again.",

  'switcher.notes': 'My notes',
  'switcher.breathwork': 'Breathwork',

  'notes.loading': 'Loading notes…',
  'notes.empty': 'Record your first note 🎙️',
  'notes.today': 'Today',
  'notes.yesterday': 'Yesterday',

  'note.archive': 'Archive',
  'note.delete': 'Delete',
  'note.share': 'Share',
  'note.edit': 'Edit',
  'note.copy': 'Copy',
  'note.noColor': 'No color',
  'note.archiveQuestion': 'Archive this note?',
  'note.deleteQuestion': 'Delete this note?',

  'color.coral': 'Coral',
  'color.orange': 'Orange',
  'color.yellow': 'Yellow',
  'color.lime': 'Lime',
  'color.green': 'Green',
  'color.cyan': 'Cyan',
  'color.blue': 'Blue',
  'color.violet': 'Violet',
  'color.fuchsia': 'Fuchsia',

  'pending.sessionExpired': 'Session expired',
  'pending.tooLong': 'Note too long',
  'pending.damaged': 'Damaged audio',
  'pending.uploadFailed': "Couldn't upload",
  'pending.waiting': 'Audio pending',
  'pending.retry': 'Retry',
  'pending.discard': 'Discard',

  'recorder.micError': "Couldn't access the microphone.",
  'recorder.tooLong': 'This note is too long to upload. Record a shorter one.',
  'recorder.damaged': "The recording was damaged and couldn't be transcribed.",
  'recorder.sessionExpired': 'Your session expired. Please sign in again.',
  'recorder.saveFailed': "Couldn't save the note. It will be retried later.",
  'recorder.listening': 'Listening',
  'recorder.write': 'Write a note',
  'recorder.stop': 'Stop recording',
  'recorder.record': 'Record a note',
  'recorder.tapToRetry': 'Tap to retry',
  'recorder.empty': 'The note came out empty, no audio was detected.',

  'editor.newNote': 'New note',
  'editor.editNote': 'Edit note',
  'editor.placeholder': 'Write your note…',
  'editor.discardQuestion': 'Discard what you wrote?',
  'editor.discard': 'Discard',
  'editor.heading': 'Heading',
  'editor.subheading': 'Subheading',
  'editor.bold': 'Bold',
  'editor.italic': 'Italic',
  'editor.strike': 'Strikethrough',
  'editor.bulletList': 'Bulleted list',
  'editor.numberedList': 'Numbered list',

  'mood.question': 'How are you?',
  'mood.veryBad': 'Very bad',
  'mood.bad': 'Bad',
  'mood.neutral': 'Okay',
  'mood.good': 'Good',
  'mood.veryGood': 'Very good',
  'mood.noSound': "Couldn't hear anything. Please try again.",
  'mood.notUnderstood': "Couldn't understand what you said. Please try again.",
  'mood.transcribeFailed': "Couldn't transcribe. Try again or type it.",
  'mood.transcribing': 'Transcribing…',
  'mood.commentPlaceholder': 'Anything you want to add? (optional)',
  'mood.stopDictatingLabel': 'Finish voice message',
  'mood.dictateLabel': 'Dictate a voice message',
  'mood.stopDictating': 'Finish',
  'mood.dictate': 'Dictate',
  'mood.notNow': 'Not now',

  'breathwork.rounds': 'Rounds',
  'breathwork.breaths': 'Breaths per round',
  'breathwork.pace': 'Pace',
  'breathwork.paceSlow': 'Slow',
  'breathwork.paceMedium': 'Medium',
  'breathwork.paceFast': 'Fast',
  'breathwork.decrease': 'Fewer',
  'breathwork.increase': 'More',
  'breathwork.round': 'Round {round} of {total}',
  'breathwork.start': 'Start',
  'breathwork.inhale': 'Inhale',
  'breathwork.exhale': 'Exhale',
  'breathwork.retain': 'Hold your breath — double tap when you want to release',
  'breathwork.recover': 'Inhale and hold',
  'breathwork.done': 'Done',
}

const MESSAGES: Record<Language, Record<MessageKey, string>> = { es, en }
const LOCALES: Record<Language, string> = { es: 'es-AR', en: 'en-US' }

const STORAGE_KEY = 're.mind2.language'

type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string

function translatorFor(language: Language): Translate {
  return (key, vars) =>
    MESSAGES[language][key].replace(/\{(\w+)\}/g, (match, name) => String(vars?.[name] ?? match))
}

const TRANSLATORS: Record<Language, Translate> = { es: translatorFor('es'), en: translatorFor('en') }

let current: Language = localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'es'
document.documentElement.lang = current

const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getLanguage(): Language {
  return current
}

export function setLanguage(language: Language): void {
  current = language
  localStorage.setItem(STORAGE_KEY, language)
  document.documentElement.lang = language
  shareWithServiceWorker(language)
  listeners.forEach((listener) => listener())
}

// El service worker arma el texto de la notificación y no puede leer
// localStorage, pero sí Cache Storage (ver sw.js).
function shareWithServiceWorker(language: Language): void {
  if (!('caches' in window)) return
  caches
    .open('re.mind2-settings')
    .then((cache) => cache.put('/language', new Response(language)))
    .catch(() => {})
}

export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, getLanguage)
}

/** Traductor del idioma actual; el componente se vuelve a dibujar si el idioma cambia. */
export function useT(): Translate {
  return TRANSLATORS[useLanguage()]
}

/** Para formatear fechas y horas. Quien la use tiene que dibujarse con useT o useLanguage. */
export function currentLocale(): string {
  return LOCALES[current]
}
