# Plano de Correções e Melhorias — Project Horizon

> **Instrução para novos chats:** Leia apenas o [CONTEXTO.md](CONTEXTO.md) e a seção da **sua fase** abaixo. Ao terminar, execute `Set-Location app; npm run check; npm run build` e marque a fase correspondente como `[x]` no quadro de progresso.

## Progresso Geral
- [x] **Fase 1** — Faxina de arquivos, reorganização e economia de tokens
- [x] **Fase 2** — Desbloqueio das etapas, simuladores e fluxo da lição
- [x] **Fase 3** — Correções visuais globais, contraste WCAG e layout de 2º monitor
- [x] **Fase 4** — Estado, FSRS, Chefão, Sessão, Linter C e enxugamento da UI
- [x] **Fase 5** — Correção de conteúdo, gabaritos, Beecrowd e progressão
- [x] **Fase 6** — Performance (bundle/fontes), modularização de JSONs e blindagem de validação

---

## Fase 2 — Desbloqueio das Etapas, Simuladores e Fluxo da Lição

### 2.1 Fluxo unificado dos Simuladores (`SimulatorMissionShell.tsx`)
- **Extrair** `app/src/features/simulators/SimulatorMissionShell.tsx` com:
  - Barra de missões, contador de progresso (`Concluídas: X/N`), abertura automática na 1ª missão pendente (`firstPending`), botão destacado **`Próxima missão →`** ao concluir e indicador claro quando todas as missões estiverem concluídas.
- **Aplicar** nos 9 simuladores (`VennDiagramWidget`, `ModuloClockWidget`, `BitLampsSimulator`, `LogicCircuitSimulator`, `TruthTableSimulator`, `CDryRunSimulator`, `CssPlaygroundSimulator`, `GitSimulator`, `WebFlowMiniWidget`), removendo os headers duplicados.

### 2.2 Fluxo atômico e seguro na `LessonPage`
- **Extrair** hook `app/src/pages/useLessonProgress.ts` a partir de `app/src/pages/LessonPage.tsx`:
  - Aguardar `port.getLessonProgress(loaded.id)` **antes** de liberar `setLoadingLesson(false)` (evita vazamento de `step`/`missoesConcluidas` da lição anterior ao trocar de rota).
  - Filtrar `completedMissions` pelos IDs válidos da `simConfig.missoes` atual.
  - Eliminar closures stale em `persistProgress` usando `refs` atualizados para `step`, `checklist`, `autoexplicacao` e `missoesConcluidas`.
  - Gravar `atualizadaEm: new Date().toISOString()` no `LessonProgressRecord` (adicionar campo opcional `atualizadaEm?: string` em `app/src/storage/persistence-port.ts`).

### 2.3 Modularizar e corrigir `CodeChallengeRunner`
- **Refatorar** `app/src/features/simulators/CodeChallengeRunner.tsx` (973 linhas) para `app/src/features/challenges/` com 1 arquivo por tipo (`CodeChallengeRunner.tsx`, `PredictCodeView.tsx`, `ParsonsView.tsx`, `ClassifyMatchView.tsx`, `BugHuntView.tsx`, `SelfExplainView.tsx`, `FadedCodeView.tsx`), mantendo re-export compatível se necessário.
- **Corrigir UX e avaliação:**
  - Exibir mensagem explícita perto do botão de verificar quando estiver `disabled` (ex.: *"Selecione seu nível de certeza (Chute / Acho / Certeza) para verificar"* ou *"Clique na linha com bug no código acima"*).
  - **`FadedCodeView` + `app/src/engines/code-challenge/engine.ts` (`evaluateFadedCode`):** ampliar largura dos inputs (`min-w-[7rem] sm:min-w-[9rem]` ou largura proporcional ao esperado) para não cortar `addEventListener`/`space-between`; normalizar respostas tolerando case-insensitive em `logica`/`html`/`css`, espaços ao redor de operadores/vírgulas e ordem alternativa em conjunto (`2,1` em `D0.1-p5-faded-operacoes`).
  - **`ParsonsView`:** adicionar `whitespace-pre-wrap` nos `<span>` que exibem `b.codigo` e `block.codigo` para preservar quebras de linha em blocos multilinhas.
  - **`SelfExplainView`:** corrigir race condition no botão *"Faltou ponto-chave"* (aguardar `onMistake` antes de `onSuccess`, ou unificar fluxo) e desabilitar ambos os botões após avaliação (`disabled={evaluationDone !== null}`).
  - **`BugHuntView` + `evaluateBugHunt`:** adaptar prefixo do feedback por `payload.linguagem` (`'c'` → `"Tradução do gcc:"`, `'html' | 'css' | 'js'` → `"Diagnóstico:"`); melhorar destaque visual de linhas clicáveis em `CodeBlock`.
  - Ocultar aviso *"Card salvo automaticamente na sua fila FSRS e no Cofre de Armadilhas."* quando `suppressAutoPersist={true}` (durante o Chefão).

### 2.4 Bugs específicos dos 9 simuladores e motores
- **`VennDiagramWidget.tsx`:** usar `<clipPath>` / `<mask>` SVG real para pintar **exclusivamente** `Só A` (sem cobrir `A ∩ B` em `A − B`), desenhar lente exata na interseção (sem elipse vazando fora dos círculos), renderizar badges dos elementos alocados dentro das regiões no modo `alocar-elementos` e dar respiro aos rótulos `rotuloA`/`rotuloB`.
- **`LogicCircuitSimulator.tsx` + `app/src/schemas/challenge.schema.ts`:** mostrar cadeado + rótulo `(fixa)` + `disabled:opacity-60` nas entradas fixadas; adicionar `flex-wrap` e `overflow-x-auto` no container do circuito SVG (evita cortar o LED em telas estreitas); adicionar campos opcionais `entradaAInicial` / `entradaBInicial` no schema/componente para impedir missões pré-resolvidas (`m-l11-f`, `m-l12-ff`).
- **`ModuloClockWidget.tsx`:** renderizar escala fiel para `base = 60` (12 marcas numeradas `0, 5, 10 ... 55` com ponteiro/destaque exato do resto, evitando marcar 5/12 como se fosse 5/60) e manter destaque verde quando `alreadyCompleted` mesmo após recarregar.
- **`TruthTableSimulator.tsx`:** limpar `classFeedback` em `setClassificationChoice` e em `handleCellClick` (corrige bug onde trocar a classificação após erro pintava a mensagem de erro de verde sem chamar `onSuccess()`); adicionar `whitespace-nowrap` nos `<th>`.
- **`CDryRunSimulator.tsx` + `app/src/engines/c-dry-run/engine.ts`:** comparar valores numéricos com equivalência (`46.5` == `46.50` == `46,5`, `12.56636` == `12,56636`); exigir `!checkpointPending` no `useEffect` de conclusão do último passo; limpar `checkpointInput` ao clicar `Anterior`; usar `col-span-full` na caixinha da RAM quando o valor for array (`tipo.includes('[]')` ou valor longo).
- **`CssPlaygroundSimulator.tsx` + `app/src/engines/css-playground/engine.ts`:** remover `border-2`/`p-1` de dentro da largura `mission.containerWidthPx` (usar wrapper externo para borda/padding ou `box-sizing: content-box`) para 2 cards de 200px não estourarem visualmente 12px num container de 400px; remover `maxWidth: '100%'` do container de preview respeitando `overflow-x-auto`; corrigir no engine `renderedWidth = isBorderBox ? Math.max(state.width, paddingAndBorder) : state.width + paddingAndBorder`; adicionar `<select>` de `flex-wrap` na UI de Flexbox.
- **`GitSimulator.tsx` + `app/src/engines/git-simulator/engine.ts`:** suportar múltiplos arquivos em `git add a b`, `git add -A`/`--all`, `/` em nomes de branch, aspas/apóstrofos e `&&` em comandos (`git commit -m ...`), comando `git restore --staged <arq>` / `git reset` (+ botão rápido de unstage quando aplicável), corrigir mensagem falsa citando `.gitignore` quando `gitignoreRegras` for vazio, e evitar que comitar `style.css` na `main` trave a missão de branch (`m-p42-branch-merge`).
- **`BitLampsSimulator.tsx` + `app/src/engines/bit-lamps/engine.ts`:** adicionar separador visual entre os dois nibbles (4 bits esq. / 4 bits dir.) e não revelar a resposta binária completa de `dicaPotencias` logo no 1º erro (revelar após 2 tentativas ou botão *"Ver dica"*).
- **`WebFlowMiniWidget.tsx` + `app/src/schemas/challenge.schema.ts`:** adicionar 4ª variante `'vocab-monitoria'` para `web-flow-P4.4` (substituindo badge `"Estrutura HTML5"` por `"Diagnóstico de Monitoria"`) e aplicar `break-words` na caixa do fluxo.

### Verificação da Fase 2
- Adicionar/atualizar testes Vitest para `c-dry-run`, `git-simulator`, `code-challenge` (`evaluateFadedCode`, `evaluateBugHunt`) e `css-playground`.
- Rodar: `Set-Location app; npm run check; npm run build`.

---

## Fase 3 — Correções Visuais Globais, Contraste WCAG e Layout de 2º Monitor

### 3.1 Tema escuro nativo e Contraste WCAG (≥ 4.5:1)
- **`app/src/styles/tokens.css` & `global.css`:**
  - Adicionar `color-scheme: dark;` em `:root` / `html` para corrigir `<select>`, `<option>`, scrollbars e spinners no Windows.
  - Clarear `--text-muted` de `#6B7280` para um cinza acessível (ex.: `#94A3B8`) garantindo contraste ≥ 4.5:1 em `--bg-canvas`, `--bg-surface`, `--bg-inset` e `--bg-elevated`.
  - Ajustar fundos de `Button` `primary` (`#2563EB`) e `danger` (`#DC2626`) em `app/src/components/ui/Button.tsx` (ou tokens) para texto branco atingir ≥ 4.5:1.
  - Ajustar margens internas de `.katex-display` dentro de `.katex-display-card`.

### 3.2 `Modal.tsx` (foco quebrado e corte no topo)
- **`app/src/components/ui/Modal.tsx`:**
  - Usar `onCloseRef` dentro de `useEffect([open])` para não re-executar o efeito a cada digitação quando o pai passa `onClose` inline (resolve a perda de foco por tecla no Modal de Diagnóstico C da `BeecrowdDetailPage`).
  - Priorizar explicitamente `[autofocus]` e elementos dentro do corpo (`children`) ao definir foco inicial — nunca focar o botão `X` de fechar antes dos inputs.
  - Trocar `items-center` do overlay por `items-start` + `my-auto` no card interno para modais altos não cortarem o cabeçalho/botão `X` acima do topo da tela.
  - Adicionar scroll-lock no `document.body` enquanto aberto e focus-trap básico com `Tab`/`Shift+Tab`.

### 3.3 `CodeBlock.tsx` e componentes didáticos/layout em tela estreita
- **`app/src/components/didactic/CodeBlock.tsx`:**
  - Customizar tema Prism baseado em `themes.vsDark` elevando o contraste dos tokens `constant` e `prolog`.
  - Adicionar `whitespace-normal font-sans` nas anotações de linha dentro do `<pre>` para explicações longas quebrarem linha sem gerar scroll horizontal gigante.
  - Adicionar `min-w-full w-max` nas linhas clicáveis/destacadas para o background azul/coral não cortar no scroll horizontal.
- **`app/src/components/didactic/LessonHeader.tsx`:** remover `truncate` de `<h1>` e `<p>` permitindo quebra limpa em 2º monitor estreito.
- **`app/src/components/didactic/StepRoadmap.tsx`:** substituir `min-w-[540px] grid-cols-6` por `grid-cols-3 sm:grid-cols-6` responsivo sem scrollbar horizontal.
- **`app/src/components/didactic/MathFormula.tsx`:** envolver `katex.renderToString` em `useMemo`.
- **`app/src/pages/DomainPage.tsx`:** ajustar layout das linhas de trilha (`md:flex-row` em vez de `sm:flex-row`) para a `ProgressBar` não ficar espremida em larguras de `640px–760px`.
- **`app/src/components/ui/Accordion.tsx`:** adicionar `flex-wrap` no header para `rightMeta` não espremer o título.
- **`app/src/components/ui/ProgressBar.tsx`:** proteger `value` com `Number.isFinite(value) ? value : 0`.
- **`app/src/pages/BeecrowdDetailPage.tsx` & `MasteryChecklist.tsx`:** adicionar `shrink-0` nos `<input type="checkbox">`; alinhar altura do botão de link externo em `BeecrowdListPage.tsx`.
- **`app/src/components/layout/AppShell.tsx`:** melhorar responsividade da topbar em larguras `< 480px`.

### Verificação da Fase 3
- Rodar: `Set-Location app; npm run check; npm run build`.
- Inspecionar visualmente no navegador (em largura de 2º monitor ~600px–720px) Modal de Diagnóstico C, `<select>`, `CodeBlock` anotado, `LessonHeader`, `StepRoadmap` e `DomainPage`.

---

## Fase 4 — Estado, FSRS, Chefão, Sessão, Linter C e Enxugamento da UI

### 4.1 Limpeza de código morto e simplificação de guias redundantes na UI
- **Remover escrita morta:** tirar o `useEffect` que grava `lastVisitedRoute`/`lastActiveLabel` e dispara `refresh()` em toda navegação em `AppShell.tsx`; remover campos mortos se não usados.
- **Remover exports/métodos sem uso em produção:** `useSession` (`SessionContext.tsx`), `buildMultiTrailSurgicalPrompt` (`surgical-prompt.ts`), `upsertFsrsCards` / `getBeecrowdProgress` / `saveTrap` (`persistence-port.ts` e `dexie-db.ts`), `upsertHypercorrectionCard` (`fsrs/engine.ts`).
- **Enxugar redundâncias da UI:**
  - `TrailsDrawer.tsx`: remover a lista duplicada *"5 Trilhas do 1º Período"* no rodapé (já existe na Home e em `/trilhas`).
  - `DomainPage.tsx`: remover botão duplicado *"Exportar JSON"* (manter em `/config` e no banner de 7 dias).
  - `LessonPage.tsx`: remover o input duplicado de *Gancho Zeigarnik* no Passo 6 (manter apenas no modal do Timer, evitando criar `StudySessionRecord` fake com `duracaoSeg: 0`).
  - `SettingsPage.tsx`: ajustar para **1 plano "Se → Então"** (ou exibir ambos na Home) eliminando o 2º slot morto.
  - `BeecrowdListPage.tsx`: compactar os 13 botões de filtro (combinar prioridade + status + blocos em controles mais limpos).

### 4.2 FSRS (`fsrs/engine.ts`) & `ReviewPage.tsx`
- **Atualizar objeto na fila após `[1] Errei`:** retornar `updatedCard` de `port.submitFsrsReview` (ou usar `reviewFsrsCard` / `getAllFsrsCards`) e recolocar o card **atualizado** no fim de `sessionQueue`, garantindo previews reais.
- **Corrigir `buildDailyQueue` (`app/src/engines/fsrs/engine.ts`):**
  - Aplicar limite do teto diário também na Recuperação Gentil (`distinctReviewedTodayIds`).
  - Filtrar `reviewLogs` pela trilha quando `options.filterTrilha` estiver ativo.
  - Separar orçamento de cards novos (`tetoNovosDia`) do orçamento de revisões vencidas para `tetoRevisoesDia` cheio não zerar cards novos indevidamente.
  - Em `interleaveByTrail`, não descartar cards caso haja trilha fora do array fixo.
- **Corrigir `applyTrapVaultReview`:** limpar `ultimaRevisaoContadaEm: null` quando `rating === 1`; avisar na `DomainPage` que apenas *"Bom / Fácil"* contam para superar armadilhas.
- **`AppShell.tsx` + `ReviewPage.tsx`:** ligar `?modo=recuperacao` no link *"Aquecimento 5 min"* do check-in gentil; mostrar chip de filtro ativo com botão para ver toda a fila quando `?trilha=` estiver na URL; tratar `loading === true` antes do `EmptyState` (sem flash de fila vazia).

### 4.3 `SprintBossPage.tsx`
- Preservar estado/respostas das questões já interagidas ao navegar com *Questão anterior / Próxima questão* (não desmontar com perda visual).
- Adicionar pílulas `1..N` clicáveis indicando respondidas vs pendentes.
- Travar nova alteração visual enganosa quando a questão já tiver resultado travado na 1ª tentativa (ou mostrar badge do resultado oficial).
- Ao refazer o Chefão com nota menor que `melhorNotaPct`, **não** sobrescrever `acertos` e `diagnosticoPorTrilha` do melhor resultado.

### 4.4 `SessionContext.tsx`, `SessionTimerPill.tsx` e `lib/keyboard.ts`
- Corrigir loop em `00:00`: ao zerar o bloco, resetar `activeSessionIdRef.current = null` (ou preparar próximo ciclo) para `Alt+T` / *"Retomar"* iniciar um bloco novo normalmente.
- Preservar `concluida: true` se o usuário clicar `+10 min` e pausar depois.
- Adicionar trava de concorrência em `startMode` contra duplo clique.
- Resetar estado do `SessionContext` ao executar `resetAllData` em `SettingsPage.tsx`.
- Em `SessionTimerPill.tsx`: só anexar listeners globais quando `open === true` e marcar `data-modal-open="true"` ou bloquear atalhos subjacentes enquanto o popover estiver aberto.
- Em `lib/keyboard.ts`: cobrir `role="radio"`, `role="checkbox"` e `role="menuitem"` em `isInteractiveElement`.

### 4.5 `HomePage.tsx`, `TrailsPage.tsx`, `Accordion.tsx`, `CommandPalette.tsx`
- **`HomePage.tsx`:** tratar `loading === true` antes de avaliar `isFirstVisit` (elimina flash de Onboarding no F5).
- **`HomePage.tsx` & `TrailsDrawer.tsx`:** ordenar lições `em_andamento` por `atualizadaEm` decrescente (mostra a última lição realmente estudada, não a primeira alfabética `A2.1`).
- **`TrailsPage.tsx` & `Accordion.tsx`:** sincronizar estado do `Accordion` quando `activeSprintNum` mudar após o load do IndexedDB; voltar `viewMode` para `'sprints'` quando `?trilha=` for removido; executar `scrollIntoView` na trilha destacada; tratar fallback quando todos os 4 Sprints + Chefões estiverem concluídos.
- **`CommandPalette.tsx`:** fazer `scrollIntoView({ block: 'nearest' })` no item ativo ao usar `ArrowDown`/`ArrowUp`; no listener em capture phase, não interceptar `Enter` quando o foco estiver em botão interno (como `X`).

### 4.6 `SettingsPage.tsx`, `BeecrowdDetailPage.tsx`, `PersistenceContext.tsx`, `backup.ts`
- **`SettingsPage.tsx`:** usar estado `string` nos inputs numéricos (não pular para `0` ao apagar com Backspace); não sobrescrever edições em andamento quando `refresh()` global disparar; alertar se plano "Se → Então" estiver incompleto; envolver ações de salvar/exportar/reset em `try/catch` com Toast de erro.
- **`BeecrowdDetailPage.tsx`:** isolar `armadilhaNota` e estado local de sobrescrita pelo timer `refresh()`; serializar gravações com `persistQueueRef`.
- **`PersistenceContext.tsx` & `backup.ts`:** exibir banner de erro do IndexedDB independentemente de já haver dados; validar `last_review` inválido no `normalizeBackupToV2` e consistência de `metaSemanalAlvo` por tipo em `backup.schema.ts`.

### 4.7 `metrics/engine.ts` e `c-linter-local.ts`
- **`app/src/engines/metrics/engine.ts`:** remover dupla contagem de `licoesConcluidas` em `dominioPct`; alinhar `desafiosDaTrilha` com os requisitos reais de conclusão da lição (ou indicar claramente na UI); corrigir `vocabScorePct` para considerar o total real de cards de vocabulário e revisões bem-sucedidas (`rating >= 3`), sem inflacionar com 1 erro.
- **`app/src/engines/c-linter-local.ts`:** substituir regex gulosa de `if/while` por parser de parênteses balanceados (elimina falso positivo em `if (x == 0) y = (a + b);`); rastrear profundidade real de `{}` no `switch` e suportar `case 1: x = 1;` inline; aceitar qualquer verificação `>= 0` / `< 0` na variável passada a `sqrt()`; considerar `puts`/`putchar('\n')` na regra de quebra de linha final; agrupar alertas repetidos de `float` por arquivo/linha resumo.

### Verificação da Fase 4
- Atualizar e expandir testes em `fsrs.test.ts`, `metrics.test.ts`, `c-linter-local.test.ts`, `backup.test.ts`, `keyboard.test.ts`.
- Rodar: `Set-Location app; npm run check; npm run build`.

---

## Fase 5 — Correção de Conteúdo, Gabaritos, Beecrowd e Progressão

- **`app/src/content/lessons/trilha-1/L1.2.json`:** corrigir `nao-confunda` ("Inversão com 'se' no meio (sem 'somente')") para alinhar com `workedExample` e com a Lógica formal (`p somente se q` = `p → q`).
- **`app/src/content/sprint-bosses.json`:**
  - `boss3-q4`: declarar `int validas = 0;` no `codigoComLacunas` e corrigir texto `"variável acumuladora"` → `"variável contadora"`.
  - `boss1-q1`: alinhar `feedbackErroComum` com `{2, 4} ⊆ A`.
  - `boss2-q4`: aceitar `"0.50"` e `".5"` além de `"0.5"`.
  - `boss3-q7`: alinhar nome do arquivo (`card.css` vs `style.css`).
  - `boss4-q1`: remover spoiler do nome da regra entre parênteses nos itens.
  - `boss4-q4`: corrigir enunciado (*"linha de printf"* no singular e `2.00` no feedback).
  - `boss4-q6`: ajustar título removendo referência inexistente a `===`.
- **`app/src/content/challenges/projetos-git.json`:**
  - `D4.2-faded-branch-merge`: remover `"checkout"` inválido de `respostasAceitas` (ou incluir flag na lacuna: `git {{c1}} feat-ui` aceitando `switch -c` / `checkout -b`).
  - `D4.4-p5-explain-sintese-periodo`: alinhar `enunciado` com `payload.pergunta`/`pontosChave` (Contrapositiva + Divisão Inteira/Type Casting).
- **`app/src/content/challenges/algoritmos-c.json`:**
  - `D2.4-parsons-tempo`: reescrever blocos com dependência sequencial estrita (`totalSeg = totalSeg % 3600;`) para haver 1 única ordem correta.
  - `D2.7-p5-bug-primo-reset`: ajustar código/enunciado para a linha do bug ser inequívoca (`ehPrimo = 1;` fora do loop ou linha explícita de reset).
  - `D2.5-faded-switch`: trocar `case 34: Uberlandia` por DDD oficial do Beecrowd 1050 (ex.: `31` Belo Horizonte ou `32` Juiz de Fora).
- **`app/src/content/challenges/base-matematica.json` & `logica.json`:**
  - Ampliar `respostasAceitas` em `D0.1-p5-faded-operacoes`, `D1.2-faded-traducao`, `D1.5-faded-demorgan`, `D1.6-p5-faded-contraexemplo`, `D2.8-faded-inversao-vetor`.
  - `D0.3-predict-byte`: remover `e 0xFF` do título.
  - `D1.7-classify-argumentos`: remover spoilers entre parênteses dos itens.
- **`app/src/content/lessons/trilha-0/M0.4.json`, `M0.2.json` & `trilha-1/L1.1.json`:**
  - `M0.4.json`: ajustar card FSRS `M0.4-base-2` para cobrar conceito de portas elétricas sem exigir sintaxe C (`&&`, `||`, `!`) antes de `A2.4`.
  - `M0.2.json`: corrigir `"Minutos inteiros"` → `"Horas inteiras"` na tabela rápida.
  - `L1.1.json`: corrigir título `"Os 4 tipos que NÃO são proposições"` para refletir que a 1ª linha é proposição falsa.
- **`app/src/content/simulators/configs.json`:**
  - Adicionar `entradaAInicial`/`entradaBInicial` em `m-l11-f` e `m-l12-ff`.
  - Remover spoilers de `explicacaoPreCheckpoint` em `m-a27-sentinela` e `m-a28-menor`; alinhar passo 1 de `m-a25-fallthrough`.
  - Ajustar enunciado de `m-l15-demorgan` (modo `compare` compara linha a linha).
  - Atualizar `web-flow-P4.4` para `"variante": "vocab-monitoria"`.
- **`app/src/content/beecrowd/problems.json`:**
  - Reordenar lista do Bloco A → Bloco F (começando por `1000`, `1001`, `1002`...).
  - Corrigir typo `"Incluíu"` → `"Incluiu"` no `1015` e completar textos literais exatos de saída na `camada1IO` do `1040`.

### Verificação da Fase 5
- Rodar: `Set-Location app; npm run check; npm run build`.

---

## Fase 6 — Performance (Bundle & Fontes), Modularização de JSONs e Blindagem de Validação

- **Code-splitting em `App.tsx` e `SimulatorDispatcher.tsx`:** aplicar `React.lazy` + `Suspense` nas 9 páginas e nos 9 simuladores.
- **Otimização de fontes em `app/src/main.tsx`:** importar apenas subsets `latin` e `latin-ext` de `@fontsource/inter` e `@fontsource/jetbrains-mono` (reduzir de 122 para ~8–16 arquivos em `dist/assets/`).
- **Modularização de conteúdo & chunks:**
  - Dividir `simulators/configs.json` (63 KB) por trilha (`simulators/trilha-0..4.json`) e `beecrowd/problems.json` (62 KB) por bloco (`beecrowd/bloco-A..F.json`), com índice leve para métricas na Home (`catalog-index.ts`) e carregamento sob demanda.
  - Configurar `build.rollupOptions.output.manualChunks` em `app/vite.config.ts` (`react-vendor`, `katex`, `prism`, `dexie`) buscando chunk JS inicial `< 350 KB`.
- **Blindagem em `app/scripts/validate-content.ts`:**
  - Verificar `simulador.missoesObrigatorias <= simConfig.missoes.length`.
  - Detectar missões pré-resolvidas em `logic-circuit` e `css-playground`.
  - Validar matematicamente `truth-table`, `modulo-clock` e `logic-circuit`.
  - Validar `faded-code` (placeholders = lacunas, sem `{{{`), `parsons` (sem distrator na solução e sem blocos duplicados), `predict-code` (resposta nas alternativas), `classify-match`, `bug-hunt` e `sprint-bosses` (`bossId`, IDs únicos, `linhaDestaque`).
  - Verificar ausência de itens órfãos e ordenação por bloco em `beecrowd`.

### Verificação Final da Fase 6
- Rodar: `Set-Location app; npm run check; npm run build`.
- Medir tamanho real de `app/dist/assets/` (chunk inicial e quantidade de arquivos de fonte).
