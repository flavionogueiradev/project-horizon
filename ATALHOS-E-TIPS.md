# Atalhos, Comandos e Tips do Dia a Dia — Project Horizon

> **Pra que serve este arquivo:** esqueceu onde abre os plugins/extensões? Esqueceu como compila C ou Java? Deu ruim no Git? Abre este arquivo e resolve em 10 segundos.

---

## 1. Atalhos do Visual Studio Code (Os Que Mais Salvam Tempo)

### Navegação & Interface (Essenciais)
| Atalho | O que faz | Quando usar |
| :--- | :--- | :--- |
| **`Ctrl + Shift + X`** | Abre a aba de **Extensões / Plugins** | Esqueceu onde instala ou vê plugins? É aqui! |
| **`Ctrl + Shift + P`** | **Paleta de Comandos** ("botão de socorro") | Esqueceu qualquer comando ou atalho? Aperte e digite o que quer fazer (em inglês ou português). |
| **`Ctrl + P`** | **Ir para Arquivo** | Abrir qualquer arquivo pelo nome sem ficar clicando nas pastas. |
| **`Ctrl + B`** | Mostra / Esconde a barra lateral (Explorer) | Ganhar espaço na tela na hora de programar. |
| **`` Ctrl + ` ``** *(ou `Ctrl + '`)* | Abre / Fecha o **Terminal integrado** | Rodar `gcc`, `java`, `git` ou `sqlite3` sem sair do VS Code. |
| **`Ctrl + Shift + E`** | Foca no **Explorer** (arquivos e pastas) | Navegar ou criar pasta/arquivo rápido. |
| **`Ctrl + Shift + G`** | Abre a aba do **Git** (Source Control) | Ver o que você alterou antes de fazer commit. |
| **`Ctrl + K` depois `Ctrl + T`** | Trocar de **Tema** | Alternar entre **`Oscura Dusk`** e **`Min Dark`**. |
| **`Ctrl + K` depois `Z`** | **Zen Mode** (tela cheia sem distração) | Foco total em um bloco de 40 min (`Esc` duas vezes para sair). |

### Edição Rápida de Código (Produtividade Limpa)
| Atalho | O que faz |
| :--- | :--- |
| **`Ctrl + D`** | Seleciona a **próxima ocorrência** da palavra selecionada (ótimo pra renomear variável local rápido) |
| **`F2`** | **Renomear símbolo** com segurança em todo o arquivo/projeto |
| **`Alt + ↑` / `Alt + ↓`** | Move a linha inteira (ou bloco selecionado) pra cima ou pra baixo |
| **`Shift + Alt + ↓`** | Duplica a linha atual pra baixo |
| **`Ctrl + ;`** *(ou `Ctrl + /` em teclado US)* | Comenta / Descomenta a linha ou bloco inteiro |
| **`Shift + Alt + F`** | Formata e alinha o código todo na hora (também roda automático ao salvar com `Ctrl + S`) |
| **`Ctrl + \`** | Divide a tela em 2 editores lado a lado (ex: `GUIA-ESTUDOS.md` na esquerda, código na direita) |
| **`Ctrl + W`** / **`Ctrl + Shift + T`** | Fecha a aba atual / Reabre a última aba fechada sem querer |
| **`F12`** | Pula direto pra definição daquela função ou variável |
| **`Ctrl + Shift + F`** | Busca uma palavra em **todos os arquivos** do projeto |

### Snippets Já Configurados Neste Workspace
Digite o prefixo e aperte **`Tab`** para gerar o molde limpo sem IA:
- Em arquivos **`.c`**: `cbase` (estrutura mínima) ou `cbee` (molde Beecrowd com `scanf`).
- Em arquivos **`.java`**: `jbase` (classe com `Locale.US` + `Scanner`) ou `jbee` (molde Beecrowd `Main`).
- Em arquivos **`.md`**: `tt2` (tabela-verdade 2 variáveis) ou `tt3` (tabela-verdade 3 variáveis).
- Em arquivos **`.sql`**: `sqlcrud` (molde `CREATE TABLE` + `INSERT` + `SELECT`).

---

## 2. Como Rodar Cada Coisa no Seu PC (Sem Magia Escondida)

### C (GCC — Algoritmos I e II)
No terminal dentro da pasta onde está seu arquivo `.c`:
```powershell
# Compilar com avisos ligados (sempre use -Wall -Wextra!)
gcc -Wall -Wextra exercicio.c -o exercicio.exe

# Rodar digitando no teclado
.\exercicio.exe
```
> **Macete Beecrowd (testar sem redigitar entrada toda vez):** crie um `entrada.txt` na mesma pasta e rode via `cmd`:
> ```powershell
> cmd /c ".\exercicio.exe < entrada.txt"
> ```

### Java (OpenJDK 25 LTS — POO)
Lembrando: o nome do arquivo **tem que bater** com o nome da `public class` (ex: `Main.java` → `public class Main`):
```powershell
# Jeito rápido (Java moderno compila e roda em 1 comando para arquivo único):
java Main.java

# Jeito clássico (gera .class e depois executa):
javac Main.java
java Main
```
> **Com arquivo de entrada no Beecrowd:** `cmd /c "java Main.java < entrada.txt"`

### Web (HTML / CSS / JavaScript)
1. Abra o arquivo `index.html`.
2. Clique em **`Go Live`** na barra bem embaixo do VS Code (canto direito).
3. Seu navegador abre sozinho e atualiza toda vez que você salvar (`Ctrl + S`).
4. Aperte **`F12`** no navegador pra ver o **Console** e inspecionar elementos.

### SQL (SQLite + DB Browser)
- **Pelo terminal (`sqlite3`):**
  ```powershell
  # Criar ou abrir um banco chamado estudos.db
  sqlite3 estudos.db

  # Dentro do sqlite3, comandos úteis começam com ponto:
  .tables          -- lista as tabelas
  .schema alunos   -- mostra como a tabela foi criada
  .headers on      -- mostra nome das colunas
  .mode column     -- deixa formatado bonito em tabela
  .quit            -- sai do sqlite3
  ```
- **Visualmente:** clique no arquivo `.db` dentro do VS Code (a extensão *SQLite Viewer* abre em abas) **ou** abra o **DB Browser for SQLite** no Menu Iniciar do Windows.

---

## 3. PowerShell — Os 10 Comandos de Sobrevivência

| Comando | O que faz | Exemplo |
| :--- | :--- | :--- |
| `pwd` | Mostra em qual pasta você está agora | `pwd` |
| `ls` *(ou `dir`)* | Lista pastas e arquivos da pasta atual | `ls` |
| `cd pasta` | Entra numa pasta (dica: use aspas se tiver espaço!) | `cd "01-logica"` |
| `cd ..` | Volta 1 pasta pra trás | `cd ..` |
| `mkdir nome` | Cria uma pasta nova | `mkdir beecrowd` |
| `ni arquivo.c` | Cria um arquivo vazio (`New-Item`) | `ni 1001.c` |
| `cls` | Limpa a tela bagunçada do terminal | `cls` |
| **`Tab`** | Completa nomes de pastas e arquivos sozinho | Digite `cd 01` + `Tab` |
| **`↑` / `↓`** | Repete comandos antigos que você já digitou | `↑` e `Enter` |
| **`Ctrl + C`** | **Freio de emergência!** Mata um programa travado em loop infinito | `Ctrl + C` |

---

## 4. Git & GitHub — Fluxo Diário + Kit "Socorro"

### Fluxo de Todo Dia (4 comandos)
```powershell
git status                               # 1. Ver o que mudou
git add .                                # 2. Colocar na caixa pra enviar
git commit -m "feat(algo): solve 1001"   # 3. Fechar o save com mensagem clara
git push                                 # 4. Subir pro GitHub
```

### Kit "Socorro, Fiz Besteira"
| Problema | Comando que salva |
| :--- | :--- |
| **Escrevi errado a mensagem do ÚLTIMO commit** (antes do `push`) | `git commit --amend -m "nova mensagem"` |
| **Botei um arquivo no `git add` sem querer** (antes do commit) | `git reset HEAD nome-do-arquivo` |
| **Estraguei um arquivo editando e quero voltar pro último commit** | `git checkout -- nome-do-arquivo` |
| **Quero ver os últimos commits bonitos no terminal** | `git log --oneline -n 10` |
| **Quero baixar alterações que fiz em outro lugar / no site do GitHub** | `git pull` |

---

## 5. Tips de Ouro pra Programar Melhor (Sem Travar)

1. **Leia SEMPRE o PRIMEIRO erro do compilador:** se aparecerem 25 linhas vermelhas no terminal, ignore as 24 de baixo e olhe só a primeira — muitas vezes um `;` faltando na linha 10 gera 20 erros falsos nas linhas 11 a 30.
2. **Desligar a IA aqui foi intencional:** na prova da UNIPAM (e em teste técnico ao vivo) você só tem sua cabeça e o papel. Forçar o cérebro a lembrar `scanf`, `for` e `if` agora é o que te garante **nota 90+ e vaga na Monitoria**.
3. **Quando travar mais de 15 minutos num bug:**
   - Coloque um `printf("CHEGUEI AQUI: x = %d\n", x);` antes e depois do ponto suspeito.
   - Explique o código em voz alta linha por linha (até pra um objeto na mesa — chamam isso de *Rubber Duck Debugging* / Método do Patinho de Borracha). Na metade da explicação você descobre o erro sozinho!
4. **Teste casos chatos antes de enviar no Beecrowd:** teste com `0`, número negativo, valores empatados (ex: `A == B`), maior valor possível e texto com espaço.
5. **Nomes claros vencem código "esperto":** `notaFinal` e `somaNotas` são mil vezes melhores que `x1` e `aux2`. Daqui a duas semanas você mesmo precisa entender o que escreveu!
