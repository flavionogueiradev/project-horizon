# Guia Completo de Estudos — SI UNIPAM (Do Zero ao Nível Forte)

> **Como ler este guia:** ele foi feito pra ser **zero intimidador**. Cada assunto começa explicado do jeito mais simples possível (como pra alguém que nunca viu aquilo), mostra exatamente **o que você precisa pesquisar e treinar**, te ensina os **termos técnicos em português e inglês** (pra você falar e escrever com autoridade na faculdade, monitoria e estágio) e fecha com **dicas práticas de programação**.

---

## 1. O Mapa Real da UNIPAM (O Que Eles Realmente Ensinam)

Consultando a matriz oficial do curso de **Sistemas de Informação (Bacharelado — Grade 2023 vigente)** da UNIPAM, esse é o caminho dos 4 primeiros períodos (onde estão as matérias que mais travam e as que mais abrem portas cedo):

### 1º Período (300h) — Sua Largada
| Matéria na Grade Oficial | Carga | O que realmente importa saber |
| :--- | :---: | :--- |
| **Algoritmos e Técnicas de Programação I** | 60h | Lógica de programação estruturada, variáveis tipadas, `if/else`, laços (`for`/`while`), geralmente em **C** (ou Portugol → C). **Foco máximo pra Monitoria!** |
| **Lógica Aplicada à Computação** | 40h | Lógica matemática formal: proposições, conectivos, **tabelas-verdade**, equivalências, negação, quantificadores e dedução. **Matéria que mais derruba nota de calouro — e ótima pra Monitoria!** |
| **Desenvolvimento para Web I** | 60h | Criação de páginas e interfaces para web (**HTML5**, **CSS3**, primeiros passos em **JavaScript**). |
| **Projetos Práticos em Tecnologia da Informação** | 60h | Trabalho em equipe, protótipo prático e uso de ferramentas reais (quem já chega sabendo **Git/GitHub** vira o pilar do grupo). |
| **Linguagem e Comunicação** | 80h | Leitura técnica, redação e comunicação profissional. Acompanha tranquilo durante as aulas (não precisa gastar férias estudando antes). |

### 2º ao 4º Período — O Que Vem Logo Depois (Pra Você Já Chegar Sabendo o Mapa)
- **2º Período (360h):** **Algoritmos e Técnicas de Programação II** (60h — vetores, matrizes, funções, strings, structs/arquivos), **Organização e Arquitetura de Computadores** (80h — binário, hexadecimal, portas lógicas, CPU/memória), **Cálculo Diferencial e Integral** (40h), Sistemas de Informação (60h), Projeto Integrador I (60h) e Cultura e Sociedade (80h).
- **3º Período (340h):** **Programação Orientada a Objetos** (60h — aqui costuma entrar forte **Java**), Sistemas Operacionais I (60h), Engenharia de Software I (60h), Sistemas de Informação Aplicados (40h), Projeto Integrador II (40h), Contabilidade (40h) e Teorias da Administração (60h).
- **4º Período (360h):** **Estruturas de Dados e Algoritmos** (80h — listas, pilhas, filas, árvores, ponteiros), **Sistemas de Banco de Dados** (80h — **SQL** e modelagem relacional), Sistemas Operacionais II (40h), Engenharia de Software II (80h), Tópicos Especiais I (40h) e Projeto Integrador III (40h).

*(Do 5º ao 8º período entram Web II, Redes I/II, Análise de Sistemas, Desenvolvimento Avançado I/II, Banco de Dados Avançados, Segurança, Estatística, Gerência de Projetos e Estágios I/II.)*

### A Jogada Estratégica (Monitoria + Estágio no 2º Semestre)
1. **Pra pegar Monitoria no 2º semestre:** você precisa de nota alta (85–90+) em **Algoritmos I** ou **Lógica Aplicada** ou **Web I**, além de explicar bem as coisas pros colegas usando os termos certos.
2. **Pra pegar Estágio/PIBIC no 2º semestre:** empresas e professores procuram quem sabe o básico de **Git/GitHub + SQL + CRUD/Web** (que muita gente só aprende no 3º/4º período). Se você já chegar com essa base, fura a fila fácil.

---

## 2. Seu Ponto de Partida: De Python/Lua para C e Java

Você já sabe programar um pouco em **Python** e **Lua** — isso é uma vantagem gigante porque você já entende variável, `if` e repetição. O choque inicial da faculdade (especialmente em **C** e **Java**) são só 6 diferenças:

| Ideia | Em Python / Lua | Em C / Java | Como lembrar sem erro |
| :--- | :--- | :--- | :--- |
| **Tipo da variável** | O computador adivinha sozinho (`x = 10`) — **Tipagem Dinâmica** | Você avisa antes (`int x = 10;`) — **Tipagem Estática** | Em C/Java, toda caixinha precisa de etiqueta dizendo o que cabe dentro. |
| **Execução** | Lê linha por linha na hora — **Interpretada** | Traduz tudo pra máquina antes de rodar — **Compilada** | Primeiro você **compila** (procura erros de escrita); se passar, você **executa**. |
| **Blocos de código** | Espaços (Python) ou `then ... end` (Lua) | Chaves `{ ... }` e ponto e vírgula `;` no fim | Esqueceu `;` ou `}` = erro na certa. |
| **Primeiro item da lista** | Python: `0` / **Lua: `1`** | **Sempre `0`** (`arr[0]`) | Cuidado com o vício do Lua! Em C, Java e JS tudo começa no `0`. |
| **E / OU / NÃO** | `and`, `or`, `not` (Lua: `~=`) | `&&`, `||`, `!` (diferente: `!=`) | Símbolos em vez de palavras. |
| **Texto (String)** | Texto pronto fácil (`"oi"`) | Em C é um **vetor de letras** terminado em `'\0'`; em Java é objeto `String` | Em C, nunca compare dois textos com `==` (use `strcmp`). |

---

## 3. A Progressão Perfeita (Passo a Passo do Zero ao Nível Decente)

---

### Fase 0 — Arrumar a Casa (1 dia)
🎯 **Explicado simples:** Antes de cozinhar, você limpa a bancada e separa as panelas. Aqui é igual: ter um e-mail só pra estudos/trabalho evita misturar conta de jogo com currículo, e ter GitHub + Beecrowd ativos desde o dia 1 cria seu histórico.

🔍 **O que fazer:**
1. Criar Gmail profissional novo.
2. Criar conta no **GitHub** e no **Beecrowd**.
3. Usar blocos de **40 minutos** (10–15 min vendo explicação + 25–30 min fazendo na mão).

---

### Fase 1 — Lógica Aplicada à Computação (Sua Maior Arma pra Monitoria)
🎯 **Explicado simples:** Na vida real, as pessoas falam frases confusas tipo *"se não chover ou eu não dormir tarde, talvez eu vá"*. Computadores não entendem "talvez". A **Lógica Proposicional** transforma frases do português em continhas exatas de **Verdadeiro (V)** ou **Falso (F)** — igual um interruptor que só pode estar **ligado** ou **desligado**.

🔍 **O que pesquisar e praticar (nesta ordem):**
1. **Proposições lógicas:** o que é uma proposição (frase declarativa fechada que pode ser V ou F) e o que **não é** (perguntas, ordens, exclamações, sentenças abertas como `"x + 2 = 5"`).
2. **Os 5 Conectivos e a Tabela-Verdade:**
   - Negação (`¬` / *NOT* — inverte)
   - Conjunção (`∧` / *AND* — "E", só é V se os dois forem V)
   - Disjunção (`∨` / *OR* — "OU", só é F se os dois forem F)
   - Condicional (`→` / *IF... THEN* — "Se... então", **só é F no caso `V → F`**!)
   - Bicondicional (`↔` / *IF AND ONLY IF* — "Se e somente se", é V quando os dois são iguais)
3. **Classificação de tabelas:** **Tautologia** (sempre V), **Contradição** (sempre F), **Contingência** (mistura V e F).
4. **Equivalências Lógicas e Leis de De Morgan:** como dizer a mesma coisa de outro jeito e como **negar** frases com "E", "OU" e "Se... então" (cai em TODA prova!).
5. **Quantificadores (`∀` e `∃`):** "Para todo" (*Universal*) e "Existe pelo menos um" (*Existencial*), e como negar cada um.
6. **Argumentos e Inferência:** verificar se uma conclusão realmente segue das premissas (*Modus Ponens*, *Modus Tollens*, *Silogismo*).

🗣️ **Fale bonito (PT-BR ↔ Inglês):**
- **Proposição** (*Proposition*) | **Valor Lógico / Valor-Verdade** (*Truth Value*)
- **Conectivos Lógicos** (*Logical Connectives*) | **Tabela-Verdade** (*Truth Table*)
- **Antecedente e Consequente** (*Antecedent and Consequent* — as duas partes do `p → q`)
- **Condição Suficiente vs Necessária** (*Sufficient vs Necessary Condition*)
- **Contrapositiva** (*Contrapositive*: `p → q` equivale a `¬q → ¬p`)
- **Tautologia / Contradição / Contingência** (*Tautology / Contradiction / Contingency*)
- **Leis de De Morgan** (*De Morgan's Laws*: `¬(p ∧ q) ≡ ¬p ∨ ¬q` e `¬(p ∨ q) ≡ ¬p ∧ ¬q`)

💡 **Tips de Ouro:**
- **Macete da condicional (`p → q`):** pense numa promessa: *"Se chover (`p`), te dou carona (`q`)"*. Você só quebra a promessa (Falso) se **chover (V) e você não der carona (F)**. Se não chover (F), você não mentiu em nenhum caso!
- **Macete pra contar linhas da tabela:** com $n$ letras diferentes, a tabela sempre tem $2^n$ linhas (2 letras = 4 linhas; 3 letras = 8 linhas).
- **Negar "Se A então B":** NUNCA vire para "Se não A então não B"! A negação de `A → B` é **`A e não B`** (*mantém a primeira E nega a segunda*).

---

### Fase 2 — Matemática Essencial sem Trauma (OAC + Cálculo do 2º Período)
🎯 **Explicado simples:** Muita gente trava na faculdade porque esqueceu conta de escola ou não entende como o computador guarda letras e números usando só `0` e `1` (como se fossem lâmpadas apagadas e acesas em fila). Você não precisa virar matemático: só precisa dominar as ferramentas que o computador usa todo dia.

🔍 **O que pesquisar e praticar (nesta ordem):**
1. **Teoria de Conjuntos:** União ($\cup$), Interseção ($\cap$), Diferença ($A - B$), Pertinência ($\in$), Inclusão ($\subset$) e **Diagrama de Venn**.
2. **Aritmética de Computação:**
   - Operador **Módulo / Resto (`%`)** — descobrir par/ímpar, último dígito, ciclo de relógio.
   - Divisão inteira (`7 / 2 == 3` em C/Java!) vs divisão real (`7.0 / 2 == 3.5`).
   - Potências de 2 ($2^0$ até $2^{10} = 1024$) e noção intuitiva de **Logaritmo na base 2** ("quantas vezes posso cortar um número ao meio até chegar em 1?").
3. **Sistemas Numéricos (Base 2, Base 10 e Base 16):**
   - Converter **Decimal ↔ Binário ↔ Hexadecimal**.
   - Entender **Bit** (0 ou 1), **Byte** (8 bits = 256 combinações) e **Portas Lógicas** (`AND`, `OR`, `NOT`, `XOR`).
4. **Pré-Cálculo pra não sofrer no 2º período:** operações com frações, regras de potenciação/radiciação, equação/função de 1º e 2º grau e leitura básica de gráficos (o que significa inclinação/taxa de variação).

🗣️ **Fale bonito (PT-BR ↔ Inglês):**
- **Operação Módulo / Resto** (*Modulo Operation / Remainder*)
- **Divisão Inteira vs Ponto Flutuante** (*Integer Division vs Floating-Point Division*)
- **Estouro de Inteiro** (*Integer Overflow* — quando o número passa do limite de bits da variável)
- **Sistema Binário / Hexadecimal** (*Binary / Hexadecimal Numeral System*)
- **Bit Mais Significativo / Menos Significativo** (*MSB — Most Significant Bit / LSB — Least Significant Bit*)
- **Domínio e Imagem de uma Função** (*Domain and Range*)

💡 **Tips de Ouro:**
- **Hexadecimal existe só pra encurtar binário:** cada 1 dígito hexadecimal (`0`–`9`, `A`–`F`) representa exatamente **4 bits**. Por isso cores na Web são `#FF00AA`!
- **Em C/Java, `int / int` SEMPRE descarta o que vem depois da vírgula.** Se quiser resultado quebrado, pelo menos um lado precisa ser decimal (`(double)a / b` — isso se chama **Type Casting / Conversão Explícita**).

---

### Fase 3 — Linguagem C + Beecrowd (Algoritmos I e II)
🎯 **Explicado simples:** Python e Lua são como carros automáticos — confortáveis, mas escondem o motor. **C** é como dirigir carro manual vendo o motor funcionando: você aprende exatamente onde os dados ficam na memória e como cada peça se encaixa. Quem aprende C de verdade aprende qualquer outra linguagem rápido.

🔍 **O que pesquisar e praticar (nesta ordem):**
1. **Esqueleto do programa em C:** `#include <stdio.h>`, `int main(void)`, `return 0;`, compilação com `gcc`.
2. **Tipos primitivos e Entrada/Saída:** `int` (`%d`), `long long` (`%lld`), `float`/`double` (`%lf` no `scanf`, `%.2f` no `printf`), `char` (`%c`), constantes (`const` / `#define`).
3. **Decisão e Repetição:** `if`, `else if`, `else`, `switch/case`, operador ternário (`? :`), `for`, `while`, `do-while`, `break` e `continue`.
4. **Vetores (Arrays) e Matrizes:** declarar tamanho fixo, percorrer índices `0` até `n - 1`, somar/buscar maior e menor, tabela 2D (`matriz[linha][coluna]`).
5. **Strings em C:** vetor de `char` terminado em `'\0'` (caractere nulo), ler texto com espaço usando `fgets`, funções de `<string.h>` (`strlen`, `strcmp`, `strcpy`).
6. **Modularização (Funções):** protótipo, parâmetros, retorno, escopo de variáveis (**local** vs **global**).
7. **Introdução a `struct` e Ponteiros:**
   - `struct`: juntar várias variáveis num pacote só (ex: um `Aluno` com nome, nota e idade).
   - Ponteiros (só o essencial agora): `&x` = "qual é o endereço da casa da variável `x`?"; `*p` = "vá até esse endereço e pegue o valor que está lá dentro".

🗣️ **Fale bonito (PT-BR ↔ Inglês):**
- **Compilação vs Tempo de Execução** (*Compile Time vs Runtime*)
- **Tipagem Estática / Forte** (*Static / Strong Typing*)
- **Escopo da Variável** (*Variable Scope*) e **Tempo de Vida** (*Lifetime*)
- **Vetor / Matriz** (*Array / 2D Array or Matrix*) e **Índice Base Zero** (*Zero-Based Indexing*)
- **Passagem por Valor vs Referência** (*Pass by Value vs Pass by Reference*)
- **Ponteiro** (*Pointer*) e **Desreferenciamento** (*Dereferencing*)
- **Vazamento de Memória / Falha de Segmentação** (*Memory Leak / Segmentation Fault*)

💡 **Tips de Ouro (o que mais reprova ou faz perder tempo no Beecrowd):**
- **Sempre compile com avisos ligados:** `gcc -Wall -Wextra arquivo.c -o app.exe`. O compilador te avisa antes quando você esqueceu `&` no `scanf` ou comparou errado!
- **Prefira `double` em vez de `float`:** `float` tem pouca precisão e dá erro de arredondamento no Beecrowd. Use `double` (`%lf` no `scanf`, `%.4lf` ou `%.4f` no `printf`).
- **Armadilha clássica do `scanf("%c", &letra)`:** depois de ler um número, sobra um `Enter` (`\n`) escondido no teclado e o `%c` lê esse `Enter` no lugar da letra! Coloque sempre um espaço antes: `scanf(" %c", &letra);`.
- **Números grandes:** se um problema falar em bilhões ($10^9$ ou mais), `int` estoura! Use `long long` com `%lld`.
- **No Beecrowd, atenção ao `\n` final:** quase todo problema exige quebra de linha no último `printf("X = %d\n", x);` — sem `\n` dá *Presentation Error*.
- **Nunca chute código:** pegue papel e caneta e faça o **Teste de Mesa** (*Dry Run / Trace Table*) simulando linha por linha com os valores na mão.

---

### Fase 4 — Web Base: HTML5, CSS3 e JavaScript (1º Período — Web I)
🎯 **Explicado simples:** Pense numa casa:
- **HTML** são as paredes, portas e cômodos (a **estrutura/conteúdo**).
- **CSS** é a tinta, o piso, o tamanho dos móveis e onde cada coisa fica (o **visual/layout**).
- **JavaScript** é a fiação elétrica — faz a luz acender quando você aperta o interruptor (o **comportamento**).

🔍 **O que pesquisar e praticar (nesta ordem):**
1. **Como a Web funciona:** Navegador (*Client*), Servidor (*Server*), URL, Requisição e Resposta (**HTTP** `GET`/`POST`).
2. **HTML5 Semântico:** tags com significado (`header`, `nav`, `main`, `section`, `article`, `footer`), listas, links, imagens com `alt`, tabelas e formulários (`form`, `label`, `input`, `button`).
3. **CSS3 que realmente importa:** seletores (tag, `.classe`, `#id`), **Box Model** (`content`, `padding`, `border`, `margin`, `box-sizing: border-box`), **Flexbox** (alinhar em 1 direção), **Grid** (alinhar em linhas e colunas), unidades (`px`, `rem`, `%`, `vh`) e **Media Queries** (deixar bonito no celular).
4. **JavaScript no Navegador (DOM):** variáveis (`const` e `let`), funções, arrays (`map`, `filter`), selecionar elementos (`document.querySelector`), escutar cliques/envios (`addEventListener`), alterar texto/classes e salvar dados no navegador com `localStorage`.

🗣️ **Fale bonito (PT-BR ↔ Inglês):**
- **HTML Semântico** (*Semantic HTML* — usar a tag certa pro papel certo, ajuda acessibilidade e Google)
- **Modelo de Caixa** (*CSS Box Model*) | **Design Responsivo** (*Responsive Design*)
- **DOM** (*Document Object Model* — a árvore de elementos da página na memória do navegador)
- **Ouvinte de Eventos** (*Event Listener*) | **Manipulação do DOM** (*DOM Manipulation*)
- **Armazenamento Local** (*Local Storage*) | **JSON** (*JavaScript Object Notation*)

💡 **Tips de Ouro:**
- **Regra nº 1 do CSS:** comece todo arquivo CSS com `*, *::before, *::after { box-sizing: border-box; }` — sem isso, `padding` e `border` aumentam o tamanho da caixa e quebram seu layout.
- **Em JS, use sempre `const` por padrão**, só troque para `let` se o valor for mudar depois, e **esqueça `var`**.
- **Sempre use `===` (igualdade estrita)** em vez de `==` em JavaScript (`"5" == 5` dá `true`, `"5" === 5` dá `false`).
- **Aprenda a apertar `F12` no navegador (DevTools):** aba *Elements* (testar CSS ao vivo) e aba *Console* (ver erros do JS).

---

### Fase 5 — Git & GitHub na Prática (Projetos Práticos + Mercado)
🎯 **Explicado simples:** Sabe quando você está jogando videogame e salva antes de entrar num chefão? O **Git** é o sistema de *Save Points* do seu código no seu computador. O **GitHub** é a nuvem onde você guarda esses *saves* pra não perder se o PC estragar e pra trabalhar em equipe sem um sobrescrever o arquivo do outro.

🔍 **O que pesquisar e praticar (nesta ordem):**
1. Diferença entre **Git** (ferramenta local) e **GitHub** (site/hospedagem).
2. Ciclo básico: Área de trabalho (*Working Tree*) → Preparação (*Staging Area*: `git add`) → Save permanente (*Commit*: `git commit`) → Enviar pra nuvem (`git push`).
3. **Branches (Ramificações):** criar uma cópia paralela (`git checkout -b` / `git switch -c`) pra testar algo novo sem quebrar a versão principal (`main`), e depois juntar (**Merge** / **Pull Request**).
4. **`.gitignore`:** ensinar o Git a não subir lixo (`.exe`, `.class`, `node_modules`, senhas).
5. Como escrever um **`README.md` de vitrine** (o que o projeto faz, tecnologias, como rodar e print).

🗣️ **Fale bonito (PT-BR ↔ Inglês):**
- **Repositório** (*Repository / Repo*) | **Rastreamento** (*Tracking*)
- **Área de Preparação** (*Staging Area*) | **Histórico de Commits** (*Commit History*)
- **Ramificação / Mesclagem** (*Branch / Merge*) | **Conflito de Merge** (*Merge Conflict*)
- **Solicitação de Pull** (*Pull Request / PR*) | **Clonar / Bifurcar** (*Clone / Fork*)

💡 **Tips de Ouro:**
- **Commite pequeno e com frequência:** cada exercício resolvido ou feature pequena = 1 commit claro. Não deixe 40 arquivos acumulados pra fazer um commit só no domingo.
- **Nunca suba arquivos `.exe`, `.class` ou senhas no Git.** (Nosso `.gitignore` aqui já bloqueia `.exe`, `.class` e `.db` pra você!)

---

### Fase 6 — SQL com SQLite (Seu "Fura-Fila" de Estágio)
🎯 **Explicado simples:** Um banco de dados relacional é igual a várias **planilhas do Excel ligadas entre si**. Uma planilha guarda os *Alunos*, outra guarda as *Matérias*, e uma terceira liga *qual aluno faz qual matéria* usando o número de matrícula (**ID**), sem precisar repetir o nome e endereço do aluno mil vezes. **SQL** é o idioma que você usa pra fazer perguntas e mudanças nessas planilhas.

🔍 **O que pesquisar e praticar (nesta ordem):**
1. Conceitos base: **Tabela** (*Table*), **Linha/Registro** (*Row/Record*), **Coluna/Campo** (*Column/Field*), **Chave Primária (`PRIMARY KEY`)** e **Chave Estrangeira (`FOREIGN KEY`)**.
2. **DDL (Criar estrutura):** `CREATE TABLE`, tipos básicos no SQLite (`INTEGER`, `TEXT`, `REAL`), `NOT NULL`, `UNIQUE`.
3. **CRUD em SQL (DML):**
   - **C**reate → `INSERT INTO ... VALUES ...`
   - **R**ead → `SELECT ... FROM ... WHERE ... ORDER BY ... LIMIT ...`
   - **U**pdate → `UPDATE ... SET ... WHERE ...`
   - **D**elete → `DELETE FROM ... WHERE ...`
4. **Agregações:** `COUNT`, `SUM`, `AVG`, `MIN`, `MAX` junto com `GROUP BY` e `HAVING`.
5. **Relacionamentos (o que separa amador de estagiário pronto):** `INNER JOIN` e `LEFT JOIN` ligando 2 ou 3 tabelas.

🗣️ **Fale bonito (PT-BR ↔ Inglês):**
- **Banco de Dados Relacional** (*Relational Database — RDBMS*)
- **Chave Primária / Estrangeira** (*Primary Key — PK / Foreign Key — FK*)
- **Integridade Referencial** (*Referential Integrity* — não deixar apagar um aluno sem tratar as matrículas dele)
- **Consulta** (*Query*) | **Junção** (*Join*) | **Agregação** (*Aggregation*)
- **CRUD** (*Create, Read, Update, Delete* — as 4 operações básicas de qualquer sistema)

💡 **Tips de Ouro:**
- **NUNCA rode `UPDATE` ou `DELETE` sem `WHERE`!** Sem o `WHERE`, você altera ou apaga a tabela inteira de uma vez. Dica de ouro: rode um `SELECT` com o mesmo `WHERE` antes pra ver exatamente o que vai ser afetado.
- **Use sempre `sqlite3` ou o *DB Browser for SQLite* pra testar:** você não precisa instalar servidor pesado pra aprender SQL de verdade.

---

### Fase 7 — Ponte para Java e Orientação a Objetos (3º Período + Mercado)
🎯 **Explicado simples:** Em **C**, você pensa em *"passos e funções"*. Na **Orientação a Objetos (POO)**, você organiza o código igual ao mundo real: cria o **molde** de um objeto (a **Classe**, ex: molde de bolo ou ficha de um *Cliente*), diz o que ele **tem** (**Atributos**: nome, saldo) e o que ele **faz** (**Métodos**: depositar, sacar). Cada bolo assado a partir desse molde é um **Objeto (Instância)**.

🔍 **O que pesquisar e praticar (nesta ordem):**
1. Diferença entre **Classe** (*Class* = projeto da casa) e **Objeto/Instância** (*Object/Instance* = casa construída).
2. **Atributos** (variáveis do objeto), **Métodos** (funções do objeto) e **Construtor** (função especial que roda quando o objeto nasce com `new`).
3. **Encapsulamento:** deixar dados protegidos com `private` e controlar o acesso com métodos `public` (*Getters* e *Setters* / regras de validação).
4. **Herança (`extends`):** aproveitar uma classe base (ex: `Pessoa` → `Aluno` e `Professor`).
5. **Polimorfismo:** objetos diferentes respondendo ao mesmo comando do jeito próprio de cada um (ex: `animal.emitirSom()`).
6. Coleções básicas em Java: `ArrayList` (lista que cresce sozinha, parecida com `list` do Python!) e `Scanner` com `Locale.US`.

🗣️ **Fale bonito (PT-BR ↔ Inglês):**
- **Programação Orientada a Objetos** (*Object-Oriented Programming — OOP*)
- **Classe / Objeto / Instância** (*Class / Object / Instance*)
- **Construtor** (*Constructor*) | **Sobrecarga vs Sobrescrita** (*Overloading vs Overriding*)
- **Encapsulamento / Herança / Polimorfismo / Abstração** (*Encapsulation / Inheritance / Polymorphism / Abstraction*)
- **Tipo Primitivo vs Classe Wrapper / Referência** (*Primitive vs Reference Type* — ex: `int` vs `Integer`)

💡 **Tips de Ouro:**
- **Em Java, o nome do arquivo TEM que ser igual ao da `public class`** (ex: `public class Main` só funciona dentro de `Main.java`, respeitando maiúsculas e minúsculas!).
- **No `Scanner` em Java, use `Locale.setDefault(Locale.US);`** antes de criar o `Scanner`: no Windows em português, o `Scanner` tenta ler vírgula (`10,5`) em vez de ponto (`10.5`) e quebra no Beecrowd!

---

## 4. Mini-Glossário de Sobrevivência (Pra Entender Qualquer Aula ou Entrevista)

| Termo | Em Inglês | Explicação em 1 linha (sem enrolação) |
| :--- | :--- | :--- |
| **Algoritmo** | *Algorithm* | Receita finita e sem ambiguidade de passos pra resolver um problema. |
| **Sintaxe vs Semântica** | *Syntax vs Semantics* | Sintaxe = escrever certo na língua (não faltar `;`). Semântica = fazer sentido (a conta estar certa). |
| **Parâmetro vs Argumento** | *Parameter vs Argument* | Parâmetro é a variável na definição da função (`int x`); argumento é o valor real passado na chamada (`soma(5)`). |
| **Caso de Borda** | *Edge Case* | Situação extrema que quebra código preguiçoso: lista vazia, zero, número negativo, limite máximo. |
| **Depurar** | *Debug* | Investigar passo a passo onde o programa está errando (usando `printf`/logs ou breakpoints `F9`). |
| **Refatorar** | *Refactor* | Melhorar a limpeza e organização do código **sem mudar o que ele faz por fora**. |
| **Biblioteca vs Framework** | *Library vs Framework* | Biblioteca você chama quando quer (caixa de ferramentas). Framework dita a estrutura e chama o seu código (linha de montagem). |
| **Front-end vs Back-end** | *Front-end vs Back-end* | Front = o que o usuário vê e clica (tela/navegador). Back = regras, segurança e banco de dados atrás da cortina. |
| **API** | *Application Programming Interface* | O "garçom" que leva pedidos de um sistema até outro e traz a resposta pronta. |
| **Ponteiro Nulo** | *Null Pointer / Null Reference* | Tentar usar uma variável que não aponta pra nada ainda (dá crash!). |

---

## 5. Onde Pesquisar (Só Fontes Gratuitas e Diretas)

- **Lógica Matemática (Fase 1):** Playlists da **UNIVESP** e do **Prof. Douglas Maioli** no YouTube.
- **Matemática Base / Pré-Cálculo (Fase 2):** **Khan Academy Brasil** (100% gratuita e interativa).
- **Algoritmos e Maratona (Fase 3 e 7):** **[Beecrowd](https://judge.beecrowd.com/)** (categoria *Iniciante* / *Beginner*).
- **Web HTML/CSS/JS (Fase 4):** **[The Odin Project — Foundations](https://www.theodinproject.com/paths/foundations/courses/foundations)** + **[MDN Web Docs (PT-BR)](https://developer.mozilla.org/pt-BR/)**.
- **Git visual (Fase 5):** **[Learn Git Branching](https://learngitbranching.js.org/)** (em português, interativo no navegador).
- **SQL interativo (Fase 6):** **[SQLBolt](https://sqlbolt.com/)**.
