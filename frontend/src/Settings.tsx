import { useEffect, useId, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { LANGUAGES, setLanguage, useLanguage, useT, type MessageKey } from './i18n'
import { isLocationEnabled, setLocationEnabled } from './location'
import { isMoodEnabled, setMoodEnabled } from './mood'
import { disablePush, enablePush, isPushEnabled, isPushSupported } from './push'

interface Props {
  onClose: () => void
}

// Se superpone a la pantalla en vez de reemplazarla: así, abrirla en medio de
// una grabación no la corta.
export default function Settings({ onClose }: Props) {
  const t = useT()
  const language = useLanguage()
  // El tema inicial ya lo puso index.html, antes del primer dibujo.
  const [dark, setDark] = useState(() => document.documentElement.getAttribute('data-theme') === 'dark')
  const [locationOn, setLocationOn] = useState(isLocationEnabled)
  const [moodOn, setMoodOn] = useState(isMoodEnabled)
  const [pushOn, setPushOn] = useState(false)
  const [pushBusy, setPushBusy] = useState(false)
  const [notice, setNotice] = useState<MessageKey | null>(null)

  useEffect(() => {
    isPushEnabled()
      .then(setPushOn)
      .catch(() => {})
  }, [])

  function handleToggleTheme() {
    const theme = dark ? 'light' : 'dark'
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('re.mind2.theme', theme)
    setDark(!dark)
  }

  function handleToggleLocation() {
    setLocationEnabled(!locationOn)
    setLocationOn(!locationOn)
  }

  // Las notificaciones solo existen para la pregunta de ánimo: si se deja de
  // preguntar, se dan de baja también, o el servidor seguiría mandándolas.
  async function handleToggleMood() {
    const enabled = !moodOn
    setMoodEnabled(enabled)
    setMoodOn(enabled)
    if (enabled || !pushOn) return
    setPushBusy(true)
    try {
      await disablePush()
      setPushOn(false)
    } catch {
      setNotice('push.disableFailed')
    } finally {
      setPushBusy(false)
    }
  }

  async function handleTogglePush() {
    if (!isPushSupported()) {
      setNotice('push.unsupported')
      return
    }
    setPushBusy(true)
    try {
      if (pushOn) {
        await disablePush()
        setPushOn(false)
      } else if ((await enablePush()) === 'enabled') {
        setPushOn(true)
        setNotice('push.enabled')
      } else {
        setNotice('push.blocked')
      }
    } catch {
      setNotice('push.changeFailed')
    } finally {
      setPushBusy(false)
    }
  }

  return createPortal(
    <div className="editor-overlay" role="dialog" aria-modal="true" aria-label={t('settings.title')}>
      <header className="editor-header">
        <button className="settings-back" onClick={onClose} aria-label={t('common.back')}>
          <BackIcon />
        </button>
        <span className="editor-title">{t('settings.title')}</span>
      </header>

      <div className="settings-body">
        <Section title={t('settings.language')} role="radiogroup">
          {LANGUAGES.map(({ code, name }) => (
            <button
              key={code}
              className={`settings-option${language === code ? ' settings-option--selected' : ''}`}
              role="radio"
              aria-checked={language === code}
              lang={code}
              onClick={() => setLanguage(code)}
            >
              {name}
              {language === code && <CheckIcon />}
            </button>
          ))}
        </Section>

        <Section title={t('settings.appearance')}>
          <Switch label={t('settings.darkMode')} checked={dark} onToggle={handleToggleTheme} />
        </Section>

        <Section title={t('settings.notes')}>
          <Switch label={t('settings.location')} checked={locationOn} onToggle={handleToggleLocation} />
        </Section>

        <Section title={t('settings.mood')}>
          <Switch label={t('settings.askMood')} checked={moodOn} disabled={pushBusy} onToggle={handleToggleMood} />
          {moodOn && (
            <Switch
              label={t('settings.notifications')}
              checked={pushOn}
              disabled={pushBusy}
              onToggle={handleTogglePush}
            />
          )}
        </Section>
      </div>

      {notice && (
        <div className="confirm-backdrop" onClick={() => setNotice(null)}>
          <div className="confirm-dialog" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <p>{t(notice)}</p>
            <div className="confirm-buttons">
              <button className="confirm-cancel" onClick={() => setNotice(null)}>
                {t('common.gotIt')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

function Section({ title, role = 'group', children }: { title: string; role?: string; children: ReactNode }) {
  const headingId = useId()
  return (
    <section className="settings-section">
      <h2 className="settings-heading" id={headingId}>
        {title}
      </h2>
      <div className="settings-options" role={role} aria-labelledby={headingId}>
        {children}
      </div>
    </section>
  )
}

interface SwitchProps {
  label: string
  checked: boolean
  disabled?: boolean
  onToggle: () => void
}

function Switch({ label, checked, disabled, onToggle }: SwitchProps) {
  return (
    <button className="settings-option" role="switch" aria-checked={checked} disabled={disabled} onClick={onToggle}>
      {label}
      <span className="settings-switch" />
    </button>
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

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}
