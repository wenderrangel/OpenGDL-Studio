# Documento de Arquitetura — OpenBrep (pt-BR)

> Baseado na análise do repositório OpenBrep v0.13.1 (MIT). Este documento serve como referência para o fork em pt-BR que gera objetos GDL para Archicad a partir de imagens, com UX inspirada no VKTRS.

---

## 1. Visão Geral

O **OpenBrep** é um *workbench* desktop com IA para desenvolvedores GDL e usuários avançados do Archicad. Ele opera no formato **HSF (Hierarchical Source Format)** — o formato nativo de código-fonte do Archicad — e oferece geração, modificação, depuração e compilação verificada de objetos `.gsm`.

```
┌─────────────────────────────────────────────────────────────────┐
│                    ARQUITETURA FULL-STACK DESKTOP               │
├─────────────────────────────────────────────────────────────────┤
│  React Frontend (Vite + Monaco + Three.js)  ←→  HTTP/JSON API  │
│         (Porta 8765, SPA + WebSockets SSE)       │              │
├─────────────────────────────────────────────────────────────────┤
│  Python Backend (ThreadingHTTPServer)                           │
│  ├── WorkbenchSession (estado por projeto)                      │
│  ├── Services (assistente, compilador, preview, tapir, etc.)   │
│  ├── GDLAgent (loop de geração HSF-nativo)                      │
│  ├── TaskPipeline (orquestração unificada)                      │
│  ├── LLMAdapter (litellm multi-provider)                        │
│  ├── HSFProject (modelo de dados HSF em memória)                │
│  └── HSFCompiler / MockHSFCompiler (LP_XMLConverter wrapper)   │
├─────────────────────────────────────────────────────────────────┤
│  Tauri v2 Shell (Rust)  →  spawn Python sidecar  →  WebView    │
└─────────────────────────────────────────────────────────────────┘
```

**Fluxo principal**: Imagem → Vision Harness (S1–S4) → ModelingPlan → LLM → GDL Scripts → HSFProject → LP_XMLConverter → `.gsm` → Archicad (via Tapir reload).

---

## 2. Estrutura de Pastas

```
openbrep/
├── openbrep/                    # Pacote Python principal
│   ├── __init__.py
│   ├── workbench_api.py         # Composição raiz: WorkbenchSession + roteamento HTTP
│   ├── workbench/               # Camada de serviços (testáveis, injetados na Session)
│   │   ├── assistant_service.py     # Geração/modificação via LLM
│   │   ├── compiler_service.py      # Compilação mock/real
│   │   ├── preview_service.py       # Preview 2D/3D + autoritativo (Archicad real)
│   │   ├── tapir_service.py         # Integração Archicad via Tapir
│   │   ├── project_service.py       # CRUD projetos HSF, import/export
│   │   ├── workspace_session_service.py # Workspace (pasta com múltiplos HSF)
│   │   ├── conversation_service.py  # Histórico de chat, distilled lessons
│   │   ├── memory_service.py        # Memória de projeto (decisões, learnings)
│   │   ├── copilot_service.py       # Copilot Archicad (clipboard + chat)
│   │   ├── skill_proposal_service.py# Skill harvesting (CREATE/MODIFY bem-sucedido)
│   │   ├── reference_service.py     # Assets de referência (imagens adotadas)
│   │   ├── visual_review_service.py # Visual review loop (P15)
│   │   ├── provider_service.py      # Gestão de providers LLM customizados
│   │   ├── settings_service.py      # Config runtime (LLM, compiler, etc.)
│   │   ├── modeling_plugin_service.py # Plugins de modelagem externa
│   │   ├── blender_import_service.py# Import Blender → GDL (BS2G)
│   │   ├── git_service.py           # Git por projeto
│   │   ├── host_verification_service.py # Verificação de host Archicad
│   │   ├── request_gate.py          # Lock por sessão para rotas mutantes
│   │   ├── task_event_service.py    # Eventos de tarefa (auditoria)
│   │   └── three_preview.py         # Conversão Three.js payload
│   ├── core.py                    # GDLAgent: loop HSF-nativo (analyze→generate→compile→verify)
│   ├── llm.py                     # LLMAdapter (litellm unificado, multi-provider, Codex BYOA)
│   ├── hsf_project.py             # HSFProject: modelo em memória + I/O disco (UTF-8 BOM)
│   ├── compiler.py                # HSFCompiler (LP_XMLConverter) + MockHSFCompiler
│   ├── runtime/
│   │   ├── pipeline.py            # TaskPipeline: roteamento intent + execução unificada
│   │   ├── modify_agent_loop.py   # Agent loop com ferramentas (MODIFY/DEBUG/REPAIR)
│   │   ├── semantic_repair.py     # Repair loop semântico pós-compile
│   │   ├── router.py              # IntentRouter (CREATE/MODIFY/DEBUG/REPAIR/IMAGE/CHAT)
│   │   ├── tracer.py              # Traces JSONL por execução
│   │   ├── delivery_finalizer.py  # Delivery source finalizer (ST02)
│   │   ├── run_control.py         # Budget/timeout/cancel por task
│   │   └── turn_policy.py         # Política execução (consult/plan/execute)
│   ├── vision/
│   │   ├── harness.py             # Vision Harness S1–S4 (triage→extract→critic→synthesize)
│   │   ├── schema_registry.py     # Schemas YAML (generic, lattice_window, furniture_stack)
│   │   ├── triage.py              # S1: derive_role + select_schema
│   │   ├── image_to_plan.py       # S2: generic extraction (visual_structure)
│   │   └── modeling_plan.py       # ModelingPlan dataclass + to_hint()
│   ├── tapir_bridge.py            # TapirBridge: Python ↔ Archicad (ACConnection)
│   ├── tapir_controller.py        # Orquestração Tapir de alto nível (reload, sync, params)
│   ├── config.py                  # LLMConfig, GDLAgentConfig, provider registry
│   ├── knowledge.py               # KnowledgeBase (docs MD + wiki + archetypes)
│   ├── knowledge_selector.py      # Seletor de conhecimento por comando/contexto
│   ├── skills_loader.py           # SkillsLoader (task strategies from skills/)
│   ├── domain_skills.py           # DomainSkillRegistry (builtin + user skills)
│   ├── object_planner.py          # GDLObjectPlan (planner LLM → structured plan)
│   ├── gdl_parser.py              # Parser GDL (AST leve para static checks)
│   ├── gdl_ast.py                 # AST nodes
│   ├── gdl_linter.py              # Linter GDL (syntax, naming, conventions)
│   ├── static_checker.py          # StaticChecker (IF/ENDIF, FOR/NEXT, ADD/DEL, END)
│   ├── gdl_sanitizer.py           # Sanitização saída LLM (remove markdown, fix headers)
│   ├── paramlist_builder.py       # Parse/build paramlist.xml (tipos válidos Graphisoft)
│   ├── parameter_units.py         # Conversão unidades (mm↔m, graus↔rad)
│   ├── script_generator.py        # ScriptGenerator (context surgery per-script)
│   ├── validator.py               # GDLValidator (cross-script, param refs)
│   ├── error_classifier.py        # Classificador erros compile (targeted hints)
│   ├── compiler.py                # Wrapper LP_XMLConverter (hsf2libpart, libpart2hsf)
│   ├── revisions.py               # Revision snapshots (before/after, diff)
│   ├── feedback.py                # Feedback events (JSONL)
│   ├── feedback_distill.py        # Distilação lessons (reflector + curator)
│   ├── quality/                   # Quality ledger (observer-only)
│   │   ├── evaluator.py, store.py, report.py, schema.py
│   ├── codex/                     # Codex BYOA (ChatGPT subscription)
│   │   ├── provider.py, turn.py, entry.py, routing.py, errors.py
│   ├── cli/                       # CLI `obr` / `obrcli`
│   │   └── main.py
│   └── ... (outros módulos: explainer, wiki_knowledge, user_knowledge, etc.)
├── frontend/                      # React + Vite + TypeScript
│   ├── src/
│   │   ├── workbench/             # Páginas, painéis, layout (WorkbenchApp.tsx)
│   │   ├── state/                 # Zustand store (workbenchStore, modelVisibility, etc.)
│   │   ├── components/            # Componentes UI (Monaco, Preview, ParamPanel)
│   │   └── i18n/                  # i18n (pt-BR/EN)
│   └── dist/                      # Build estático (servido pelo Python em modo Tauri)
├── src-tauri/                     # Tauri v2 desktop shell (Rust)
│   ├── src/main.rs                # Spawn Python sidecar, handshake OBR7_READY_URL
│   └── tauri.conf.json
├── scripts/
│   └── obr7.py                    # Entry point dev/tauri/daemon (porta única 8765)
├── knowledge/                     # Base de conhecimento GDL (Markdown + wiki + archetypes)
├── skills/                        # Task strategies (markdown + domain skills)
├── examples/                      # Exemplos HSF + skills (ex: chinese-architecture)
├── tests/                         # 3000+ testes (pytest + vitest frontend)
├── config.example.toml            # Template de configuração
├── pyproject.toml                 # Metadados, deps, entry points
└── docs/                          # Documentação (ARCHITECTURE.md, manual.md, releases/)
```

---

## 3. Módulos do Runtime (Python)

| Módulo | Responsabilidade Principal |
|--------|---------------------------|
| **workbench_api.py** | Composição raiz (`WorkbenchSession`), roteamento HTTP (`route_rpc`), gerenciamento de estado por projeto (`project_epoch`), lock serializador (`_op_lock`), injeção de todos os services. |
| **core.py** (`GDLAgent`) | Loop principal de geração HSF-nativo: **ANALYZE** (scripts afetados) → **GENERATE** (context surgery per-script) → **COMPILE** (salva HSF, roda `hsf2libpart`) → **VERIFY** (static check + error classification + retry). Suporta `generate_only` (sem compile) para chat/debug. |
| **llm.py** (`LLMAdapter`) | Interface unificada via `litellm`. Suporta: Anthropic, OpenAI, Zhipu (GLM), DeepSeek, Google (Gemini), Ollama, **Codex BYOA** (ChatGPT subscription via app-server). Gerencia `custom_providers`, `provider_keys`, roteamento por prefixo, `extra_body`, `temperature`, reasoning effort. Métodos: `generate`, `generate_with_tools`, `generate_with_image`, `generate_with_images`. |
| **hsf_project.py** (`HSFProject`) | Modelo em memória do formato HSF: `libpartdata.xml`, `paramlist.xml`, `ancestry.xml`, `calledmacros.xml`, `libpartdocs.xml`, `scripts/*.gdl`. I/O disco com **UTF-8 BOM** (requisito LP_XMLConverter). Factory: `create_new`, `load_from_disk`. Operações: add/remove parameter, get/set script, `get_affected_scripts` (context surgery). |
| **compiler.py** | `HSFCompiler`: wrapper `LP_XMLConverter` (`hsf2libpart`, `libpart2hsf`). Normaliza `Owner/Signature` no `libpartdata.xml` antes de compilar (evita GSM sem magic `MYSGCASG`). `MockHSFCompiler`: valida estrutura HSF sem Archicad (CI/testes). |
| **runtime/pipeline.py** (`TaskPipeline`) | Orquestração unificada: classifica intent → despacha handler → trace → quality ledger → delivery finalizer. Handlers: `_handle_chat`, `_handle_gdl` (CREATE/IMAGE), `_handle_modify`, `_handle_modify_agent_loop`, `_handle_repair`, `_handle_codex_auto_gdl`, `_handle_codex_chat`. Suporta `prepare_typed_plan` (fase prepare do workbench). |
| **vision/harness.py** | **Vision Harness** (S1–S4): S1 `derive_role` + `select_schema`; S2 extração dirigida por schema (`generic`, `lattice_window`, `furniture_stack`); S3 critic (bounded 1 rodada, valida `critic_checks`); S4 síntese → `ModelingPlan[]` alinhado às imagens. Cache por `sha256` + contexto (role, schema, model, prompt). |
| **tapir_bridge.py** (`TapirBridge`) | Ponte Python ↔ Archicad via `archicad` package (ACConnection). Comandos: `ReloadLibraries`, `GetSelectedElements`, `GetDetailsOfElements`, `HighlightElements`, `Get/SetGDLParametersOfElements`, `EvaluateLibraryPart` (preview autoritativo P15), `VerifyLibraryPartArtifact`. Parse erros GDL do log Archicad. |
| **tapir_controller.py** | Orquestração alto nível: `reload_libraries_after_compile`, `tapir_sync_selection`, `tapir_highlight_selection`, `tapir_load_selected_params`, `tapir_apply_param_edits`. Usado pelos services do workbench. |
| **script_generator.py** | **Context Surgery**: gera um script por vez com contexto mínimo (sempre `paramlist.xml`; 3D/2D recebem `1d.gdl`). `ScriptGenerator.generate_script` + `merge_results`. |
| **static_checker.py** | Verificações rápidas pré-compile: IF/ENDIF, FOR/NEXT, ADD/DEL, bloco END no 3D, `PROJECT2` no 2D, variáveis undefined, forward decl. Não escreve disco. |
| **paramlist_builder.py** | Parse/build `paramlist.xml` com tipos válidos Graphisoft (`Length`, `Angle`, `RealNum`, `Integer`, `Boolean`, `String`, `PenColor`, `FillPattern`, `LineType`, `Material`, `Title`, `Separator`). Auto-correção erros comuns LLM (`Float→RealNum`, `Int→Integer`, etc.). |
| **knowledge_selector.py** | Seleciona docs relevantes por comando/contexto (`GDL_command_index.md` + regras YAML). Usado no system prompt. |
| **skills_loader.py** | Carrega task strategies de `skills/` (builtin + user). Injeta no system prompt como `## TASK STRATEGY`. |
| **object_planner.py** | `plan_gdl_object`: LLM planner → `GDLObjectPlan` (structured: object_type, parameters, scripts, reasoning). Usado em CREATE/IMAGE. |
| **gdl_sanitizer.py** | Limpeza saída LLM: remove markdown fences, corrige headers `[FILE: ...]` quebrados, normaliza line endings. |
| **revisions.py** | Snapshots imutáveis before/after (`.openbrep/revisions/`). `create_revision`, `get_latest_revision_id`, diff. |
| **quality/** | Quality ledger (observer-only): `evaluator.py` (build record), `store.py` (atomic write `.openbrep/quality/runs/`), `report.py` (trend view). Não afeta prompts nem delivery gate. |

---

## 4. Endpoints da API HTTP

O backend expõe **ThreadingHTTPServer** na porta **8765** (configurável). Rotas prefixadas com `/api/`. Rotas mutantes serializadas por `request_gate.py` (lock por sessão). Rotas lock-free: GET snapshot, copilot, health, settings read, vision review, references list.

| Método | Caminho | Descrição | Entrada (body/query) | Saída Esperada |
|--------|---------|-----------|----------------------|----------------|
| **GET** | `/api/snapshot` | Estado completo da sessão/projeto | — | `{ok, session_id, project_epoch, project:{name,scripts,params...}, compiler, llm, workspace, pending_plan}` |
| **POST** | `/api/project/load` | Carregar diretório HSF | `{path}` | `{ok, project:{...}, source_path, source}` |
| **POST** | `/api/project/create` | Criar novo projeto via prompt | `{user_input, gsm_name?, images?, confirm_extraction?}` | `{ok, project:{...}, scripts:{...}, plain_text, compile_result?, verification?}` |
| **POST** | `/api/project/new` | Novo projeto vazio | — | `{ok, project:{...}}` |
| **POST** | `/api/project/close` | Fechar projeto atual | — | `{ok}` |
| **POST** | `/api/project/save` | Salvar projeto (HSF) | `{path?, name?}` | `{ok, path}` |
| **POST** | `/api/project/export-hsf` | Exportar HSF para diretório | `{path}` | `{ok, path}` |
| **POST** | `/api/project/import-gdl` | Importar `.gdl`/`.txt` | `{path, script_type?}` | `{ok, project:{...}}` |
| **POST** | `/api/project/import-gsm` | Importar `.gsm` via LP_XMLConverter | `{path}` | `{ok, project:{...}, import_candidate?}` |
| **POST** | `/api/project/import-blender` | Importar script Blender (BS2G) | `{path, mode:"primitive"|"mesh"}` | `{ok, project:{...}}` |
| **GET** | `/api/project/scripts` | Listar scripts do projeto | — | `{ok, scripts:[{name, content, line_count}]}` |
| **GET** | `/api/project/script/:name` | Ler script específico | — | `{ok, name, content}` |
| **POST** | `/api/project/script/:name` | Salvar script específico | `{content}` | `{ok}` |
| **POST** | `/api/apply` | Aplicar valores de parâmetros | `{parameters:{name:value}}` | `{ok, project:{...}}` |
| **GET** | `/api/project/parameters/effective` | Parâmetros efetivos (com overrides) | — | `{ok, parameters:[...]}` |
| **POST** | `/api/project/parameters` | Adicionar parâmetro | `{name, type, value, description, is_fixed?}` | `{ok, parameters:[...]}` |
| **POST** | `/api/project/parameters/update` | Atualizar parâmetro | `{name, value?, description?, is_fixed?}` | `{ok, parameters:[...]}` |
| **POST** | `/api/project/parameters/delete` | Remover parâmetro | `{name}` | `{ok, parameters:[...]}` |
| **POST** | `/api/project/parameters/validate` | Validar paramlist | — | `{ok, issues:[]}` |
| **POST** | `/api/compile` | Compilar real (LP_XMLConverter) | `{output_name?, output_dir?}` | `{ok, success, output_path, stdout, stderr, exit_code, mode:"real"}` |
| **POST** | `/api/compile/mock` | Compilar mock (validação só) | `{output_name?}` | `{ok, success, stdout, mode:"mock"}` |
| **POST** | `/api/preview` | Preview 3D (Three.js payload) | `{parameters?}` | `{ok, payload:{meshes:[], bounds, parameters}}` |
| **POST** | `/api/preview/2d` | Preview 2D (polígonos + textos) | `{parameters?}` | `{ok, payload:{polygons, texts, fills, contours}}` |
| **POST** | `/api/preview/authoritative` | Preview autoritativo (Archicad real) | `{parameters?}` | `{ok, payload:{meshes, bounds, appliedParameters}}` |
| **POST** | `/api/assistant` | Chat/consulta (read-only) | `{user_input, history?, assistant_settings?}` | `{ok, plain_text}` |
| **POST** | `/api/assistant/generate` | Geração com assistente (stream SSE) | `{user_input, history?, images?, agent_loop?, confirm_plan?}` | **SSE**: `event: message/data/end/error` |
| **POST** | `/api/assistant/turn` | Nova conversa unificada (entry point) | `{user_input, history?, images?, confirm_extraction?}` | `{ok, intent, plain_text, scripts?, project?, compile_result?}` |
| **POST** | `/api/modify/confirm` | Confirmar plano MODIFY | `{approve:bool, plan_id?}` | `{ok, result?}` ou SSE se approve |
| **GET** | `/api/assistant/history` | Histórico de chat | — | `{ok, history:[...]}` |
| **POST** | `/api/assistant/history` | Salvar histórico | `{history}` | `{ok}` |
| **DELETE** | `/api/assistant/history` | Limpar histórico | — | `{ok}` |
| **POST** | `/api/assistant/history/import` | Importar histórico | `{history}` | `{ok}` |
| **POST** | `/api/assistant/history/distill` | Destilar lessons | `{project_root}` | `{ok, lessons:[...]}` |
| **POST** | `/api/assistant/code-blocks` | Extrair blocos de código do chat | `{history}` | `{ok, blocks:[{script_type, content}]}` |
| **GET** | `/api/project/revisions` | Listar revisões | — | `{ok, revisions:[{id, timestamp, message}]}` |
| **POST** | `/api/project/revision/save` | Salvar revisão nomeada | `{message}` | `{ok, revision_id}` |
| **POST** | `/api/project/revision/restore` | Restaurar revisão | `{revision_id}` | `{ok, project:{...}}` |
| **POST** | `/api/project/revision/diff` | Diff entre revisões | `{from_id, to_id}` | `{ok, diff:{files:[{path, old, new}]}}` |
| **GET** | `/api/project/recent` | Projetos recentes | — | `{ok, projects:[{path, name, timestamp}]}` |
| **POST** | `/api/dialog/open-directory` | Seletor nativo pasta (HSF) | — | `{ok, path}` |
| **POST** | `/api/dialog/open-file` | Seletor nativo arquivo | `{purpose:"compiler"|"gdl"|"gsm"|"blender"}` | `{ok, path}` |
| **POST** | `/api/dialog/output-directory` | Seletor nativo pasta saída | — | `{ok, path}` |
| **GET** | `/api/settings/runtime` | Config runtime efetiva | — | `{ok, compiler, llm, agent, vision, ...}` |
| **POST** | `/api/settings/compiler` | Atualizar config compiler | `{mode:"mock"|"lp", path?, output_dir?}` | `{ok, compiler:{...}}` |
| **POST** | `/api/settings/llm` | Atualizar config LLM | `{model, temperature, max_tokens, provider_keys?, custom_providers?}` | `{ok, llm:{...}}` |
| **PATCH** | `/api/settings/llm/model` | Atualizar só model (persiste) | `{model}` | `{ok, llm:{model,...}}` |
| **POST** | `/api/session/llm/model` | Override model por sessão | `{model, reasoning_effort?}` | `{ok, session_model, effective_model}` |
| **POST** | `/api/settings/llm/test` | Testar conexão LLM | `{model?, api_key?, api_base?}` | `{ok, success, latency_ms, model}` |
| **GET/POST** | `/api/settings/llm/providers/*` | CRUD custom providers | Varia | `{ok, providers:[...]}` |
| **GET** | `/api/tapir/status` | Status conexão Archicad | — | `{archicad_connected, tapir_available, version, connection_error}` |
| **POST** | `/api/tapir/reload-libraries` | Reload libraries Archicad | — | `{ok, success}` |
| **POST** | `/api/tapir/selection/sync` | Sincronizar seleção | — | `{ok, guids:[...], details:[...]}` |
| **POST** | `/api/tapir/selection/highlight` | Highlight seleção | — | `{ok, success}` |
| **POST** | `/api/tapir/parameters/load` | Carregar parâmetros selecionados | — | `{ok, selected_params:[...]}` |
| **POST** | `/api/tapir/parameters/apply` | Aplicar edições parâmetros | `{edits:{guid::name:value}}` | `{ok, success, message}` |
| **POST** | `/api/references/adopt` | Adotar asset referência | `{image_b64, mime, token, role?}` | `{ok, asset_id}` |
| **POST** | `/api/references/select` | Selecionar asset | `{asset_id}` | `{ok}` |
| **GET** | `/api/references` | Listar assets | `?selected=true/false` | `{ok, assets:[{id, token, role, thumb_b64}]}` |
| **GET** | `/api/references/:id` | Bytes do asset | — | **Binary** (image) |
| **POST** | `/api/vision/review` | Visual review submit | `{project_root, payload, verdict}` | `{ok, review_id}` |
| **GET** | `/api/knowledge/status` | Status knowledge base | — | `{ok, free_doc_count, pro_doc_count, has_pro}` |
| **POST** | `/api/knowledge/reload` | Recarregar knowledge base | — | `{ok, message}` |
| **GET** | `/api/workspace/scan` | Escanear workspace | — | `{ok, projects:[...], groups:[...]}` |
| **POST** | `/api/workspace/init` | Inicializar workspace | `{path}` | `{ok, workspace_root}` |
| **POST** | `/api/workspace/open` | Abrir workspace | `{path}` | `{ok, workspace_root}` |
| **POST** | `/api/workspace/close` | Fechar workspace | — | `{ok}` |
| **GET** | `/api/workspace/search` | Buscar no workspace | `?q=...` | `{ok, results:[...]}` |
| **POST** | `/api/copilot/*` | Copilot Archicad (status, chat, clipboard) | Varia | Varia |
| **POST** | `/api/memory` / `/api/lessons*` | Memória/lessons | Varia | Varia |

**Streaming (SSE)**: `/api/assistant/generate` e `/api/modify/confirm` (quando `approve=true`) retornam `text/event-stream` com eventos: `message` (delta), `data` (structured), `end`, `error`.

---

## 5. Integração com Archicad

### 5.1 LP_XMLConverter (Compilação Real)

- **Binário**: `LP_XMLConverter` (embutido no Archicad 28/29).
- **macOS**: `/Applications/GRAPHISOFT/Archicad 29/Archicad 29.app/Contents/MacOS/LP_XMLConverter.app/Contents/MacOS/LP_XMLConverter`
- **Windows**: `C:\Program Files\GRAPHISOFT\Archicad 29\LP_XMLConverter.exe`
- **Modo**: `compiler.mode = "lp"` em `config.toml` + `compiler.path` apontando para o binário.
- **Comando**: `hsf2libpart <hsf_dir> <output.gsm>`
- **Normalização crítica**: `compiler.py:_normalize_registration` reescreve `Owner/Signature` no `libpartdata.xml` antes de compilar (evita GSM sem magic `MYSGCASG` = Archicad recusa abrir).

### 5.2 Tapir Add-On (Runtime Integration)

- **Add-On**: Tapir (instalável via Add-On Manager no Archicad 29).
- **Protocolo**: `archicad` Python package (`ACConnection`) → TCP porta 19723–19743 (auto-descoberta).
- **Comandos Tapir** (namespace `TapirCommand`):
  - `ReloadLibraries` — recarrega bibliotecas após compilar `.gsm`
  - `GetSelectedElements` — GUIDs dos elementos selecionados
  - `GetDetailsOfElements` — metadados (tipo, andar, camada)
  - `HighlightElements` — highlight visual na viewport
  - `GetGDLParametersOfElements` / `SetGDLParametersOfElements` — leitura/escrita parâmetros de instâncias colocadas
- **OpenBrep Add-On** (namespace `OpenBrep`, comandos custom):
  - `EvaluateLibraryPart` — preview autoritativo (Archicad real avalia geometria)
  - `VerifyLibraryPartArtifact` — verifica GSM exato (SHA256 + dependencies hash)

### 5.3 Fluxo Compilação → Archicad

```
Usuário clica "Compilar GSM" (modo LP)
        │
        ▼
HSFProject.save_to_disk()  ──►  /tmp/openbrep-xxx/MyObject/
        │                              ├── libpartdata.xml (Owner/Sig normalizados)
        │                              ├── paramlist.xml
        │                              ├── scripts/3d.gdl, 2d.gdl, ...
        │                              └── ...
        ▼
HSFCompiler.hsf2libpart(hsf_dir, output.gsm)
        │
        ▼
LP_XMLConverter hsf2libpart → MyObject.gsm
        │
        ▼ (se Tapir disponível)
TapirBridge.reload_libraries()
        │
        ▼
Archicad recarrega biblioteca → objeto disponível instantaneamente
```

### 5.4 Preview Autoritativo (P15)

`/api/preview/authoritative` → `WorkbenchProjectService.preview_authoritative` → `tapir_bridge.evaluate_library_part(libPartGuid=project.guid, parameters=overrides)` → Archicad retorna malhas reais (vertices/faces/cores) + bounds + parâmetros aplicados.

---

## 6. Fluxo Principal de Dados (Imagem → GSM)

```
┌─────────────┐
│  INPUT      │  Usuario faz upload de 1+ imagens (PNG/JPEG/WebP)
│  Imagem(s)  │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────┐
│  VISION HARNESS (S1–S4)             │
│  openbrep/vision/harness.py         │
├─────────────────────────────────────┤
│  S1: derive_role + select_schema    │  → role ∈ {outline, pattern, material, auto}
│  S2: Extração dirigida por schema   │  → ModelingPlan.fields + confidence + raw_description
│       - generic: analyze_reference_image (visual_structure)
│       - lattice_window/furniture_stack: schema.extract_prompt → LLM → JSON estrito
│  S3: Critic (bounded 1 rodada)      │  → verdicts {match/mismatch/unknown} + evidence
│       - Só roda se critic_checks não vazio + intent CREATE/IMAGE
│       - Mismatch com evidence+value → corrige campo, confidence=high
│  S4: Síntese                        │  → list[ModelingPlan | None] alinhado às imagens
└──────┬──────────────────────────────┘
       │
       ▼ (se confirm_extraction=true → early exit, aguarda usuário confirmar/editar)
┌─────────────────────────────────────┐
│  PLANNER (object_planner.py)        │
│  plan_gdl_object(instruction,       │  → GDLObjectPlan (structured: object_type,
│       context, hints, skills)       │      parameters[], scripts{}, reasoning)
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│  TASKPIPELINE._handle_gdl()         │
│  (CREATE/IMAGE intent)              │
├─────────────────────────────────────┤
│  1. AssembledContext:               │
│     - project_context (HSF atual)   │
│     - knowledge_selection (selector)│
│     - skills_text (loader)          │
│  2. GDLAgent.generate_only()        │
│     - Context Surgery per-script    │
│     - ScriptGenerator (1 LLM call   │
│       por script afetado)           │
│     - Retorna {file_changes, plain} │
│  3. Aplica mudanças no HSFProject   │
│  4. Valida paramlist + StaticCheck  │
│  5. Compila (mock ou real)          │
│  6. Semantic Repair Loop (se real)  │
│  7. Delivery Finalizer (ST02)       │
│  8. Quality Ledger (G1)             │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│  OUTPUT                             │
│  • HSF Project (pasta no disco)     │
│  • .gsm compilado (se modo real)    │
│  • TaskResult {scripts, plain_text, │
│     project, compile_result,        │
│     verification, metadata}         │
└─────────────────────────────────────┘
```

**Pontos de decisão/confirmação**:
1. **Extração visão** (`confirm_extraction=true`): Harness para após S2, UI mostra cards editáveis, usuário confirma → `confirmed_extractions` reentra no pipeline.
2. **Plano MODIFY** (`confirm_plan=true`): Assistant service gera plano estruturado, UI mostra para aprovação → `/api/modify/confirm` com `approve=true` executa agent loop.

---

## 7. Pontos de Extensão Naturais

Para implementar as novas funcionalidades do fork pt-BR (VKTRS-inspired), os seguintes pontos de extensão são os mais adequados:

### 7.1 `/optimize-mesh` — Otimização de Malha (Pós-Processamento GSM)

| Local | Como Estender |
|-------|---------------|
| **Backend**: `openbrep/workbench/compiler_service.py` | Adicionar etapa pós-compile real: `WorkbenchCompilerService.compile_project` → após `HSFCompiler.hsf2libpart` sucesso, chamar novo `MeshOptimizer.optimize(gsm_path)` antes de retornar. |
| **Novo módulo**: `openbrep/mesh_optimizer.py` | Wrapper para ferramentas de otimização (ex: `meshoptimizer` Rust, `pygltflib` + `trimesh`, ou CLI Archicad `Polygon Reduction`). Entrada: `.gsm` path + config (target triangles, preserve UVs). Saída: `.gsm` otimizado + relatório (tri count before/after, deviation). |
| **API**: Nova rota `POST /api/optimize-mesh` | `{gsm_path, target_triangles?, preserve_uvs?}` → `{ok, optimized_gsm_path, report}`. Lock-free (read-only no GSM). |
| **Frontend**: Botão "Otimizar Malha" no painel Preview/Compile | Chama `/api/optimize-mesh` → mostra diff visual (Three.js before/after) + métricas → botão "Substituir GSM". |

**Integração Archicad**: GSM otimizado segue mesmo fluxo — `TapirBridge.reload_libraries()` recarrega.

---

### 7.2 `/enscape-compat` — Compatibilidade Enscape (Materiais + PBR)

| Local | Como Estender |
|-------|---------------|
| **Knowledge**: `knowledge/wiki/ENS_MATERIAL.md` | Novo doc com mapeamento GDL `MATERIAL` → Enscape PBR (albedo, roughness, metalness, normal, emissive). Regras: `DEFINE MATERIAL` com `rgb` + `specular` + `transparency` + `emission` + `texture` paths. |
| **Static Checker**: `openbrep/static_checker.py` | Nova check `enscape_material_compliance`: valida se materiais usam `DEFINE MATERIAL` com attributes Enscape-compatíveis (warn se só `MATERIAL` índice). |
| **Script Generator**: `openbrep/script_generator.py` | Injetar snippet PBR padrão no contexto 3D quando `intent=CREATE` e projeto tem parâmetros de material. |
| **Paramlist**: `openbrep/paramlist_builder.py` | Novos tipos/validações para parâmetros PBR: `RealNum roughness`, `RealNum metalness`, `String albedo_map`, `String normal_map`. |
| **API**: `POST /api/enscape-compat/check` | `{project_path?}` → `{ok, issues:[{file, line, message, severity}], suggestions:[{param, snippet}]}`. |
| **Frontend**: Painel "Enscape Compat" no Preview | Mostra issues + botão "Aplicar Fixes" (chama `/api/apply` com snippets sugeridos). |

**Nota**: Enscape lê materiais do Archicad; a compatibilidade é garantir que o GDL gere `MATERIAL` com attributes que o Enscape mapeia corretamente (via superfície Archicad).

---

### 7.3 `/send-to-archicad` — Envio Direto (One-Click Deploy)

| Local | Como Estender |
|-------|---------------|
| **Tapir Controller**: `openbrep/tapir_controller.py` | Nova função `tapir_deploy_gsm(gsm_path, lib_part_name, overwrite=True)` → `VerifyLibraryPartArtifact` (valida) → `ReloadLibraries` → opcional `HighlightElements` do objeto recém-carregado. |
| **Compiler Service**: `openbrep/workbench/compiler_service.py` | Em `compile_project`, se `body.get("deploy_to_archicad")`, chamar `tapir_deploy_gsm` após compile sucesso. |
| **API**: `POST /api/send-to-archicad` | `{gsm_path?, project_current:true, highlight:true}` → `{ok, success, message, tapir_status}`. |
| **Frontend**: Botão "Enviar ao Archicad" (ícone raio) na barra de compile | Visível só se `tapir_status.tapir_available=true`. Toast "Objeto atualizado no Archicad" + highlight temporário. |
| **Config**: `config.toml` | `[deploy] auto_reload = true, highlight_duration = 3` |

**Fluxo**: Compila → Valida GSM (SHA256) → `VerifyLibraryPartArtifact` (Archicad carrega em memória temporária, verifica dependências, rola back) → `ReloadLibraries` → Highlight.

---

### 7.4 Módulo de Biblioteca Compartilhada (Shared Library / VKTRS-style)

| Local | Como Estender |
|-------|---------------|
| **Workspace**: `openbrep/workbench/workspace_session_service.py` | Estender `WorkspaceSessionService` com `library` namespace: `library_scan`, `library_search`, `library_import_object`, `library_publish_object`. Workspace raiz tem pasta `library/` (além de `projects/`). |
| **HSFProject**: `openbrep/hsf_project.py` | Método `export_as_library_part(category, tags, thumbnail_b64)` → gera HSF + metadados JSON (categoria, tags, preview, author, version). |
| **Novo Service**: `openbrep/workbench/library_service.py` | CRUD biblioteca: `add_object(hsf_path, metadata)`, `search(query, category, tags)`, `get_object(guid)`, `install_to_project(guid, target_project)`. Versionamento semântico (major.minor.patch). |
| **API**: Rotas `/api/library/*` | `GET /api/library` (lista), `POST /api/library/publish` (do projeto atual), `POST /api/library/install` (para projeto atual), `GET /api/library/:guid/thumbnail`. |
| **Frontend**: Painel "Biblioteca" (aba lateral) | Grid com cards (thumbnail, nome, categoria, tags, versão). Drag-and-drop para projeto. Filtros por categoria (Portas, Janelas, Móveis, Estrutura). |
| **Knowledge**: `skills/library_publishing.md` | Skill para AI ajudar a publicar: "Publique este objeto na biblioteca com categoria Móveis, tags [cozinha, base], versão 1.0.0". |

**Arquitetura biblioteca**:
```
workspace/
├── projects/           # HSF projects ativos (como hoje)
└── library/            # NOVO: biblioteca compartilhada
    ├── objects/        # GUID-named folders (HSF completo)
    │   ├── ABC123.../
    │   │   ├── libpartdata.xml
    │   │   ├── ...
    │   │   └── _library_meta.json   # {category, tags, version, author, thumbnail_b64}
    │   └── ...
    └── index.json      # Índice rápido: [{guid, name, category, tags, version, updated_at}]
```

**Integração VKTRS**: UI inspirada no VKTRS — biblioteca visual com thumbnails 3D (Three.js render do GSM), busca fuzzy, favoritos, collections pessoais.

---

## 8. Resumo de Arquivos-Chave para o Fork

| Funcionalidade | Arquivos Principais a Modificar/Estender |
|----------------|------------------------------------------|
| **Core generation** | `core.py`, `runtime/pipeline.py`, `script_generator.py`, `object_planner.py` |
| **Vision/Image→GDL** | `vision/harness.py`, `vision/schema_registry.py`, `vision/modeling_plan.py` |
| **Compilação/GSM** | `compiler.py`, `hsf_project.py`, `workbench/compiler_service.py` |
| **Archicad Integration** | `tapir_bridge.py`, `tapir_controller.py`, `workbench/tapir_service.py` |
| **API Endpoints** | `workbench_api.py` (roteamento), `workbench/*_service.py` (implementação) |
| **Frontend UI** | `frontend/src/workbench/`, `frontend/src/state/`, `frontend/src/components/` |
| **Config/Settings** | `config.py`, `workbench/settings_service.py`, `workbench/provider_service.py` |
| **Knowledge/Skills** | `knowledge/`, `skills/`, `knowledge_selector.py`, `skills_loader.py` |

---

## 9. Diagramas de Sequência (Resumidos)

### 9.1 CREATE com Imagem (Vision Harness → GSM)

```
User                    Frontend                    Backend (Pipeline)              Archicad
  │                        │                            │                              │
  ├─ Upload imagens ──────►│                            │                              │
  │                        ├─ POST /api/project/create ─►│                              │
  │                        │                            ├─ Vision Harness (S1-S4)      │
  │                        │                            │   → ModelingPlan[]           │
  │                        │                            ├─ Planner (GDLObjectPlan)     │
  │                        │                            ├─ GDLAgent.generate_only()    │
  │                        │                            │   → Script changes per file  │
  │                        │                            ├─ Apply to HSFProject         │
  │                        │                            ├─ StaticCheck + Validate      │
  │                        │                            ├─ Compile (mock/lp)           │
  │                        │                            │   → LP_XMLConverter          │
  │                        │                            │        │                     │
  │                        │                            │        ▼ (se Tapir)          │
  │                        │                            │   ReloadLibraries ──────────►│
  │                        │                            │        │                     │
  │                        │◄─ TaskResult (scripts,     │        │                     │
  │                        │     project, gsm_path) ────┤        │                     │
  │                        │                            │        │                     │
  ▼                        ▼                            ▼        ▼                     ▼
```

### 9.2 MODIFY com Agent Loop (Budget + Tools)

```
User                    Frontend                    Backend (Pipeline)              Archicad
  │                        │                            │                              │
  ├─ "Mude X para Y" ────►│                            │                              │
  │                        ├─ POST /api/assistant/turn ─►│                              │
  │                        │                            ├─ IntentRouter → MODIFY       │
  │                        │                            ├─ _try_micro_modify (det.)    │
  │                        │                            ├─ _try_skill_ops (template)   │
  │                        │                            ├─ _try_param_modify (DSL)     │
  │                        │                            ├─ _handle_modify_agent_loop  │
  │                        │                            │   RunControl (budget/timeout)│
  │                        │                            │   Loop:                      │
  │                        │                            │     LLM → tool_calls         │
  │                        │                            │     execute_tool (patch_script,│
  │                        │                            │                    compile,   │
  │                        │                            │                    read_script) │
  │                        │                            │     StaticCheck + Compile    │
  │                        │                            │     Semantic Repair          │
  │                        │                            │     until success/budget     │
  │                        │                            │   → Delivery Finalizer       │
  │                        │                            │        │                     │
  │                        │                            │        ▼ (se Tapir)          │
  │                        │                            │   ReloadLibraries ──────────►│
  │                        │◄─ SSE stream (progress) ───┤        │                     │
  │                        │◄─ TaskResult final ────────┤        │                     │
  ▼                        ▼                            ▼        ▼                     ▼
```

---

## 10. Convenções e Boas Práticas do Código-Base

1. **HSF-native**: Nunca edite `.gsm` direto. Fonte = pasta HSF (`libpartdata.xml`, `scripts/`, etc.).
2. **UTF-8 BOM**: Todos arquivos texto HSF usam `utf-8-sig` (LP_XMLConverter exige).
3. **Context Surgery**: Geração per-script (um LLM call por script afetado), não single-call monolítico.
4. **Lock por sessão**: `WorkbenchSession._op_lock` serializa rotas mutantes; rotas lock-free declaradas em `request_gate.py`.
5. **Project epoch**: `project_epoch` incrementado a cada troca de projeto; frontend descarta resultados assíncronos de epoch anterior.
6. **Delivery Finalizer (ST02)**: Ponto único de decisão `delivery_source` (success/verified/changed_files) — não duplique lógica.
7. **Quality Ledger (G1)**: Observer-only, não afeta prompts nem delivery gate.
8. **Codex BYOA**: `openai-codex/*` models → app-server turn (ephemeral thread, approval never). Fail closed se não logado.
9. **Testes**: `pytest tests/ -q` (3000+ pass), `cd frontend && npx vitest run` (780+ pass). Benchmark replay com golden corpus.
10. **Configuração**: `config.toml` (user) + `config.example.toml` (template). `[llm]`, `[compiler]`, `[agent]`, `[vision]`, `[library]`, `[deploy]`.

---

*Documento gerado em 2026-12-15 baseado no OpenBrep v0.13.1 (MIT). Para o fork pt-BR/VKTRS, use este documento como referência arquitetural base.*