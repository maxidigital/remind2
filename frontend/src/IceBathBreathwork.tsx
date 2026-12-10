import { useEffect, useRef, useState } from 'react'
import { useWakeLock } from './useWakeLock'
import { useT, type MessageKey } from './i18n'
import { BREATHS_RANGE, loadPrefs, PACE_MS, ROUNDS_RANGE, savePrefs, type Pace } from './breathworkPrefs'
import { unlockAudio, playPhaseChange, playRetentionPing, playDoubleTapConfirm, playFinalAlarm } from './breathworkSounds'

type Phase = 'idle' | 'breathing' | 'retention' | 'recovery' | 'done'
type BreathStage = 'inhale' | 'exhale'

const PACES: { id: Pace; label: MessageKey }[] = [
  { id: 'slow', label: 'breathwork.paceSlow' },
  { id: 'medium', label: 'breathwork.paceMedium' },
  { id: 'fast', label: 'breathwork.paceFast' },
]

const RETENTION_PING_SECONDS = 30
const RECOVERY_SECONDS = 15

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

interface Props {
  onBack: () => void
}

export default function IceBathBreathwork({ onBack }: Props) {
  const t = useT()
  const [prefs, setPrefs] = useState(loadPrefs)
  const [phase, setPhase] = useState<Phase>('idle')
  const [round, setRound] = useState(1)
  const [breathStage, setBreathStage] = useState<BreathStage>('inhale')
  const [breathCount, setBreathCount] = useState(0)
  const [retentionSeconds, setRetentionSeconds] = useState(0)
  const [recoverySeconds, setRecoverySeconds] = useState(RECOVERY_SECONDS)

  const roundRef = useRef(1)
  const breathCountRef = useRef(0)
  const breathTimerRef = useRef<number | null>(null)
  const retentionIntervalRef = useRef<number | null>(null)

  useWakeLock(phase === 'breathing' || phase === 'retention' || phase === 'recovery')

  // Limpieza al desmontar (ej. si se toca "volver" en medio de una fase):
  // el timeout de respiración no vive dentro de un efecto propio, así que no
  // se limpia solo.
  useEffect(() => {
    return () => {
      if (breathTimerRef.current !== null) window.clearTimeout(breathTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (phase !== 'retention') return
    setRetentionSeconds(0)
    retentionIntervalRef.current = window.setInterval(() => {
      setRetentionSeconds((s) => {
        const next = s + 1
        if (next % RETENTION_PING_SECONDS === 0) playRetentionPing()
        return next
      })
    }, 1000)
    return () => {
      if (retentionIntervalRef.current !== null) {
        window.clearInterval(retentionIntervalRef.current)
        retentionIntervalRef.current = null
      }
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'recovery') return
    setRecoverySeconds(RECOVERY_SECONDS)
    let remaining = RECOVERY_SECONDS
    const intervalId = window.setInterval(() => {
      remaining -= 1
      setRecoverySeconds(remaining)
      if (remaining > 0) return
      window.clearInterval(intervalId)
      if (roundRef.current < prefs.rounds) {
        playPhaseChange()
        roundRef.current += 1
        setRound(roundRef.current)
        startBreathing()
      } else {
        playFinalAlarm()
        setPhase('done')
      }
    }, 1000)
    return () => window.clearInterval(intervalId)
  }, [phase])

  function scheduleBreathStage(stage: BreathStage) {
    setBreathStage(stage)
    breathTimerRef.current = window.setTimeout(() => {
      if (stage === 'exhale') {
        breathCountRef.current += 1
        setBreathCount(breathCountRef.current)
        if (breathCountRef.current >= prefs.breaths) {
          playPhaseChange()
          setPhase('retention')
          return
        }
        scheduleBreathStage('inhale')
      } else {
        scheduleBreathStage('exhale')
      }
    }, PACE_MS[prefs.pace])
  }

  function startBreathing() {
    breathCountRef.current = 0
    setBreathCount(0)
    setPhase('breathing')
    scheduleBreathStage('inhale')
  }

  function handleStart() {
    unlockAudio()
    savePrefs(prefs)
    roundRef.current = 1
    setRound(1)
    startBreathing()
  }

  function handleRetentionDoubleClick() {
    if (phase !== 'retention') return
    if (retentionIntervalRef.current !== null) {
      window.clearInterval(retentionIntervalRef.current)
      retentionIntervalRef.current = null
    }
    playDoubleTapConfirm()
    setPhase('recovery')
  }

  return (
    <div className="breathwork">
      <button className="breathwork-back" onClick={onBack} aria-label={t('common.back')}>
        <BackIcon />
      </button>

      {phase === 'idle' && (
        <div className="breathwork-idle">
          <p className="breathwork-title">Ice Bath Breathwork</p>
          <div className="settings-options breathwork-prefs">
            <Stepper
              label={t('breathwork.rounds')}
              value={prefs.rounds}
              range={ROUNDS_RANGE}
              onChange={(rounds) => setPrefs({ ...prefs, rounds })}
            />
            <Stepper
              label={t('breathwork.breaths')}
              value={prefs.breaths}
              range={BREATHS_RANGE}
              onChange={(breaths) => setPrefs({ ...prefs, breaths })}
            />
            <div className="breathwork-pref" role="radiogroup" aria-label={t('breathwork.pace')}>
              <span>{t('breathwork.pace')}</span>
              <div className="pace-options">
                {PACES.map(({ id, label }) => (
                  <button
                    key={id}
                    className={`pace-option${prefs.pace === id ? ' pace-option--selected' : ''}`}
                    role="radio"
                    aria-checked={prefs.pace === id}
                    onClick={() => setPrefs({ ...prefs, pace: id })}
                  >
                    {t(label)}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button className="btn btn-primary" onClick={handleStart}>
            {t('breathwork.start')}
          </button>
        </div>
      )}

      {prefs.rounds > 1 && (phase === 'breathing' || phase === 'retention' || phase === 'recovery') && (
        <p className="breathwork-round">{t('breathwork.round', { round, total: prefs.rounds })}</p>
      )}

      {phase === 'breathing' && (
        <div className="breathwork-stage">
          <div className="breath-circle-wrap">
            <div
              className="breath-circle breath-circle--animated"
              style={{
                transform: breathStage === 'inhale' ? 'scale(1)' : 'scale(0.4)',
                transitionDuration: `${PACE_MS[prefs.pace]}ms`,
              }}
            />
            <span className="breath-count">{breathCount}</span>
          </div>
          <p className="breathwork-hint">{breathStage === 'inhale' ? t('breathwork.inhale') : t('breathwork.exhale')}</p>
        </div>
      )}

      {phase === 'retention' && (
        <div className="breathwork-stage">
          <div className="breath-circle breath-circle--static" onDoubleClick={handleRetentionDoubleClick}>
            <span className="breath-count">{formatDuration(retentionSeconds)}</span>
          </div>
          <p className="breathwork-hint">{t('breathwork.retain')}</p>
        </div>
      )}

      {phase === 'recovery' && (
        <div className="breathwork-stage">
          <div className="breath-circle breath-circle--static">
            <span className="breath-count">{recoverySeconds}</span>
          </div>
          <p className="breathwork-hint">{t('breathwork.recover')}</p>
        </div>
      )}

      {phase === 'done' && (
        <div className="breathwork-idle">
          <p className="breathwork-title">{t('breathwork.done')}</p>
          <button className="btn btn-primary" onClick={onBack}>
            {t('common.back')}
          </button>
        </div>
      )}
    </div>
  )
}

interface StepperProps {
  label: string
  value: number
  range: { min: number; max: number; step: number }
  onChange: (value: number) => void
}

function Stepper({ label, value, range, onChange }: StepperProps) {
  const t = useT()
  return (
    <div className="breathwork-pref" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="stepper">
        <button
          className="stepper-button"
          aria-label={t('breathwork.decrease')}
          disabled={value <= range.min}
          onClick={() => onChange(value - range.step)}
        >
          −
        </button>
        <span className="stepper-value">{value}</span>
        <button
          className="stepper-button"
          aria-label={t('breathwork.increase')}
          disabled={value >= range.max}
          onClick={() => onChange(value + range.step)}
        >
          +
        </button>
      </div>
    </div>
  )
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  )
}
