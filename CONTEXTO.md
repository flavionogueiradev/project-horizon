# CONTEXTO — Project Horizon (App do 2º Monitor)

> **Economia de tokens:** Ao abrir um novo chat, leia **APENAS** este arquivo e a seção da fase desejada em [PLANO-CORRECOES.md](PLANO-CORRECOES.md). Não re-escaneie o repositório inteiro.

## 1. Projeto e Escopo
App web local rodando no **2º monitor** enquanto o aluno programa no VS Code / Beecrowd no **1º monitor**.
- **Foco exclusivo:** **1º Período de Sistemas de Informação (UNIPAM — Grade 2023)**.
- **Conteúdo:** **43 micro-lições** em 6 trilhas e 4 Sprints (inclui Português — Linguagem e Comunicação), **44 problemas Beecrowd** (`20` Essenciais + `24` Reforço), **4 Simulados Chefão**, **79 termos no Glossário PT↔EN**, FSRS offline (`ts-fsrs` + Dexie v2 em IndexedDB), zero tokens no uso diário.
- **Loop didático (6 passos):** Analogia → Simulador guiado → Predict + Hipercorreção → Worked/Faded/Parsons → Prática real → Autoexplicação + FSRS.

## 2. Stack
`Vite` + `React 19` + `TypeScript` + `Tailwind v4` (`tokens.css`) + `HashRouter` + `katex` + `prism-react-renderer` + `ts-fsrs` + `dexie` + `zod` + `vitest`.

## 3. Mapa de Pastas
- `app/src/pages/` — 9 telas (`HomePage`, `TrailsPage`, `LessonPage`, `SprintBossPage`, `BeecrowdListPage`, `BeecrowdDetailPage`, `ReviewPage`, `DomainPage`, `SettingsPage`)
- `app/src/features/simulators/` — 10 simuladores/widgets (inclui `FraseLabWidget` de Português) + `SimulatorMissionShell.tsx` (fluxo de missões) + `SimulatorDispatcher.tsx` + `CodeChallengeRunner.tsx` (só re-export)
- `app/src/features/challenges/` — `CodeChallengeRunner.tsx` + 1 view por tipo (`PredictCodeView`, `ParsonsView`, `ClassifyMatchView`, `BugHuntView`, `SelfExplainView`, `FadedCodeView`)
- `app/src/pages/useLessonProgress.ts` — hook de progresso atômico da `LessonPage`
- `app/src/engines/` — motores puros (`fsrs`, `metrics`, `truth-table`, `c-dry-run`, `code-challenge`, `bit-lamps`, `logic-circuit`, `css-playground`, `git-simulator`, `sprint-boss`, `widgets`, `c-linter-local.ts`, `surgical-prompt.ts`) e testes `.test.ts`
- `app/src/components/` — `ui/`, `didactic/`, `layout/` (`AppShell`, `TrailsDrawer`, `CommandPalette`), `session/`
- `app/src/content/` — `trails.json`, `glossary.json`, `sprint-bosses.json`, `beecrowd/bloco-A..F.json` (+ `index.ts`), `challenges/*.json`, `lessons/trilha-0..5/`, `simulators/trilha-0..5.json` (+ `index.ts`), `catalog.ts` + `catalog-index.ts`
- `app/src/schemas/` — schemas Zod (`lesson`, `challenge`, `beecrowd`, `sprint-boss`, `backup`)
- `app/src/storage/` — `dexie-db.ts`, `backup.ts`, `persistence-port.ts`, `PersistenceContext.tsx`
- `app/src/styles/` — `tokens.css`, `global.css`
- `scripts/` — `start-guide.ps1`

## 4. Comandos (Windows PowerShell 5.1 — use `;`, nunca `&&`)
- **Iniciar app no 2º monitor:** `.\scripts\start-guide.ps1`
- **Validar tudo (typecheck + vitest + strict content):** `Set-Location app; npm run check; npm run build`

## 5. Regras Obrigatórias
- Responder e escrever UI/docs sempre em **Português do Brasil (PT-BR)**.
- **Camada 3 do Beecrowd** nunca pode conter código C pronto (regra validada em `app/scripts/validate-content.ts`).
- Sempre executar `Set-Location app; npm run check; npm run build` após alterações.
