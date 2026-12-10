import { createPortal } from 'react-dom'
import { LANGUAGES, setLanguage, useLanguage, useT } from './i18n'

interface Props {
  onClose: () => void
}

// Se superpone a la pantalla en vez de reemplazarla: así, abrirla en medio de
// una grabación no la corta.
export default function Settings({ onClose }: Props) {
  const t = useT()
  const language = useLanguage()

  return createPortal(
    <div className="editor-overlay" role="dialog" aria-modal="true" aria-label={t('settings.title')}>
      <header className="editor-header">
        <button className="settings-back" onClick={onClose} aria-label={t('common.back')}>
          <BackIcon />
        </button>
        <span className="editor-title">{t('settings.title')}</span>
      </header>

      <section className="settings-section">
        <h2 className="settings-heading" id="settings-language">
          {t('settings.language')}
        </h2>
        <div className="settings-options" role="radiogroup" aria-labelledby="settings-language">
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
        </div>
      </section>
    </div>,
    document.body,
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
