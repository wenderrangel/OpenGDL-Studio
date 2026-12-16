import { lazy, Suspense, useState } from 'react'
import type { ReactNode } from 'react'
import { AssistantPanel } from '../../components/AssistantPanel'
import { ParameterRail } from '../../components/ParameterRail'
import { ScriptTree } from '../../components/ScriptTree'
import { useT } from '../../i18n'
import type {
  AddParameterRequest,
  AssistantImageAttachment,
  AssistantMessage,
  CompileIssue,
  EffectiveParameterObservation,
  Preview2DPayload,
  PreviewPayload,
  ProjectScript,
  TapirStatus,
  UpdateParameterRequest,
  WorkbenchParameter,
} from '../../api/types'
import { PanelEmpty } from '../../components/PanelEmpty'
import { useWorkbenchStore } from '../../state/useWorkbenchStore'
import { usePreview2DSource, usePreviewSource } from '../preview/usePreviewSource'
import { ValidationLog } from './ValidationLog'

const PreviewViewport = lazy(() => import('../../components/PreviewViewport').then((m) => ({ default: m.PreviewViewport })))
const Preview2DViewport = lazy(() => import('../../components/Preview2DViewport').then((m) => ({ default: m.Preview2DViewport })))
const ScriptEditor = lazy(() => import('../../components/ScriptEditor').then((m) => ({ default: m.ScriptEditor })))
const TapirPanel = lazy(() => import('../tapir/TapirPanel').then((m) => ({ default: m.TapirPanel })))

type ActiveRailPanel = '3d' | '2d' | 'inspect' | 'ai' | 'parameters' | 'scripts' | 'validation'

interface VKTRSRightRailProps {
  activeRailPanel: ActiveRailPanel
  preview: PreviewPayload | null
  preview2d: Preview2DPayload | null
  warnings: string[]
  hasDirtyScripts: boolean
  mockCompileResult: import('../../api/types').MockCompileResponse | null
  scripts: ProjectScript[]
  activeScriptName: string | null
  activeScriptContent: string
  hasDirtyScript: boolean
  dirtyScripts: Record<string, boolean>
  activeFocusLine: number | null
  activeFocusEndLine: number | null
  activeFocusKey: number | null
  sourceBusy: boolean
  groupedParameters: {
    dimensions: WorkbenchParameter[]
    properties: WorkbenchParameter[]
  }
  parameterIssues: string[]
  draftParameters: Record<string, unknown>
  effectiveParameters: Record<string, EffectiveParameterObservation>
  applying: boolean
  paramScriptContent: string
  paramScriptDirty: boolean
  paramScriptSaving: boolean
  tapirStatus: TapirStatus | null
  tapirBusy: boolean
  assistantMessages: AssistantMessage[]
  assistantBusy: boolean
  pendingPlan: import('../../api/types').PendingPlan | null
  onConfirmPlan: (approve: boolean) => void
  onRevisePlan?: (instruction: string) => void
  pendingExtraction: import('../../api/types').PendingExtraction | null
  onConfirmExtraction: (extractions: import('../../api/types').VisionExtraction[], approve: boolean) => void
  pendingSkillProposal: import('../../api/types').SkillProposal | null
  onConfirmSkillProposal: (approve: boolean) => void
  onSetActiveRailPanel: (panel: ActiveRailPanel) => void
  onLoadPreview3D: () => void
  onLoadPreview2D: () => void
  onExpandPreview: () => void
  onFloatPreview: () => void
  onRefreshTapirStatus: () => void
  onReloadTapirLibraries: () => void
  onSyncTapirSelection: () => void
  onHighlightTapirSelection: () => void
  onLoadTapirParameters: () => void
  onApplyTapirParameters: () => void
  onSelectScript: (name: string) => void
  onChangeScript: (content: string) => void
  onChangeParameter: (name: string, value: unknown) => void
  onApplyParameters: () => void
  onResetParameters: () => void
  onAddParameter: (parameter: AddParameterRequest) => Promise<boolean>
  onUpdateParameter: (parameter: UpdateParameterRequest) => Promise<boolean>
  onDeleteParameter: (name: string) => Promise<boolean>
  onValidateParameters: () => void
  onParamScriptChange: (content: string) => void
  onParamScriptSave: () => void
  onIssueSelect: (issue: CompileIssue) => void
  hasProject: boolean
  interruptedContext?: { message: string; intent: string } | null
  onProposalAction?: (id: string, action: 'select' | 'execute') => void
  onChat: (message: string, images?: AssistantImageAttachment[], requestedMode?: 'auto' | 'plan', confirmBeforeExecute?: boolean) => void
  onStop: () => void
  onClearAssistantHistory: () => void
  onDeleteAssistantMessages?: (indices: number[]) => void | Promise<void>
  onAdoptAssistantCode: (index: number) => void
  onReviewVisualTurn: (turnId: string, force?: boolean) => void
  onOpenScript?: (scriptName: string) => void
  onSaveRevision?: (message: string) => Promise<boolean> | boolean
  onRevealLine?: (scriptName: string, lineNumber: number, endLine?: number | null) => void
  modelOptions?: import('../../api/types').LlmModelOption[]
  currentModel?: string
  /** D16：聊天侧模型切换 = 会话级（不写 config.toml） */
  onSessionModelChange?: (model: string) => Promise<void>
  llmSettings?: import('../../api/types').LlmSettings
  codexCatalog?: { connected: boolean; models: import('../../api/types').CodexModelInfo[]; loaded: boolean }
  onResetSessionModel?: () => Promise<void>
  onLoadCodexCatalog?: () => Promise<void>
  onOpenModelSettings?: () => void
  // P6a：跨项目聊天记录导入
  workspace?: import('../../api/types').WorkspaceInfo | null
  currentProjectPath?: string | null
  onImportAssistantHistory?: (sourcePath: string) => void
  // P6b：整理聊天记录为指令 → 草稿通道
  draftSeed?: string | null
  onConsumeDraftSeed?: () => void
  onDistillAssistantHistory?: () => void | Promise<void>
  onAdoptedReferenceChange?: (url: string | null) => void
}

export function VKTRSRightRail({
  activeRailPanel,
  preview,
  preview2d,
  warnings,
  hasDirtyScripts,
  mockCompileResult,
  scripts,
  activeScriptName,
  activeScriptContent,
  hasDirtyScript,
  dirtyScripts,
  activeFocusLine,
  activeFocusEndLine,
  activeFocusKey,
  sourceBusy,
  groupedParameters,
  parameterIssues,
  draftParameters,
  effectiveParameters,
  applying,
  paramScriptContent,
  paramScriptDirty,
  paramScriptSaving,
  tapirStatus,
  tapirBusy,
  assistantMessages,
  assistantBusy,
  pendingPlan,
  onConfirmPlan,
  onRevisePlan,
  pendingExtraction,
  onConfirmExtraction,
  pendingSkillProposal,
  onConfirmSkillProposal,
  onSetActiveRailPanel,
  onLoadPreview3D,
  onLoadPreview2D,
  onExpandPreview,
  onFloatPreview,
  onRefreshTapirStatus,
  onReloadTapirLibraries,
  onSyncTapirSelection,
  onHighlightTapirSelection,
  onLoadTapirParameters,
  onApplyTapirParameters,
  onSelectScript,
  onChangeScript,
  onChangeParameter,
  onApplyParameters,
  onResetParameters,
  onAddParameter,
  onUpdateParameter,
  onDeleteParameter,
  onValidateParameters,
  onParamScriptChange,
  onParamScriptSave,
  onIssueSelect,
  hasProject,
  interruptedContext,
  onProposalAction,
  onChat,
  onStop,
  onClearAssistantHistory,
  onDeleteAssistantMessages,
  onAdoptAssistantCode,
  onReviewVisualTurn,
  onOpenScript,
  onSaveRevision,
  onRevealLine,
  modelOptions,
  currentModel,
  onSessionModelChange,
  llmSettings,
  codexCatalog,
  onResetSessionModel,
  onLoadCodexCatalog,
  onOpenModelSettings,
  workspace = null,
  currentProjectPath = null,
  onImportAssistantHistory,
  draftSeed,
  onConsumeDraftSeed,
  onDistillAssistantHistory,
  onAdoptedReferenceChange,
}: VKTRSRightRailProps) {
  const [scriptEditorExpanded, setScriptEditorExpanded] = useState(false)
  // P1b：预览质量档是 store 会话态，视口只消费，不走 props 倒灌
  const previewQuality = useWorkbenchStore((state) => state.previewQuality)
  const setPreviewQuality = useWorkbenchStore((state) => state.setPreviewQuality)
  const importCandidate = useWorkbenchStore((state) => state.importContractCandidate)
  const adoptImportCandidate = useWorkbenchStore((state) => state.adoptImportContractCandidate)
  const projectBusy = useWorkbenchStore((state) => state.loading)
  const t = useT()
  // P2a：任务前版本 ghost 快照，视口只读消费
  const previewGhost = useWorkbenchStore((state) => state.previewGhost)
  // ST03：delivery 卡动作直接挂 store，不另建第二套工作台 state
  const recoverDeliveryBefore = useWorkbenchStore((state) => state.recoverDeliveryBefore)
  const viewRevisionDiff = useWorkbenchStore((state) => state.viewRevisionDiff)
  const continueDelivery = useWorkbenchStore((state) => state.continueDelivery)
  const previewGhostLabel = useWorkbenchStore((state) => state.previewGhostLabel)
  // Archicad 权威预览：来源切换/缓存/错误在 store，这里只解析出当前应显示的 payload
  const { preview: displayPreview, sourceControl } = usePreviewSource(preview)
  const { preview: displayPreview2d, sourceControl: sourceControl2d } = usePreview2DSource(preview2d)
  return (
    <aside className="workbench-right-rail right-rail">
      <div className="rail-tabs" role="tablist" aria-label="Right rail panels">
        <RailTab panel="3d" activeRailPanel={activeRailPanel} onSelect={onSetActiveRailPanel}>
          3D
        </RailTab>
        <RailTab
          panel="2d"
          activeRailPanel={activeRailPanel}
          onSelect={(panel) => {
            onSetActiveRailPanel(panel)
            onLoadPreview2D()
          }}
        >
          2D
        </RailTab>
        <RailTab panel="inspect" activeRailPanel={activeRailPanel} onSelect={onSetActiveRailPanel}>
          Inspect
        </RailTab>
        <RailTab panel="ai" activeRailPanel={activeRailPanel} onSelect={onSetActiveRailPanel}>
          AI
        </RailTab>
        <RailTab panel="parameters" activeRailPanel={activeRailPanel} onSelect={onSetActiveRailPanel}>
          {t('rightRail.tab.parameters')}
        </RailTab>
        <RailTab panel="scripts" activeRailPanel={activeRailPanel} onSelect={onSetActiveRailPanel}>
          {t('rightRail.tab.scripts')}
        </RailTab>
        <RailTab panel="validation" activeRailPanel={activeRailPanel} onSelect={onSetActiveRailPanel}>
          {t('validation.tab')}
        </RailTab>
      </div>
      <div className="rail-panel viewport-panel">
        {activeRailPanel === '3d' ? (
          <Suspense fallback={<div className="viewport-loading" />}>
            <PreviewViewport
              preview={displayPreview}
              warnings={displayPreview?.warnings ?? warnings}
              hasDirtyScripts={hasDirtyScripts}
              onExpand={onExpandPreview}
              onFloat={onFloatPreview}
              onRevealSource={onRevealLine}
              quality={previewQuality}
              onQualityChange={(quality) => void setPreviewQuality(quality)}
              previewGhost={previewGhost}
              previewGhostLabel={previewGhostLabel}
              sourceControl={sourceControl}
              actions={(
                <button type="button" className="viewport-action-button" onClick={onLoadPreview3D} title="Update preview from current editor buffer">
                  Update
                </button>
              )}
            />
          </Suspense>
        ) : activeRailPanel === '2d' ? (
          <Suspense fallback={<div className="viewport-loading" />}>
            <Preview2DViewport
              preview={displayPreview2d}
              warnings={displayPreview2d?.warnings ?? warnings}
              sourceControl={sourceControl2d}
            />
          </Suspense>
        ) : activeRailPanel === 'inspect' ? (
          <>
            {importCandidate && (
              <section className="import-contract-candidate" aria-label={t('project.importContract.title')}>
                <h3>{t('project.importContract.title')}</h3>
                <p>{t('project.importContract.description')}</p>
                <details>
                  <summary>{t('project.importContract.sourceFacts')}</summary>
                  <ul>
                    {(importCandidate.observation?.items ?? []).map((item) => (
                      <li key={item.field_path}>
                        <code>{item.field_path}</code> · {item.status}: {JSON.stringify(item.value)}
                        {item.note ? ` — ${item.note}` : ''}
                      </li>
                    ))}
                  </ul>
                </details>
                <ul>
                  {(importCandidate.warnings ?? []).map((warning, index) => <li key={`${index}-${warning}`}>{warning}</li>)}
                </ul>
                <button
                  type="button"
                  disabled={projectBusy}
                  onClick={() => void adoptImportCandidate()}
                >
                  {projectBusy ? t('project.importContract.adopting') : t('project.importContract.adopt')}
                </button>
              </section>
            )}
            <Suspense fallback={<div className="viewport-loading" />}>
              <TapirPanel
                status={tapirStatus}
                busy={tapirBusy}
                onRefresh={onRefreshTapirStatus}
                onReloadLibraries={onReloadTapirLibraries}
                onSyncSelection={onSyncTapirSelection}
                onHighlightSelection={onHighlightTapirSelection}
                onLoadParameters={onLoadTapirParameters}
                onApplyParameters={onApplyTapirParameters}
              />
            </Suspense>
          </>
        ) : activeRailPanel === 'ai' ? (
          <AssistantPanel
            messages={assistantMessages}
            busy={assistantBusy}
            hasProject={hasProject}
            interruptedContext={interruptedContext}
            onChat={onChat}
            onProposalAction={onProposalAction}
            onStop={onStop}
            onClearHistory={onClearAssistantHistory}
            onDeleteMessages={onDeleteAssistantMessages}
            onAdoptCode={onAdoptAssistantCode}
            onReviewVisualTurn={onReviewVisualTurn}
            onOpenScript={onOpenScript}
            onSaveRevision={onSaveRevision}
            onRevealLine={onRevealLine}
            onRecoverDelivery={async (presentation, policy) => {
              await recoverDeliveryBefore(presentation, { draftPolicy: policy, source: 'delivery' })
            }}
            onViewDeliveryDiff={async (presentation) => {
              const fromId = presentation.before_revision_id
              if (!fromId) return null
              // F1：partial 无 after → before→工作源；有 after → before→after；禁止 before→before
              let toId: string | null = presentation.after_revision_id ?? null
              if (presentation.diff_target === 'working') toId = null
              else if (!toId && presentation.diff_target !== 'after') toId = null
              if (toId === fromId) toId = null
              return viewRevisionDiff(fromId, toId)
            }}
            onContinueDelivery={(payload) => {
              void continueDelivery({
                originRunId: payload.originRunId,
                originalInstruction: payload.originalInstruction,
                intent: payload.presentation.state ?? undefined,
              })
            }}
            modelOptions={modelOptions}
            currentModel={currentModel}
            onSessionModelChange={onSessionModelChange}
            llmSettings={llmSettings}
            codexCatalog={codexCatalog}
            onResetSessionModel={onResetSessionModel}
            onLoadCodexCatalog={onLoadCodexCatalog}
            onOpenModelSettings={onOpenModelSettings}
            pendingPlan={pendingPlan}
            onConfirmPlan={onConfirmPlan}
            onRevisePlan={onRevisePlan}
            pendingExtraction={pendingExtraction}
            onConfirmExtraction={onConfirmExtraction}
            pendingSkillProposal={pendingSkillProposal}
            onConfirmSkillProposal={onConfirmSkillProposal}
            workspace={workspace}
            currentProjectPath={currentProjectPath}
            onImportAssistantHistory={onImportAssistantHistory}
            draftSeed={draftSeed}
            onConsumeDraftSeed={onConsumeDraftSeed}
            onDistillAssistantHistory={onDistillAssistantHistory}
            onAdoptedReferenceChange={onAdoptedReferenceChange}
          />
        ) : activeRailPanel === 'parameters' ? (
          <ParameterRail
            title="参数"
            sections={[
              { title: '尺寸', parameters: groupedParameters.dimensions },
              { title: '属性', parameters: groupedParameters.properties },
            ]}
            parameterIssues={parameterIssues}
            draftParameters={draftParameters}
            effectiveParameters={effectiveParameters}
            onChange={onChangeParameter}
            onApply={onApplyParameters}
            onReset={onResetParameters}
            onAddParameter={onAddParameter}
            onUpdateParameter={onUpdateParameter}
            onDeleteParameter={onDeleteParameter}
            onValidateParameters={onValidateParameters}
            applying={applying}
            sourceBusy={sourceBusy}
            paramScriptContent={paramScriptContent}
            paramScriptDirty={paramScriptDirty}
            paramScriptSaving={paramScriptSaving}
            onParamScriptChange={onParamScriptChange}
            onParamScriptSave={onParamScriptSave}
          />
        ) : activeRailPanel === 'scripts' ? (
          <div className="scripts-rail-panel">
            <ScriptTree
              scripts={scripts}
              activeScript={activeScriptName}
              dirtyScripts={dirtyScripts}
              onSelect={onSelectScript}
            />
            <section className="script-editor-disclosure">
              <button
                type="button"
                className="script-editor-disclosure__toggle"
                aria-expanded={scriptEditorExpanded}
                aria-controls="vktrs-script-editor-disclosure-content"
                onClick={() => setScriptEditorExpanded((expanded) => !expanded)}
              >
                {t('scripts.editor.title')} {scriptEditorExpanded ? '▾' : '▸'}
              </button>
              <div
                id="vktrs-script-editor-disclosure-content"
                className={`script-editor-disclosure__content${scriptEditorExpanded ? '' : ' script-editor-disclosure__content--collapsed'}`}
              >
                {activeScriptName ? (
                  <Suspense fallback={<div className="editor-loading" />}>
                    <ScriptEditor
                      scriptName={activeScriptName}
                      content={activeScriptContent}
                      onChange={onChangeScript}
                      isDirty={hasDirtyScript}
                      readOnly={sourceBusy}
                      focusLine={activeFocusLine}
                      focusEndLine={activeFocusEndLine}
                      focusKey={activeFocusKey}
                    />
                  </Suspense>
                ) : (
                  <PanelEmpty icon="✎" title={t('editor.empty.title')} hint={t('editor.empty.hint')} />
                )}
              </div>
            </section>
          </div>
        ) : (
          <ValidationLog
            parameterIssues={parameterIssues}
            compileIssues={mockCompileResult?.issues ?? []}
            warnings={warnings}
            onIssueSelect={onIssueSelect}
            onSelectPanel={onSetActiveRailPanel}
          />
        )}
      </div>
    </aside>
  )
}

function RailTab({
  panel,
  activeRailPanel,
  onSelect,
  children,
}: {
  panel: ActiveRailPanel
  activeRailPanel: ActiveRailPanel
  onSelect: (panel: ActiveRailPanel) => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className={`rail-tab${activeRailPanel === panel ? ' active' : ''}`}
      aria-selected={activeRailPanel === panel}
      onClick={() => onSelect(panel)}
    >
      {children}
    </button>
  )
}
