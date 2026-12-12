---
name: horizon-licao
description: Cria ou reescreve conteúdo didático do Project Horizon - micro-lições, desafios (predict, bug-hunt, parsons, faded, classify, self-explain), missões de simulador, cards FSRS, termos do glossário, dicas do Beecrowd, questões de chefão e exercícios do Laboratório. Use sempre que o usuário pedir uma lição, questão, exercício, trilha, analogia ou explicação nova dentro do app, ou disser que uma lição está confusa, rasa ou difícil.
---

# Escrever conteúdo do Horizon

O leitor é um calouro de Sistemas de Informação, no 2º monitor, com o VS Code aberto no outro. Cada
lição deve terminar com ele **fazendo** uma coisa que não fazia antes, em 10 a 45 minutos.

## Antes de escrever

1. Leia uma lição pronta da mesma trilha (`app/src/content/lessons/trilha-N/`) e os desafios dela.
   Ela é o padrão de tom e profundidade.
2. Escreva em uma frase o que o aluno fará no fim e qual erro típico ele comete hoje. O objetivo vira
   `objetivoPratico`; o erro vira a armadilha que atravessa predict, bug-hunt e cards.
3. Veja no catálogo (`trails.json`) o que ele já aprendeu. Só use conceito ensinado antes; se precisar
   de um novo, explique na hora ou mude a ordem.
4. Cheque fatos que não sejam triviais em fonte confiável. Código e saída se conferem rodando.

Para os arquivos a tocar, limites de tamanho e regras de cada tipo, leia
[references/formatos.md](references/formatos.md).

## Os 6 passos são uma escada

| Passo | Campo | O que precisa acontecer |
| --- | --- | --- |
| 1. Analogia | `analogia`, `niveis` | Uma imagem do cotidiano que **explica o mecanismo**, e onde ela deixa de valer |
| 2. Simulador | `simulador` + config | Mexer e ver a consequência; nenhuma missão nasce resolvida |
| 3. Previsão | `predictDesafioId` | Errar de propósito: a alternativa tentadora é o erro típico do item 2 acima |
| 4. Prática guiada | `workedExample`, faded/parsons | Exemplo resolvido e depois o mesmo raciocínio com parte removida, não uma cópia |
| 5. Prática real | `pontePratica` | Beecrowd ou desafio próprio em contexto diferente do exemplo |
| 6. Fechamento | `fechamento` | Explicar com as próprias palavras; cards cobram o que vale lembrar em um mês |

Cada degrau tira um apoio. Se o passo 4 pode ser respondido copiando o exemplo, ele não ensina.

## Questões que medem de verdade

- **Distrator = erro real.** Cada alternativa errada deve ser o resultado de um raciocínio errado
  identificável (esqueceu a divisão inteira, contou a partir de 1). `feedbackErroComum` explica esse
  raciocínio, não só repete a resposta certa.
- **Tamanhos parecidos.** A certa costuma sair mais longa e detalhada, e isso a denuncia. A ordem é
  sorteada na tela, então nunca cite posição ("a primeira opção", "alternativa B").
- **Uma ideia por questão**, e uma só resposta defensável.
- **Card FSRS**: pergunta respondível de cabeça em segundos, um fato por card, com contexto suficiente
  para fazer sentido solto meses depois. Prefira "o que imprime X e por quê" a "defina X".
- **Dicas em camadas**: cada uma destrava um pouco. A camada 3 do Beecrowd é roteiro em português, sem
  código C; o validador reprova.

## Texto

- Português do Brasil, frases curtas, segunda pessoa. Termo técnico brasileiro primeiro, com o inglês
  entre parênteses na primeira vez: "laço (loop)".
- `crianca`, `prova` e `pro` dizem a mesma verdade em três profundidades. `pro` traz um detalhe que
  surpreende quem já sabe o básico, não só palavras mais difíceis.
- Não prometa eficácia de estudo sem fonte; `app/src/content/method.ts` mostra o padrão da casa, que
  inclui dizer onde a técnica não ajuda.

## Terminar

1. `npm run validate:content:strict` (de dentro de `app/`).
2. Skill `horizon-auditoria-conteudo` com o ID da lição. Exercício do Laboratório: `npm run verify:lab`.
3. Abra `http://localhost:5173/#/licao/ID` e faça os 6 passos como aluno, **errando** pelo menos uma
   vez em cada desafio para ler o feedback.
4. Se mudou totais (lições, termos), atualize os números em `CONTEXTO.md` e `README.md`.
