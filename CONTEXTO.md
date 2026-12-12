# CONTEXTO: Project Horizon

> **Chat novo? Leia só este arquivo.** Ele basta para quase toda tarefa; não releia o repositório inteiro.

## 1. O que é
App web **local** de estudo para o 1º período de Sistemas de Informação (UNIPAM, grade 2023). Uso: antes das aulas (estimadas para 01/02/2027) e durante o curso. Foco 100% em aprender: **sem** notas, calendário ou painel administrativo (o site da faculdade já tem).

**Conteúdo:** 7 trilhas, 55 lições (43 da grade em 4 Sprints + 12 do Arsenal), 165 desafios, 55 simuladores, 44 Beecrowd, 25 exercícios de C no Lab (C01 a C25), 4 Chefões e 131 termos no glossário.

**Uma lição tem 6 passos:** Analogia (com pré-teste e explicação em 3 níveis) → Simular → Prever (com grau de certeza) → Guiada → Prática → Fechar (explicar com as próprias palavras, fala de apresentação e cards para a Revisão).

## 2. Stack
`Vite` + `React 19` + `TypeScript` + `Tailwind v4` (`tokens.css`) + `HashRouter` + `dexie` (IndexedDB) + `ts-fsrs` + `zod` + `katex` + `prism-react-renderer` + `vitest`. Sem backend próprio: a API local é um plugin do Vite.

## 3. Mapa de `app/`
| Pasta | O que tem |
| :--- | :--- |
| `server/` | API local. `local-api.ts` (rotas), `security.ts` (só loopback + cabeçalho `x-horizon`), `c-runner.ts` (gcc), `ai-proxy.ts` (NVIDIA) |
| `src/ai/` | Monitor IA: `models.ts`, `orchestrator.ts`, `prompts.ts`, `text.ts`, `markdown.ts` |
| `src/features/ai/` | Telas da IA: `MonitorPanel`, `AiButtons`, `FeynmanCheck`, `AiSettingsCard` |
| `src/features/lab/` | Laboratório: `CLab`, `WebLab`, `LogicLab`, `CodeEditor` |
| `src/features/training/` | Treino misto |
| `src/features/home/` | Roteiro de hoje e ritmo até as aulas |
| `src/features/simulators/`, `src/features/challenges/` | Simuladores e uma tela por tipo de desafio |
| `src/engines/` | Regras puras, com teste ao lado: `fsrs`, `training`, `daily-plan`, `judge`, `truth-table`, `c-dry-run`, `gcc-translate`, `metrics`, `sprint-boss`… |
| `src/content/` | Todo o conteúdo em JSON/TS. `catalog.ts` carrega, `method.ts` descreve as técnicas de estudo |
| `src/components/layout/navigation.ts` | **Fonte única** de menu, atalhos, busca `Ctrl+K` e título das telas |
| `src/storage/` | `dexie-db.ts`, `backup.ts`, `local-data.ts` (o que entra no backup e no reinício) |
| `scripts/` | `validate-content.ts`, `verify-lab.ts`, `verify-ia.ts` |

Na raiz, `scripts/`: `start-guide.ps1` (abre o app), `ligar-ia.cmd` + `configurar-ia.ps1` (guardam a chave).

## 4. Regras que o código segue
- **Revisão (FSRS):** conta em dias, não em minutos. Quem lembrou só revê em outro dia; quem errou mantém o card para hoje. Erro com "Certeza" volta primeiro.
- **Treino misto:** só entra lição já estudada (concluída ou do passo 4 em diante); evita duas questões seguidas da mesma matéria; erro ainda vivo tem mais peso.
- **Juiz de C:** compila com avisos ligados, tem limite de tempo e de saída e diferencia resposta errada, formatação, tempo e erro de execução.
- **Backup:** JSON com progresso e códigos do Lab. Nunca leva a chave nem a configuração da IA.

## 5. Monitor IA
**Chave:** só o servidor local lê, nesta ordem: variável `NVIDIA_API_KEY` → `app/.env.local` → variável de usuário do Windows. Nunca vai para o navegador, para o Git nem para log. Não peça a chave em chat nem a imprima.

**Modelos (`models.ts`):** três papéis. `rapido` (chat e correção de explicação), `codigo` (erro do gcc e pistas) e `raciocinio` (revisor). A ordem foi **medida**, não chutada. Se um modelo falha, demora ou devolve 404, entra o próximo. Lista mudou? `npm run verify:ia` (aceita nomes de modelos para comparar) e ajuste `PREFERENCES`.

**Conferência (`reviewAnswer`):** outro modelo revisa → se achar erro, um terceiro confirma → a resposta é reescrita. Se só um desconfiou, o aluno vê o aviso. Cada passo tem teto de 25 s.

**Anti-cola (`text.ts`):** `antiColaLevel` olha a conversa inteira, porque insistindo a solução saía em pedaços. Primeiro pedido: no máximo um trechinho. Insistiu sem mostrar o próprio código: nenhuma linha. `redactFullSolutions` garante isso mesmo se o modelo desobedecer.

**Explicação do aluno:** a IA julga ponto por ponto e **o app calcula a nota** (`feynmanSchema`). No que faltou, ela pergunta em vez de responder.

**Pistas:** usam a entrada do teste que falhou. O aluno não vê o que os revisores disseram, porque entregaria a resposta.

## 6. Comandos (PowerShell 5.1: use `;`, nunca `&&`)
| Para | Comando |
| :--- | :--- |
| Abrir o app | `.\scripts\start-guide.ps1` |
| Conferir tudo depois de mexer | `Set-Location app; npm run check; npm run build` |
| Conferir os exercícios de C com o gcc | `npm run verify:lab` |
| Medir a IA (app aberto e chave ligada) | `npm run verify:ia` |

## 7. Regras obrigatórias
- Interface, conteúdo e docs em **português do Brasil**, com frases curtas. Termo técnico aparece com o nome certo e explicado.
- A 3ª dica do Beecrowd **nunca** traz código C pronto (`validate-content.ts` confere).
- Título, enunciado e dica de erro mostram o caminho, nunca o resultado. `validate-content.ts` confere as dicas dos simuladores de C.
- Exercício novo do Lab precisa passar no `verify:lab`. Lição nova precisa passar no `validate:content:strict`.
- Para testar telas sem mexer no progresso real, use `http://[::1]:5173` (armazenamento separado e API local funcionando).
- Depois de alterar: `npm run check` e `npm run build`.
