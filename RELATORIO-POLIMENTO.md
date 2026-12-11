# Relatório de Polimento Geral — Project Horizon

> Análise feita em 2026-12-11 sobre a branch `chore/fases-1-a-6` (após as Fases 1–6 do [PLANO-CORRECOES.md](PLANO-CORRECOES.md)).
> Método: leitura do código de `app/src` (estilos, componentes base, páginas), contagens por `grep` e inspeção visual no navegador em ~800px e 600px de largura (Home, Trilhas, Lição M0.1, Beecrowd lista/detalhe, Revisão, Domínio).
> **Status: lotes A, B e C aplicados** (`npm run check` + `npm run build` OK; conferido no navegador em 800px e 600px).

## Diagnóstico geral

O app já está sólido: tema escuro coerente, tokens bem definidos em `tokens.css`, layout responsivo funcionando a 600px, sem erros de console. O que falta é **acabamento e consistência** — o visual foi construído tela a tela e acumulou pequenas variações (tamanhos de fonte, botões feitos à mão, estilos de `<select>`), além de alguns detalhes de navegação que deixam a experiência menos "redonda".

---

## P1 — Problemas visíveis / correções (prioridade alta)

| # | Problema | Evidência | Correção proposta |
|---|----------|-----------|-------------------|
| 1 | **Botões azuis com contraste abaixo do WCAG AA** | 21 usos de `bg-[var(--sem-blue)]` (#3B82F6) com `text-white` → contraste **3,7:1** (mínimo 4,5:1). Em todos os simuladores, desafios, `Tabs.tsx` (aba ativa) e no `ErrorBoundary` do `App.tsx`. O token certo (`--sem-blue-solid`, 5,2:1) já existe, mas só é usado 3×. | Trocar para `--sem-blue-solid` / `-hover` nesses 21 pontos. |
| 2 | **Scroll não volta ao topo ao trocar de página** | Ao ir da Lição para `/trilhas`, a página abriu rolada no meio. Não há `scrollTo` nem `ScrollRestoration` no projeto. | Componente `ScrollToTop` no `AppShell` (reseta em mudança de `pathname`, preserva âncoras). |
| 3 | **`<Link>` envolvendo `<Button>` (27×)** | HTML inválido (`<button>` dentro de `<a>`) e **duas paradas de Tab** no teclado por ação. Home (5), Lição (6), Revisão (5), Chefão (4), Domínio (3), Trilhas (2), Beecrowd (2). | Criar `ButtonLink` (mesmas variantes do `Button`, renderiza só `<Link>`) e substituir. |
| 4 | **Trilho da barra de progresso invisível** | `ProgressBar` usa trilho `--bg-inset` (#0D0F14) sobre card `--bg-surface` (#111318): com 0% a barra "some" (visível no Painel de Domínio). | Trilho com `--border-subtle` para ficar perceptível. |
| 5 | **Título da aba sempre igual** | `document.title` nunca muda — com várias abas/2º monitor não dá pra distinguir. | Atualizar o título a partir do breadcrumb que o `AppShell` já calcula (ex.: `M0.1 — Conjuntos… · Project Horizon`). |

## P2 — Consistência visual (prioridade média)

| # | Problema | Evidência | Correção proposta |
|---|----------|-----------|-------------------|
| 6 | **Escala tipográfica fragmentada** | 11 tamanhos diferentes: `text-xs` (291), `text-sm` (97), `text-[0.72rem]` (32), `text-[11px]` (29), `text-[10px]` (9), `text-[0.95rem]` (7), `text-[0.875rem]` (1)… Texto de **10px** é pequeno demais para leitura à distância no 2º monitor. | Consolidar: `text-[0.72rem]` e `text-[11px]` → um token único `text-2xs` (11px); `text-[10px]` → 11px; `text-[0.95rem]`/`[0.875rem]` → `text-sm`. |
| 7 | **Rótulos "eyebrow" repetidos à mão** | O padrão `font-semibold uppercase tracking-[0.06em/0.08em]` (ex.: "ANALOGIA CONCRETA", "NÃO CONFUNDA", "1. PLACAR BEECROWD") é reescrito em vários lugares com tracking diferente. | Classe utilitária `.eyebrow` em `global.css` e substituir. |
| 8 | **Botões feitos à mão** | 92 `<button>` crus vs 52 `<Button>`. Banners do `AppShell`, `ErrorBoundary` e ações de simuladores têm hover/foco/disabled diferentes do resto. | Migrar os botões de **ação** para `<Button>` (os de toggle/célula de tabela/linha de código ficam como estão). |
| 9 | **`<select>` sem padrão** | 8 `<select>`; na lista Beecrowd, "Status" usa fonte sans e "Bloco" usa mono, lado a lado. | Componente `Select` base (mesma altura, borda, fonte e seta). |
| 10 | **Controles nativos não temáticos** | Só 4 elementos com `accent-color`; scrollbars e seleção de texto usam o padrão do Windows. | `accent-color` global, scrollbar fina escura (`scrollbar-color`) e `::selection` azul em `global.css`. |
| 11 | **Transições irregulares** | Só 31 `transition` para 119 `hover:` — muitos cards/links mudam de cor "no tranco". | `transition-colors` nos interativos que faltam (o `prefers-reduced-motion` já existente continua valendo). |

## P3 — Acabamento (prioridade baixa)

| # | Problema | Correção proposta |
|---|----------|-------------------|
| 12 | **Estados de carregamento em texto cru** ("Carregando página...", 7 variações) que piscam na troca de rota. | Componente `LoadingState` único, discreto (spinner + texto), com atraso de ~150 ms para não piscar em cargas rápidas. |
| 13 | **Sem favicon** — aba mostra ícone genérico. | Favicon SVG inline simples (horizonte) em `index.html`. |
| 14 | **`index.html` com cor hardcoded no `<body style>`** e sem `theme-color`. | Mover para CSS/tokens e adicionar `<meta name="theme-color" content="#090A0D">` + `color-scheme`. |

---

## Fora do escopo deste polimento

- Nenhuma mudança de **conteúdo** (JSONs de lições, Beecrowd, glossário).
- Nenhuma mudança de **lógica** (engines, FSRS, persistência).
- Nenhuma dependência nova.

## Plano de aplicação

1. **Lote A (P1, itens 1–5)** — correções visíveis, baixo risco.
2. **Lote B (P2, itens 6–11)** — consistência; toca muitos arquivos, mas só classes CSS.
3. **Lote C (P3, itens 12–14)** — acabamento.

Ao final de cada lote: `Set-Location app; npm run check; npm run build` + conferência visual no navegador (800px e 600px).
