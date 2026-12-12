---
name: horizon-ui
description: Padrão visual e de interação do Project Horizon (React 19, Tailwind v4, tokens.css, tema escuro para o 2º monitor), com acessibilidade e texto de interface em PT-BR. Use ao criar, alterar ou revisar qualquer tela, componente ou simulador em app/src, e quando o usuário disser que algo está feio, confuso, apertado, poluído, ou pedir para deixar mais bonito ou consistente.
---

# Interface do Horizon

O app fica em **meia tela no 2º monitor, lido de relance** enquanto o aluno programa no outro. Daí vêm
as prioridades: achar o próximo passo em um segundo, ler a distância e nunca competir com o VS Code por
atenção. Aqui, originalidade visual vale menos que consistência: melhore dentro do sistema existente.

## Antes de criar algo

Reaproveite `app/src/components/ui/` (`Button`, `ButtonLink`, `Card`, `Modal`, `Tabs`, `Accordion`,
`ProgressBar`, `EmptyState`, `LoadingState`, `Toast`) e `components/didactic/`. Simulador novo usa
`SimulatorMissionShell`. Tela nova entra em `components/layout/navigation.ts`, que alimenta menu, atalhos
e busca, e em `App.tsx` como rota `lazy`.

## Cor tem significado

Só tokens de `app/src/styles/tokens.css`; nada de hexadecimal em componente.

| Cor | Significa | Não use para |
| --- | --- | --- |
| Azul | entrada, foco, ação principal, "pedindo revisão" | enfeite |
| Verde | saída, ligado, certo, memória fresca | ação comum |
| Âmbar | armadilha, atenção, linha em destaque | erro |
| Coral | erro, bug, contradição | aviso leve |

- Fundo de botão com texto branco: `--sem-blue-solid`, nunca `--sem-blue`, que não atinge 4,5:1.
- Texto colorido usa a variante `-text`.
- Cor nunca é o único sinal: junte ícone, palavra ou forma.

## Tipografia e espaço

- Texto didático: `text-reading`, coluna de até 66 caracteres (`prose-66ch`). Apoio: `text-sm` ou
  `text-xs`. Mínimo absoluto: `text-2xs` (11px), só em metadado. Não crie `text-[Npx]`.
- Números que mudam: `tabular-nums`. Código: `font-mono`, sem ligaduras, porque o aluno precisa ver `<=`
  como se digita.
- Raios: `--radius-sm` em controles, `--radius-md` em cards, `--radius-lg` em modais.
- Antes de pôr mais um card ou borda, tente resolver com espaço e hierarquia. Uma ação principal por tela.

## Interação

- Navega → `Link`/`ButtonLink`. Age → `button`. Nunca um dentro do outro.
- Todo controle tem rótulo; botão só de ícone leva `aria-label`. Resultado que aparece sem trocar de tela
  (veredito, resposta da IA) precisa de `aria-live="polite"`.
- Tudo funciona por teclado, com foco visível. Atalho de página respeita `shouldIgnorePageShortcut`
  (`lib/keyboard.ts`), para não disparar enquanto o aluno digita código.
- Alvo de clique de 36px ou mais em ação comum.
- Liste a propriedade na transição (`transition-colors`), evite `transition-all`, e respeite
  `prefers-reduced-motion`. Nada se move sozinho: isso rouba o olho do outro monitor.
- Trate vazio, carregando, erro e texto longo. Filho de flex com texto precisa de `min-w-0`.
- Botão desabilitado diz o que falta, como faz o `BugHuntView`.

## Texto de interface

Português simples, verbo no botão ("Verificar resposta", não "OK"), o mesmo nome do começo ao fim do
fluxo. Erro diz o que houve e o próximo passo, sem culpar. Errar faz parte do método: o tom é de
informação, não de bronca nem de festa exagerada.

## Conferir

Veja no navegador em **800px** e **600px** de largura, sem rolagem horizontal, percorrendo o fluxo só com o
teclado. O passo a passo está na skill `horizon-verificar`. Ao revisar sem editar, reporte
`arquivo:linha`, problema e correção, do mais grave ao mais leve.
