import type { AssistantImageAttachment, CodexModelInfo, LlmSettings } from '../../api/types'
import { PromptInputArea } from './PromptInputArea'
import { WorkbenchLeftRail } from './WorkbenchLeftRail'
import type { WorkbenchLeftRailProps } from './WorkbenchLeftRail'

interface VKTRSLeftRailProps extends WorkbenchLeftRailProps {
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

export function VKTRSLeftRail({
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
  submitDisabled,
  busy,
  ...railProps
}: VKTRSLeftRailProps) {
  return (
    <WorkbenchLeftRail
      {...railProps}
      topContent={
        <PromptInputArea
          attachments={attachments}
          onAttachmentsChange={onAttachmentsChange}
          prompt={prompt}
          onPromptChange={onPromptChange}
          llmSettings={llmSettings}
          codex={codex}
          onSwitchModel={onSwitchModel}
          onResetModel={onResetModel}
          onEditVisibility={onEditVisibility}
          onOpenModelCatalog={onOpenModelCatalog}
          onSubmit={onSubmit}
          submitDisabled={submitDisabled}
          busy={busy}
        />
      }
    />
  )
}
