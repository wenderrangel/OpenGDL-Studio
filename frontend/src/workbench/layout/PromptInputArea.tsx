import { useState } from 'react'
import type { ClipboardEvent, DragEvent, FormEvent } from 'react'
import type { AssistantImageAttachment, CodexModelInfo, LlmSettings } from '../../api/types'
import { ModelPill } from '../../components/ModelPill'
import { MAX_ASSISTANT_IMAGES } from '../../components/assistantImage'
import { getDroppedFiles, getPastedImageFiles, readAssistantImageFiles } from '../../components/assistantImageFiles'
import { useT } from '../../i18n'

interface PromptInputAreaProps {
  attachments: AssistantImageAttachment[]
  onAttachmentsChange: (next: AssistantImageAttachment[]) => void
  prompt: string
  onPromptChange: (value: string) => void
  llmSettings: LlmSettings
  codex: { connected: boolean; models: CodexModelInfo[]; loaded: boolean }
  onSwitchModel: (model: string) => Promise<void>
  onResetModel: () => Promise<void>
  onEditVisibility: () => void
  onOpenModelCatalog?: () => void
  onSubmit: () => void
  submitDisabled?: boolean
  busy?: boolean
}

export function PromptInputArea({
  attachments,
  onAttachmentsChange,
  prompt,
  onPromptChange,
  llmSettings,
  codex,
  onSwitchModel,
  onResetModel,
  onEditVisibility,
  onOpenModelCatalog,
  onSubmit,
  submitDisabled = false,
  busy = false,
}: PromptInputAreaProps) {
  const t = useT()
  const [imageError, setImageError] = useState('')
  const sendDisabled = busy || submitDisabled || (!prompt.trim() && attachments.length === 0)

  async function attachFiles(files: File[]) {
    if (busy || !files.length) return
    setImageError('')
    const result = await readAssistantImageFiles(files, attachments.length)
    if (result.error) setImageError(result.error)
    if (result.attachments.length) onAttachmentsChange([...attachments, ...result.attachments])
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = getPastedImageFiles(event.clipboardData?.items)
    if (!files.length) return
    event.preventDefault()
    void attachFiles(files)
  }

  function handleDrop(event: DragEvent<HTMLFormElement>) {
    event.preventDefault()
    void attachFiles(getDroppedFiles(event.dataTransfer))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!sendDisabled) onSubmit()
  }

  return (
    <form
      className="assistant-input vktrs-prompt-input"
      aria-label={t('assistant.prompt.label')}
      onSubmit={handleSubmit}
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <textarea
        rows={4}
        aria-label={t('assistant.prompt.label')}
        placeholder={t('assistant.prompt.placeholder')}
        value={prompt}
        disabled={busy}
        onChange={(event) => onPromptChange(event.currentTarget.value)}
        onPaste={handlePaste}
      />
      {attachments.length ? (
        <div className="assistant-attachment-chips">
          {attachments.map((image, index) => (
            <span className="assistant-image-chip" key={`${image.name}-${index}`}>
              <img
                className="assistant-image-chip-thumb"
                src={`data:${image.mime || 'image/png'};base64,${image.b64}`}
                alt=""
              />
              <span className="assistant-image-chip-label">{image.name}</span>
              <button
                type="button"
                className="assistant-image-chip-remove"
                disabled={busy}
                aria-label={t('assistant.prompt.removeImage')}
                onClick={() => onAttachmentsChange(attachments.filter((_, attachmentIndex) => attachmentIndex !== index))}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}
      <div className="assistant-attachment-row">
        <label className="assistant-attach-button">
          {t('assistant.prompt.attachImages')}
          <input
            type="file"
            aria-label={t('assistant.prompt.attachImages')}
            accept="image/*"
            multiple
            disabled={busy || attachments.length >= MAX_ASSISTANT_IMAGES}
            onChange={(event) => {
              void attachFiles(Array.from(event.currentTarget.files ?? []))
              event.currentTarget.value = ''
            }}
          />
        </label>
        <span className="assistant-attach-count">
          {attachments.length}/{MAX_ASSISTANT_IMAGES}
        </span>
        {imageError ? <span className="assistant-attach-error">{imageError}</span> : null}
      </div>
      <div className="assistant-model-row">
        <ModelPill
          llmSettings={llmSettings}
          codex={codex}
          disabled={busy}
          onSwitch={onSwitchModel}
          onReset={onResetModel}
          onEditVisibility={onEditVisibility}
          onOpen={onOpenModelCatalog}
        />
        <button type="submit" className="primary-action" disabled={sendDisabled}>
          {t('assistant.prompt.send')}
        </button>
      </div>
    </form>
  )
}
