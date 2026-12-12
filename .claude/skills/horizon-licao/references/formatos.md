# Formatos e arquivos

A fonte da verdade são os schemas em `app/src/schemas/` e `app/scripts/validate-content.ts`. Se algo
aqui divergir deles, siga o código e corrija este arquivo.

## Lição nova: tudo o que precisa mudar junto

Caminhos a partir de `app/src/content/`.

1. `lessons/trilha-N/ID.json` (carregado sozinho por `import.meta.glob`).
2. `trails.json`: `licoesIds` e `totalLicoes` da trilha; `licoesOrdenadas` do Sprint; `catalogMeta`, com
   `titulo`, `tempoEstimadoMin`, `objetivoPratico` e `ganchoCuriosidade` **idênticos** aos da lição.
   Trilha extra (Arsenal): `sprint: null`, `depoisDe` preenchido e fora dos Sprints.
3. `simulators/trilha-N.json`: config com o prefixo da trilha no ID (`c-dry-run-A2.4`).
4. `challenges/*.json`: predict, faded ou parsons e os próprios, com `microLicao` e `trilha` certos.
5. `catalog-index.ts`: um item em `CHALLENGE_INDEX` por desafio. `BEECROWD_INDEX` espelha os blocos,
   na mesma ordem.
6. `glossary.json`: termos novos da lição.

Config, desafio ou problema Beecrowd que nenhuma lição referencia é reprovado como órfão.

| Trilha | Pasta e simulador | Prefixo | Desafios |
| --- | --- | --- | --- |
| base-matematica | trilha-0 | M0. | base-matematica.json |
| logica-aplicada | trilha-1 | L1. | logica.json |
| algoritmos-1 | trilha-2 | A2. | algoritmos-c.json |
| web-1 | trilha-3 | W3. | web-1.json |
| projetos-comunicacao | trilha-4 | P4. | projetos-git.json |
| portugues | trilha-5 | LC5. | portugues.json |
| arsenal | trilha-6 | AR6. | arsenal.json |

Trilha inteiramente nova também exige: `TrailIdSchema`, `simulators/index.ts`, `catalog.ts` e
`SIMULATOR_TRAIL_FILES` no validador.

## Limites (caracteres)

| Campo | Limite |
| --- | --- |
| `objetivoPratico` | 15 a 180 |
| `ganchoCuriosidade` | 15 a 220 |
| `niveis.crianca` | 40 a 460 |
| `niveis.prova`, `niveis.pro` | 40 a 560 |
| `falaApresentacao` | 60 a 640 |
| `analogia.texto` e cada parágrafo de bloco `texto` | até 320 |
| `pontosChaveMonitoria` | 2 a 5 itens |
| `checklistDominio`, `cardsBaseFSRS` | 2 ou mais; ID de card único no app inteiro |

`niveis` e `falaApresentacao` são opcionais no schema, mas obrigatórios no modo estrito.

## Blocos da analogia

`texto`, `katex`, `nao-confunda` (esquerda/direita), `tabela-rapida` (toda linha com o número de
colunas do cabeçalho), `degraus`, `codigo-comparativo` (python ou lua → C).

## Desafios

- `predict-code`: `respostaEsperada` igual a uma das `alternativas`, sem duplicatas.
- `bug-hunt`: `linhaBug` começa em 1; `correcaoCorretaIndex` começa em 0. Prefira opções que sejam a
  linha corrigida de fato, porque aí o auditor consegue compilá-las. `avisoGccTraduzido` deve vir do
  aviso real do gcc.
- `parsons`: `ordemCorretaIds` contém todos os blocos não distratores. Se duas ordens funcionam, junte
  os blocos ou mude o problema: só uma é aceita.
- `faded-code`: marcador `{{id}}`, 1 a 3 lacunas. Em `respostasAceitas` inclua variações legítimas de
  espaço e forma.
- `classify-match`: cada item com explicação própria.
- `desafiosProprios` não repete o desafio do passo 3 nem o do 4.

## Missões de simulador

- `c-dry-run`: um passo por linha executada, com o estado **depois** da linha. A soma dos
  `stdoutAdicional` deve ser a saída real do programa.
- `frase-lab`: `escolher-forma` tem exatamente uma lacuna `___`; em `achar-erro` o `trechoErrado`
  aparece uma única vez na frase.
- `logic-circuit`, `css-playground`: não podem começar resolvidas e precisam ter solução.

## Exercício do Laboratório

`lab/c-exercises.ts` (C01+) ou `lab/arsenal-exercises.ts`. IDs `Cnn`; 1 a 12 testes, pelo menos um
visível; saídas terminam em `\n`; três dicas, da mais vaga à mais concreta; código inicial compila;
solução sem avisos do gcc. Enunciado original, nunca copiado do Beecrowd. Teste de carga usa gerador
determinístico.

## Beecrowd e chefões

O modo estrito fixa 20 essenciais + 24 de reforço e 4 chefões (`boss-sprint-N`). No bloco, essenciais
vêm antes, cada grupo em ordem crescente de ID. Questões de chefão não reutilizam ID de desafio.
