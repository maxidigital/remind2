import { useEffect, useMemo, useRef, useState } from 'react'
import type { NoteEntry } from './api'
import ConfirmDialog from './ConfirmDialog'
import { NOTE_COLORS } from './colors'
import { formatTime } from './time'
import RichTextEditor from './RichTextEditor'
import { markdownToHtml, markdownToPlain } from './richText'
import { useT } from './i18n'

const RIGHT_SWIPE_THRESHOLD = 160 // swipe right abre el menú contextual (Compartir/Editar/Copiar)
const RIGHT_ACTIONS_WIDTH = 160 // swipe left reveals: Archivar, Eliminar
const LONG_PRESS_MS = 500
const LONG_PRESS_MOVE_TOLERANCE = 12 // temblor natural del dedo al mantener presionado; más laxo que el umbral de swipe
const MENU_WIDTH = 180
const MENU_HEIGHT = 320
const MENU_MARGIN = 32
const MENU_GAP_FROM_TOUCH = 16
const GHOST_CLICK_GUARD_MS = 400

interface Props {
  note: NoteEntry
  expanded: boolean
  onToggleExpand: () => void
  onArchive: (row: number) => void
  onDelete: (row: number) => void
  onEdit: (row: number, text: string) => void
  onColorChange: (row: number, color: string) => void
}

interface DragState {
  startX: number
  startOffset: number
  dragging: boolean
}

export default function NoteCard({ note, expanded, onToggleExpand, onArchive, onDelete, onEdit, onColorChange }: Props) {
  const t = useT()
  const [editing, setEditing] = useState(false)
  const [offset, setOffset] = useState(0)
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null)
  const [confirmAction, setConfirmAction] = useState<'archive' | 'delete' | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const longPressTimer = useRef<number | null>(null)
  const wrapperRef = useRef<HTMLLIElement>(null)
  const menuOpenedAt = useRef(0)
  const time = formatTime(note.date)
  const plainText = useMemo(() => markdownToPlain(note.text), [note.text])
  // Seguro para innerHTML: markdownToHtml escapa todo y solo emite sus propios tags.
  const html = useMemo(() => ({ __html: markdownToHtml(note.text) }), [note.text])

  // Al soltar el dedo tras un long-press, el navegador puede sintetizar un
  // "click" fantasma sobre lo que haya quedado bajo el punto de contacto
  // (el propio menú recién abierto). Ignoramos clics dentro de esta ventana.
  function isGhostClick(): boolean {
    return Date.now() - menuOpenedAt.current < GHOST_CLICK_GUARD_MS
  }

  useEffect(() => {
    if (!menuPos) return
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setMenuPos(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [menuPos])

  function clearLongPressTimer() {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  function openMenuAt(x: number, y: number) {
    const desiredLeft = x - MENU_WIDTH / 2
    const desiredTop = y + MENU_GAP_FROM_TOUCH
    const clampedX = Math.min(Math.max(desiredLeft, MENU_MARGIN), window.innerWidth - MENU_WIDTH - MENU_MARGIN)
    const clampedY = Math.min(Math.max(desiredTop, MENU_MARGIN), window.innerHeight - MENU_HEIGHT - MENU_MARGIN)
    menuOpenedAt.current = Date.now()
    setMenuPos({ x: clampedX, y: clampedY })
    // vibración cortita al abrir el menú — Android la soporta (Vibration
    // API), iOS Safari no tiene navigator.vibrate en absoluto (no es un
    // bug, WebKit nunca la implementó), así que ahí esto no hace nada.
    navigator.vibrate?.(15)
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (editing) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { startX: e.clientX, startOffset: offset, dragging: false }
    if (offset !== 0) return // no long-press mientras el panel de swipe está abierto; este toque solo lo cierra

    const x = e.clientX
    const y = e.clientY
    longPressTimer.current = window.setTimeout(() => {
      dragRef.current = null // cancela cualquier intento de swipe en curso
      openMenuAt(x, y)
    }, LONG_PRESS_MS)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag) return

    const delta = e.clientX - drag.startX
    if (!drag.dragging && Math.abs(delta) > 6) {
      drag.dragging = true
    }
    // El long-press se cancela con un margen más generoso que el del swipe:
    // mantener el dedo quieto tiembla unos pocos píxeles y no debería bastar
    // para tirar abajo el menú contextual antes de que se cumplan los 500ms.
    if (longPressTimer.current !== null && Math.abs(delta) > LONG_PRESS_MOVE_TOLERANCE) {
      clearLongPressTimer()
    }
    if (!drag.dragging) return

    setOffset(Math.min(RIGHT_SWIPE_THRESHOLD, Math.max(-RIGHT_ACTIONS_WIDTH, drag.startOffset + delta)))
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    clearLongPressTimer()
    const drag = dragRef.current
    if (!drag) return

    if (drag.dragging) {
      if (offset > RIGHT_SWIPE_THRESHOLD / 2) {
        openMenuAt(e.clientX, e.clientY)
        setOffset(0)
      } else if (offset < -RIGHT_ACTIONS_WIDTH / 2) {
        setOffset(-RIGHT_ACTIONS_WIDTH)
      } else {
        setOffset(0)
      }
    } else if (offset !== 0) {
      setOffset(0)
    } else {
      onToggleExpand()
    }
    dragRef.current = null
  }

  function handleContextMenu(e: React.MouseEvent<HTMLDivElement>) {
    e.preventDefault()
    openMenuAt(e.clientX, e.clientY)
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(plainText)
    } catch {
      // ignore
    }
    setOffset(0)
  }

  async function handleShare() {
    if (navigator.share) {
      try {
        await navigator.share({ text: plainText })
      } catch {
        // user cancelled — nothing to do
      }
    } else {
      try {
        await navigator.clipboard.writeText(plainText)
      } catch {
        // ignore
      }
    }
    setOffset(0)
  }

  function startEdit() {
    setOffset(0)
    setEditing(true)
  }

  function saveEdit(markdown: string) {
    if (markdown !== note.text) {
      onEdit(note.row, markdown)
    }
    setEditing(false)
  }

  return (
    <li className="note-card-wrapper" ref={wrapperRef}>
      {offset < 0 && (
        <div className="note-card-actions note-card-actions--right">
          <button
            className="note-action note-action--archive"
            onClick={() => {
              setOffset(0)
              setConfirmAction('archive')
            }}
          >
            {t('note.archive')}
          </button>
          <button
            className="note-action note-action--delete"
            onClick={() => {
              setOffset(0)
              setConfirmAction('delete')
            }}
          >
            {t('note.delete')}
          </button>
        </div>
      )}

      <div
        className="note-card"
        style={{
          transform: `translateX(${offset}px)`,
          transition: dragRef.current?.dragging ? 'none' : 'transform 0.2s ease-out',
          ...(note.color ? ({ '--note-accent': note.color } as React.CSSProperties) : {}),
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onContextMenu={handleContextMenu}
      >
        {expanded ? (
          <>
            <span className="note-time">{time}</span>
            {note.place && <span className="note-place">{note.place}</span>}
            <div className="note-full-text rich-text" dangerouslySetInnerHTML={html} />
          </>
        ) : (
          <div className="note-line">
            <span className="note-time">{time}</span>
            <span className="note-preview">{plainText}</span>
          </div>
        )}
      </div>

      {editing && (
        <RichTextEditor
          title={t('editor.editNote')}
          initialMarkdown={note.text}
          onSave={saveEdit}
          onCancel={() => setEditing(false)}
        />
      )}

      {menuPos && (
        <>
          <div
            className="note-context-backdrop"
            onClick={() => {
              if (isGhostClick()) return
              setMenuPos(null)
            }}
          />
          <div className="menu-dropdown note-context-menu" style={{ left: menuPos.x, top: menuPos.y }}>
            <button
              className="menu-item menu-item--share"
              onClick={() => {
                if (isGhostClick()) return
                handleShare()
                setMenuPos(null)
              }}
            >
              <ShareIcon />
              {t('note.share')}
            </button>
            <button
              className="menu-item menu-item--edit"
              onClick={() => {
                if (isGhostClick()) return
                startEdit()
                setMenuPos(null)
              }}
            >
              <EditIcon />
              {t('note.edit')}
            </button>
            <button
              className="menu-item menu-item--copy"
              onClick={() => {
                if (isGhostClick()) return
                handleCopy()
                setMenuPos(null)
              }}
            >
              <CopyIcon />
              {t('note.copy')}
            </button>

            <div className="menu-color-divider" />

            <div className="menu-color-grid">
              <button
                className={`menu-color-swatch menu-color-swatch--none${!note.color ? ' menu-color-swatch--active' : ''}`}
                aria-label={t('note.noColor')}
                onClick={() => {
                  if (isGhostClick()) return
                  onColorChange(note.row, '')
                  setMenuPos(null)
                }}
              />
              {NOTE_COLORS.map(({ name, value }) => (
                <button
                  key={value}
                  className={`menu-color-swatch${note.color === value ? ' menu-color-swatch--active' : ''}`}
                  style={{ background: value }}
                  aria-label={t(`color.${name}`)}
                  onClick={() => {
                    if (isGhostClick()) return
                    onColorChange(note.row, value)
                    setMenuPos(null)
                  }}
                />
              ))}
            </div>
          </div>
        </>
      )}

      {confirmAction && (
        <ConfirmDialog
          message={confirmAction === 'archive' ? t('note.archiveQuestion') : t('note.deleteQuestion')}
          confirmLabel={confirmAction === 'archive' ? t('note.archive') : t('note.delete')}
          onConfirm={() => {
            if (confirmAction === 'archive') onArchive(note.row)
            else onDelete(note.row)
            setConfirmAction(null)
          }}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </li>
  )
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 15V3" />
      <path d="M7 8l5-5 5 5" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  )
}

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  )
}
