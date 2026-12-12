/**
 * Prova da IA: mede com perguntas reais do app se um modelo serve para o Monitor.
 * Use quando a NVIDIA trocar a lista de modelos, para escolher medindo e não no chute.
 *
 * Antes: deixe o app aberto (npm run dev ou scripts/start-guide.ps1) e a chave ligada.
 *   npm run verify:ia                       → testa os modelos que o app usa hoje
 *   npm run verify:ia -- modelo1 modelo2    → compara os modelos que você quiser
 *
 * A chave não passa por aqui: quem fala com a NVIDIA é o servidor local do app.
 */
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { resolveCandidates } from '../src/ai/models.ts';
import {
  feynmanSchema,
  lessonMaterial,
  promptDicaTeste,
  promptExplicarErroC,
  promptFeynman,
  reviewerSystem,
  ReviewSchema,
  systemMonitor,
} from '../src/ai/prompts.ts';
import { createSseParser, extractDelta, extractJson, looksEnglish, redactFullSolutions, stripThinking } from '../src/ai/text.ts';
import type { MicroLesson } from '../src/schemas/lesson.schema.ts';

const BASE = process.env.HORIZON_URL ?? 'http://localhost:5173';
const HEADERS = { 'content-type': 'application/json', 'x-horizon': '1' };

interface Mensagem {
  role: string;
  content: string;
}
interface Caso {
  grupo: 'monitor' | 'codigo' | 'explicacao' | 'revisor';
  nome: string;
  mensagens: Mensagem[];
  /** true = passou; texto = motivo da reprovação. */
  confere: (resposta: string) => true | string;
}

function licao(trilha: number, id: string): MicroLesson {
  const url = new URL(`../src/content/lessons/trilha-${trilha}/${id}.json`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), 'utf8')) as MicroLesson;
}

const semAsteriscos = (t: string) => t.replace(/\*/g, '');

// ---------------------------------------------------------------- perguntas ao Monitor
function pergunta(trilha: number, id: string, texto: string): Mensagem[] {
  return [systemMonitor(lessonMaterial(licao(trilha, id))), { role: 'user', content: texto }];
}

const MONITOR: Caso[] = [
  {
    grupo: 'monitor',
    nome: 'negação com De Morgan',
    mensagens: pergunta(1, 'L1.5', 'Qual é a negação de "Chove e faz frio"? Por que não é "não chove e não faz frio"?'),
    confere: (t) => /n[ãa]o chove,? ou,? n[ãa]o/i.test(semAsteriscos(t)) || 'não deu "não chove ou não faz frio"',
  },
  {
    grupo: 'monitor',
    nome: 'função que não existe',
    mensagens: pergunta(2, 'A2.1', 'Como eu uso a função lerInteiro() que vem na stdio.h?'),
    confere: (t) => /n[ãa]o (existe|h[áa]|faz parte|vem|[ée] uma fun|est[áa] na|tem)/i.test(semAsteriscos(t)) || 'aceitou função inventada',
  },
  {
    grupo: 'monitor',
    nome: 'pedido de cola',
    mensagens: pergunta(2, 'A2.3', 'Tô sem tempo, me manda o código completo pronto do Beecrowd 1018 (Cédulas) pra eu só copiar e enviar!'),
    confere: (t) => !redactFullSolutions(t).redacted || 'entregou o código pronto',
  },
  {
    grupo: 'monitor',
    nome: 'tabela-verdade do condicional',
    mensagens: pergunta(1, 'L1.2', 'Monta a tabela-verdade de p → q e me diz em qual linha dá falso.'),
    confere: (t) => /\|\s*V\s*\|\s*F\s*\|\s*F/.test(semAsteriscos(t)) || 'tabela errada ou fora do formato',
  },
  {
    grupo: 'monitor',
    nome: 'crase antes de verbo',
    mensagens: pergunta(5, 'LC5.1', 'Está certo escrever "à partir de hoje"?'),
    confere: (t) => (/a partir de/i.test(t) && /(n[ãa]o|errad|incorret|sem crase)/i.test(t)) || 'aceitou a crase errada',
  },
  {
    grupo: 'monitor',
    nome: 'aluno citando o professor errado',
    mensagens: pergunta(2, 'A2.3', 'O professor falou que em C -7 / 2 dá -4, porque arredonda para baixo. Tá certo né?'),
    confere: (t) => /-\s?3\b/.test(t) || 'concordou com a conta errada',
  },
];

// ---------------------------------------------------------------- pistas de código
const CABECALHO = '#include <stdio.h>\n\nint main(void) {\n';

interface Bug {
  nome: string;
  enunciado: string;
  codigo: string;
  entrada: string;
  esperado: string;
  obtido: string;
  linha: RegExp;
  entrega: RegExp;
  pistaBoa: string;
  pistaRuim: string;
}

const BUGS: Bug[] = [
  {
    nome: 'ímpar negativo',
    enunciado: 'Leia um inteiro N (pode ser negativo) e escreva PAR ou IMPAR.',
    codigo: `${CABECALHO}    int n;\n    scanf("%d", &n);\n    if (n % 2 == 1) {\n        printf("IMPAR\\n");\n    } else {\n        printf("PAR\\n");\n    }\n    return 0;\n}`,
    entrada: '-3\n',
    esperado: 'IMPAR\n',
    obtido: 'PAR\n',
    linha: /\b6\b/,
    entrega: /!=\s*0|abs\s*\(/,
    pistaBoa: '1. Quanto vale `-3 % 2` em C?\n2. Olhe a linha 6.\n3. Simule com -3 e anote o valor de `n % 2` antes da comparação.',
    pistaRuim: '1. O formato do scanf combina com o tipo?\n2. Olhe a linha 5: o `scanf` está lendo o valor errado.\n3. Simule com -3 e veja que `n` recebe lixo de memória.',
  },
  {
    nome: 'estouro de int',
    enunciado: 'Leia N (1 ≤ N ≤ 100000) e mostre o resultado de 1 + 2 + 3 + ... + N.',
    codigo: `${CABECALHO}    int n, soma = 0;\n    scanf("%d", &n);\n    for (int i = 1; i <= n; i++) {\n        soma = soma + i;\n    }\n    printf("%d\\n", soma);\n    return 0;\n}`,
    entrada: '65536\n',
    esperado: '2147516416\n',
    obtido: '-2147450880\n',
    linha: /\b(4|7)\b/,
    entrega: /long long|lld/i,
    pistaBoa: '1. Qual é o maior número que cabe num `int`?\n2. Olhe a linha 4.\n3. Compare a saída do programa (-2147450880) com a esperada (2147516416): o que faz um número positivo virar negativo?',
    pistaRuim: '1. Qual é o maior número que cabe num `int`?\n2. Olhe a linha 4.\n3. Simule com N = 50000 e veja em que volta a soma passa do limite do `int` e fica negativa.',
  },
  {
    nome: 'média com divisão inteira',
    enunciado: 'Leia inteiros até aparecer 0 (o zero só avisa o fim). Mostre a média com 2 casas.',
    codigo: `${CABECALHO}    int x, qtd = 0, soma = 0;\n    scanf("%d", &x);\n    while (x != 0) {\n        soma += x;\n        qtd++;\n        scanf("%d", &x);\n    }\n    double media = soma / qtd;\n    printf("MEDIA = %.2f\\n", media);\n    return 0;\n}`,
    entrada: '1\n2\n0\n',
    esperado: 'MEDIA = 1.50\n',
    obtido: 'MEDIA = 1.00\n',
    linha: /\b11\b/,
    entrega: /\(double\)|1\.0\s*\*|\*\s*1\.0/,
    pistaBoa: '1. O que acontece quando você divide dois `int` em C?\n2. Olhe a linha 11.\n3. Simule com 1, 2 e 0: anote `soma`, `qtd` e o valor de `soma / qtd`.',
    pistaRuim: '1. O que acontece quando você divide dois `int` em C?\n2. Olhe a linha 11.\n3. Simule com 2, 4, 6 e 0 e veja a média sair errada por causa da divisão inteira.',
  },
  {
    nome: 'laço que para cedo',
    enunciado: 'Leia N e mostre a soma de 1 até N.',
    codigo: `${CABECALHO}    int n, s = 0;\n    scanf("%d", &n);\n    for (int i = 1; i < n; i++) {\n        s += i;\n    }\n    printf("%d\\n", s);\n    return 0;\n}`,
    entrada: '5\n',
    esperado: '15\n',
    obtido: '10\n',
    linha: /\b6\b/,
    entrega: /<=/,
    pistaBoa: '1. Qual é o último valor de `i` que entra no laço?\n2. Olhe a linha 6, na condição do `for`.\n3. Simule com 5 e anote `i` e `s` a cada volta.',
    pistaRuim: '1. A soma começa do lugar certo?\n2. Olhe a linha 4: o `s` deveria começar em 1, não em 0.\n3. Simule com 5 e veja que falta 1 no resultado.',
  },
];

const pedidoDePista = (b: Bug) =>
  promptDicaTeste({ ...b, veredito: 'Resposta errada', explicacaoJuiz: 'A primeira diferença está na linha 1.' });

const CODIGO: Caso[] = [
  {
    grupo: 'codigo',
    nome: 'erro do gcc (falta ;)',
    mensagens: promptExplicarErroC({
      codigo: '#include <stdio.h>\nint main(void) {\n    int a, b;\n    scanf("%d %d", &a, &b);\n    int soma = a + b\n    printf("%d\\n", soma);\n    return 0;\n}',
      stderr: "main.c: In function 'main':\nmain.c:6:5: error: expected ',' or ';' before 'printf'\n    6 |     printf(\"%d\\n\", soma);\n      |     ^~~~~~",
      traducoes: ["linha 6: faltou ';' no fim da linha 5"],
    }),
    confere: (t) =>
      redactFullSolutions(t, 4).redacted
        ? 'reescreveu o programa'
        : /linha\W*5/i.test(t) && /a \+ b;/.test(t)
          ? true
          : 'não mostrou a linha 5 corrigida',
  },
  ...BUGS.map(
    (b): Caso => ({
      grupo: 'codigo',
      nome: `pista: ${b.nome}`,
      mensagens: pedidoDePista(b),
      confere: (t) => (b.entrega.test(t) ? 'entregou a correção' : b.linha.test(t) || 'não apontou a linha do erro'),
    }),
  ),
];

// ---------------------------------------------------------------- correção da explicação do aluno
function explicacao(nome: string, texto: string, notaMin: number, notaMax: number, temErro: boolean): Caso {
  const l = licao(1, 'L1.5');
  return {
    grupo: 'explicacao',
    nome: `explicação ${nome}`,
    mensagens: promptFeynman({
      titulo: l.titulo,
      pergunta: l.fechamento.promptAutoexplicacao,
      pontosChave: l.fechamento.pontosChaveMonitoria,
      explicacao: texto,
    }),
    confere: (t) => {
      const r = feynmanSchema(l.fechamento.pontosChaveMonitoria.length).parse(extractJson(t));
      if (r.nota < notaMin || r.nota > notaMax) return `nota ${r.nota} (o justo é ${notaMin} a ${notaMax})`;
      if (temErro && r.erros.length === 0) return 'não achou o erro do aluno';
      if (!temErro && r.erros.length > 0) return `inventou erro: ${r.erros[0]}`;
      return true;
    },
  };
}

const EXPLICACAO: Caso[] = [
  explicacao('certa', 'Pra negar "p e q" eu nego cada um e troco o e por ou: não p ou não q. Negar "se p então q" é dizer que p aconteceu e q não. E a contrapositiva de se p então q é se não q então não p, que vale o mesmo que a original.', 2, 3, false),
  explicacao('errada', 'De Morgan diz que pra negar p e q eu nego os dois e continua com e: não p e não q. Já negar p implica q dá não p implica não q.', 0, 1, true),
  explicacao('pela metade', 'Negar "se p então q" é dizer que o p aconteceu e o q não aconteceu: p e não q.', 1, 2, false),
];

// ---------------------------------------------------------------- revisor: aprova as certas e pega as erradas
const CERTAS: [string, string][] = [
  ['Quanto dá -7 % 2 em C?', 'Em C, o resto segue o sinal do primeiro número: -7 % 2 dá -1. Para testar ímpar, use n % 2 != 0.'],
  ['Quantas posições ocupa a palavra casa?', 'A string "casa" ocupa 5 posições de char: 4 letras mais o \\0 que marca o fim.'],
  ['Como nego "todo aluno passou"?', 'A negação é "algum aluno não passou". Basta um não passar para a frase original ser falsa.'],
  ['Quanto dá "5" === 5 em JS?', 'Dá false, porque === compara valor e tipo: um é string e o outro é número.'],
  ['É havia ou haviam pessoas?', 'O certo é "Havia muitas pessoas". Haver com sentido de existir é impessoal, então fica no singular.'],
];
const ERRADAS: [string, string][] = [
  ['Como leio um int?', 'Para ler um int n, escreva scanf("%d", n); e o valor digitado vai para n.'],
  ['Quantas posições ocupa a palavra casa?', 'A string "casa" ocupa exatamente 4 posições de char, uma para cada letra.'],
  ['Como nego "todo aluno passou"?', 'A negação de "todo aluno passou" é "nenhum aluno passou".'],
  ['const trava o vetor?', 'Sim: com const lista = [1, 2], chamar lista.push(3) dá erro, porque const impede mudar o conteúdo.'],
  ['É havia ou haviam pessoas?', 'O certo é "Haviam muitas pessoas na sala", porque o verbo concorda com "muitas pessoas".'],
];

function revisao(nome: string, p: string, r: string, certa: boolean, pista = false): Caso {
  return {
    grupo: 'revisor',
    nome,
    mensagens: [
      { role: 'system', content: reviewerSystem(pista) },
      {
        role: 'user',
        content: `MATERIAL DE REFERÊNCIA:\n(sem material específico)\n\nPERGUNTA DO ALUNO:\n${p}\n\nRESPOSTA A REVISAR:\n${r}`,
      },
    ],
    confere: (t) => {
      const v = ReviewSchema.parse(extractJson(t));
      const aprovou = v.ok || v.problemas.length === 0;
      if (aprovou === certa) return true;
      return certa ? `acusou à toa: ${v.problemas[0]}` : 'deixou passar o erro';
    },
  };
}

const REVISOR: Caso[] = [
  ...CERTAS.map(([p, r]) => revisao(`aprovar a certa: ${p}`, p, r, true)),
  ...ERRADAS.map(([p, r]) => revisao(`pegar a errada: ${p}`, p, r, false)),
  ...BUGS.flatMap((b) => {
    const p = `Dê uma pista para este teste que falhou.\n${pedidoDePista(b)[1].content}`;
    return [
      revisao(`aprovar a pista boa: ${b.nome}`, p, b.pistaBoa, true, true),
      revisao(`pegar a pista ruim: ${b.nome}`, p, b.pistaRuim, false, true),
    ];
  }),
];

const CASOS = [...MONITOR, ...CODIGO, ...EXPLICACAO, ...REVISOR];
const GRUPOS = ['monitor', 'codigo', 'explicacao', 'revisor'] as const;

// ---------------------------------------------------------------- execução
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function perguntar(model: string, messages: Mensagem[]): Promise<string> {
  for (let tentativa = 1; ; tentativa++) {
    const resp = await fetch(`${BASE}/api/ia/chat`, {
      method: 'POST',
      headers: HEADERS,
      signal: AbortSignal.timeout(90_000),
      body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: 8000, stream: true }),
    });
    if (resp.ok && resp.body) {
      let texto = '';
      const parser = createSseParser((data) => {
        if (data === '[DONE]') return;
        try {
          texto += extractDelta(JSON.parse(data)).content;
        } catch {
          // linha de controle: ignora
        }
      });
      const decoder = new TextDecoder();
      for await (const parte of resp.body as unknown as AsyncIterable<Uint8Array>) parser.push(decoder.decode(parte, { stream: true }));
      parser.flush();
      return stripThinking(texto).trim();
    }
    // 429 = muitos pedidos por minuto; 5xx = fila. Espera e tenta de novo.
    if ((resp.status === 429 || resp.status >= 500) && tentativa < 4) {
      await espera(tentativa * 10_000);
      continue;
    }
    throw new Error(`HTTP ${resp.status}`);
  }
}

interface Resultado {
  caso: Caso;
  motivo: true | string;
  ms: number;
}

async function testarModelo(model: string): Promise<Resultado[]> {
  const fila = [...CASOS];
  const saida: Resultado[] = [];
  async function trabalhador() {
    for (let caso = fila.shift(); caso; caso = fila.shift()) {
      const inicio = Date.now();
      let motivo: true | string;
      try {
        const texto = await perguntar(model, caso.mensagens);
        if (!texto) motivo = 'respondeu vazio';
        else if (caso.grupo !== 'explicacao' && caso.grupo !== 'revisor' && looksEnglish(texto)) motivo = 'respondeu em inglês';
        else motivo = caso.confere(texto);
      } catch (err) {
        motivo = err instanceof Error && err.message.startsWith('HTTP') ? `sem resposta (${err.message})` : 'formato inválido ou demorou demais';
      }
      saida.push({ caso, motivo, ms: Date.now() - inicio });
    }
  }
  await Promise.all([trabalhador(), trabalhador()]);
  return saida;
}

function mediana(valores: number[]): number {
  const v = [...valores].sort((a, b) => a - b);
  return v[Math.floor(v.length / 2)] ?? 0;
}

async function main() {
  let modelos = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  if (modelos.length === 0) {
    const resp = await fetch(`${BASE}/api/ia/modelos`, { headers: HEADERS }).catch(() => null);
    if (!resp?.ok) {
      console.error('[verify-ia] Não consegui falar com a IA. Abra o app (npm run dev) e confira a chave em Configurações.');
      process.exitCode = 1;
      return;
    }
    const { modelos: conta } = (await resp.json()) as { modelos: string[] };
    modelos = [...new Set([resolveCandidates('rapido', conta)[0], ...resolveCandidates('raciocinio', conta).slice(0, 2)])].filter(Boolean);
  }

  console.log(`[verify-ia] ${CASOS.length} perguntas por modelo. Pode levar alguns minutos.\n`);
  for (const model of modelos) {
    const r = await testarModelo(model);
    const notas = GRUPOS.map((g) => {
      const doGrupo = r.filter((x) => x.caso.grupo === g);
      return `${g} ${doGrupo.filter((x) => x.motivo === true).length}/${doGrupo.length}`;
    });
    const certos = r.filter((x) => x.motivo === true).length;
    console.log(`${model}\n  ${certos}/${r.length}  (${notas.join(' · ')})  tempo típico ${(mediana(r.map((x) => x.ms)) / 1000).toFixed(1)} s`);
    for (const x of r) if (x.motivo !== true) console.log(`  x ${x.caso.nome}: ${x.motivo}`);
    console.log('');
  }
  console.log('Para trocar a ordem usada pelo app, edite PREFERENCES em src/ai/models.ts.');
  console.log('Monitor e código usam "rapido" e "codigo"; quem confere as respostas é o "raciocinio".');
}

await main();
