/** Modelos do Lab Web. O HTML é só o conteúdo do <body>: o Lab monta o resto. */

export interface WebDoc {
  html: string;
  css: string;
  js: string;
}

export interface WebTemplate {
  id: string;
  titulo: string;
  licaoRef: string;
  objetivo: string;
  doc: WebDoc;
}

export const WEB_TEMPLATES: WebTemplate[] = [
  {
    id: 'semantica',
    titulo: 'Página semântica',
    licaoRef: 'W3.2',
    objetivo: 'Veja cada região da página com uma borda colorida. Troque uma <section> por <div> e repare: visualmente nada muda — a diferença é o significado para o leitor de tela e o Google.',
    doc: {
      html: `<header>
    <h1>Meu portfólio</h1>
    <nav>
        <a href="#projetos">Projetos</a>
        <a href="#contato">Contato</a>
    </nav>
</header>

<main>
    <section id="projetos">
        <h2>Projetos</h2>
        <article>
            <h3>Calculadora em C</h3>
            <p>Lê dois números e mostra as quatro operações.</p>
        </article>
    </section>
</main>

<footer>
    <p id="contato">Feito por mim, no 1º período.</p>
</footer>`,
      css: `body {
    font-family: system-ui, sans-serif;
    margin: 16px;
}

header, nav, main, section, article, footer {
    border: 2px dashed;
    padding: 8px;
    margin: 6px 0;
}

header  { border-color: royalblue; }
nav     { border-color: orange; }
main    { border-color: seagreen; }
section { border-color: purple; }
article { border-color: crimson; }
footer  { border-color: gray; }`,
      js: '',
    },
  },
  {
    id: 'box-model',
    titulo: 'Box model na prática',
    licaoRef: 'W3.4',
    objetivo: 'Mude padding, border e margin e veja a caixa crescer. Depois apague o box-sizing: border-box e compare a largura final.',
    doc: {
      html: `<div class="caixa">Conteúdo</div>
<div class="caixa">Outra caixa</div>`,
      css: `* {
    box-sizing: border-box;
}

body {
    font-family: system-ui, sans-serif;
    margin: 16px;
}

.caixa {
    width: 220px;
    padding: 20px;          /* espaço DENTRO da borda */
    border: 6px solid royalblue;
    margin: 16px;           /* espaço FORA da borda */
    background: #dbeafe;
}`,
      js: `const caixa = document.querySelector('.caixa');
console.log('Largura real da caixa:', caixa.offsetWidth, 'px');`,
    },
  },
  {
    id: 'flexbox',
    titulo: 'Flexbox: barra de navegação',
    licaoRef: 'W3.5',
    objetivo: 'Troque justify-content por center, space-around e flex-end. Depois mude flex-direction para column.',
    doc: {
      html: `<nav class="barra">
    <strong>Horizon</strong>
    <div class="links">
        <a href="#">Início</a>
        <a href="#">Estudos</a>
        <a href="#">Contato</a>
    </div>
</nav>`,
      css: `body {
    font-family: system-ui, sans-serif;
    margin: 0;
}

.barra {
    display: flex;
    justify-content: space-between;  /* eixo principal */
    align-items: center;             /* eixo cruzado */
    padding: 12px 16px;
    background: #1e293b;
    color: white;
}

.links {
    display: flex;
    gap: 16px;
}

.links a {
    color: #93c5fd;
}`,
      js: '',
    },
  },
  {
    id: 'grid',
    titulo: 'Grid de cards responsivo',
    licaoRef: 'W3.5',
    objetivo: 'Use o botão "Celular" da prévia: o grid se reorganiza sozinho. Mude o 160px do minmax e veja quantos cards cabem por linha.',
    doc: {
      html: `<h1>Disciplinas</h1>
<div class="grade">
    <div class="card">Algoritmos (C)</div>
    <div class="card">Lógica</div>
    <div class="card">Web</div>
    <div class="card">Português</div>
</div>`,
      css: `body {
    font-family: system-ui, sans-serif;
    margin: 16px;
}

.grade {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 12px;
}

.card {
    padding: 1rem;
    border-radius: 8px;
    background: #ede9fe;
}

@media (max-width: 480px) {
    h1 { font-size: 1.25rem; }
}`,
      js: '',
    },
  },
  {
    id: 'formulario',
    titulo: 'Formulário acessível',
    licaoRef: 'W3.3',
    objetivo: 'Clique no texto "Nome": o cursor vai para o campo (é o for/id ligando os dois). Envie e veja no console o que seria mandado — só vai quem tem name.',
    doc: {
      html: `<form id="cadastro">
    <label for="nome">Nome</label>
    <input id="nome" name="nome" type="text" required>

    <label for="email">E-mail</label>
    <input id="email" name="email" type="email" required>

    <label for="curso">Curso</label>
    <select id="curso" name="curso">
        <option>Sistemas de Informação</option>
        <option>Ciência da Computação</option>
    </select>

    <button type="submit">Enviar</button>
</form>`,
      css: `body {
    font-family: system-ui, sans-serif;
    margin: 16px;
}

form {
    display: grid;
    gap: 6px;
    max-width: 280px;
}

button {
    margin-top: 8px;
    padding: 8px;
}`,
      js: `const form = document.querySelector('#cadastro');

form.addEventListener('submit', (evento) => {
    evento.preventDefault(); // impede a página de recarregar
    const dados = new FormData(form);
    console.log('Nome:', dados.get('nome'));
    console.log('E-mail:', dados.get('email'));
    console.log('Curso:', dados.get('curso'));
});`,
    },
  },
  {
    id: 'dom-contador',
    titulo: 'Botão que conta cliques (DOM)',
    licaoRef: 'W3.6',
    objetivo: 'O ciclo do JS no navegador: achar o elemento, ouvir o evento, mudar o texto. Tente fazer um botão "Zerar".',
    doc: {
      html: `<p>Cliques: <strong id="total">0</strong></p>
<button id="botao">Clique aqui</button>`,
      css: `body {
    font-family: system-ui, sans-serif;
    margin: 16px;
}

button {
    padding: 8px 14px;
    font-size: 1rem;
}`,
      js: `let cliques = 0;
const botao = document.querySelector('#botao');
const total = document.querySelector('#total');

botao.addEventListener('click', () => {
    cliques = cliques + 1;
    total.textContent = cliques;
    console.log('clique número', cliques);
});`,
    },
  },
  {
    id: 'arrays',
    titulo: 'Arrays: map, filter e for...of',
    licaoRef: 'W3.7',
    objetivo: 'Tudo aparece no console. Mude a nota mínima do filter e preveja o resultado ANTES de rodar.',
    doc: {
      html: '<p>Abra o console abaixo da prévia.</p>',
      css: `body {
    font-family: system-ui, sans-serif;
    margin: 16px;
}`,
      js: `const notas = [4.5, 7, 8.5, 6, 10];

for (const nota of notas) {
    console.log('nota:', nota);
}

const dobradas = notas.map((n) => n * 2);
console.log('map (dobro):', dobradas);

const aprovadas = notas.filter((n) => n >= 6);
console.log('filter (>= 6):', aprovadas);

const soma = notas.reduce((acc, n) => acc + n, 0);
console.log('média:', (soma / notas.length).toFixed(2));`,
    },
  },
  {
    id: 'tarefas',
    titulo: 'Lista de tarefas',
    licaoRef: 'W3.8',
    objetivo: 'createElement + textContent + appendChild. Desafio: faça cada tarefa sumir ao ser clicada (remove()).',
    doc: {
      html: `<h1>Tarefas</h1>
<form id="form">
    <label for="tarefa">Nova tarefa</label>
    <input id="tarefa" autocomplete="off">
    <button>Adicionar</button>
</form>
<ul id="lista"></ul>`,
      css: `body {
    font-family: system-ui, sans-serif;
    margin: 16px;
}

li {
    padding: 4px 0;
}`,
      js: `const form = document.querySelector('#form');
const campo = document.querySelector('#tarefa');
const lista = document.querySelector('#lista');

form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const texto = campo.value.trim();
    if (texto === '') return;

    const item = document.createElement('li');
    item.textContent = texto; // textContent: seguro, não interpreta HTML
    lista.appendChild(item);

    campo.value = '';
    campo.focus();
});`,
    },
  },
];

export const BLANK_WEB_DOC: WebDoc = {
  html: '<h1>Olá!</h1>\n<p>Escreva aqui o conteúdo do &lt;body&gt;.</p>',
  css: 'body {\n    font-family: system-ui, sans-serif;\n    margin: 16px;\n}',
  js: "console.log('JS rodando!');",
};
