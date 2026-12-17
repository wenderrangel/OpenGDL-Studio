<p align="center">
  <img src="assets/logo.jpg" width="1525" alt="logo">
</p>

# OpenGDL Studio

**Plataforma pt-BR para geração de objetos paramétricos GDL (`.gsm`) para o Archicad 29 a partir de imagens e linguagem natural.**

> Fork do [OpenBrep](https://github.com/byewind1/openbrep) (MIT) com UX inspirada no [VKTRS](https://vktrs.co).

[简体中文](README.zh-CN.md) | **Português (Brasil)**

---

## Status do projeto

| Fase | Escopo | Status |
|---|---|---|
| **Fase 1** | i18n pt-BR 100% (563 chaves) + layout VKTRS (left rail, right rail, center tabs, action bar) | ✅ Concluída |
| **Fase 2** | Validação real com Archicad 29 + Tapir, pipeline LLM real, testes de integração | 🚧 Em andamento |

⚠️ **Importante**: a Fase 1 foi validada com testes unitários (`vitest`, `tsc`) e backend mockado. A integração real com Archicad 29 + Tapir e com provedores LLM reais ainda será validada na Fase 2.

---

## O que é

OpenGDL Studio é um fork do OpenBrep — um workbench de IA para Archicad e desenvolvimento GDL — adaptado para:

- **Interface 100% em português (pt-BR)** — locale padrão, seletor de idioma, paridade de chaves com `en` e `zh`
- **Layout inspirado no VKTRS** — prompt com imagens à esquerda, abas de visualização/parâmetros/scripts/validação à direita, barra de ação inferior
- **Fluxo de geração guiado** — upload de imagem + prompt → gerar objeto → compilar `.gsm` → enviar ao Archicad via Tapir

---

## Funcionalidades

### Layout VKTRS

- **Left rail** — `PromptInputArea` (upload multi-imagem por drag/paste/file, thumbnails removíveis, textarea de prompt, seletor de modelo) + `WorkspacePanel` colapsável
- **Center stage** — abas `3D`, `Editor`, `Compare`
- **Right rail** — abas `3D`, `2D`, `Inspect`, `AI`, `Parameters`, `Scripts`, `Validation`
  - `Parameters` — `ParameterRail` (edição de parâmetros do projeto)
  - `Scripts` — `ScriptTree` + `ScriptEditor` (Monaco, colapsível)
  - `Validation` — `ValidationLog` (parâmetros inválidos, erros de compilação, avisos)
- **Bottom action bar** — 3 botões:
  - **Gerar Objeto** — envia o prompt/imagens (fluxo conversacional com card de confirmação)
  - **Compilar** — `POST /api/compile`
  - **Enviar ao Archicad** — `POST /api/tapir/parameters/apply` (envia as edições de parâmetros staged do painel Tapir)

### i18n

- `ptBR.ts` com **563 chaves**, paridade exata com `en.ts` e `zh.ts` (validada por `i18n.test.ts`)
- Default `pt-BR` no `uiPrefsStore`
- Seletor de idioma em `InterfaceSettingsPanel` com `Português (Brasil)` como primeiro item
- Placeholders preservados (`{model}`, `{count}`, `{time}`, etc.) — nunca traduzidos

### Backend / integração

- Endpoints: `/api/project/create`, `/api/compile`, `/api/preview`, `/api/preview/2d`, `/api/tapir/status`, `/api/tapir/reload-libraries`, `/api/tapir/parameters/apply`, `/api/references/adopt`, `/api/settings/llm/model`
- Compilação `.gsm` via LP_XMLConverter (Archicad 29) ou modo mock
- Tapir: status, reload de bibliotecas, aplicação de parâmetros

---

## Requisitos

- **Node.js 25+** (recomendado: v26.13.1 via [fnm](https://github.com/Schniz/fnm))
- **Python 3.10+** com o pacote `openbrep` instalado em modo editável
- **Archicad 29 + Tapir** (opcional na Fase 1; obrigatório para validação real na Fase 2)
- Desenvolvimento validado em **Windows + PowerShell 5.1**; macOS/Linux devem funcionar com os mesmos comandos

---

## Instalação (desenvolvimento)

### 1. Backend Python

```bash
git clone https://github.com/wenderrangel/OpenGDL-Studio.git
cd OpenGDL-Studio
pip install -e ".[ui]"
```

### 2. Frontend

```bash
cd frontend
npm install
```

No Windows, o Node via fnm não está no PATH por padrão. Em cada sessão nova:
```powershell
$env:PATH = "$env:APPDATA\fnm\node-versions\v26.13.1\installation;$env:PATH"
```

### 3. Rodar

```bash
# Da raiz do repo (backend Python + frontend Vite)
obr

# Ou só o frontend em modo dev
cd frontend
npm run dev
```

O `obr` inicia o backend Python + frontend Vite e abre o navegador. Use Ctrl+C para parar.

---

## Como usar

1. **Upload de imagem (opcional)** — arraste, cole ou selecione imagens de referência no `PromptInputArea`
2. **Digite o prompt** — ex.: "faça uma estante de 600mm de largura, 400mm de profundidade, 4 prateleiras"
3. **Gerar Objeto** — botão na barra inferior (ou Send no prompt). O fluxo conversacional exibe um card de confirmação antes de aplicar
4. **Compilar** — gera o `.gsm` (mock ou LP_XMLConverter real)
5. **Enviar ao Archicad** — aplica as edições de parâmetros staged via Tapir

Alternativamente, use o `AssistantPanel` (aba AI do right rail) para conversar, adotar referências e iterar sobre o projeto.

---

## Arquitetura (resumo)

```
React (Vite + Monaco + Three.js)
        ↕ HTTP/API
Python backend (ThreadingHTTPServer + Agent Runtime)
        ↕
LP_XMLConverter (Archicad 29) / Tapir / provedores LLM
```

Documentação detalhada em `docs/ptbr/architecture.md`.

---

## Estrutura do repositório

```
OpenGDL-Studio/
├── openbrep/                 # backend Python (herdado do upstream)
│   ├── workbench/            # serviços do workbench
│   ├── workbench_api.py      # API HTTP + SPA
│   ├── core.py               # loop do agente
│   ├── compiler.py           # wrapper LP_XMLConverter
│   └── ...
├── frontend/                 # React + Vite + Monaco + Three.js
│   └── src/
│       ├── components/
│       │   ├── VKTRSLeftRail.tsx
│       │   ├── VKTRSRightRail.tsx
│       │   ├── BottomActionBar.tsx
│       │   ├── PromptInputArea.tsx
│       │   ├── ComparePane.tsx
│       │   └── ValidationLog.tsx
│       ├── i18n/locales/
│       │   ├── ptBR.ts       # 563 chaves
│       │   ├── en.ts
│       │   └── zh.ts
│       └── test/setup.ts     # MemoryStorage para Node 25+
├── docs/ptbr/
│   ├── architecture.md       # arquitetura do OpenBrep
│   └── phase1-plan.md        # plano técnico da Fase 1
├── README.md                 # este arquivo (pt-BR)
├── README.zh-CN.md           # README original do upstream (referência)
└── INSTALL_CN.md             # instalação original do upstream (referência)
```

---

## Testes

```bash
cd frontend
$env:PATH = "$env:APPDATA\fnm\node-versions\v26.13.1\installation;$env:PATH"  # Windows

npx tsc --noEmit          # typecheck
npx vitest run            # suíte completa
```

Suíte atual (Fase 1): i18n (13), WorkbenchAppDraftSafety (6), PromptInputArea (2), ComparePane (2), ValidationLog (3), BottomActionBar (6), ParameterRail (12), PreviewWorkspaceStage (8), InterfaceSettingsPanel (7).

---

## Roadmap — Fase 2

- [ ] Validação real com Archicad 29 + Tapir (`/api/tapir/status`, `/api/compile`, `/api/tapir/parameters/apply`)
- [ ] Pipeline LLM real (`/api/project/create` com imagem/prompt gerando `.gsm` de verdade)
- [ ] Testes de integração / E2E
- [ ] Decisões de produto pendentes:
    - **Gerar Objeto** reusa o fluxo conversacional (`submitVKTRSPrompt`); decidir se/quando usar `createProjectFromPrompt` (geração direta)
    - **Enviar ao Archicad** envia `tapirStatus.param_edits` (edições staged); validar se deve enviar também `draftParameters` do projeto
    - Tabs 3D/2D no right rail: validar UX (mini-preview vs redundância com o center stage)

---

## Documentação

- `docs/ptbr/architecture.md` — arquitetura do OpenBrep (módulos, endpoints, fluxo de dados)
- `docs/ptbr/phase1-plan.md` — plano técnico da Fase 1
- `README.zh-CN.md` — README original do upstream (referência histórica)
- `INSTALL_CN.md` — instalação original do upstream (referência histórica)

---

## Baseado em

- **OpenBrep** — projeto original (MIT). Toda a arquitetura de backend, pipeline GDL, compilador e integração Archicad vem dele.
- **VKTRS** — inspiração de UX para o layout de prompt + rails.

---

## Contribuição

Este é um fork pessoal em desenvolvimento ativo (Fase 2). Issues e PRs são bem-vindos no repositório do fork: github.com/wenderrangel/OpenGDL-Studio.

---

## Licença

MIT — veja [LICENSE](LICENSE).