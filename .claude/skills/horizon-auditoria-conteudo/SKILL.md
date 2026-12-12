---
name: horizon-auditoria-conteudo
description: Audita a correção do conteúdo didático do Project Horizon - compila com gcc o C das lições, desafios, testes de mesa e chefões, compara com o gabarito e detecta alternativas que entregam a resposta. Use ao revisar, corrigir ou terminar de escrever qualquer JSON em app/src/content, e quando o usuário perguntar se uma lição, questão ou gabarito está certo, "revisa o conteúdo", "tem erro nas questões?" ou "está fácil demais".
---

# Auditoria de conteúdo

`npm run validate:content:strict` garante a **estrutura** (Zod, IDs, órfãos, limites de texto).
`npm run verify:lab` roda no gcc só os exercícios do **Laboratório**. Nenhum dos dois percebe um
gabarito errado numa lição ou desafio, e para um calouro isso é pior que uma tela quebrada: ele
aprende o erro e o FSRS ainda o faz revisar. Esta skill cobre esse vão.

## 1. Rodar o auditor

De dentro de `app/`:

```powershell
npx tsx ../.claude/skills/horizon-auditoria-conteudo/scripts/auditar-conteudo.mts A2.4 --detalhes
```

Sem o ID, audita tudo (cerca de 30 s). `--pistas` olha só as alternativas e dispensa o gcc.

- **ERRO**: o gcc contradiz o conteúdo. Descubra qual dos dois lados está errado antes de editar.
- **CONFERIR**: o script não decide sozinho (trecho recortado, resposta em prosa, correção que mexe
  em mais de uma linha). Leia cada um; não são defeitos por si só.
- **Pistas**: se a certa é bem mais longa que as outras, o aluno acerta sem saber e o app registra
  domínio falso. A posição no JSON não importa: as telas sorteiam a ordem (`shuffledOptionOrder`).
  Por isso nenhum texto pode citar "a primeira opção" ou "alternativa B".

## 2. Ler o que o script não lê

O script só entende C. Confira à mão, resolvendo a questão **antes** de olhar o gabarito:

- **Lógica e matemática**: refaça a conta. Para equivalências, use `buildTruthTable` e
  `compareExpressions` de `app/src/engines/truth-table/evaluator.ts` em vez de confiar na cabeça.
- **HTML, CSS e JS**: rode no navegador ou no Laboratório quando a resposta depender do resultado.
- **Português**: cite a regra (crase, concordância, regência) que sustenta o gabarito. Se a norma
  aceita duas formas, a questão é ambígua e precisa ser reescrita.
- **Texto em volta do código**: `explicacaoAcerto`, `feedbackErroComum`, `anotacoesLinha`, cards FSRS
  e `niveis` precisam dizer a mesma coisa que o código faz. É onde os erros mais se escondem depois
  de uma edição, porque a mesma afirmação se repete em vários campos.

Procure também: mais de uma alternativa defensável; distrator absurdo que ninguém marcaria; pergunta
que já contém a resposta; comportamento indefinido do C apresentado como resultado garantido.

## 3. Corrigir

- Mude o mínimo e propague a correção por todos os campos que repetem a afirmação (busque pelo ID da
  lição e pelo trecho de código).
- Não renomeie `id` de lição, desafio, missão ou card: é a chave do progresso salvo no navegador.
- Ao reordenar `opcoesCorrecao`, atualize `correcaoCorretaIndex`. Em `alternativas`, a certa é
  localizada pelo texto, então basta mudar a ordem.
- Rode de novo o auditor e `npm run validate:content:strict`.

## Relatório

Por achado: onde (ID e campo), o que está errado, a prova (saída do gcc, tabela-verdade, regra) e a
correção. Separe erro de conteúdo de sugestão de estilo. Diga o que **não** foi conferido.
