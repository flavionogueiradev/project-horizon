# Project Horizon: seu cursinho de 1º período (SI, UNIPAM)

App que roda **no seu computador** para você aprender de verdade, antes e durante a faculdade. Sem painel de notas nem calendário: só estudo.

| O que tem | Quanto |
| :--- | :--- |
| Lições da grade (Matemática de base, Lógica, Algoritmos em C, Web, Git e Português) | 43, em 4 Sprints |
| **Arsenal**: técnicas de algoritmo que poucos ensinam | 12 |
| Exercícios de C com juiz automático (compila com o `gcc` de verdade) | 25 |
| Problemas do Beecrowd com dicas em camadas | 44 |
| Questões para o treino misto | 165 |
| Termos em português e inglês, com pronúncia | 131 |
| Simulados "Chefão" no fim de cada Sprint | 4 |

---

## Abrir o app

```powershell
.\scripts\start-guide.ps1
```

Na primeira vez em um computador novo, antes rode `Set-Location app; npm install`. O endereço é `http://localhost:5173/`.

## Ligar a IA (uma vez só)

1. Dê dois cliques em **`scripts\ligar-ia.cmd`**.
2. Cole a sua chave da NVIDIA quando ele pedir e aperte Enter.
3. No app, abra **Configurações** e clique em **Testar conexão**.

A chave fica guardada no seu usuário do Windows. Ela não vai para o navegador, para o GitHub nem para o arquivo de backup. **Nunca cole a chave dentro de um arquivo do projeto nem em chat.**

---

## Como estudar aqui (40 a 60 min por dia)

1. **Aquecer:** faça a **Revisão** do dia. São os cards que você está quase esquecendo.
2. **Aprender:** faça **uma** lição, nos 6 passos: Analogia, Simular, Prever, Guiada, Prática e Fechar.
3. **Praticar:** **Treino misto**, **Laboratório** ou **Beecrowd**.

A tela **Início** mostra esse roteiro já montado. A tela **Como estudar aqui** explica cada técnica, com a fonte da pesquisa.

| Se você quer... | Vá em |
| :--- | :--- |
| Saber o que fazer hoje | Início |
| Rodar C, HTML, CSS, JS ou montar tabela-verdade | Laboratório |
| Entender um erro do `gcc` | Laboratório → "Explicar este erro com a IA" |
| Uma pista sem a resposta pronta | Laboratório ou Beecrowd → "Pedir uma pista" |
| Tirar uma dúvida da lição | Botão **Monitor IA**, no canto da lição |
| Saber se você explicou direito | Passo 6 → "Corrigir minha explicação com a IA" |
| Achar uma palavra técnica | Glossário, ou `Ctrl+K` em qualquer tela |
| Levar o progresso para outro computador | Configurações → "Baixar cópia do progresso" |

**Sobre a IA:** um modelo responde, outro confere e, se um terceiro confirmar o erro, a resposta é corrigida na tela. Ela não entrega código pronto de exercício, nem se você insistir. Mesmo assim, IA pode errar: quem manda é a lição e o compilador.

---

## Cola rápida

### Compilar e testar C
```powershell
gcc -Wall -Wextra exercicio.c -o exercicio.exe
.\exercicio.exe
# Testar com um arquivo de entrada, sem redigitar:
cmd /c ".\exercicio.exe < entrada.txt"
```

### Ciclo diário no Git
```powershell
git status
git add arquivo.c
git commit -m "feat(algo): solve beecrowd 1001"
git push
```

### Atalhos do VS Code
`Ctrl+P` (abrir arquivo) • `Ctrl+Shift+P` (paleta) • `` Ctrl+` `` (terminal) • `Ctrl+B` (barra lateral) • `Ctrl+Shift+G` (Git) • `Shift+Alt+F` (formatar) • `F2` (renomear símbolo)

---

## Se algo der errado

| Problema | O que fazer |
| :--- | :--- |
| Aparece "servidor local desligado" | Abra o app pelo `start-guide.ps1` e use o endereço `http://localhost:5173/` |
| O Laboratório diz que não achou o `gcc` | Instale o MSYS2 com o pacote `mingw-w64-ucrt-x86_64-gcc`, ponha `C:\msys64\ucrt64\bin` no PATH e reabra o app |
| A IA diz que está com fila ou no limite | Espere 1 minuto. O app já tenta outros modelos sozinho |
| A IA ficou ruim de repente | A NVIDIA pode ter trocado os modelos. Com o app aberto, rode `Set-Location app; npm run verify:ia` |

## Documentação

| Arquivo | Para quê |
| :--- | :--- |
| [CONTEXTO.md](CONTEXTO.md) | Resumo técnico: arquitetura, regras e comandos. Comece por ele em um chat novo |
| [PLANO-CORRECOES.md](PLANO-CORRECOES.md) e [RELATORIO-POLIMENTO.md](RELATORIO-POLIMENTO.md) | Histórico do que já foi feito |

## Depois do 1º período (só referência)
- **2º:** Algoritmos II em C, OAC e Cálculo.
- **3º:** Programação Orientada a Objetos (Java), Engenharia de Software I e SO I.
- **4º:** Estruturas de Dados, Banco de Dados (SQL) e Engenharia de Software II.
