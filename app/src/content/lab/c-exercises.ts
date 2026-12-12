import { ARSENAL_C_EXERCISES } from './arsenal-exercises.ts';

/**
 * Exercícios de C do Laboratório (enunciados originais).
 * Cada um tem solução de referência compilada e conferida com gcc real por
 * `npm run verify:lab` — nenhum gabarito daqui foi "chutado".
 */

export interface LabTestCase {
  nome: string;
  entrada: string;
  saida: string;
  /** Caso de borda: a entrada fica escondida até você rodar, como no juiz online. */
  borda?: boolean;
  /** Teste de carga: montado só na hora de rodar (entrada/saída ficam vazias aqui). */
  gerar?: () => { entrada: string; saida: string };
}

export interface LabCExercise {
  id: string;
  titulo: string;
  /** Lição que ensina o conceito (link de volta). */
  licaoRef: string;
  nivel: 1 | 2 | 3;
  conceito: string;
  enunciado: string;
  entrada: string;
  saida: string;
  codigoInicial: string;
  testes: LabTestCase[];
  dicas: [string, string, string];
  solucao: string;
  porQueFunciona: string;
}

const MAIN_VAZIO = (corpo: string, includes = '#include <stdio.h>') => `${includes}

int main(void) {
${corpo}
    return 0;
}
`;

const BASE_C_EXERCISES: LabCExercise[] = [
  {
    id: 'C01',
    titulo: 'Primeiro contato com o juiz',
    licaoRef: 'A2.1',
    nivel: 1,
    conceito: 'printf e saída exata',
    enunciado:
      'Imprima exatamente as duas linhas abaixo. O juiz compara letra por letra: vírgula, espaço, ponto final e a quebra de linha do fim contam.',
    entrada: 'Nenhuma.',
    saida: 'Ola, Horizon!\nEu programo em C.',
    codigoInicial: MAIN_VAZIO('    // escreva os dois printf aqui\n'),
    testes: [{ nome: 'Exemplo', entrada: '', saida: 'Ola, Horizon!\nEu programo em C.\n' }],
    dicas: [
      'Cada linha é um printf terminando com \\n.',
      'Repare: "Ola," tem vírgula seguida de espaço, e a 2ª linha termina com ponto final.',
      'printf("Ola, Horizon!\\n"); e depois printf("Eu programo em C.\\n");',
    ],
    solucao: MAIN_VAZIO('    printf("Ola, Horizon!\\n");\n    printf("Eu programo em C.\\n");'),
    porQueFunciona:
      'O juiz online não "entende" a frase: ele compara caractere por caractere. Um espaço ou um \\n a menos já reprova — por isso vale treinar o olho desde o primeiro programa.',
  },
  {
    id: 'C02',
    titulo: 'A divisão que engana',
    licaoRef: 'A2.3',
    nivel: 1,
    conceito: 'divisão inteira, resto e casting',
    enunciado:
      'Leia dois inteiros A e B (B nunca é zero) e mostre a divisão inteira, o resto e a divisão real com 2 casas decimais.',
    entrada: 'Uma linha com A e B.',
    saida: 'INTEIRA = q\nRESTO = r\nREAL = x.xx',
    codigoInicial: MAIN_VAZIO(
      '    int a, b;\n    scanf("%d %d", &a, &b);\n\n    // mostre INTEIRA, RESTO e REAL\n',
    ),
    testes: [
      { nome: 'Exemplo 1', entrada: '7 2\n', saida: 'INTEIRA = 3\nRESTO = 1\nREAL = 3.50\n' },
      { nome: 'Exemplo 2', entrada: '10 5\n', saida: 'INTEIRA = 2\nRESTO = 0\nREAL = 2.00\n' },
      { nome: 'Borda: negativo', entrada: '-7 2\n', saida: 'INTEIRA = -3\nRESTO = -1\nREAL = -3.50\n', borda: true },
      { nome: 'Borda: A menor que B', entrada: '1 3\n', saida: 'INTEIRA = 0\nRESTO = 1\nREAL = 0.33\n', borda: true },
    ],
    dicas: [
      'Entre dois int, a / b já joga fora a parte quebrada; a % b dá o resto.',
      'Para a divisão real, converta ANTES de dividir: (double)a / b. Já (double)(a / b) converte um resultado que já foi cortado.',
      'printf("REAL = %.2f\\n", (double)a / b);',
    ],
    solucao: MAIN_VAZIO(
      '    int a, b;\n    scanf("%d %d", &a, &b);\n    printf("INTEIRA = %d\\n", a / b);\n    printf("RESTO = %d\\n", a % b);\n    printf("REAL = %.2f\\n", (double)a / b);',
    ),
    porQueFunciona:
      'Em C (desde o C99) a divisão inteira corta em direção ao zero: -7 / 2 dá -3, não -4. E o resto acompanha o sinal de quem é dividido: -7 % 2 dá -1. Guarde isso: é o motivo de "n % 2 == 1" falhar para negativos.',
  },
  {
    id: 'C03',
    titulo: 'Par ou ímpar, até com negativo',
    licaoRef: 'A2.4',
    nivel: 1,
    conceito: 'if/else e resto da divisão',
    enunciado: 'Leia um inteiro N (pode ser negativo) e escreva PAR ou IMPAR.',
    entrada: 'Um inteiro N.',
    saida: 'PAR ou IMPAR',
    codigoInicial: MAIN_VAZIO('    int n;\n    scanf("%d", &n);\n\n    // decida e imprima PAR ou IMPAR\n'),
    testes: [
      { nome: 'Exemplo 1', entrada: '4\n', saida: 'PAR\n' },
      { nome: 'Exemplo 2', entrada: '7\n', saida: 'IMPAR\n' },
      { nome: 'Borda: ímpar negativo', entrada: '-3\n', saida: 'IMPAR\n', borda: true },
      { nome: 'Borda: zero', entrada: '0\n', saida: 'PAR\n', borda: true },
      { nome: 'Borda: par negativo', entrada: '-8\n', saida: 'PAR\n', borda: true },
    ],
    dicas: [
      'Número par é o que deixa resto 0 na divisão por 2.',
      'Armadilha: em C, -3 % 2 vale -1. Então if (n % 2 == 1) erra todo ímpar negativo.',
      'Compare o resto com zero: if (n % 2 == 0) é PAR; senão, IMPAR.',
    ],
    solucao: MAIN_VAZIO(
      '    int n;\n    scanf("%d", &n);\n    if (n % 2 == 0) {\n        printf("PAR\\n");\n    } else {\n        printf("IMPAR\\n");\n    }',
    ),
    porQueFunciona:
      'Comparar com 0 funciona para qualquer sinal: o resto de um par é sempre 0. Já "== 1" só reconhece ímpares positivos. Regra de bolso: teste paridade sempre com "== 0" ou "!= 0".',
  },
  {
    id: 'C04',
    titulo: 'Faixa etária sem furo',
    licaoRef: 'A2.5',
    nivel: 1,
    conceito: 'else if em cascata e bordas',
    enunciado:
      'Leia uma idade (0 a 120) e classifique: 0 a 11 → CRIANCA; 12 a 17 → ADOLESCENTE; 18 a 59 → ADULTO; 60 ou mais → IDOSO.',
    entrada: 'Um inteiro (a idade).',
    saida: 'CRIANCA, ADOLESCENTE, ADULTO ou IDOSO',
    codigoInicial: MAIN_VAZIO('    int idade;\n    scanf("%d", &idade);\n\n    // classifique a idade\n'),
    testes: [
      { nome: 'Exemplo 1', entrada: '8\n', saida: 'CRIANCA\n' },
      { nome: 'Exemplo 2', entrada: '30\n', saida: 'ADULTO\n' },
      { nome: 'Borda: 11', entrada: '11\n', saida: 'CRIANCA\n', borda: true },
      { nome: 'Borda: 12', entrada: '12\n', saida: 'ADOLESCENTE\n', borda: true },
      { nome: 'Borda: 17', entrada: '17\n', saida: 'ADOLESCENTE\n', borda: true },
      { nome: 'Borda: 18', entrada: '18\n', saida: 'ADULTO\n', borda: true },
      { nome: 'Borda: 59', entrada: '59\n', saida: 'ADULTO\n', borda: true },
      { nome: 'Borda: 60', entrada: '60\n', saida: 'IDOSO\n', borda: true },
      { nome: 'Borda: 0', entrada: '0\n', saida: 'CRIANCA\n', borda: true },
    ],
    dicas: [
      'Use if / else if / else, da menor faixa para a maior.',
      'Os erros moram nos limites: 11 ainda é criança, 12 já é adolescente. Sempre teste os números da fronteira.',
      'if (idade <= 11) ... else if (idade <= 17) ... else if (idade <= 59) ... else ...',
    ],
    solucao: MAIN_VAZIO(
      '    int idade;\n    scanf("%d", &idade);\n    if (idade <= 11) {\n        printf("CRIANCA\\n");\n    } else if (idade <= 17) {\n        printf("ADOLESCENTE\\n");\n    } else if (idade <= 59) {\n        printf("ADULTO\\n");\n    } else {\n        printf("IDOSO\\n");\n    }',
    ),
    porQueFunciona:
      'Numa cadeia de else if, cada teste só roda se os anteriores falharam. Quando o programa chega em "idade <= 17", ele já sabe que a idade é pelo menos 12 — não precisa repetir "idade >= 12 &&".',
  },
  {
    id: 'C05',
    titulo: 'Soma de 1 até N sem estourar',
    licaoRef: 'A2.6',
    nivel: 2,
    conceito: 'acumulador e long long',
    enunciado: 'Leia N (1 ≤ N ≤ 100000) e mostre o resultado de 1 + 2 + 3 + ... + N.',
    entrada: 'Um inteiro N.',
    saida: 'A soma, sozinha na linha.',
    codigoInicial: MAIN_VAZIO('    int n;\n    scanf("%d", &n);\n\n    // acumule a soma de 1 até n\n'),
    testes: [
      { nome: 'Exemplo 1', entrada: '1\n', saida: '1\n' },
      { nome: 'Exemplo 2', entrada: '10\n', saida: '55\n' },
      { nome: 'Borda: logo acima do limite do int', entrada: '65536\n', saida: '2147516416\n', borda: true },
      { nome: 'Borda: N máximo', entrada: '100000\n', saida: '5000050000\n', borda: true },
    ],
    dicas: [
      'Acumulador começa em 0 e, dentro do for, faz soma = soma + i.',
      'Com N = 100000 a soma passa de 5 bilhões — um int só guarda até ~2,1 bilhões. Rode a borda e veja o que acontece.',
      'Declare long long soma = 0; e imprima com %lld. (A fórmula n*(n+1)/2 também serve, se calculada em long long.)',
    ],
    solucao: MAIN_VAZIO(
      '    int n;\n    scanf("%d", &n);\n    long long soma = 0;\n    for (int i = 1; i <= n; i++) {\n        soma += i;\n    }\n    printf("%lld\\n", soma);',
    ),
    porQueFunciona:
      'Estouro de int (overflow) não avisa nada: o número "dá a volta" e vira lixo, às vezes negativo. Em C isso é comportamento indefinido. O long long aguenta até ~9,2 × 10¹⁸ — use-o sempre que a conta puder passar de 2 bilhões.',
  },
  {
    id: 'C06',
    titulo: 'Sentinela: até aparecer o zero',
    licaoRef: 'A2.7',
    nivel: 2,
    conceito: 'while com sentinela e média',
    enunciado:
      'Leia inteiros positivos até aparecer 0 (o zero só avisa o fim e não conta). Mostre quantos números foram lidos e a média com 2 casas. Se o primeiro já for 0, mostre apenas NENHUM NUMERO.',
    entrada: 'Vários inteiros, um por linha, terminando em 0.',
    saida: 'QTD = q\nMEDIA = x.xx   (ou NENHUM NUMERO)',
    codigoInicial: MAIN_VAZIO('    int x;\n\n    // leia até aparecer 0\n'),
    testes: [
      { nome: 'Exemplo 1', entrada: '2\n4\n6\n0\n', saida: 'QTD = 3\nMEDIA = 4.00\n' },
      { nome: 'Exemplo 2', entrada: '5\n0\n', saida: 'QTD = 1\nMEDIA = 5.00\n' },
      { nome: 'Borda: nenhum número', entrada: '0\n', saida: 'NENHUM NUMERO\n', borda: true },
      { nome: 'Borda: média quebrada', entrada: '1\n2\n0\n', saida: 'QTD = 2\nMEDIA = 1.50\n', borda: true },
    ],
    dicas: [
      'Leia o primeiro número ANTES do laço; dentro do while (x != 0), processe e leia o próximo no fim.',
      'Duas armadilhas: dividir por zero quando não veio número nenhum e a média sair cortada (3 / 2 = 1 entre int).',
      'Guarde soma e qtd. No fim: if (qtd == 0) NENHUM NUMERO; senão printf("%.2f", (double)soma / qtd).',
    ],
    solucao: MAIN_VAZIO(
      '    int x, qtd = 0;\n    long long soma = 0;\n    scanf("%d", &x);\n    while (x != 0) {\n        soma += x;\n        qtd++;\n        scanf("%d", &x);\n    }\n    if (qtd == 0) {\n        printf("NENHUM NUMERO\\n");\n    } else {\n        printf("QTD = %d\\n", qtd);\n        printf("MEDIA = %.2f\\n", (double)soma / qtd);\n    }',
    ),
    porQueFunciona:
      'É o padrão "lê, testa, processa, lê de novo". A sentinela (o 0) é lida mas nunca entra na conta. E o if (qtd == 0) protege a divisão — juiz adora testar a entrada vazia.',
  },
  {
    id: 'C07',
    titulo: 'Maior valor e sua posição',
    licaoRef: 'A2.8',
    nivel: 2,
    conceito: 'vetor, maior e índice',
    enunciado:
      'Leia N (1 ≤ N ≤ 1000) e depois N inteiros. Mostre o maior valor e a posição (contando a partir de 1) da PRIMEIRA vez em que ele aparece.',
    entrada: 'N na 1ª linha; os N inteiros na 2ª.',
    saida: 'MAIOR = m\nPOSICAO = p',
    codigoInicial: MAIN_VAZIO(
      '    int n;\n    scanf("%d", &n);\n    int v[1000];\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &v[i]);\n    }\n\n    // encontre o maior e a posição dele\n',
    ),
    testes: [
      { nome: 'Exemplo 1', entrada: '5\n4 7 9 1 9\n', saida: 'MAIOR = 9\nPOSICAO = 3\n' },
      { nome: 'Exemplo 2', entrada: '1\n42\n', saida: 'MAIOR = 42\nPOSICAO = 1\n' },
      { nome: 'Borda: todos negativos', entrada: '4\n-5 -2 -8 -2\n', saida: 'MAIOR = -2\nPOSICAO = 2\n', borda: true },
      { nome: 'Borda: todos iguais', entrada: '3\n0 0 0\n', saida: 'MAIOR = 0\nPOSICAO = 1\n', borda: true },
    ],
    dicas: [
      'Guarde o maior e o índice dele; percorra o vetor comparando.',
      'Armadilha clássica: começar com maior = 0 falha quando todos são negativos. Comece com o PRIMEIRO elemento.',
      'maior = v[0]; pos = 0; depois, para i de 1 até n-1: if (v[i] > maior) { maior = v[i]; pos = i; }. Use > (não >=) para ficar com a primeira ocorrência e imprima pos + 1.',
    ],
    solucao: MAIN_VAZIO(
      '    int n;\n    scanf("%d", &n);\n    int v[1000];\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &v[i]);\n    }\n    int maior = v[0], pos = 0;\n    for (int i = 1; i < n; i++) {\n        if (v[i] > maior) {\n            maior = v[i];\n            pos = i;\n        }\n    }\n    printf("MAIOR = %d\\n", maior);\n    printf("POSICAO = %d\\n", pos + 1);',
    ),
    porQueFunciona:
      'Começar pelo primeiro elemento garante que o "campeão inicial" é um valor que existe de verdade. E o > estrito só troca quando aparece alguém MAIOR, então empates mantêm a primeira posição.',
  },
  {
    id: 'C08',
    titulo: 'Vetor de trás para frente',
    licaoRef: 'A2.8',
    nivel: 2,
    conceito: 'percurso reverso e formatação',
    enunciado:
      'Leia N (1 ≤ N ≤ 1000) e N inteiros. Imprima-os em ordem inversa numa única linha, separados por UM espaço — sem espaço depois do último.',
    entrada: 'N na 1ª linha; os N inteiros na 2ª.',
    saida: 'Os números invertidos, separados por espaço.',
    codigoInicial: MAIN_VAZIO(
      '    int n;\n    scanf("%d", &n);\n    int v[1000];\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &v[i]);\n    }\n\n    // imprima de trás para frente\n',
    ),
    testes: [
      { nome: 'Exemplo 1', entrada: '5\n1 2 3 4 5\n', saida: '5 4 3 2 1\n' },
      { nome: 'Exemplo 2', entrada: '1\n7\n', saida: '7\n' },
      { nome: 'Borda: negativos e zero', entrada: '3\n-1 0 10\n', saida: '10 0 -1\n', borda: true },
    ],
    dicas: [
      'Primeiro guarde tudo no vetor; depois percorra com i indo de n-1 até 0 (i--).',
      'O juiz reprova espaço sobrando no fim da linha ("Erro de apresentação").',
      'Imprima o espaço ANTES de cada número, menos do primeiro: if (i != n - 1) printf(" "); printf("%d", v[i]); e no fim um printf("\\n").',
    ],
    solucao: MAIN_VAZIO(
      '    int n;\n    scanf("%d", &n);\n    int v[1000];\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &v[i]);\n    }\n    for (int i = n - 1; i >= 0; i--) {\n        if (i != n - 1) {\n            printf(" ");\n        }\n        printf("%d", v[i]);\n    }\n    printf("\\n");',
    ),
    porQueFunciona:
      'O truque do "separador antes" evita o espaço final: quem ganha o espaço é todo número exceto o primeiro impresso. O mesmo padrão serve para vírgulas ("1, 2, 3").',
  },
  {
    id: 'C09',
    titulo: 'Função ehPrimo (rápida)',
    licaoRef: 'A2.9',
    nivel: 2,
    conceito: 'função com return e otimização √n',
    enunciado:
      'Escreva a função int ehPrimo(int n), que devolve 1 se n é primo e 0 se não é. No main, leia T e depois T números (0 ≤ x ≤ 10⁹), imprimindo SIM ou NAO para cada um.',
    entrada: 'T na 1ª linha; um número por linha em seguida.',
    saida: 'SIM ou NAO, um por linha.',
    codigoInicial: `#include <stdio.h>

int ehPrimo(int n);

int main(void) {
    int t;
    scanf("%d", &t);
    while (t--) {
        int x;
        scanf("%d", &x);
        printf("%s\\n", ehPrimo(x) ? "SIM" : "NAO");
    }
    return 0;
}

int ehPrimo(int n) {
    // devolva 1 se n for primo, 0 se não for
    return 0;
}
`,
    testes: [
      { nome: 'Exemplo', entrada: '5\n1\n2\n9\n17\n25\n', saida: 'NAO\nSIM\nNAO\nSIM\nNAO\n' },
      { nome: 'Borda: 0, 1 e 2', entrada: '3\n0\n1\n2\n', saida: 'NAO\nNAO\nSIM\n', borda: true },
      {
        nome: 'Borda: primos gigantes (tempo!)',
        entrada: '3\n999999937\n999999929\n1000000000\n',
        saida: 'SIM\nSIM\nNAO\n',
        borda: true,
      },
    ],
    dicas: [
      'Primo é maior que 1 e só divide por 1 e por ele mesmo. 0 e 1 NÃO são primos.',
      'Testar todos os divisores até n é lento demais para n perto de 10⁹ (estoura o tempo). Se n tem um divisor, ele tem um par menor ou igual a √n.',
      'if (n < 2) return 0; for (int i = 2; i * i <= n; i++) if (n % i == 0) return 0; return 1;',
    ],
    solucao: `#include <stdio.h>

int ehPrimo(int n);

int main(void) {
    int t;
    scanf("%d", &t);
    while (t--) {
        int x;
        scanf("%d", &x);
        printf("%s\\n", ehPrimo(x) ? "SIM" : "NAO");
    }
    return 0;
}

int ehPrimo(int n) {
    if (n < 2) {
        return 0;
    }
    for (int i = 2; i * i <= n; i++) {
        if (n % i == 0) {
            return 0;
        }
    }
    return 1;
}
`,
    porQueFunciona:
      'Divisores vêm em pares (a × b = n): se um passa de √n, o outro fica abaixo. Então basta procurar até √n — de 1 bilhão de testes caímos para uns 31 mil. Escrever i * i <= n evita chamar sqrt() e erros de arredondamento.',
  },
  {
    id: 'C10',
    titulo: 'Contar vogais numa frase',
    licaoRef: 'A2.10',
    nivel: 2,
    conceito: 'fgets, \\0 e tolower',
    enunciado:
      'Leia uma frase (até 200 caracteres, pode ter espaços, sem acentos) e mostre quantas vogais ela tem — a, e, i, o, u, maiúsculas ou minúsculas.',
    entrada: 'Uma linha de texto.',
    saida: 'VOGAIS = v',
    codigoInicial: MAIN_VAZIO('    char frase[256];\n\n    // leia a linha inteira e conte as vogais\n'),
    testes: [
      { nome: 'Exemplo 1', entrada: 'Ola Mundo\n', saida: 'VOGAIS = 4\n' },
      { nome: 'Exemplo 2', entrada: 'Programar em C e facil\n', saida: 'VOGAIS = 7\n' },
      { nome: 'Borda: maiúsculas', entrada: 'AEIOU aeiou\n', saida: 'VOGAIS = 10\n', borda: true },
      { nome: 'Borda: sem vogais', entrada: 'xyz\n', saida: 'VOGAIS = 0\n', borda: true },
    ],
    dicas: [
      'scanf("%s") para no primeiro espaço. Para ler a linha inteira: fgets(frase, sizeof frase, stdin).',
      'Percorra até o \\0: for (int i = 0; frase[i] != \'\\0\'; i++). Não esqueça das maiúsculas.',
      'Use tolower (de <ctype.h>) e compare com \'a\', \'e\', \'i\', \'o\', \'u\'. O \\n que o fgets guarda não é vogal, então aqui ele não atrapalha.',
    ],
    solucao: `#include <ctype.h>
#include <stdio.h>

int main(void) {
    char frase[256];
    if (fgets(frase, sizeof frase, stdin) == NULL) {
        return 0;
    }
    int vogais = 0;
    for (int i = 0; frase[i] != '\\0'; i++) {
        char c = (char)tolower((unsigned char)frase[i]);
        if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') {
            vogais++;
        }
    }
    printf("VOGAIS = %d\\n", vogais);
    return 0;
}
`,
    porQueFunciona:
      'Toda string em C termina no caractere \\0 — é ele que diz "acabou". O fgets lê a linha com espaços e guarda o \\n também. O cast para unsigned char no tolower evita problema com caracteres fora do ASCII.',
  },
  {
    id: 'C11',
    titulo: 'As duas diagonais',
    licaoRef: 'A2.11',
    nivel: 3,
    conceito: 'matriz e índices m[i][n-1-i]',
    enunciado:
      'Leia N (1 ≤ N ≤ 100) e uma matriz N × N de inteiros. Mostre a soma da diagonal principal e a soma da diagonal secundária.',
    entrada: 'N na 1ª linha; depois N linhas com N inteiros cada.',
    saida: 'PRINCIPAL = p\nSECUNDARIA = s',
    codigoInicial: MAIN_VAZIO(
      '    int n;\n    scanf("%d", &n);\n    int m[100][100];\n    for (int i = 0; i < n; i++) {\n        for (int j = 0; j < n; j++) {\n            scanf("%d", &m[i][j]);\n        }\n    }\n\n    // some as duas diagonais\n',
    ),
    testes: [
      { nome: 'Exemplo', entrada: '3\n1 2 3\n4 5 6\n7 8 10\n', saida: 'PRINCIPAL = 16\nSECUNDARIA = 15\n' },
      { nome: 'Borda: 1 × 1', entrada: '1\n7\n', saida: 'PRINCIPAL = 7\nSECUNDARIA = 7\n', borda: true },
      {
        nome: 'Borda: 4 × 4',
        entrada: '4\n2 0 0 1\n0 3 1 0\n0 9 4 0\n5 0 0 6\n',
        saida: 'PRINCIPAL = 15\nSECUNDARIA = 16\n',
        borda: true,
      },
    ],
    dicas: [
      'Diagonal principal: linha igual à coluna, ou seja, m[i][i].',
      'Diagonal secundária: coluna = n - 1 - linha. Confira no papel numa 3 × 3: (0,2), (1,1), (2,0).',
      'Um único for resolve: principal += m[i][i]; secundaria += m[i][n - 1 - i];',
    ],
    solucao: MAIN_VAZIO(
      '    int n;\n    scanf("%d", &n);\n    int m[100][100];\n    for (int i = 0; i < n; i++) {\n        for (int j = 0; j < n; j++) {\n            scanf("%d", &m[i][j]);\n        }\n    }\n    int principal = 0, secundaria = 0;\n    for (int i = 0; i < n; i++) {\n        principal += m[i][i];\n        secundaria += m[i][n - 1 - i];\n    }\n    printf("PRINCIPAL = %d\\n", principal);\n    printf("SECUNDARIA = %d\\n", secundaria);',
    ),
    porQueFunciona:
      'Não precisa de for duplo para as diagonais: cada linha i tem exatamente um elemento de cada diagonal. Achar a fórmula do índice (n - 1 - i) com um desenho pequeno é a habilidade que a prova cobra.',
  },
  {
    id: 'C12',
    titulo: 'Quantas vezes cada nota?',
    licaoRef: 'A2.8',
    nivel: 3,
    conceito: 'vetor de frequência (contagem)',
    enunciado:
      'Leia N (1 ≤ N ≤ 100000) e N notas inteiras de 0 a 10. Para cada nota que apareceu pelo menos uma vez, em ordem crescente, imprima "NOTA x: y" (y = quantas vezes ela apareceu).',
    entrada: 'N na 1ª linha; as N notas na 2ª.',
    saida: 'Uma linha por nota que apareceu.',
    codigoInicial: MAIN_VAZIO('    int n;\n    scanf("%d", &n);\n\n    // conte cada nota sem comparar todas com todas\n'),
    testes: [
      { nome: 'Exemplo 1', entrada: '6\n7 10 7 0 5 7\n', saida: 'NOTA 0: 1\nNOTA 5: 1\nNOTA 7: 3\nNOTA 10: 1\n' },
      { nome: 'Exemplo 2', entrada: '1\n10\n', saida: 'NOTA 10: 1\n' },
      { nome: 'Borda: todas iguais', entrada: '5\n3 3 3 3 3\n', saida: 'NOTA 3: 5\n', borda: true },
    ],
    dicas: [
      'Em vez de comparar cada nota com todas as outras, use um vetor contador: freq[nota]++.',
      'O vetor precisa de 11 posições (0 a 10) e precisa começar zerado: int freq[11] = {0};',
      'Depois percorra nota de 0 a 10 e imprima só quando freq[nota] > 0.',
    ],
    solucao: MAIN_VAZIO(
      '    int n;\n    scanf("%d", &n);\n    int freq[11] = {0};\n    for (int i = 0; i < n; i++) {\n        int nota;\n        scanf("%d", &nota);\n        freq[nota]++;\n    }\n    for (int nota = 0; nota <= 10; nota++) {\n        if (freq[nota] > 0) {\n            printf("NOTA %d: %d\\n", nota, freq[nota]);\n        }\n    }',
    ),
    porQueFunciona:
      'O valor vira o índice do vetor. Contar fica O(N) — uma passada só — em vez de O(N²) comparando todo mundo com todo mundo. É a técnica "vetor de frequência", base do Counting Sort.',
  },
];

/** Todos os exercícios, na ordem de estudo: primeiro a base (C01–C12), depois o Arsenal. */
export const LAB_C_EXERCISES: LabCExercise[] = [...BASE_C_EXERCISES, ...ARSENAL_C_EXERCISES];

export interface ResolvedLabTest {
  nome: string;
  entrada: string;
  saida: string;
  borda: boolean;
}

/** Teste pronto para rodar: os de carga são gerados aqui (sempre iguais). */
export function resolveLabTest(t: LabTestCase): ResolvedLabTest {
  const dados = t.gerar ? t.gerar() : { entrada: t.entrada, saida: t.saida };
  return { nome: t.nome, entrada: dados.entrada, saida: dados.saida, borda: Boolean(t.borda) };
}

export function getLabCExercise(id: string): LabCExercise | undefined {
  return LAB_C_EXERCISES.find((e) => e.id === id);
}

export function getLabExercisesForLesson(lessonId: string): LabCExercise[] {
  return LAB_C_EXERCISES.filter((e) => e.licaoRef === lessonId);
}
