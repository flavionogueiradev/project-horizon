---
name: horizon-monitor-ia
description: Regras para mexer no Monitor IA e na API local do Project Horizon (app/src/ai, app/src/features/ai, app/server) - prompts, escolha de modelos NVIDIA, revisor, anti-cola, streaming, chave e execução de C. Use ao alterar prompt, modelo, proxy, servidor local ou endpoint /api, e quando o usuário disser que a IA respondeu errado, em inglês, entregou a resposta, demorou ou parou de funcionar.
---

# Monitor IA e API local

A IA é um **extra**: lições, revisão e desafios têm de funcionar sem chave, sem internet e no build
estático, onde `/api` não existe. Toda função nova de IA precisa de um estado digno para quando ela falta.

## Onde está cada coisa

| Preciso mudar | Arquivo (em `app/`) |
| --- | --- |
| O que a IA diz e como | `src/ai/prompts.ts` (`BASE_RULES` vale para todos) |
| Qual modelo responde | `src/ai/models.ts` (`PREFERENCES` por papel, `AVOID`) |
| Troca de modelo, tentativas, revisão da resposta | `src/ai/orchestrator.ts` |
| Limpeza da saída, inglês, anti-cola | `src/ai/text.ts` |
| Estado na tela | `src/ai/useAiTask.ts`, `src/features/ai/` |
| Chave e conversa com a NVIDIA | `server/ai-proxy.ts` |
| Compilar e rodar C | `server/c-runner.ts` |
| Quem pode chamar a API | `server/security.ts` |

## O que não pode se perder

- **A chave fica no servidor.** Não a coloque em `VITE_*`, resposta, log, erro ou `localStorage`, nem peça
  ao usuário para colá-la no chat. Ele a configura com `scripts/configurar-ia.ps1`.
- **As travas de `security.ts` andam juntas** (loopback, Host, cabeçalho `x-horizon`, Origin). O servidor
  compila e executa código: sem elas, qualquer site aberto no navegador poderia usá-lo. Endpoint novo
  passa por `checkLocalRequest`, valida o corpo com Zod e limita tamanho e tempo. No cliente, use
  `apiFetch` (`src/lib/local-api.ts`).
- **A IA não faz o exercício.** Ela dá pista. Mudança de prompt que melhora a simpatia e afrouxa isso é
  regressão.
- **A lição é a fonte da verdade.** A IA recebe `lessonMaterial`; se ela contradiz a lição, primeiro
  verifique se a lição está certa.
- Saída de modelo é texto não confiável: renderize por `MarkdownLite`, nunca como HTML, e valide JSON
  com Zod.

## Mudar prompt ou modelo: medir, não achar

1. Reproduza o problema com a pergunta exata e guarde a resposta ruim.
2. Se for um tipo novo de falha, acrescente um caso em `scripts/verify-ia.ts` que reprove essa resposta.
3. Com o app aberto, rode `npm run verify:ia` **antes** da mudança, para ter a base. Ele gasta chamadas da
   conta NVIDIA do usuário e leva minutos, então avise antes.
4. Mude uma coisa por vez. Prefira ajustar a regra existente a empilhar outra: prompt que cresce a cada bug
   acaba se contradizendo.
5. Rode de novo e compare por grupo. Modelo varia: diferença de um caso pode ser sorte, repita.
6. Ao mudar a ordem dos modelos, atualize no topo de `models.ts` os números e a data da medição.

Defeito que dá para corrigir com código (inglês, LaTeX, solução vazando) vai em `text.ts` com teste, que é
grátis e sempre funciona, em vez de mais uma frase no prompt.

## Terminar

`npm run check`. Depois, no app: resposta normal, cancelar no meio, e o comportamento **sem** IA
disponível. Diga se `verify:ia` foi rodado ou não.
