import { useT } from '../../i18n'

export interface BottomActionBarProps {
  onGenerate: () => void
  canGenerate: boolean
  generateBusy?: boolean
  onCompile: () => void
  canCompile: boolean
  compileBusy?: boolean
  onSendToArchicad: () => void
  canSendToArchicad: boolean
  sendBusy?: boolean
}

export function BottomActionBar({
  onGenerate,
  canGenerate,
  generateBusy = false,
  onCompile,
  canCompile,
  compileBusy = false,
  onSendToArchicad,
  canSendToArchicad,
  sendBusy = false,
}: BottomActionBarProps) {
  const t = useT()

  return (
    <div className="bottom-action-bar">
      <button
        type="button"
        className="bottom-action-bar__button bottom-action-bar__generate primary-action"
        disabled={!canGenerate || generateBusy}
        onClick={onGenerate}
      >
        {generateBusy ? t('bottomActions.generating') : t('bottomActions.generateObject')}
      </button>
      <div className="bottom-action-bar__trailing">
        <button
          type="button"
          className="bottom-action-bar__button bottom-action-bar__compile"
          disabled={!canCompile || compileBusy}
          onClick={onCompile}
        >
          {compileBusy ? t('bottomActions.compiling') : t('bottomActions.compile')}
        </button>
        <button
          type="button"
          className="bottom-action-bar__button bottom-action-bar__send"
          disabled={!canSendToArchicad || sendBusy}
          onClick={onSendToArchicad}
        >
          {sendBusy ? t('bottomActions.sending') : t('bottomActions.sendToArchicad')}
        </button>
      </div>
    </div>
  )
}
