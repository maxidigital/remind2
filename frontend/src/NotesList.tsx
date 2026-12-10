import { Fragment, forwardRef, useEffect, useImperativeHandle, useState } from 'react'
import { archiveNote, deleteNote, fetchNotes, updateNote, updateNoteColor, type NoteEntry } from './api'
import { usePendingQueue, retryItem, discardItem, subscribe, type QueueItem } from './offlineQueue'
import { cachedNotes, cacheNotes } from './cache'
import NoteCard from './NoteCard'
import PendingNoteRow from './PendingNoteRow'
import { currentLocale, useT, type MessageKey } from './i18n'

interface Props {
  refreshKey: number
}

function dayKeyOf(rawDate: string): string {
  const date = new Date(rawDate)
  return Number.isNaN(date.getTime()) ? rawDate : date.toDateString()
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function dayLabelOf(rawDate: string, t: (key: MessageKey) => string): string {
  const date = new Date(rawDate)
  if (Number.isNaN(date.getTime())) {
    return rawDate
  }

  const now = new Date()
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000)

  if (diffDays === 0) return t('notes.today')
  if (diffDays === 1) return t('notes.yesterday')

  const locale = currentLocale()
  const weekday = capitalize(date.toLocaleDateString(locale, { weekday: 'short' }))
  const dayMonth = date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  })

  return `${weekday}. ${dayMonth}`
}

type MergedItem =
  | { kind: 'note'; date: string; note: NoteEntry }
  | { kind: 'pending'; date: string; item: QueueItem }

export interface NotesListHandle {
  refresh: () => Promise<void>
}

const NotesList = forwardRef<NotesListHandle, Props>(function NotesList({ refreshKey }, ref) {
  const t = useT()
  // Se arranca con las notas guardadas y se reemplazan cuando llega la respuesta.
  const [notes, setNotes] = useState<NoteEntry[] | null>(cachedNotes)
  const [expandedRow, setExpandedRow] = useState<number | null>(null)
  const [collapsedDays, setCollapsedDays] = useState<Set<string>>(new Set())
  const pending = usePendingQueue()

  function toggleDay(dayKey: string) {
    setCollapsedDays((prev) => {
      const next = new Set(prev)
      if (next.has(dayKey)) next.delete(dayKey)
      else next.add(dayKey)
      return next
    })
  }

  function reload(): Promise<void> {
    return fetchNotes()
      .then(setNotes)
      // Si falla (p. ej. sin conexión) se siguen mostrando las que había.
      .catch(() => setNotes((prev) => prev ?? []))
  }

  useEffect(() => {
    reload()
  }, [refreshKey])

  // Los cambios optimistas (archivar, editar, color) también quedan en la caché.
  useEffect(() => {
    if (notes) cacheNotes(notes)
  }, [notes])

  useImperativeHandle(ref, () => ({ refresh: reload }), [])

  // Cuando un pendiente se sube con éxito y desaparece de la cola, refrescar
  // las notas confirmadas para que la nota recién sincronizada aparezca.
  useEffect(() => subscribe(reload), [])

  async function handleArchive(row: number) {
    setNotes((prev) => (prev ? prev.filter((n) => n.row !== row) : prev))
    try {
      await archiveNote(row)
    } catch {
      reload()
    }
  }

  async function handleDelete(row: number) {
    setNotes((prev) => (prev ? prev.filter((n) => n.row !== row) : prev))
    try {
      await deleteNote(row)
    } catch {
      reload()
    }
  }

  async function handleEdit(row: number, text: string) {
    setNotes((prev) => (prev ? prev.map((n) => (n.row === row ? { ...n, text } : n)) : prev))
    try {
      await updateNote(row, text)
    } catch {
      reload()
    }
  }

  async function handleColorChange(row: number, color: string) {
    setNotes((prev) => (prev ? prev.map((n) => (n.row === row ? { ...n, color } : n)) : prev))
    try {
      await updateNoteColor(row, color)
    } catch {
      reload()
    }
  }

  if (notes === null) {
    return <p className="notes-status">{t('notes.loading')}</p>
  }

  if (notes.length === 0 && pending.length === 0) {
    return <p className="notes-status">{t('notes.empty')}</p>
  }

  const merged: MergedItem[] = [
    ...pending.map((item) => ({ kind: 'pending' as const, date: new Date(item.createdAt).toISOString(), item })),
    ...notes.map((note) => ({ kind: 'note' as const, date: note.date, note })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  return (
    <ul className="notes-list">
      {merged.map((entry, i) => {
        const dayKey = dayKeyOf(entry.date)
        const showSeparator = i === 0 || dayKey !== dayKeyOf(merged[i - 1].date)
        const collapsed = collapsedDays.has(dayKey)
        const key = entry.kind === 'note' ? `note-${entry.note.row}` : `pending-${entry.item.id}`
        return (
          <Fragment key={key}>
            {showSeparator && (
              <li
                className={`day-separator${collapsed ? ' day-separator--collapsed' : ''}`}
                onClick={() => toggleDay(dayKey)}
              >
                {dayLabelOf(entry.date, t)}
              </li>
            )}
            {!collapsed &&
              (entry.kind === 'note' ? (
                <NoteCard
                  note={entry.note}
                  expanded={entry.note.row === expandedRow}
                  onToggleExpand={() => setExpandedRow((prev) => (prev === entry.note.row ? null : entry.note.row))}
                  onArchive={handleArchive}
                  onDelete={handleDelete}
                  onEdit={handleEdit}
                  onColorChange={handleColorChange}
                />
              ) : (
                <PendingNoteRow item={entry.item} onRetry={retryItem} onDiscard={discardItem} />
              ))}
          </Fragment>
        )
      })}
    </ul>
  )
})

export default NotesList
