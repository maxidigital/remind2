import type { QueueItem } from './offlineQueue'
import { formatTime } from './time'
import { useT, type MessageKey } from './i18n'

function labelFor(item: QueueItem): MessageKey {
  if (item.blockedReason === 'AUTH_EXPIRED') return 'pending.sessionExpired'
  if (item.blockedReason === 'TOO_LARGE') return 'pending.tooLong'
  if (item.blockedReason === 'UNREADABLE') return 'pending.damaged'
  if (item.status === 'blocked') return 'pending.uploadFailed'
  return 'pending.waiting'
}

interface Props {
  item: QueueItem
  onRetry: (id: string) => void
  onDiscard: (id: string) => void
}

export default function PendingNoteRow({ item, onRetry, onDiscard }: Props) {
  const t = useT()
  const blocked = item.status === 'blocked'
  return (
    <li className={`note-card-wrapper pending-row${blocked ? ' pending-row--blocked' : ''}`}>
      <div className="note-card pending-card">
        <span className="note-time">{formatTime(item.createdAt)}</span>
        <SoundWaveIcon />
        <span className="pending-label">{t(labelFor(item))}</span>
        {blocked && (
          <span className="pending-actions">
            <button onClick={() => onRetry(item.id)}>{t('pending.retry')}</button>
            <button onClick={() => onDiscard(item.id)}>{t('pending.discard')}</button>
          </span>
        )}
      </div>
    </li>
  )
}

function SoundWaveIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" className="pending-wave">
      <rect x="1" y="9" width="2" height="6" rx="1" fill="currentColor" />
      <rect x="5" y="5" width="2" height="14" rx="1" fill="currentColor" />
      <rect x="9" y="2" width="2" height="20" rx="1" fill="currentColor" />
      <rect x="13" y="6" width="2" height="12" rx="1" fill="currentColor" />
      <rect x="17" y="9" width="2" height="6" rx="1" fill="currentColor" />
      <rect x="21" y="4" width="2" height="16" rx="1" fill="currentColor" />
    </svg>
  )
}
