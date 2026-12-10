import { useT } from './i18n'

interface Props {
  onClose: () => void
}

export default function EmptyRecordingDialog({ onClose }: Props) {
  const t = useT()
  return (
    <div className="confirm-backdrop" onClick={onClose}>
      <div className="confirm-dialog" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <p>{t('recorder.empty')}</p>
        <div className="confirm-buttons">
          <button className="confirm-cancel" onClick={onClose}>
            {t('common.gotIt')}
          </button>
        </div>
      </div>
    </div>
  )
}
