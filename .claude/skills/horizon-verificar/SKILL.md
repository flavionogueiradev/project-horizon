---
name: horizon-verificar
description: Como rodar, abrir e conferir o app Project Horizon depois de uma mudança - quais comandos executar conforme os arquivos tocados e o roteiro no navegador em 800px e 600px. Use ao terminar qualquer alteração em app/, antes de dizer que está pronto ou de commitar, e quando o usuário pedir para rodar, testar, abrir ou conferir o app.
---

# Verificar o Horizon

Os testes cobrem motores e conteúdo, não telas: `npm run check` verde não prova que a página funciona.

## 1. Comandos conforme o que mudou

De dentro de `app/`. No PowerShell 5.1 separe com `;`, porque `&&` não existe.

| Mudou | Rode |
| --- | --- |
| Qualquer coisa | `npm run check; npm run build` |
| `src/content/**/*.json` | + skill `horizon-auditoria-conteudo` nos IDs tocados |
| `src/content/lab/`, `server/c-runner.ts`, `src/engines/judge/` | + `npm run verify:lab` |
| `src/ai/prompts.ts`, `src/ai/models.ts` | + `npm run verify:ia` (precisa do app aberto e gasta a cota; avise) |
| `src/storage/` ou formato de progresso | + roteiro de dados abaixo |
| Só `.md` | nada; confira se comandos e números citados são verdadeiros |

`check` não inclui o build. `verify:lab` **sai com sucesso quando não acha o gcc**: leia a saída e não conte
isso como aprovado (`npm run verify:lab -- --strict` falha nesse caso).

Motor novo em `src/engines/` ou correção de bug nele pede teste ao lado (`*.test.ts`). Escreva o teste que
falha antes de corrigir.

## 2. No navegador

Inicie `horizon-app` de `.claude/launch.json` (porta 5173). As rotas usam hash: `/#/licao/A2.4`,
`/#/treino`, `/#/lab`, `/#/revisao`, `/#/sprint/1/boss`, `/#/beecrowd/1036`, `/#/config`.

1. Abra a tela afetada e percorra o fluxo que mudou até o fim, incluindo o **caminho do erro**.
2. Recarregue no meio: o progresso precisa continuar.
3. Repita em 800px e 600px de largura; restaure o tamanho depois.
4. Console sem erros.
5. Se mexeu em componente de `components/ui/` ou `didactic/`, abra outra tela que o usa.

O progresso fica no IndexedDB do navegador usado. No navegador embutido, testar não afeta o progresso de
estudo do Chrome do usuário; no navegador dele, não conclua lições nem limpe dados para testar.

## 3. Dados do aluno

Meses de revisão vivem só naquele navegador. Ao mexer em `storage/`:

- Mudança de índice ou tabela ganha `version(N+1)` em `dexie-db.ts`; não edite versões já lançadas.
- Campo novo aceita ausência, porque os registros antigos não o têm.
- Backup exportado antes da mudança ainda importa (`storage/backup.test.ts`).
- IDs de conteúdo são chaves de progresso: renomear um apaga o histórico dele sem avisar.

## 4. Relatar

Diga o que rodou e o resultado, o que viu na tela e o que ficou sem conferir. Se algo falhou antes da sua
mudança, separe do que você causou. Não commite sem pedido; o formato da mensagem está em `.gitmessage`.
