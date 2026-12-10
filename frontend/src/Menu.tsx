import { useEffect, useRef, useState } from 'react'
import AboutDialog from './AboutDialog'
import Settings from './Settings'
import { fetchSpreadsheetUrl } from './api'
import { useT } from './i18n'

interface Props {
  email: string
  onLogout: () => void
  /** La planilla es de las notas: las otras apps no la muestran. */
  showSpreadsheet: boolean
  disabled: boolean
}

export default function Menu({ email, onLogout, showSpreadsheet, disabled }: Props) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [spreadsheetLoading, setSpreadsheetLoading] = useState(false)
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])

  // Precachear la URL apenas se monta el menú (no hace falta esperar a que
  // se abra), para que el click de "Ver planilla" casi siempre la tenga
  // lista y pueda abrir la ventana ya con destino, en un solo paso
  // sincrónico — ver por qué en el comentario de handleOpenSpreadsheet.
  useEffect(() => {
    if (!showSpreadsheet) return
    fetchSpreadsheetUrl()
      .then(setSpreadsheetUrl)
      .catch(() => {})
  }, [showSpreadsheet])

  async function handleOpenSpreadsheet() {
    setOpen(false)
    if (spreadsheetLoading) return

    if (spreadsheetUrl) {
      // Camino rápido (el habitual, gracias al precacheo de arriba): la URL
      // ya está lista, así que se abre directo en el gesto del click. Nada
      // de ventana en blanco de por medio.
      window.open(spreadsheetUrl, '_blank', 'noopener')
      return
    }

    // Fallback poco frecuente (primera vez, fetch lento, o falló): hay que
    // abrir la ventana ANTES de tener la URL para que cuente como gesto del
    // usuario, y navegarla recién cuando el fetch resuelva.
    // OJO iOS Safari: este patrón (abrir en blanco, navegar después del
    // await) puede dejar la pestaña original varada en about:blank — Safari
    // a veces trata esa navegación diferida como una pestaña nueva en vez
    // de reusar la misma. No hay fix determinístico para ese caso puntual;
    // por eso el precacheo de arriba existe, para caer en este camino lo
    // menos posible.
    // Tampoco se puede pasar 'noopener' acá — con ese flag window.open()
    // devuelve null, y entonces nunca se llega a navegar a la planilla. Para
    // conseguir el mismo aislamiento sin perder la referencia, se abre sin
    // 'noopener' y se corta el vínculo a mano con win.opener = null.
    const win = window.open('', '_blank')
    if (!win) return // bloqueado por el navegador, nada más que hacer
    win.opener = null

    setSpreadsheetLoading(true)
    try {
      const url = await fetchSpreadsheetUrl()
      setSpreadsheetUrl(url) // cachear para la próxima vez
      win.location.href = url
    } catch {
      win.close()
    } finally {
      setSpreadsheetLoading(false)
    }
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="menu" ref={menuRef}>
      <button className="menu-trigger" onClick={() => setOpen((o) => !o)} disabled={disabled} aria-label={t('menu.label')}>
        <HamburgerIcon />
      </button>
      {open && (
        <div className="menu-dropdown">
          {showSpreadsheet && (
            <button className="menu-item" onClick={handleOpenSpreadsheet} disabled={spreadsheetLoading}>
              {t('menu.openSpreadsheet')}
            </button>
          )}
          <button
            className="menu-item"
            onClick={() => {
              setSettingsOpen(true)
              setOpen(false)
            }}
          >
            {t('menu.settings')}
          </button>
          <button className="menu-item menu-item--danger" onClick={onLogout}>
            {t('menu.logout')}
          </button>
          <div className="menu-divider" />
          <button
            className="menu-item"
            onClick={() => {
              setAboutOpen(true)
              setOpen(false)
            }}
          >
            {t('menu.about')}
          </button>
        </div>
      )}
      {aboutOpen && <AboutDialog email={email} onClose={() => setAboutOpen(false)} />}
      {settingsOpen && <Settings onClose={() => setSettingsOpen(false)} />}
    </div>
  )
}

function HamburgerIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  )
}
