import { useEffect, useRef, useState } from 'react'
import { useT, type MessageKey } from './i18n'

export type AppId = 'notes' | 'breathwork'

const APPS: { id: AppId; label: MessageKey }[] = [
  { id: 'notes', label: 'switcher.notes' },
  { id: 'breathwork', label: 'switcher.breathwork' },
]

interface Props {
  current: AppId
  onSwitch: (app: AppId) => void
  disabled: boolean
}

export default function AppSwitcher({ current, onSwitch, disabled }: Props) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const switcherRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="menu app-switcher" ref={switcherRef}>
      <button className="menu-trigger app-grid-trigger" onClick={() => setOpen((o) => !o)} disabled={disabled} aria-label="Apps">
        <AppGridIcon />
      </button>
      {open && (
        <div className="menu-dropdown">
          {APPS.map(({ id, label }) => (
            <button
              key={id}
              className={`menu-item${id === current ? ' menu-item--active' : ''}`}
              aria-current={id === current ? 'page' : undefined}
              onClick={() => {
                setOpen(false)
                onSwitch(id)
              }}
            >
              {t(label)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function AppGridIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
      <circle cx="5" cy="5" r="1.8" />
      <circle cx="12" cy="5" r="1.8" />
      <circle cx="19" cy="5" r="1.8" />
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
      <circle cx="5" cy="19" r="1.8" />
      <circle cx="12" cy="19" r="1.8" />
      <circle cx="19" cy="19" r="1.8" />
    </svg>
  )
}
