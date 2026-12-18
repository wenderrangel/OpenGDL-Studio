import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { workbenchStore } from '../state/workbenchStore'
import { useUiPrefsStore } from '../state/uiPrefsStore'
import { WorkbenchApp } from './WorkbenchApp'

const apiMocks = vi.hoisted(() => ({
  applyTapirParameterEdits: vi.fn(),
  compileProject: vi.fn(),
  conversationTurn: vi.fn(),
  fetchEffectiveParameters: vi.fn(),
  fetchHostVerification: vi.fn(),
  fetchMemoryStatus: vi.fn(),
  fetchSnapshot: vi.fn(),
  fetchTapirStatus: vi.fn(),
  listAssistantHistory: vi.fn(),
  listProjectRevisions: vi.fn(),
  listProjectScripts: vi.fn(),
  listRecentProjects: vi.fn(),
  listSkillProposals: vi.fn(),
  listTurnEvents: vi.fn(),
  saveAssistantHistory: vi.fn(),
}))

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>()
  return { ...actual, ...apiMocks }
})

vi.mock('./layout/ResizableWorkspaceGrid', () => ({
  ResizableWorkspaceGrid: ({ left, main, right }: {
    left: React.ReactNode
    main: React.ReactNode
    right: React.ReactNode
  }) => <div data-testid="workspace-grid">{left}{main}{right}</div>,
}))

vi.mock('./workspace/WorkspacePanel', () => ({
  WorkspacePanel: () => <div data-testid="workspace-panel-mock" />,
}))

vi.mock('../components/PreviewViewport', () => ({
  PreviewViewport: () => <div data-testid="preview-viewport-mock" />,
}))

vi.mock('../components/Preview2DViewport', () => ({
  Preview2DViewport: () => <div data-testid="preview-2d-viewport-mock" />,
}))

vi.mock('./tapir/TapirPanel', () => ({
  TapirPanel: () => <div data-testid="tapir-panel-mock" />,
}))

vi.mock('../components/ParameterRail', () => ({
  ParameterRail: () => <div data-testid="parameter-rail-mock" />,
}))

vi.mock('../components/ScriptTree', () => ({
  ScriptTree: () => <div data-testid="script-tree-mock" />,
}))

vi.mock('../components/ScriptEditor', () => ({
  ScriptEditor: () => <div data-testid="script-editor-mock" />,
}))

vi.mock('./ValidationLog', () => ({
  ValidationLog: () => <div data-testid="validation-log-mock" />,
}))

vi.mock('./preview/PreviewWorkspaceStage', () => ({
  PreviewWorkspaceStage: () => <div data-testid="preview-stage">preview</div>,
}))

vi.mock('../components/PreviewViewport', () => ({
  PreviewViewport: () => null,
}))

vi.mock('./preview/FloatingPreviewWindow', () => ({
  FloatingPreviewWindow: () => null,
}))

vi.mock('../components/BottomDrawer', () => ({
  BottomDrawer: () => <div data-testid="bottom-drawer" />,
}))

vi.mock('./useConfigAutoRefresh', () => ({
  useConfigAutoRefresh: () => {},
}))

const preview = { meshes: [], wires: [], warnings: [] }
const initialSnapshot = {
  ok: true,
  session_id: 'session-vktrs',
  project_epoch: 1,
  project: null,
  parameters: [],
  preview,
  warnings: [],
}
const tapirStatus = {
  import_ok: true,
  available: true,
  archicad_connected: true,
  tapir_available: true,
  version: 'test',
  message: '',
  selected_guids: [],
  selected_details: [],
  selected_params: [],
  param_edits: {},
  last_error: '',
  last_sync_at: '',
}
const pendingPlan = {
  intent_summary: 'Criar um objeto de teste',
  user_visible_changes: ['Criar o objeto solicitado'],
  affected_files: [],
  risk: '',
  plan_id: 'plan-vktrs',
  plan_version: 1,
}

beforeEach(() => {
  vi.clearAllMocks()
  useUiPrefsStore.getState().setLocale('pt-BR')
  const initialState = workbenchStore.getInitialState()
  workbenchStore.setState({
    ...initialState,
    llmSettings: { ...initialState.llmSettings, conversation_entry: 'unified' },
    activeRailPanel: 'ai',
  })

  apiMocks.fetchSnapshot.mockResolvedValue(initialSnapshot)
  apiMocks.fetchTapirStatus.mockResolvedValue({ ok: true, tapir: tapirStatus })
  apiMocks.fetchEffectiveParameters.mockResolvedValue({ ok: true, parameters: [], diagnostics: [] })
  apiMocks.fetchHostVerification.mockResolvedValue({ status: 'not_checked', stale: false, stale_reasons: [] })
  apiMocks.fetchMemoryStatus.mockResolvedValue({ ok: true, memory: null })
  apiMocks.listRecentProjects.mockResolvedValue({ ok: true, projects: [] })
  apiMocks.listProjectScripts.mockResolvedValue({ scripts: [] })
  apiMocks.listProjectRevisions.mockResolvedValue({ ok: true, revisions: [], latest_revision_id: null })
  apiMocks.listSkillProposals.mockResolvedValue({ ok: true, proposals: [] })
  apiMocks.listAssistantHistory.mockResolvedValue({ ok: true, messages: [] })
  apiMocks.listTurnEvents.mockResolvedValue({ ok: true, turns: [] })
  apiMocks.saveAssistantHistory.mockResolvedValue({ ok: true })
  apiMocks.conversationTurn.mockImplementation(async (body: Record<string, unknown>) => {
    if (body.phase === 'prepare') {
      return {
        ok: true,
        result_kind: 'awaiting_confirmation',
        turn_id: 'turn-vktrs',
        pending_plan: pendingPlan,
      }
    }
    if (body.phase === 'execute') {
      return {
        ok: true,
        result_kind: 'execution',
        turn_id: 'turn-vktrs',
        session_id: 'session-vktrs',
        project_epoch: 1,
        project: { name: 'Objeto de teste', source: 'generated', path: '/workspace/Objeto de teste' },
        parameters: [{ name: 'LARGURA', type_tag: 'Length', value: '1.0' }],
        preview,
        warnings: [],
        assistant: {
          kind: 'generate',
          reply: 'Projeto criado.',
          changed_files: [],
          intent: 'CREATE',
        },
      }
    }
    return { ok: false, result_kind: 'failed', error: `Unexpected phase: ${String(body.phase)}` }
  })
  apiMocks.compileProject.mockResolvedValue({
    ok: true,
    compile: {
      success: true,
      mode: 'mock',
      output_path: '/workspace/Objeto de teste.gsm',
      stdout: '',
      stderr: '',
      errors: [],
      warnings: [],
    },
  })
  apiMocks.applyTapirParameterEdits.mockResolvedValue({
    ok: true,
    message: 'Parâmetros enviados ao Archicad.',
    tapir: tapirStatus,
  })
})

describe('WorkbenchApp fluxo VKTRS integrado', () => {
  test('gera pelo fluxo unificado, confirma o plano, compila e envia ao Archicad', async () => {
    const { container } = render(<WorkbenchApp />)
    await waitFor(() => expect(workbenchStore.getState().projectEpoch).toBe(1))

    const prompt = 'Criar uma cadeira simples'
    fireEvent.change(screen.getByRole('textbox', { name: 'Prompt VKTRS' }), {
      target: { value: prompt },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Gerar Objeto' }))

    await waitFor(() => expect(workbenchStore.getState().pendingPlan?.plan_id).toBe('plan-vktrs'))
    const approveButton = await screen.findByRole('button', { name: 'Confirmar alterações' })
    expect(apiMocks.conversationTurn).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ phase: 'prepare', message: prompt }),
      expect.any(Function),
      expect.any(AbortSignal),
    )
    fireEvent.click(approveButton)

    await waitFor(() => {
      expect(workbenchStore.getState().project?.path).toBe('/workspace/Objeto de teste')
    })
    expect(apiMocks.conversationTurn).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        phase: 'execute',
        turn_id: 'turn-vktrs',
        approve: true,
        plan_id: 'plan-vktrs',
        plan_version: 1,
      }),
      expect.any(Function),
      expect.any(AbortSignal),
    )
    expect(workbenchStore.getState().parameters).toEqual([
      expect.objectContaining({ name: 'LARGURA', value: '1.0' }),
    ])

    const bottomActionBar = container.querySelector('.bottom-action-bar')
    if (!bottomActionBar) throw new Error('BottomActionBar was not rendered.')
    fireEvent.click(within(bottomActionBar).getByRole('button', { name: 'Compilar' }))
    await waitFor(() => expect(apiMocks.compileProject).toHaveBeenCalledWith(''))
    await waitFor(() => {
      expect(workbenchStore.getState().compileLog[0]).toContain('Mock validation passed')
    })

    fireEvent.click(within(bottomActionBar).getByRole('button', { name: 'Enviar ao Archicad' }))
    await waitFor(() => expect(apiMocks.applyTapirParameterEdits).toHaveBeenCalledWith({}))
  }, 15_000)
})
