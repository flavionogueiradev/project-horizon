import type { LabCExercise } from './c-exercises.ts';

/**
 * Exercícios de C da Trilha Arsenal (C13–C25).
 * Vários têm "teste de carga": a entrada é grande ou a conta é pesada de propósito, e a solução
 * lenta (correta!) estoura os 2 s. `npm run verify:lab` confere as soluções com gcc real.
 */

const c = String.raw;

const programa = (corpo: string, topo = '#include <stdio.h>') => `${topo}

int main(void) {
${corpo}
    return 0;
}
`;

/** Gerador determinístico: a mesma "aleatoriedade" em toda execução. */
function sorteador(semente: number): () => number {
  let s = semente >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const inteiro = (rnd: () => number, min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));

function cargaParesIguais() {
  const n = 200_000;
  const rnd = sorteador(7);
  const v: number[] = [];
  const freq = new Array<number>(1001).fill(0);
  for (let i = 0; i < n; i++) {
    const x = i % 2 === 0 ? 500 : inteiro(rnd, 0, 1000);
    v.push(x);
    freq[x]++;
  }
  const pares = freq.reduce((acc, k) => acc + (k * (k - 1)) / 2, 0);
  return { entrada: `${n}\n${v.join(' ')}\n`, saida: `${pares}\n` };
}

function cargaAnagrama(trocarUltima: boolean) {
  const rnd = sorteador(11);
  const letras = Array.from({ length: 100_000 }, () => String.fromCharCode(97 + inteiro(rnd, 0, 24)));
  const outra = [...letras].reverse();
  if (trocarUltima) outra[0] = 'z';
  return { entrada: `${letras.join('')}\n${outra.join('')}\n`, saida: trocarUltima ? 'NAO\n' : 'SIM\n' };
}

function cargaConsultas() {
  const n = 200_000;
  const q = 150_000;
  const rnd = sorteador(23);
  const v = Array.from({ length: n }, () => inteiro(rnd, -1000, 1000));
  const pref = [0];
  for (const x of v) pref.push(pref[pref.length - 1] + x);
  const consultas: string[] = [];
  let maior = -Infinity;
  for (let i = 0; i < q; i++) {
    const l = inteiro(rnd, 1, n / 10);
    const r = inteiro(rnd, (9 * n) / 10, n);
    consultas.push(`${l} ${r}`);
    maior = Math.max(maior, pref[r] - pref[l - 1]);
  }
  return { entrada: `${n} ${q}\n${v.join(' ')}\n${consultas.join('\n')}\n`, saida: `${maior}\n` };
}

function cargaParesSoma() {
  const n = 200_000;
  const v = Array.from({ length: n }, (_, i) => 2 * i);
  return { entrada: `${n} ${2 * (n - 1)}\n${v.join(' ')}\n`, saida: `${n / 2}\n` };
}

function cargaOrdenar() {
  const n = 100_000;
  const rnd = sorteador(31);
  const v = Array.from({ length: n }, () => inteiro(rnd, 0, 999));
  const unicos = [...new Set(v)].sort((a, b) => a - b);
  return { entrada: `${n}\n${v.join(' ')}\n`, saida: `${unicos.join(' ')}\n` };
}

function raizInteira(x: bigint): bigint {
  let lo = 0n;
  let hi = 1_000_000_000n;
  while (lo < hi) {
    const m = (lo + hi + 1n) / 2n;
    if (m * m <= x) lo = m;
    else hi = m - 1n;
  }
  return lo;
}

function cargaRaizes() {
  const t = 1000;
  const rnd = sorteador(41);
  const xs = Array.from(
    { length: t },
    () => 900_000_000_000_000_000n + BigInt(inteiro(rnd, 0, 99_999_999)) * 1_000_000_000n,
  );
  return { entrada: `${t}\n${xs.join('\n')}\n`, saida: `${xs.map((x) => raizInteira(x)).join('\n')}\n` };
}

function cargaAzulejos() {
  const t = 1000;
  const rnd = sorteador(53);
  const mdc = (a: number, b: number): number => (b === 0 ? a : mdc(b, a % b));
  const linhas: string[] = [];
  const saidas: string[] = [];
  for (let i = 0; i < t; i++) {
    const a = inteiro(rnd, 900_000_000, 1_000_000_000);
    const b = inteiro(rnd, 900_000_000, 1_000_000_000);
    const lado = mdc(a, b);
    linhas.push(`${a} ${b}`);
    saidas.push(`LADO = ${lado} AZULEJOS = ${BigInt(a / lado) * BigInt(b / lado)}`);
  }
  return { entrada: `${t}\n${linhas.join('\n')}\n`, saida: `${saidas.join('\n')}\n` };
}

function cargaSolitario() {
  const rnd = sorteador(61);
  const v: number[] = [];
  for (let i = 1; i <= 100_000; i++) v.push(i * 7, i * 7);
  for (let i = v.length - 1; i > 0; i--) {
    const j = inteiro(rnd, 0, i);
    [v[i], v[j]] = [v[j], v[i]];
  }
  v.push(123456789);
  return { entrada: `${v.length}\n${v.join(' ')}\n`, saida: '123456789\n' };
}

export const ARSENAL_C_EXERCISES: LabCExercise[] = [
  {
    id: 'C13',
    titulo: 'Campeão e vice',
    licaoRef: 'AR6.1',
    nivel: 2,
    conceito: 'papéis das variáveis (melhor candidato + bandeira)',
    enunciado:
      'Leia N (1 ≤ N ≤ 100000) e N inteiros. Mostre o segundo maior valor DIFERENTE do maior. Se todos forem iguais, mostre NAO EXISTE.',
    entrada: 'N na 1ª linha; os N inteiros na 2ª.',
    saida: 'O vice (um inteiro) ou NAO EXISTE',
    codigoInicial: programa(c`    int n;
    scanf("%d", &n);

    // papéis: um campeão (maior), um vice e uma bandeira "já existe vice?"
`),
    testes: [
      { nome: 'Exemplo 1', entrada: '5\n4 7 9 1 9\n', saida: '7\n' },
      { nome: 'Exemplo 2', entrada: '3\n10 20 30\n', saida: '20\n' },
      { nome: 'Borda: campeão logo de cara', entrada: '4\n9 3 9 8\n', saida: '8\n', borda: true },
      { nome: 'Borda: todos iguais', entrada: '4\n5 5 5 5\n', saida: 'NAO EXISTE\n', borda: true },
      { nome: 'Borda: um número só', entrada: '1\n7\n', saida: 'NAO EXISTE\n', borda: true },
      { nome: 'Borda: todos negativos', entrada: '3\n-2 -5 -9\n', saida: '-5\n', borda: true },
      { nome: 'Borda: o menor int existe!', entrada: '2\n-2147483648 5\n', saida: '-2147483648\n', borda: true },
    ],
    dicas: [
      'Três papéis: o campeão (maior), o vice e uma bandeira (flag) que diz se já existe um vice — 0 = ainda não.',
      'Quando aparece alguém maior que o campeão, o campeão antigo vira vice: não perca ele! Se x for igual ao maior, não faça nada.',
      'if (x > maior) { vice = maior; temVice = 1; maior = x; } else if (x < maior && (!temVice || x > vice)) { vice = x; temVice = 1; }',
    ],
    solucao: programa(c`    int n, maior, vice = 0, temVice = 0;
    scanf("%d", &n);
    scanf("%d", &maior);
    for (int i = 1; i < n; i++) {
        int x;
        scanf("%d", &x);
        if (x > maior) {
            vice = maior;
            temVice = 1;
            maior = x;
        } else if (x < maior && (!temVice || x > vice)) {
            vice = x;
            temVice = 1;
        }
    }
    if (temVice) {
        printf("%d\n", vice);
    } else {
        printf("NAO EXISTE\n");
    }`),
    porQueFunciona:
      'Cada variável tem um papel só: campeão, vice e bandeira. A bandeira é melhor que um "valor impossível" (como -1, 0 ou o menor int), porque qualquer valor "impossível" um dia aparece na entrada — foi isso que o último teste cobrou.',
  },
  {
    id: 'C14',
    titulo: 'Pares iguais sem estourar o tempo',
    licaoRef: 'AR6.2',
    nivel: 3,
    conceito: 'de O(n²) para O(n)',
    enunciado:
      'Leia N (1 ≤ N ≤ 200000) e N inteiros de 0 a 1000. Quantos pares de posições diferentes têm o mesmo valor? Em 5 5 5 são 3 pares: 1ª com 2ª, 1ª com 3ª e 2ª com 3ª. Olhe o tamanho de N antes de escrever dois laços.',
    entrada: 'N na 1ª linha; os N inteiros na 2ª.',
    saida: 'A quantidade de pares, sozinha na linha.',
    codigoInicial: programa(c`    int n;
    scanf("%d", &n);

    // com N = 200000, comparar todos com todos dá uns 20 bilhões de testes
`),
    testes: [
      { nome: 'Exemplo 1', entrada: '5\n1 2 1 2 1\n', saida: '4\n' },
      { nome: 'Exemplo 2', entrada: '3\n5 5 5\n', saida: '3\n' },
      { nome: 'Borda: nenhum par', entrada: '3\n1 2 3\n', saida: '0\n', borda: true },
      { nome: 'Borda: um número só', entrada: '1\n1000\n', saida: '0\n', borda: true },
      { nome: 'Carga: 200 mil números (tempo!)', entrada: '', saida: '', borda: true, gerar: cargaParesIguais },
    ],
    dicas: [
      'Dois for aninhados acertam os testes pequenos e estouram o tempo no grande. Dá para ler cada número UMA vez só e ainda assim contar?',
      'Conte quantas vezes cada valor aparece (freq[x]++). Se um valor apareceu k vezes, quantos pares ele forma?',
      'k iguais formam k * (k - 1) / 2 pares. Some isso para cada valor de 0 a 1000, tudo em long long.',
    ],
    solucao: programa(c`    int n;
    scanf("%d", &n);
    long long freq[1001] = {0};
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        freq[x]++;
    }
    long long pares = 0;
    for (int valor = 0; valor <= 1000; valor++) {
        pares += freq[valor] * (freq[valor] - 1) / 2;
    }
    printf("%lld\n", pares);`),
    porQueFunciona:
      'k pessoas se cumprimentando dão k(k − 1)/2 apertos de mão. Trocar "comparar todos com todos" por "contar" leva de uns 20 bilhões de passos para 200 mil. E a resposta passa de 2 bilhões: por isso long long. Versão ninja numa passada só: ao ler x, some freq[x] ANTES de aumentar.',
  },
  {
    id: 'C15',
    titulo: 'Centavos sem surpresa',
    licaoRef: 'AR6.3',
    nivel: 2,
    conceito: 'double não guarda tudo: arredonde ou use inteiros',
    enunciado:
      'Leia um preço em reais com 2 casas (ex.: 19.99) e mostre quantos centavos ele vale, como inteiro. Parece só multiplicar por 100 — e é aí que mora a armadilha.',
    entrada: 'Um preço de 0.00 a 1000000.00, sempre com 2 casas.',
    saida: 'CENTAVOS = c',
    codigoInicial: programa(c`    double preco;
    scanf("%lf", &preco);

    // transforme em centavos (inteiro) e imprima
`),
    testes: [
      { nome: 'Exemplo 1', entrada: '5.50\n', saida: 'CENTAVOS = 550\n' },
      { nome: 'Exemplo 2', entrada: '19.99\n', saida: 'CENTAVOS = 1999\n' },
      { nome: 'Borda: 0.29', entrada: '0.29\n', saida: 'CENTAVOS = 29\n', borda: true },
      { nome: 'Borda: 1.15', entrada: '1.15\n', saida: 'CENTAVOS = 115\n', borda: true },
      { nome: 'Borda: 4.35', entrada: '4.35\n', saida: 'CENTAVOS = 435\n', borda: true },
      { nome: 'Borda: zero à esquerda', entrada: '0.07\n', saida: 'CENTAVOS = 7\n', borda: true },
      { nome: 'Borda: preço máximo', entrada: '1000000.00\n', saida: 'CENTAVOS = 100000000\n', borda: true },
    ],
    dicas: [
      'Rode com 19.99: multiplicando por 100 e cortando com (int), sai 1998! O 19.99 não cabe exato em binário (fica 19.98999...) e o (int) joga fora tudo depois da vírgula.',
      'Dois consertos: arredondar antes de cortar (some 0.5) ou nem usar double — leia os reais e os centavos como dois inteiros.',
      'int centavos = (int)(preco * 100 + 0.5);  — ou scanf("%d.%d", &reais, &cent) e depois reais * 100 + cent.',
    ],
    solucao: programa(c`    double preco;
    scanf("%lf", &preco);
    int centavos = (int)(preco * 100 + 0.5);
    printf("CENTAVOS = %d\n", centavos);`),
    porQueFunciona:
      '(int) corta, não arredonda. Somar 0.5 antes de cortar arredonda certo os valores positivos. Em sistema de banco ou loja, o dinheiro é guardado em centavos inteiros (ou num tipo decimal próprio) justamente para não perder 1 centavo em cada conta.',
  },
  {
    id: 'C16',
    titulo: 'É anagrama?',
    licaoRef: 'AR6.4',
    nivel: 2,
    conceito: 'vetor de frequência com letras',
    enunciado:
      'Leia duas palavras em letras minúsculas sem acento (até 100000 letras cada). Mostre SIM se uma é anagrama da outra — mesmas letras, mesma quantidade de cada uma, em qualquer ordem — ou NAO.',
    entrada: 'Duas palavras, uma por linha.',
    saida: 'SIM ou NAO',
    codigoInicial: c`#include <stdio.h>

char a[100001], b[100001];   // globais: vetor grande não vai dentro da main

int main(void) {
    scanf("%100000s %100000s", a, b);

    // conte as letras de a e de b
    return 0;
}
`,
    testes: [
      { nome: 'Exemplo 1', entrada: 'roma\namor\n', saida: 'SIM\n' },
      { nome: 'Exemplo 2', entrada: 'casa\ncaso\n', saida: 'NAO\n' },
      { nome: 'Borda: mesmas letras, quantidades diferentes', entrada: 'aab\nabb\n', saida: 'NAO\n', borda: true },
      { nome: 'Borda: tamanhos diferentes', entrada: 'aaa\naa\n', saida: 'NAO\n', borda: true },
      { nome: 'Borda: uma letra', entrada: 'x\nx\n', saida: 'SIM\n', borda: true },
      { nome: 'Carga: 100 mil letras', entrada: '', saida: '', borda: true, gerar: () => cargaAnagrama(false) },
      { nome: 'Carga: uma letra trocada', entrada: '', saida: '', borda: true, gerar: () => cargaAnagrama(true) },
    ],
    dicas: [
      'Ordem não importa, quantidade importa. Use um vetor de 26 contadores, um por letra.',
      "letra - 'a' transforma 'a' em 0, 'b' em 1, ... 'z' em 25. Esse é o índice do contador.",
      'Some 1 para cada letra de a e subtraia 1 para cada letra de b. Se tudo terminar em 0, é anagrama.',
    ],
    solucao: c`#include <stdio.h>

char a[100001], b[100001];   // globais: vetor grande não vai dentro da main

int main(void) {
    int freq[26] = {0};
    scanf("%100000s %100000s", a, b);
    for (int i = 0; a[i] != '\0'; i++) {
        freq[a[i] - 'a']++;
    }
    for (int i = 0; b[i] != '\0'; i++) {
        freq[b[i] - 'a']--;
    }
    int anagrama = 1;
    for (int k = 0; k < 26; k++) {
        if (freq[k] != 0) {
            anagrama = 0;
        }
    }
    printf("%s\n", anagrama ? "SIM" : "NAO");
    return 0;
}
`,
    porQueFunciona:
      "Um char em C é um número pequeno, então 'c' - 'a' dá 2 e vira índice. Somar com uma palavra e subtrair com a outra é como uma balança: só termina toda zerada se as duas tiverem exatamente as mesmas letras. Custo O(n), contra O(n²) de procurar letra por letra.",
  },
  {
    id: 'C17',
    titulo: 'Consultas de soma em rajada',
    licaoRef: 'AR6.5',
    nivel: 3,
    conceito: 'soma de prefixos',
    enunciado:
      'Leia N e Q (até 200000 cada), depois N inteiros e Q consultas "L R" (posições a partir de 1, com L ≤ R). Cada consulta vale a soma dos números da posição L até a R. Mostre só a MAIOR dessas somas.',
    entrada: 'N e Q na 1ª linha; os N inteiros (de -1000 a 1000) na 2ª; depois Q linhas com L e R.',
    saida: 'A maior soma entre todas as consultas.',
    codigoInicial: c`#include <stdio.h>

int v[200001];   // global; use as posições de 1 a n

int main(void) {
    int n, q;
    scanf("%d %d", &n, &q);
    for (int i = 1; i <= n; i++) {
        scanf("%d", &v[i]);
    }

    // somar de L a R a cada consulta estoura o tempo: prepare algo antes
    return 0;
}
`,
    testes: [
      { nome: 'Exemplo 1', entrada: '5 3\n3 1 4 1 5\n2 4\n1 5\n3 3\n', saida: '14\n' },
      { nome: 'Exemplo 2', entrada: '3 1\n1 2 3\n1 2\n', saida: '3\n' },
      { nome: 'Borda: todas as somas negativas', entrada: '4 2\n-5 -2 -8 -1\n1 2\n3 3\n', saida: '-7\n', borda: true },
      { nome: 'Borda: um número só', entrada: '1 1\n7\n1 1\n', saida: '7\n', borda: true },
      { nome: 'Carga: 150 mil consultas (tempo!)', entrada: '', saida: '', borda: true, gerar: cargaConsultas },
    ],
    dicas: [
      'Se você soubesse a soma de 1 até R e a soma de 1 até L − 1, quanto daria o pedaço de L até R?',
      'Monte antes pref[i] = soma de v[1] até v[i], com pref[0] = 0. Cada consulta vira uma subtração.',
      'soma = pref[R] - pref[L - 1]. E comece a "maior" com a PRIMEIRA consulta, não com 0: todas podem ser negativas.',
    ],
    solucao: c`#include <stdio.h>

long long pref[200001];   // global, já começa zerado: pref[0] = 0

int main(void) {
    int n, q;
    scanf("%d %d", &n, &q);
    for (int i = 1; i <= n; i++) {
        int x;
        scanf("%d", &x);
        pref[i] = pref[i - 1] + x;
    }
    long long maior = 0;
    for (int k = 0; k < q; k++) {
        int l, r;
        scanf("%d %d", &l, &r);
        long long soma = pref[r] - pref[l - 1];
        if (k == 0 || soma > maior) {
            maior = soma;
        }
    }
    printf("%lld\n", maior);
    return 0;
}
`,
    porQueFunciona:
      'É o truque do hodômetro: para saber quantos quilômetros há entre duas cidades, você não anda de novo, só subtrai as marcações. Preparar custa O(n) uma vez; depois cada consulta é O(1). Com 150 mil consultas, isso troca mais de 20 bilhões de somas por 150 mil subtrações.',
  },
  {
    id: 'C18',
    titulo: 'Pares com a soma exata',
    licaoRef: 'AR6.6',
    nivel: 3,
    conceito: 'dois ponteiros em vetor ordenado',
    enunciado:
      'Leia N (até 200000) e S, depois N inteiros DIFERENTES e já em ordem crescente. Quantos pares de números somam exatamente S? Cada número só pode fazer par com outro, nunca com ele mesmo.',
    entrada: 'N e S na 1ª linha; os N inteiros em ordem crescente na 2ª.',
    saida: 'A quantidade de pares.',
    codigoInicial: c`#include <stdio.h>

int v[200000];

int main(void) {
    int n, s;
    scanf("%d %d", &n, &s);
    for (int i = 0; i < n; i++) {
        scanf("%d", &v[i]);
    }

    // o vetor já vem ordenado: aproveite!
    return 0;
}
`,
    testes: [
      { nome: 'Exemplo 1', entrada: '6 10\n1 2 4 6 8 9\n', saida: '3\n' },
      { nome: 'Exemplo 2', entrada: '3 100\n1 2 3\n', saida: '0\n' },
      { nome: 'Borda: negativos', entrada: '5 0\n-3 -1 0 1 3\n', saida: '2\n', borda: true },
      { nome: 'Borda: não vale par consigo mesmo', entrada: '3 8\n1 4 9\n', saida: '0\n', borda: true },
      { nome: 'Borda: um número só', entrada: '1 5\n5\n', saida: '0\n', borda: true },
      { nome: 'Carga: 200 mil números (tempo!)', entrada: '', saida: '', borda: true, gerar: cargaParesSoma },
    ],
    dicas: [
      'Um dedo no primeiro (menor) e outro no último (maior). Some os dois: deu menos que S, mais ou igual?',
      'Soma pequena → ande o dedo da esquerda (i++). Soma grande → ande o da direita (j--). Igual → conte e ande os DOIS.',
      'while (i < j) — com < e não <=, senão um número faz par com ele mesmo.',
    ],
    solucao: c`#include <stdio.h>

int v[200000];

int main(void) {
    int n, s;
    scanf("%d %d", &n, &s);
    for (int i = 0; i < n; i++) {
        scanf("%d", &v[i]);
    }
    int i = 0, j = n - 1, pares = 0;
    while (i < j) {
        int soma = v[i] + v[j];
        if (soma == s) {
            pares++;
            i++;
            j--;
        } else if (soma < s) {
            i++;
        } else {
            j--;
        }
    }
    printf("%d\n", pares);
    return 0;
}
`,
    porQueFunciona:
      'Se o menor com o maior já dá menos que S, aquele menor não serve com ninguém: pode descartar. O mesmo vale ao contrário. Cada passo elimina um número, então são no máximo N passos, em vez dos 20 bilhões de pares. Só funciona porque o vetor está ORDENADO.',
  },
  {
    id: 'C19',
    titulo: 'Ordenar e tirar repetidos',
    licaoRef: 'AR6.7',
    nivel: 3,
    conceito: 'qsort + uma passada',
    enunciado:
      'Leia N (1 ≤ N ≤ 100000) e N inteiros (de -2000000000 a 2000000000). Mostre os valores em ordem crescente, sem repetir, separados por um espaço — sem espaço no fim.',
    entrada: 'N na 1ª linha; os N inteiros na 2ª.',
    saida: 'Os valores únicos em ordem crescente, numa linha.',
    codigoInicial: c`#include <stdio.h>
#include <stdlib.h>

int v[100000];

int main(void) {
    int n;
    scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        scanf("%d", &v[i]);
    }

    // ordene com qsort (bubble sort estoura o tempo) e imprima sem repetir
    return 0;
}
`,
    testes: [
      { nome: 'Exemplo 1', entrada: '7\n5 3 5 1 3 9 1\n', saida: '1 3 5 9\n' },
      { nome: 'Exemplo 2', entrada: '1\n4\n', saida: '4\n' },
      { nome: 'Borda: todos iguais', entrada: '4\n8 8 8 8\n', saida: '8\n', borda: true },
      { nome: 'Borda: negativos', entrada: '5\n0 -3 2 -3 -10\n', saida: '-10 -3 0 2\n', borda: true },
      {
        nome: 'Borda: valores extremos (o comparador aguenta?)',
        entrada: '3\n2000000000 -2000000000 0\n',
        saida: '-2000000000 0 2000000000\n',
        borda: true,
      },
      { nome: 'Carga: 100 mil números (tempo!)', entrada: '', saida: '', borda: true, gerar: cargaOrdenar },
    ],
    dicas: [
      'Depois de ordenar, os repetidos ficam vizinhos: basta comparar cada um com o anterior.',
      'qsort(v, n, sizeof(int), cmp). A cmp recebe dois const void *; transforme em int com *(const int *)a.',
      'Comparador seguro: return (x > y) - (x < y);  (return x - y estoura com os valores extremos). Imprima v[i] quando i == 0 ou v[i] != v[i - 1].',
    ],
    solucao: c`#include <stdio.h>
#include <stdlib.h>

int v[100000];

int cmp(const void *a, const void *b) {
    int x = *(const int *)a, y = *(const int *)b;
    return (x > y) - (x < y);
}

int main(void) {
    int n;
    scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        scanf("%d", &v[i]);
    }
    qsort(v, n, sizeof(int), cmp);
    for (int i = 0; i < n; i++) {
        if (i == 0 || v[i] != v[i - 1]) {
            if (i > 0) {
                printf(" ");
            }
            printf("%d", v[i]);
        }
    }
    printf("\n");
    return 0;
}
`,
    porQueFunciona:
      'Ordenar junta os repetidos lado a lado, e aí uma passada resolve. O qsort faz uns poucos milhões de comparações onde o bubble sort faria 5 bilhões. E (x > y) - (x < y) devolve só -1, 0 ou 1: nunca estoura, diferente de x - y.',
  },
  {
    id: 'C20',
    titulo: 'A raiz inteira gigante',
    licaoRef: 'AR6.8',
    nivel: 3,
    conceito: 'busca binária na resposta',
    enunciado:
      'Leia T (até 1000) e depois T números X (0 ≤ X ≤ 10¹⁸). Para cada um, mostre o maior inteiro R tal que R × R ≤ X.',
    entrada: 'T na 1ª linha; depois um X por linha.',
    saida: 'Um R por linha.',
    codigoInicial: c`#include <stdio.h>

long long raiz(long long x) {
    // procure R entre 0 e 1000000000 cortando o intervalo no meio
    return 0;
}

int main(void) {
    int t;
    scanf("%d", &t);
    while (t--) {
        long long x;
        scanf("%lld", &x);
        printf("%lld\n", raiz(x));
    }
    return 0;
}
`,
    testes: [
      { nome: 'Exemplo', entrada: '4\n0\n1\n10\n25\n', saida: '0\n1\n3\n5\n' },
      {
        nome: 'Borda: perto do limite (sqrt engana)',
        entrada: '3\n999999999999999999\n1000000000000000000\n999999998000000000\n',
        saida: '999999999\n1000000000\n999999998\n',
        borda: true,
      },
      { nome: 'Carga: mil números gigantes (tempo!)', entrada: '', saida: '', borda: true, gerar: cargaRaizes },
    ],
    dicas: [
      'Testar R = 1, 2, 3... pode levar 1 bilhão de voltas por número. Mas repare: se R serve, todo valor menor também serve. Isso é "ordenado"!',
      'Busca binária na RESPOSTA: lo = 0, hi = 1000000000. Se o meio m cabe (m * m <= x), guarde m e procure maior; senão, procure menor.',
      'if (m * m <= x) { r = m; lo = m + 1; } else hi = m - 1;  — com tudo em long long.',
    ],
    solucao: c`#include <stdio.h>

long long raiz(long long x) {
    long long lo = 0, hi = 1000000000, r = 0;
    while (lo <= hi) {
        long long m = lo + (hi - lo) / 2;
        if (m * m <= x) {
            r = m;
            lo = m + 1;
        } else {
            hi = m - 1;
        }
    }
    return r;
}

int main(void) {
    int t;
    scanf("%d", &t);
    while (t--) {
        long long x;
        scanf("%lld", &x);
        printf("%lld\n", raiz(x));
    }
    return 0;
}
`,
    porQueFunciona:
      'Busca binária não serve só para vetor: serve para qualquer pergunta que é "sim, sim, sim, não, não" conforme o número cresce. São uns 30 chutes em vez de 1 bilhão. E a sqrt() do math.h trabalha com double, que só garante uns 15 dígitos: perto de 10¹⁸ ela pode arredondar para cima e errar.',
  },
  {
    id: 'C21',
    titulo: 'Azulejos iguais, sem cortar',
    licaoRef: 'AR6.9',
    nivel: 2,
    conceito: 'MDC pelo algoritmo de Euclides',
    enunciado:
      'Uma parede mede A por B centímetros. Você quer cobri-la toda com azulejos quadrados iguais, sem cortar nenhum, usando o MAIOR azulejo possível. Leia T paredes (T ≤ 1000; A e B de 1 a 10⁹) e mostre, para cada uma, o lado do azulejo e quantos azulejos vão.',
    entrada: 'T na 1ª linha; depois A e B, uma parede por linha.',
    saida: 'LADO = l AZULEJOS = q',
    codigoInicial: programa(c`    int t;
    scanf("%d", &t);
    while (t--) {
        long long a, b;
        scanf("%lld %lld", &a, &b);

        // o lado precisa dividir A e B ao mesmo tempo
    }`),
    testes: [
      { nome: 'Exemplo', entrada: '2\n12 18\n5 5\n', saida: 'LADO = 6 AZULEJOS = 6\nLADO = 5 AZULEJOS = 1\n' },
      { nome: 'Borda: só serve 1 cm', entrada: '1\n7 3\n', saida: 'LADO = 1 AZULEJOS = 21\n', borda: true },
      {
        nome: 'Borda: parede gigante (cabe no int?)',
        entrada: '2\n1000000000 999999999\n1 1000000000\n',
        saida: 'LADO = 1 AZULEJOS = 999999999000000000\nLADO = 1 AZULEJOS = 1000000000\n',
        borda: true,
      },
      { nome: 'Carga: mil paredes enormes (tempo!)', entrada: '', saida: '', borda: true, gerar: cargaAzulejos },
    ],
    dicas: [
      'O lado divide A e divide B, e é o maior possível: é o MDC (máximo divisor comum).',
      'Testar todos os lados até 10⁹ estoura o tempo. Euclides: mdc(a, b) = mdc(b, a % b), até b virar 0.',
      'long long x = a, y = b; while (y != 0) { long long r = x % y; x = y; y = r; }  — x termina com o MDC. Quantidade: (a / x) * (b / x).',
    ],
    solucao: programa(c`    int t;
    scanf("%d", &t);
    while (t--) {
        long long a, b;
        scanf("%lld %lld", &a, &b);
        long long x = a, y = b;
        while (y != 0) {
            long long r = x % y;
            x = y;
            y = r;
        }
        printf("LADO = %lld AZULEJOS = %lld\n", x, (a / x) * (b / x));
    }`),
    porQueFunciona:
      'Todo número que divide A e B também divide o resto de A por B — por isso dá para trocar o par grande por um par menor sem mudar o MDC. Em poucas dezenas de passos chega ao fim, mesmo com números de 1 bilhão. Esse algoritmo tem mais de 2 mil anos e ninguém aposentou.',
  },
  {
    id: 'C22',
    titulo: 'Quantos primos até N?',
    licaoRef: 'AR6.9',
    nivel: 3,
    conceito: 'crivo de Eratóstenes',
    enunciado: 'Leia N (1 ≤ N ≤ 10000000) e mostre quantos números primos existem de 1 até N.',
    entrada: 'Um inteiro N.',
    saida: 'A quantidade de primos.',
    codigoInicial: c`#include <stdio.h>

char composto[10000001];   // global: começa tudo 0 (= "ainda parece primo")

int main(void) {
    int n;
    scanf("%d", &n);

    // risque os múltiplos de cada primo
    return 0;
}
`,
    testes: [
      { nome: 'Exemplo 1', entrada: '10\n', saida: '4\n' },
      { nome: 'Exemplo 2', entrada: '30\n', saida: '10\n' },
      { nome: 'Borda: N = 1', entrada: '1\n', saida: '0\n', borda: true },
      { nome: 'Borda: N = 2', entrada: '2\n', saida: '1\n', borda: true },
      { nome: 'Borda: quadrado de primo', entrada: '25\n', saida: '9\n', borda: true },
      { nome: 'Carga: N = 10 milhões (tempo!)', entrada: '10000000\n', saida: '664579\n', borda: true },
    ],
    dicas: [
      'Em vez de perguntar "este número é primo?" 10 milhões de vezes, risque os que com certeza não são.',
      'Para cada p que ainda não foi riscado, risque p·p, p·p + p, p·p + 2p... Os múltiplos menores já foram riscados por primos menores.',
      'for (int p = 2; p * p <= n; p++) if (!composto[p]) for (int m = p * p; m <= n; m += p) composto[m] = 1;  Depois conte os não riscados de 2 a n.',
    ],
    solucao: c`#include <stdio.h>

char composto[10000001];   // global: começa tudo 0 (= "ainda parece primo")

int main(void) {
    int n;
    scanf("%d", &n);
    for (int p = 2; p * p <= n; p++) {
        if (!composto[p]) {
            for (int m = p * p; m <= n; m += p) {
                composto[m] = 1;
            }
        }
    }
    int qtd = 0;
    for (int i = 2; i <= n; i++) {
        if (!composto[i]) {
            qtd++;
        }
    }
    printf("%d\n", qtd);
    return 0;
}
`,
    porQueFunciona:
      'Riscar é barato: somar p e marcar. O total de riscos até N é da ordem de N log log N, quase linear. Testar cada número por divisão até a raiz faz muito mais contas. Repare no char em vez de int: 10 MB no lugar de 40 MB.',
  },
  {
    id: 'C23',
    titulo: 'De quantos jeitos dá para subir?',
    licaoRef: 'AR6.10',
    nivel: 2,
    conceito: 'recursão com memória (programação dinâmica)',
    enunciado:
      'Uma escada tem N degraus (1 ≤ N ≤ 90). A cada passo você sobe 1 ou 2 degraus. De quantos jeitos diferentes dá para chegar ao topo? Com 3 degraus são 3 jeitos: 1+1+1, 1+2 e 2+1.',
    entrada: 'Um inteiro N.',
    saida: 'A quantidade de jeitos.',
    codigoInicial: c`#include <stdio.h>

long long jeitos(int n) {
    // pense no ÚLTIMO passo: ele foi de 1 ou de 2 degraus
    return 0;
}

int main(void) {
    int n;
    scanf("%d", &n);
    printf("%lld\n", jeitos(n));
    return 0;
}
`,
    testes: [
      { nome: 'Exemplo 1', entrada: '3\n', saida: '3\n' },
      { nome: 'Exemplo 2', entrada: '4\n', saida: '5\n' },
      { nome: 'Borda: 1 degrau', entrada: '1\n', saida: '1\n', borda: true },
      { nome: 'Borda: 2 degraus', entrada: '2\n', saida: '2\n', borda: true },
      { nome: 'Borda: passa do int', entrada: '46\n', saida: '2971215073\n', borda: true },
      { nome: 'Carga: 90 degraus (tempo!)', entrada: '90\n', saida: '4660046610375530309\n', borda: true },
    ],
    dicas: [
      'Para chegar no degrau n, o último passo saiu do n − 1 ou do n − 2. Então jeitos(n) = jeitos(n − 1) + jeitos(n − 2).',
      'Só a recursão acerta os pequenos, mas trava com 90: ela recalcula os mesmos degraus bilhões de vezes. Guarde as respostas num vetor.',
      'long long memo[91]; no começo da função: if (memo[n] != 0) return memo[n]; — e no fim: return memo[n] = ...; Casos base: jeitos(1) = 1 e jeitos(2) = 2.',
    ],
    solucao: c`#include <stdio.h>

long long memo[91];   // global: começa zerado (0 = "ainda não calculei")

long long jeitos(int n) {
    if (n <= 2) {
        return n;
    }
    if (memo[n] != 0) {
        return memo[n];
    }
    return memo[n] = jeitos(n - 1) + jeitos(n - 2);
}

int main(void) {
    int n;
    scanf("%d", &n);
    printf("%lld\n", jeitos(n));
    return 0;
}
`,
    porQueFunciona:
      'É Fibonacci disfarçado! Guardar cada resposta (memoização) faz cada degrau ser calculado uma vez só: umas 90 contas no lugar de quintilhões. Essa ideia — resolver o pequeno, guardar e reaproveitar — é a programação dinâmica.',
  },
  {
    id: 'C24',
    titulo: 'O número solitário',
    licaoRef: 'AR6.11',
    nivel: 2,
    conceito: 'XOR (ou exclusivo) bit a bit',
    enunciado:
      'Leia N (ímpar, até 200001) e N inteiros. Todo valor aparece exatamente duas vezes, menos um, que aparece uma vez só. Mostre esse valor. Desafio: resolva sem usar vetor.',
    entrada: 'N na 1ª linha; os N inteiros na 2ª.',
    saida: 'O valor sem par.',
    codigoInicial: programa(c`    int n;
    scanf("%d", &n);

    // x ^ x dá 0 e x ^ 0 dá x: use isso
`),
    testes: [
      { nome: 'Exemplo 1', entrada: '5\n4 1 2 1 2\n', saida: '4\n' },
      { nome: 'Exemplo 2', entrada: '1\n7\n', saida: '7\n' },
      { nome: 'Borda: negativos', entrada: '3\n-3 5 -3\n', saida: '5\n', borda: true },
      { nome: 'Borda: o solitário é o zero', entrada: '3\n8 0 8\n', saida: '0\n', borda: true },
      { nome: 'Carga: 200 mil números (tempo!)', entrada: '', saida: '', borda: true, gerar: cargaSolitario },
    ],
    dicas: [
      'O XOR (^) de um número com ele mesmo dá 0. E a ordem das contas não importa.',
      'Se você fizer XOR de TODOS os números, os pares se cancelam. O que sobra?',
      'int r = 0; e, para cada x lido, r ^= x; no fim, r é a resposta.',
    ],
    solucao: programa(c`    int n, r = 0;
    scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        r ^= x;
    }
    printf("%d\n", r);`),
    porQueFunciona:
      'XOR é o "diferente?" da Lógica aplicado bit a bit: iguais se cancelam (a ^ a = 0) e zero não muda nada (a ^ 0 = a). Como dá para trocar a ordem, cada par some e sobra o solitário — sem vetor e sem ordenar. É a mesma porta XOR da sua tabela-verdade.',
  },
  {
    id: 'C25',
    titulo: 'Somar até a entrada acabar',
    licaoRef: 'AR6.12',
    nivel: 2,
    conceito: 'leitura até o fim do arquivo (EOF)',
    enunciado:
      'A entrada tem vários inteiros e NINGUÉM avisa quantos são: pare quando ela acabar. Mostre a quantidade e a soma. Zero e negativos são números normais aqui, não sinal de parada.',
    entrada: 'Inteiros separados por espaço ou quebra de linha, até o fim da entrada.',
    saida: 'QTD = q\nSOMA = s',
    codigoInicial: programa(c`    int x;

    // o scanf devolve quantos valores conseguiu ler
`),
    testes: [
      { nome: 'Exemplo 1', entrada: '4 6\n5\n', saida: 'QTD = 3\nSOMA = 15\n' },
      { nome: 'Exemplo 2', entrada: '10\n', saida: 'QTD = 1\nSOMA = 10\n' },
      { nome: 'Borda: zero e negativo no meio', entrada: '3 0 -1\n', saida: 'QTD = 3\nSOMA = 2\n', borda: true },
      { nome: 'Borda: entrada vazia', entrada: '', saida: 'QTD = 0\nSOMA = 0\n', borda: true },
      { nome: 'Borda: sem quebra de linha no fim', entrada: '1 2 3', saida: 'QTD = 3\nSOMA = 6\n', borda: true },
      {
        nome: 'Borda: soma grande',
        entrada: '2000000000 2000000000\n',
        saida: 'QTD = 2\nSOMA = 4000000000\n',
        borda: true,
      },
    ],
    dicas: [
      'scanf devolve um número: quantos valores leu com sucesso. Com um %d, sucesso é 1.',
      'while (scanf("%d", &x) == 1) { ... } — o laço para sozinho quando a entrada acaba (ou vem algo que não é número).',
      'Evite while (!feof(stdin)): o fim só é percebido DEPOIS de uma leitura falhar, e o último número pode ser contado duas vezes.',
    ],
    solucao: programa(c`    int x, qtd = 0;
    long long soma = 0;
    while (scanf("%d", &x) == 1) {
        qtd++;
        soma += x;
    }
    printf("QTD = %d\n", qtd);
    printf("SOMA = %lld\n", soma);`),
    porQueFunciona:
      'Muitos problemas do Beecrowd dizem só "a entrada termina em EOF" (fim de arquivo). O == 1 cobre tudo: leu certo, continua; acabou (EOF, que vale -1) ou veio lixo (0), para. Para testar no terminal do Windows: digite os números, dê Enter, depois Ctrl+Z e Enter.',
  },
];
