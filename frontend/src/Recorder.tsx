import { useEffect, useRef, useState } from 'react'
import { saveNote, SaveNoteError } from './api'
import { enqueue, newId, removeItem, markBlocked, markInFlight, clearInFlight } from './offlineQueue'
import EmptyRecordingDialog from './EmptyRecordingDialog'
import { AudioLevelMonitor } from './audioLevel'
import { requestCoords, settleCoords, type Coords } from './location'
import { useWakeLock } from './useWakeLock'
import { extensionFor, pickMimeType } from './audioFormat'
import { useT, type MessageKey } from './i18n'

// 'starting': esperando el micrófono, que puede tardar lo que tarde el aviso de permiso.
type Status = 'idle' | 'starting' | 'recording' | 'saving' | 'error'

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

interface Props {
  onSaved: () => void
  onWrite: () => void
  onRecordingChange: (recording: boolean) => void
}

export default function Recorder({ onSaved, onWrite, onRecordingChange }: Props) {
  const t = useT()
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<MessageKey | null>(null)
  const [showEmpty, setShowEmpty] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<number | null>(null)
  const audioLevelRef = useRef<AudioLevelMonitor | null>(null)
  const coordsRef = useRef<Promise<Coords | null> | null>(null)

  useWakeLock(status === 'recording')

  const recording = status === 'starting' || status === 'recording'
  useEffect(() => onRecordingChange(recording), [recording, onRecordingChange])

  // Si la app deja de estar visible mientras se graba (pantalla bloqueada,
  // cambio de app), el sistema corta el micrófono. Se cierra la grabación en
  // ese momento, mientras el archivo todavía se puede terminar bien: en iOS un
  // mp4 cortado de golpe queda ilegible y la nota se pierde.
  useEffect(() => {
    if (status !== 'recording') return
    function handleHidden() {
      if (document.visibilityState === 'hidden') stop()
    }
    document.addEventListener('visibilitychange', handleHidden)
    return () => document.removeEventListener('visibilitychange', handleHidden)
  }, [status])

  async function start() {
    setError(null)
    setStatus('starting')

    // Se pide al arrancar para que el GPS tenga toda la grabación para
    // responder, y antes del micrófono para que el aviso de permiso de
    // ubicación no aparezca con la grabación ya en curso.
    coordsRef.current = requestCoords()

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError('recorder.micError')
      setStatus('idle')
      return
    }

    const mimeType = pickMimeType()
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
    chunksRef.current = []

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunksRef.current.push(e.data)
      }
    }
    recorder.onstop = () => handleStop(mimeType || recorder.mimeType)

    streamRef.current = stream
    mediaRecorderRef.current = recorder
    audioLevelRef.current = new AudioLevelMonitor(stream)
    recorder.start()
    setStatus('recording')

    setElapsedSeconds(0)
    timerRef.current = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1)
    }, 1000)
  }

  function stop() {
    mediaRecorderRef.current?.stop()
  }

  async function handleStop(mimeType: string) {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    streamRef.current?.getTracks().forEach((track) => track.stop())

    const hadSound = audioLevelRef.current?.hadSound() ?? true
    audioLevelRef.current?.dispose()
    audioLevelRef.current = null

    if (!hadSound) {
      // No se detectó energía de voz en ningún momento de la grabación: ni
      // siquiera vale la pena mandarla a Whisper.
      setShowEmpty(true)
      setStatus('idle')
      return
    }

    setStatus('saving')

    const effectiveType = mimeType || 'audio/webm'
    const blob = new Blob(chunksRef.current, { type: effectiveType })
    const ext = extensionFor(effectiveType)
    const filename = `recording.${ext}`
    const coords = await settleCoords(coordsRef.current)

    // Se persiste en IndexedDB ANTES de intentar la red, para que una falla dura
    // a mitad de subida (o cerrar la pestaña) nunca pierda la grabación.
    let queueId: string | null = null
    try {
      queueId = await enqueue(blob, filename, coords)
    } catch {
      // IndexedDB no disponible (navegación privada, cuota, etc.) — degrada a
      // envío directo best-effort en vez de bloquear la grabación.
    }

    // Mientras este envío directo está en vuelo, el loop de reintento de la
    // cola (visibilitychange/focus/online/intervalo) no debe tocar el mismo
    // ítem — si no, puede reenviarlo por su cuenta y la nota queda duplicada.
    if (queueId) markInFlight(queueId)
    try {
      const result = await saveNote(blob, filename, queueId ?? newId(), coords)
      if (queueId) await removeItem(queueId)
      if (result.text.trim()) {
        onSaved()
      } else {
        setShowEmpty(true)
      }
      setStatus('idle')
    } catch (err) {
      if (err instanceof SaveNoteError && err.retryable) {
        // Queda en la cola ('pending'); el loop de reintento (evento online /
        // intervalo de 30s / próxima apertura de la app) la va a recoger.
        setStatus('idle')
        return
      }

      if (err instanceof SaveNoteError && err.status === 413) {
        if (queueId) await markBlocked(queueId, 'TOO_LARGE')
        setError('recorder.tooLong')
        setStatus('error')
        return
      }

      if (err instanceof SaveNoteError && err.status === 422) {
        if (queueId) await markBlocked(queueId, 'UNREADABLE')
        setError('recorder.damaged')
        setStatus('error')
        return
      }

      if (err instanceof SaveNoteError && err.status === 401) {
        if (queueId) await markBlocked(queueId, 'AUTH_EXPIRED')
        setError('recorder.sessionExpired')
        setStatus('error')
        return
      }

      setError('recorder.saveFailed')
      setStatus('error')
    } finally {
      if (queueId) clearInFlight(queueId)
    }
  }

  function handleClick() {
    if (status === 'recording') {
      stop()
    } else if (status === 'idle' || status === 'error') {
      start()
    }
  }

  return (
    <div className="recorder">
      {error && <p className="recorder-error">{t(error)}</p>}
      <div className="recorder-row">
        {status === 'recording' ? (
          <span className="recorder-listening">{t('recorder.listening')}</span>
        ) : (
          <button className="write-button" onClick={onWrite} disabled={status === 'saving' || status === 'starting'} aria-label={t('recorder.write')}>
            <PencilIcon />
          </button>
        )}
        <button
          className={`record-button record-button--${status}`}
          onClick={handleClick}
          disabled={status === 'saving'}
          aria-label={status === 'recording' ? t('recorder.stop') : t('recorder.record')}
        >
          <MicIcon />
        </button>
        <span className="recorder-timer">{status === 'recording' && formatDuration(elapsedSeconds)}</span>
      </div>
      <span className="recorder-label">{status === 'error' && t('recorder.tapToRetry')}</span>
      {showEmpty && <EmptyRecordingDialog onClose={() => setShowEmpty(false)} />}
    </div>
  )
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function MicIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="28"
      height="28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  )
}
