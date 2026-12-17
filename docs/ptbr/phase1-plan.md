# Fase 1 — Plano Técnico: Fork pt-BR do OpenBrep

## Resumo do Objetivo

Implementar suporte completo a **pt-BR** como idioma padrão e reorganizar o layout do workbench para o fluxo **VKTRS** (Visual → Knowledge → Test → Refine → Ship), mantendo todos os endpoints existentes e reaproveitando componentes atuais.

---

## A) AUDITORIA — Papel Atual e Mudanças Necessárias

| Arquivo / Componente | Papel Atual | Mudanças Necessárias |
|---------------------|-------------|---------------------|
| **WorkbenchApp.tsx** | Orquestra todo o shell: TopMenu, ResizableWorkspaceGrid (3 colunas), BottomDrawer, FloatingPreviewWindow, SettingsModal. Gerencia `centerView` (editor/3d/2d). | 1. Adicionar `BottomActionBar` (nova) como irmão do `BottomDrawer`<br>2. Passar `tapir_available` para controlar visibilidade do botão "Enviar ao Archicad"<br>3. Injetar store setters para upload multi-imagem, prompt, seletor LLM |
| **ResizableWorkspaceGrid** | Grid flexível de 3 colunas (left/main/right) com resize handles, collapse/expand, persistência em localStorage. | 1. Ajustar `DEFAULT_WORKSPACE_COLUMNS` para novas proporções VKTRS (esquerda mais larga para upload)<br>2. Manter API atual — apenas defaults |
| **WorkbenchLeftRail** | WorkspacePanel + ScriptTree + ParameterRail (params/panel/script tabs). | **Substituir conteúdo** por novo `VKTRSLeftRail`:<br>- Upload multi-imagem (drag-drop + paste)<br>- Campo de prompt (textarea)<br>- Seletor de modelo LLM (ModelPill ou dropdown)<br>- Manter `WorkspacePanel` colapsável no topo<br>- `ScriptTree` movido para aba colapsável ou removido do fluxo principal<br>- `ParameterRail` movido para direita |
| **WorkbenchRightRail** | 4 abas: 3D, 2D, Inspect (TapirPanel + import contract), AI (AssistantPanel). | **Reorganizar para 2 áreas**:<br>- **Topo**: Preview 3D + comparação lado a lado (reference image)<br>- **Base**: ParameterRail (movido da esquerda) + ScriptEditor recolhível (vl.gdl) + ValidationLog<br>- Remover aba "Inspect" — TapirPanel vira drawer colapsável ou bottom bar<br>- AssistantPanel movido para esquerda (prompt) ou mantido como drawer |
| **PreviewWorkspaceStage** | 3 estágios mutuamente exclusivos: ScriptEditor / PreviewViewport / Preview2DViewport. Tabs no topo. | **Estender**:<br>- Adicionar modo "compare" (split 3D + reference image)<br>- Manter 3 tabs atuais + nova tab "Compare"<br>- `PreviewViewport` já suporta `previewGhost` — reutilizar para referência |
| **TapirPanel** | Status Archicad + botões: Refresh, Reload Libraries, Read Selection, Highlight, Read Params, Write Params. Lista seleção. | **Mover para BottomActionBar** (quando `tapir_available=true`):<br>- Botão "Enviar ao Archicad" chama `applyTapirParameters`<br>- Status compacto inline (bridge/archicad/tapir)<br>- Panel completo acessível via "Inspect" drawer se necessário |
| **InterfaceSettingsPanel** | Seletor de idioma (zh/en) + `interfaceSummary(locale)`. | 1. Adicionar `'pt-BR'` em `LANGUAGE_OPTIONS`<br>- Atualizar `interfaceSummary` com case `'pt-BR'`<br>- Label nativo: `'Português (Brasil)'` |
| **AssistantPanel** | Chat completo: histórico, input, slash commands, model pill, attachments, plan/extraction/skill cards, history drawer. | **Dividir**:<br>- **LeftRail (novo)**: Prompt input + ModelPill + attach images (reaproveitar `attachFiles`, `handlePaste`, `handleDrop`)<br>- **RightRail/Bottom**: Histórico compacto + DeliveryCard + AcceptanceCard (manter)<br>- Remover `PanelEmpty` examples — migrar para placeholder do prompt |
| **ScriptEditor (Monaco)** | Editor GDL com syntax highlighting, focus jump, segment highlight, read-only guard. | **Reaproveitar inalterado**:<br>- Usado no centro (editor tab) e direita (vl.gdl script tab)<br>- Lazy-loaded — ok |
| **ParameterRail** | 3 tabs: Parâmetros (lista + enum dropdown), Painel (ArchicadParamPanel), Script (vl.gdl Monaco). | **Mover para RightRail (base)**:<br>- Manter 3 tabs<br>- `sourceBusy` guard já existe<br>- `onValidateParameters` → ValidationLog |

---

## B) i18n — Plano Concreto

### Estratégia de Tradução em Lotes

**563 chaves** (LocaleKey) → **5 lotes de ~110 chaves** cada, por domínio semântico:

| Lote | Chaves (~N) | Domínio | Arquivos de Origem (zh.ts) |
|------|-------------|---------|---------------------------|
| L1 | 110 | TopMenu + Settings header/sections + InterfaceSettings | Linhas 6–45, 246–248 |
| L2 | 110 | AiSettingsPanel + Codex + Model Visibility + ProviderManager | Linhas 107–244, 535–620 |
| L3 | 110 | Workspace + Parameter + Assistant (history/distill/plan/skill) | Linhas 249–281, 282–299, 300–326 |
| L4 | 110 | Preview (pick/parts/shadows/quality/section/ghost/explode) + Dialog + Leave + SaveAs | Linhas 398–436, 437–444, 445–450, 472–486 |
| L5 | 107 | Stage tabs + Empty states + Layout + Update + ProviderPanel (discover/test/import/export) | Linhas 478–496, 489–534, 582–620 |

**Ordem recomendada**: **en.ts → ptBR.ts** (inglês como intermediário)

**Justificativa**:
- zh.ts tem termos técnicos em chinês que podem não mapear 1:1 para pt-BR
- en.ts já é tradução "canonical" pensada para desenvolvedores internacionais
- pt-BR técnico (GDL/Archicad) usa terminologia inglesa emprestada (ex: "BLOCK", "PRISM", "parameter", "script") — en.ts preserva esses termos
- Facilita revisão cruzada: en ↔ pt-BR é mais direto que zh ↔ pt-BR

### Linhas Exatas a Alterar

#### `frontend/src/state/uiPrefsStore.ts`
```typescript
// Linha 9: adicionar 'pt-BR' ao tipo
export type Locale = 'zh' | 'en' | 'pt-BR'

// Linha 19: mudar default
locale: 'pt-BR',
```

#### `frontend/src/i18n/index.ts`
```typescript
// Linha 2: adicionar import
import { ptBR } from './locales/ptBR'

// Linha 7: registrar no dictionaries
const dictionaries: Record<Locale, Record<LocaleKey, string>> = { zh, en, 'pt-BR': ptBR }
```

#### `frontend/src/workbench/settings/InterfaceSettingsPanel.tsx`
```typescript
// Linha 9: atualizar tipo Locale importado (já vem de '../../i18n' que reexporta)
// Linhas 11-14: adicionar opção pt-BR
const LANGUAGE_OPTIONS: Array<{ value: Locale; label: string }> = [
  { value: 'zh', label: '中文' },
  { value: 'en', label: 'English' },
  { value: 'pt-BR', label: 'Português (Brasil)' },
]

// Linha 43-44: estender interfaceSummary
export function interfaceSummary(locale: Locale): string {
  return LANGUAGE_OPTIONS.find((option) => option.value === locale)?.label ?? locale
}
```

#### `frontend/src/i18n/i18n.test.ts`
```typescript
// Linha 2: adicionar import ptBR
import { ptBR } from './locales/ptBR'

// Após teste linha 10: adicionar teste de paridade pt-BR
test('pt-BR has exactly the same key set as zh', () => {
  const zhKeys = Object.keys(zh).sort()
  const ptBRKeys = Object.keys(ptBR).sort()
  expect(ptBRKeys).toEqual(zhKeys)
})

test('every pt-BR value is a non-empty string', () => {
  for (const [key, value] of Object.entries(ptBR)) {
    expect(typeof value, `ptBR["${key}"]`).toBe('string')
    expect(value.length, `ptBR["${key}"] should not be empty`).toBeGreaterThan(0)
  }
})

// Estender testes de t() para pt-BR (linhas 33-46)
test('returns the plain translation for a key with no placeholders (pt-BR)', () => {
  expect(t('pt-BR', 'topMenu.save')).toBe('Salvar')
})
test('fills a single {var} placeholder (pt-BR)', () => {
  expect(t('pt-BR', 'topMenu.status.savedAt', { time: '10:32' })).toBe('Salvo 10:32')
})
```

### Nome do Arquivo: `ptBR.ts` ✅ Confirmado

- Evita hífen (`pt-BR.ts`) e case sensitivity issues em Linux/Windows
- Segue padrão `zh.ts`, `en.ts`
- Export: `export const ptBR: Record<LocaleKey, string> = { ... }`

### Como o Compilador Força Paridade

```typescript
// en.ts linha 8:
export const en: Record<LocaleKey, string> = { ... }

// ptBR.ts fará o mesmo:
import type { LocaleKey } from './zh'
export const ptBR: Record<LocaleKey, string> = { ... }
```

- `LocaleKey = keyof typeof zh` (zh.ts linha 628) — **fonte de verdade**
- `Record<LocaleKey, string>` exige **todas** as chaves de `zh` e **proíbe chaves extras**
- TypeScript erro em compile-time se faltar ou sobrar chave
- `i18n.test.ts` adiciona guarda runtime redundante

---

## C) LAYOUT — Nova Árvore de Componentes React (ASCII)

```
WorkbenchApp
├── TopMenu
├── ResizableWorkspaceGrid (3 cols)
│   ├── LEFT (width: 380px default) → VKTRSLeftRail
│   │   ├── WorkspacePanel (collapsible, topo)
│   │   ├── PromptInputArea (NOVO)
│   │   │   ├── MultiImageUpload (drag-drop, paste, file input) ← reaproveita AssistantPanel.attachFiles
│   │   │   ├── PromptTextarea (placeholder i18n) ← reaproveita AssistantPanel draft/textarea
│   │   │   ├── ModelPill (session model switch) ← reaproveita AssistantPanel.ModelPill
│   │   │   └── SendButton (primary action)
│   │   └── ScriptTree (collapsible drawer, opcional)
│   │
│   ├── CENTER (flex: 1) → PreviewWorkspaceStage
│   │   ├── CenterStageTabs (Script | 3D | 2D | Compare) ← NOVA tab "Compare"
│   │   ├── ScriptEditor (Monaco) — existente
│   │   ├── PreviewViewport (Three.js) — existente
│   │   │   └── CompareMode: split view 3D + ReferenceImage (NOVO)
│   │   ├── Preview2DViewport — existente
│   │   └── PanelEmpty (editor/preview empty states) — existente
│   │
│   └── RIGHT (width: 340px default) → VKTRSRightRail
│       ├── ParameterRail (tabs: Parâmetros | Painel | Script vl.gdl) ← MOVIDO da esquerda
│       ├── ScriptEditor (Monaco, recolhível) para vl.gdl — existente (lazy)
│       ├── ValidationLog (NOVO) — lista parameterIssues + compileLog filtrado
│       └── TapirDrawer (collapsible) — TapirPanel compacto
│
├── BottomDrawer (existente: warnings + compileLog + mockCompileResult + RevisionPanel)
├── BottomActionBar (NOVO, fixo, altura ~56px)
│   ├── GenerateObjectBtn → POST /api/project/create
│   ├── CompileBtn → POST /api/compile
│   └── SendToArchicadBtn (visível só se tapir_available) → POST /api/tapir/reload-libraries + applyTapirParameters
│
├── FloatingPreviewWindow (existente)
└── SettingsModal (existente, lazy)
```

### Preservação de `data-testid` Existentes

| Componente | testid Atual | Ação |
|------------|--------------|------|
| ResizableWorkspaceGrid | — | Manter estrutura DOM |
| WorkbenchLeftRail | `left-rail` | **Substituir conteúdo interno**, manter wrapper |
| WorkbenchRightRail | `right-rail` | **Substituir conteúdo interno**, manter wrapper |
| PreviewWorkspaceStage | `preview-stage` | Manter, adicionar tab Compare |
| AssistantPanel | `right-rail-plan` (mock) | Dividir — novos testids para PromptInputArea |
| ParameterRail | — | Mover para direita, manter testids internos |
| ScriptEditor | — | Inalterado |
| TapirPanel | — | Mover para BottomActionBar + Drawer |

---

## D) FLUXO UI → ENDPOINT — Tabela de Ações

| Ação do Usuário | Endpoint | Payload | Response | Campo no Store |
|----------------|----------|---------|----------|----------------|
| Upload imagens (drag-drop/paste) | — (local) | `File[]` → `AssistantImageAttachment[]` | — | `attachments` (AssistantPanel state) |
| Digitar prompt + clicar "Gerar Objeto" | `POST /api/project/create` | `{ images: AssistantImageAttachment[], user_input: string }` | `CreateProjectResult` → `WorkbenchSnapshot` | `project`, `scripts`, `parameters`, `preview`, `projectEpoch` |
| Clicar "Compilar" | `POST /api/compile` | `{ outputDir?: string }` | `CompileResult` | `compileLog`, `mockCompileResult`, `lastError` |
| Clicar "Enviar ao Archicad" (tapir_available) | `POST /api/tapir/reload-libraries` + `applyTapirParameters` | `{}` / `{ paramEdits?: Record<string, unknown> }` | `TapirActionResult` | `tapirStatus`, `tapirBusy` |
| Mudar modelo LLM (ModelPill) | `POST /api/settings/llm/model` (session) | `{ model: string, reasoningEffort?: string }` | `LlmSettingsResult` | `llmSettings.model`, `session_llm_model` |
| Validar parâmetros | `POST /api/validate-parameters` | `{ parameters: Record<string, unknown> }` | `ValidateParametersResult` | `parameterIssues`, `effectiveParameters` |
| Preview 3D (auto/btn Update) | `POST /api/preview` | `{ parameters, scripts?, quality? }` | `PreviewPayload` | `preview`, `previewQuality` |
| Preview 2D (tab 2D) | `POST /api/preview/2d` | `{ parameters, scripts?, quality? }` | `Preview2DPayload` | `preview2d` |
| Status Tapir (poll/refresh) | `GET /api/tapir/status` | — | `TapirStatusResult` | `tapirStatus` |
| Adotar referências (AssistantPanel) | `POST /api/references/adopt` | `{ url: string, alt: string }` | `AdoptReferenceResult` | `adoptedReference` (AssistantPanel state) |

---

## E) ESTADO — Adições em `workbenchStoreTypes.ts` / `workbenchStore.ts`

### Novos Campos em `WorkbenchState` (workbenchStoreTypes.ts)

```typescript
// VKTRS Left Rail — Prompt & Upload
promptDraft: string                          // rascunho do prompt (digitando)
promptAttachments: AssistantImageAttachment[] // imagens anexadas ao prompt
promptBusy: boolean                          // geração em andamento
promptModel: string | null                   // modelo selecionado no ModelPill (session)

// VKTRS Center — Compare Mode
centerCompareMode: boolean                   // true = split 3D + reference
referenceImageUrl: string | null             // URL da imagem de referência (upload ou projeto)

// VKTRS Right Rail — Validation Log
validationLog: Array<{                       // log unificado de validação
  type: 'parameter' | 'compile' | 'semantic'
  severity: 'error' | 'warning' | 'info'
  message: string
  script?: string
  line?: number
}>

// Bottom Action Bar
tapirAvailable: boolean                      // cache de tapirStatus?.tapir_available
bottomActionBarVisible: boolean              // sempre true no fluxo VKTRS

// UI State
leftRailCollapsed: boolean                   // persistido (já existe via ResizableWorkspaceGrid)
rightRailCollapsed: boolean                  // persistido
```

### Setters Propostos (em `workbenchStore.ts` actions)

```typescript
setPromptDraft: (draft: string) => void
setPromptAttachments: (attachments: AssistantImageAttachment[]) => void
addPromptAttachment: (attachment: AssistantImageAttachment) => void
removePromptAttachment: (token: string) => void
clearPromptAttachments: () => void
setPromptBusy: (busy: boolean) => void
setPromptModel: (model: string | null) => void

setCenterCompareMode: (enabled: boolean) => void
setReferenceImageUrl: (url: string | null) => void

addValidationLog: (entry: ValidationLogEntry) => void
clearValidationLog: () => void
setValidationLog: (entries: ValidationLogEntry[]) => void

setTapirAvailable: (available: boolean) => void
// bottomActionBarVisible não precisa setter — sempre true
```

### Persistência

- `promptDraft`, `promptAttachments`, `promptModel` → **não persistir** (estado de sessão)
- `centerCompareMode`, `referenceImageUrl` → **não persistir**
- `validationLog` → **não persistir** (recalculado a cada compile/validate)
- `tapirAvailable` → derivado de `tapirStatus` (já no store)
- Rail collapse → já persistido em `ResizableWorkspaceGrid` via localStorage

---

## F) RISCOS — Testes Afetados e Mitigação

### (1) Mudança de Default para `pt-BR`

| Arquivo de Teste | Linha | Risco | Mitigação |
|-----------------|-------|-------|-----------|
| `WorkbenchAppDraftSafety.test.tsx` | 15 | Mock `useUiPrefsStore` retorna `{ locale: 'zh' }` | Atualizar mock para `'pt-BR'` ou parametrizar |
| `InterfaceSettingsPanel.test.tsx` | 9, 17-22, 56-57 | Testa default `'zh'`, seleção `'en'`, `interfaceSummary('zh')`/`('en')` | Adicionar testes para `'pt-BR'`; `resetUiPrefs` deve setar `'pt-BR'` |
| `PreviewPickingBar.test.tsx` | 47, 52 | Testa render em `'en'` via `act(() => useUiPrefsStore.setState({ locale: 'en' }))` | Adicionar teste `'pt-BR'`; garantir fallback no componente |
| `DistilledLessonsPanel.test.tsx` | 8, 188 | `resetUiPrefs` seta `'zh'`; teste linha 188 render `'en'` | Atualizar `resetUiPrefs` para `'pt-BR'`; adicionar teste `'pt-BR'` |
| `i18n.test.ts` | — | Verifica paridade zh↔en; não inclui pt-BR | **Já coberto no plano B** — estender com pt-BR |

### (2) Reorganização do Layout

| Arquivo de Teste | Risco | Mitigação |
|-----------------|-------|-----------|
| `WorkbenchAppDraftSafety.test.tsx` | Mocks `WorkbenchLeftRail`, `WorkbenchRightRail`, `PreviewWorkspaceStage` — estrutura interna muda | Mocks já retornam divs simples (`data-testid`) — **não quebram** se props mantidos |
| `ResizableWorkspaceGrid.test.tsx` | Testa resize/collapse logic — inalterado | Sem risco — API pública igual |
| `WorkbenchLeftRail` / `WorkbenchRightRail` test files | Não existem testes unitários dedicados (integração via WorkbenchApp) | Criar testes de snapshot para novos `VKTRSLeftRail` / `VKTRSRightRail` |
| `ParameterRail.test.tsx` | Testa tabs, enum dropdown, vl.gdl script view — componente movido | **Não quebram** — mesmo componente, novo parent |
| `AssistantPanel` testes | Não existem testes unitários dedicados | PromptInputArea novo → criar testes dedicados |

### Mitigação Geral

1. **Commit C1-C3 (i18n) primeiro** — isolam risco de locale
2. **Commit C4-C7 (layout) por coluna** — cada commit testável independentemente
3. **Atualizar mocks em `WorkbenchAppDraftSafety.test.tsx`** no C4 (left rail) e C5 (right rail)
4. **Adicionar `data-testid` estáveis** nos novos componentes (`vktrs-left-rail`, `vktrs-right-rail`, `bottom-action-bar`, `prompt-input-area`)
5. **Rodar `npx vitest run` após cada commit** — falha rápida

---

## G) COMMITS Pequenos e Testáveis

| Commit | Escopo | Arquivos Principais | Critério de Aceite |
|--------|--------|---------------------|-------------------|
| **C1** | `ptBR.ts` + registro + tipo Locale | `frontend/src/i18n/locales/ptBR.ts` (novo), `uiPrefsStore.ts`, `i18n/index.ts` | `tsc --noEmit` passa; `ptBR` tem 563 chaves; `Record<LocaleKey, string>` compila |
| **C2** | Default `pt-BR` + `interfaceSummary` + seletor | `uiPrefsStore.ts` (linha 19), `InterfaceSettingsPanel.tsx` | App carrega em pt-BR; seletor mostra 3 opções; `interfaceSummary('pt-BR') === 'Português (Brasil)'`; `localStorage` persiste |
| **C3** | `i18n.test.ts` estendido + fixes testes quebrados | `i18n.test.ts`, `WorkbenchAppDraftSafety.test.tsx:15`, `InterfaceSettingsPanel.test.tsx`, `PreviewPickingBar.test.tsx`, `DistilledLessonsPanel.test.tsx` | `npx vitest run` — 100% passa; paridade zh/en/pt-BR verificada |
| **C4** | Left Rail → `VKTRSLeftRail` (upload + prompt + model) | `WorkbenchLeftRail.tsx` (substituir conteúdo), `WorkbenchApp.tsx` (props), novos: `PromptInputArea.tsx`, `MultiImageUpload.tsx` | Left rail mostra: WorkspacePanel (colapsável) + PromptInputArea (imagens, textarea, ModelPill, botão); `data-testid="vktrs-left-rail"` |
| **C5** | Center → `PreviewWorkspaceStage` + tab Compare | `PreviewWorkspaceStage.tsx` (add tab Compare + split view), `PreviewViewport` (compare mode) | 4 tabs funcionais; Compare mostra 3D + reference image side-by-side; `data-testid="preview-stage-compare"` |
| **C6** | Right Rail → `VKTRSRightRail` (ParameterRail + ScriptEditor + ValidationLog) | `WorkbenchRightRail.tsx` (reestruturar), `ParameterRail.tsx` (mover), novo `ValidationLog.tsx` | Right rail mostra: ParameterRail (3 tabs) + ScriptEditor recolhível + ValidationLog; `data-testid="vktrs-right-rail"` |
| **C7** | TapirPanel → BottomActionBar + Drawer | `WorkbenchApp.tsx` (add BottomActionBar), `TapirPanel.tsx` (compact version), novo `BottomActionBar.tsx` | Barra fixa inferior: [Gerar Objeto] [Compilar] [Enviar ao Archicad*]; *só visível se `tapirStatus?.tapir_available`; `data-testid="bottom-action-bar"` |
| **C8** ✅ CONCLUÍDO | Wire endpoints no store + actions | `workbenchStore.ts` (novos setters + actions), `WorkbenchApp.tsx` (handlers) | Fluxo unificado: "Gerar Objeto" → `submitVKTRSPrompt` → `sendChat` → `conversationTurn` (com card de confirmação) → hidratação do snapshot e preview 3D; "Compilar" → `compileCurrentProject` → `/api/compile` → log; "Enviar ao Archicad" → `applyTapirParameters` → `/api/tapir/parameters/apply`. **Critério original (histórico):** upload imgs → prompt → "Gerar Objeto" → `/api/project/create` → snapshot → preview 3D. O endpoint permanece disponível via `createProjectFromPrompt` para uso futuro (ex.: "Gerar Direto"), mas não é o caminho principal. |
| **C9** | Testes de integração fluxo completo | `WorkbenchApp.vktrs.test.tsx` (novo), updates em `WorkbenchAppDraftSafety.test.tsx` | Teste E2E: cria projeto via UI → compila → envia tapir (mock); todos vitest passam; `tsc --noEmit` limpo |

---

## Sequência de Execução Recomendada

```
C1 → C2 → C3 (i18n completo, testes verdes)
    ↓
C4 (Left Rail) → vitest
    ↓
C5 (Center Stage) → vitest
    ↓
C6 (Right Rail) → vitest
    ↓
C7 (Bottom Action Bar) → vitest
    ↓
C8 (Wire Endpoints) → vitest + manual smoke (obr serve)
    ↓
C9 (Integração) → vitest full suite + python pytest tests/ -q
```

---

## Notas de Implementação

1. **Não quebrar `WorkbenchAppDraftSafety.test.tsx`**: mocks de `WorkbenchLeftRail`/`RightRail`/`PreviewWorkspaceStage` retornam `div[data-testid]` — manter esses testids nos novos componentes wrapper.

2. **Lazy loading preservado**: `ScriptEditor`, `PreviewViewport`, `Preview2DViewport`, `TapirPanel`, `RevisionPanel`, `SettingsModal` — todos já `lazy()` — manter.

3. **`sourceBusy` guard**: já propagado em `WorkbenchLeftRail` → `ParameterRail` → `ScriptEditor` — reaproveitar no novo layout.

4. **`projectEpoch`**: já usado para invalidar resultados cross-project — garantir que nova geração (`/api/project/create`) incrementa.

5. **`tapir_available`**: vem de `GET /api/tapir/status` → `tapirStatus.tapir_available` — usar para condicional do botão.

6. **Validação unificada**: `ValidationLog` agrega `parameterIssues` + `compileLog` (filtrado errors/warnings) + future `semantic_repair` issues — single source of truth para direita.

7. **Acessibilidade**: novos componentes seguem padrões atuais (`aria-label`, `role`, `aria-selected`, focus management).

8. **Performance**: `ResizableWorkspaceGrid` já persiste larguras — novos defaults apenas. `PreviewWorkspaceStage` mantém 3 estágios montados (display toggle) — Compare é 4º estágio montado.

---

*Fim do Plano Técnico — Fase 1*