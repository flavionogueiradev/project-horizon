# CONTEXTO-MESTRE — Project Horizon (App do 2º Monitor)

> **Leia APENAS este arquivo ao abrir uma nova conversa** para economizar cota de IA sem perder visão do projeto.

## 1. Projeto e Objetivo
App web interativo local (rodando no **2º monitor**) enquanto o aluno programa no VS Code / Beecrowd no **1º monitor**. Foco exclusivo no **1º Período de Sistemas de Informação (UNIPAM — Grade 2023)**, sem adiantar matérias do 2º–4º período.

## 2. Arquitetura & Escopo (Produção Local Completa)
- **Escopo Completo (29/29 micro-lições, 4 Sprints):** Base Matemática Mínima (4) + Lógica Aplicada (7) + Algoritmos I em C (8) + Web I HTML/CSS/JS com fio condutor *Painel Pessoal SI* (6) + Git/GitHub & Vocabulário PT↔EN (4).
- **Beecrowd & Chefões:** **44/44 problemas Iniciante** (**20 Essenciais + 24 Reforço**) com Dicas em 3 Camadas livres de código C pronto + **Diagnóstico C Local (`c-linter-local.ts`)** de 10 regras a 0 tokens + **4/4 Simulados Chefão de Sprint** (`sprint-boss`) + **Glossário PT↔EN** (65 termos nas 5 trilhas).
- **Loop Didático (6 passos):** 1. Analogia + Gancho/Objetivo → 2. Simulador guiado com missões → 3. *Predict* + Hipercorreção → 4. *Worked → Faded → Parsons* → 5. Prática real inédita (Beecrowd / Desafio Próprio) → 6. Autoexplicação em 1 frase + FSRS.
- **Hábitos e Retenção:** Modos 5/25/40 min + pausa Zeigarnik, planos "Se → Então", `SessionActionsContext` + `SessionTickContext`, `ts-fsrs` local (`desiredRetention: 0.90`, `enableFuzz: true`, fila congelada + Recuperação Gentil), **zero streak punitivo / zero XP vazio**, **5 Métricas de Domínio Real**.
- **Stack & Dados:** Vite + React 19 + TS + Tailwind v4 (`tokens.css` + `@fontsource/inter` & `@fontsource/jetbrains-mono` + primitivos `components/ui/`) + `HashRouter` + `katex` + `prism-react-renderer` + `ts-fsrs` + `dexie` v2 (9 stores, migração v1→v2 segura + Backup v1/v2) + `zod`/`vitest` em `app/`.
- **Simuladores & Qualidade:** 7 motores (`bit-lamps`, `logic-circuit`, `truth-table`, `c-dry-run`, `code-challenge` incl. `faded-code`, `css-playground`, `git-simulator`, além de `sprint-boss`) + 3 widgets SVG (`venn-diagram`, `modulo-clock`, `web-flow-mini`). Validação estática estrita via `npm run validate:content:strict` e `npm run check`.

## 3. Mapa Ativo do Repositório
| Pasta | Conteúdo principal |
| :--- | :--- |
| `app/src/content/` | `trails.json`, `glossary.json`, `sprint-bosses.json`, `beecrowd/`, `challenges/`, `lessons/trilha-0..4/`, `simulators/` |
| `app/src/engines/` | Motores puros (`fsrs`, `metrics`, `truth-table`, `c-dry-run`, `code-challenge`, `bit-lamps`, `logic-circuit`, `css-playground`, `git-simulator`, `sprint-boss`, `widgets`, `c-linter-local.ts`, `surgical-prompt.ts`) e testes Vitest |
| `app/src/features/simulators/` | Componentes interativos dos simuladores, widgets SVG, `CodeChallengeRunner.tsx` e `SimulatorDispatcher.tsx` |
| `app/src/pages/` | Telas (`HomePage`, `TrailsPage`, `LessonPage`, `SprintBossPage`, `BeecrowdListPage`, `BeecrowdDetailPage`, `ReviewPage`, `DomainPage`, `SettingsPage`) |
| `app/src/storage/` | `dexie-db.ts` (v1→v2), `backup.ts` (v1/v2), `persistence-port.ts`, `PersistenceContext.tsx` |
| `scripts/` | `start-guide.ps1` (sobe o servidor Vite e abre o navegador no 2º monitor) e `open-lab.ps1` |

## 4. Inicialização e Verificação
- **Iniciar no 2º monitor:** `.\scripts\start-guide.ps1` na raiz (ou `cd app && npm run dev`).
- **Validar código e conteúdo:** `cd app && npm run check && npm run validate:content:strict && npm run build`.
