/**
 * Tradutor de mensagens do gcc para português simples (0 tokens, 100% local).
 * Cobre os erros e avisos que mais aparecem no 1º período; o texto original sempre
 * continua visível, para o aluno aprender a ler o compilador sozinho.
 */

export type GccDiagType = 'erro' | 'aviso' | 'nota' | 'link';

export interface GccDiagnostic {
  linha: number | null;
  coluna: number | null;
  tipo: GccDiagType;
  original: string;
  explicacao: string | null;
}

// Aspas que o gcc usa (retas no Windows; curvas em terminais UTF-8).
const Q = `['‘\`"]`;
const QE = `['’"]`;
const NAME = `(\\w+)`;

const HEADER_OF: Record<string, string> = {
  printf: 'stdio.h', scanf: 'stdio.h', puts: 'stdio.h', getchar: 'stdio.h', putchar: 'stdio.h',
  fgets: 'stdio.h', gets: 'stdio.h', fprintf: 'stdio.h',
  sqrt: 'math.h', pow: 'math.h', fabs: 'math.h', floor: 'math.h', ceil: 'math.h', round: 'math.h', fmod: 'math.h',
  strlen: 'string.h', strcmp: 'string.h', strcpy: 'string.h', strcat: 'string.h', strncpy: 'string.h', memset: 'string.h',
  malloc: 'stdlib.h', free: 'stdlib.h', abs: 'stdlib.h', qsort: 'stdlib.h', exit: 'stdlib.h', rand: 'stdlib.h', srand: 'stdlib.h', atoi: 'stdlib.h',
  isdigit: 'ctype.h', isalpha: 'ctype.h', toupper: 'ctype.h', tolower: 'ctype.h', isspace: 'ctype.h', isupper: 'ctype.h', islower: 'ctype.h',
  bool: 'stdbool.h', true: 'stdbool.h', false: 'stdbool.h',
};

function headerHint(fn: string): string {
  const h = HEADER_OF[fn];
  return h
    ? `A função ${fn} precisa de #include <${h}> no topo do arquivo.`
    : `A função "${fn}" foi usada sem ser declarada: nome digitado errado (C diferencia maiúsculas) ou função escrita depois do main sem protótipo antes dele.`;
}

const RULES: { re: RegExp; explain: (m: RegExpExecArray) => string | null }[] = [
  {
    re: new RegExp(`expected ${Q};${QE} before|expected ${Q},${QE} or ${Q};${QE} before`),
    explain: () =>
      'Faltou ponto e vírgula (;). Ele falta no fim da instrução ANTERIOR ao ponto apontado — às vezes na linha de cima.',
  },
  {
    re: new RegExp(`${Q}${NAME}${QE} undeclared`),
    explain: (m) =>
      `"${m[1]}" não foi declarado. Confira: escreveu o nome igual em todo lugar (C diferencia maiúsculas)? Declarou antes de usar (ex.: int ${m[1]};)? Ou ele foi criado dentro de outro bloco { }?`,
  },
  {
    re: new RegExp(`implicit declaration of function ${Q}${NAME}${QE}|incompatible implicit declaration of built-in function ${Q}${NAME}${QE}`),
    explain: (m) => headerHint(m[1] ?? m[2]),
  },
  {
    re: new RegExp(`format ${Q}%([^'’"]+)${QE} expects argument of type ${Q}([^'’"]+?) \\*${QE}, but argument (\\d+) has type ${Q}([^'’"]+)${QE}`),
    explain: (m) =>
      m[2].trim() === m[4].trim()
        ? `Faltou o & no scanf: o argumento ${m[3]} precisa ser o endereço da variável (ex.: &x). Exceção: vetor de char (string) não leva &.`
        : `O %${m[1]} espera o endereço de um ${m[2]}, mas recebeu ${m[4]}. No scanf: %d → int, %lld → long long, %lf → double, %c → char, %s → string.`,
  },
  {
    re: new RegExp(`format ${Q}%([^'’"]+)${QE} expects argument of type ${Q}([^'’"]+)${QE}, but argument (\\d+) has type ${Q}([^'’"]+)${QE}`),
    explain: (m) =>
      /\*\s*$/.test(m[4]) && !/\*/.test(m[2])
        ? `Você passou um endereço para o printf (argumento ${m[3]}). No printf não se usa & — passe a variável direto.`
        : `O %${m[1]} espera ${m[2]}, mas recebeu ${m[4]}. Combine: %d → int, %lld → long long, %f/%lf → double, %c → char, %s → string.`,
  },
  {
    re: new RegExp(`format ${Q}%[^'’"]+${QE} expects a matching`),
    explain: () => 'Há mais % na string de formato do que variáveis depois da vírgula.',
  },
  {
    re: /too many arguments for format/,
    explain: () => 'Você passou mais variáveis do que % na string de formato.',
  },
  {
    re: /unknown conversion type character/,
    explain: () => 'Especificador % inválido. Para imprimir o próprio símbolo %, escreva %%.',
  },
  {
    re: /suggest parentheses around assignment used as truth value/,
    explain: () => 'Você usou = (atribuição) dentro de uma condição. Para comparar use == (ex.: if (x == 0)).',
  },
  {
    re: /suggest parentheses around comparison in operand of ['‘’]?([&|^])['‘’]?/,
    explain: (m) =>
      `Precedência traiçoeira: == e != são feitos ANTES de ${m[1]}. Assim, x ${m[1]} y == 0 vira x ${m[1]} (y == 0). Ponha parênteses: (x ${m[1]} y) == 0.`,
  },
  {
    re: /infinite recursion detected/,
    explain: () =>
      'Recursão infinita: a função chama a si mesma sem chegar a um caso base. Ao rodar, ou a pilha enche e o programa morre (stack overflow), ou ele trava até o tempo limite. Garanta um if que retorna sem chamar de novo e que o problema diminua a cada chamada.',
  },
  {
    re: new RegExp(`unused variable ${Q}${NAME}${QE}`),
    explain: (m) => `A variável "${m[1]}" foi declarada e nunca usada. Compila, mas pode indicar algo esquecido.`,
  },
  {
    re: new RegExp(`${Q}${NAME}${QE} (?:is|may be) used uninitialized`),
    explain: (m) =>
      `"${m[1]}" é usada antes de receber valor e contém lixo de memória. Inicialize ao declarar (ex.: int ${m[1]} = 0;).`,
  },
  {
    re: /control reaches end of non-void function/,
    explain: () => 'A função deveria devolver um valor, mas existe um caminho que chega ao fim sem return.',
  },
  {
    re: /expected declaration or statement at end of input/,
    explain: () => 'Faltou fechar uma chave }. Conte as { e as }: cada uma que abre precisa fechar.',
  },
  {
    re: new RegExp(`expected ${Q}\\)${QE}`),
    explain: () => 'Faltou fechar um parêntese ). Confira se cada ( tem o seu par.',
  },
  {
    re: new RegExp(`expected ${Q}\\}${QE}`),
    explain: () => 'Esperava uma chave } aqui: algum bloco ficou aberto.',
  },
  {
    re: /stray .* in program/,
    explain: () =>
      'Há um caractere estranho ou invisível no código (comum ao copiar de PDF, site ou Word: aspas “curvas”, espaço especial). Apague e redigite a linha.',
  },
  {
    re: new RegExp(`undefined reference to ${Q}(?:WinMain|main)${QE}`),
    explain: () =>
      'O programa não tem função main (ou o nome está errado, como mian ou Main). Todo programa C precisa de int main(void).',
  },
  {
    re: new RegExp(`undefined reference to ${Q}${NAME}${QE}`),
    explain: (m) =>
      `Erro de linkagem: "${m[1]}" foi chamada, mas não existe em lugar nenhum. Nome digitado errado ou função ainda não escrita.`,
  },
  {
    re: /missing terminating (["']) character/,
    explain: () => 'Faltou fechar aspas. Texto usa aspas duplas ("oi"); um único caractere usa aspas simples (\'a\').',
  },
  {
    re: new RegExp(`too few arguments to function ${Q}${NAME}${QE}`),
    explain: (m) => `"${m[1]}" foi chamada com menos argumentos do que pede.`,
  },
  {
    re: new RegExp(`too many arguments to function ${Q}${NAME}${QE}`),
    explain: (m) => `"${m[1]}" foi chamada com mais argumentos do que aceita.`,
  },
  {
    re: new RegExp(`conflicting types for ${Q}${NAME}${QE}`),
    explain: (m) =>
      `O protótipo de "${m[1]}" não bate com a definição (tipo de retorno ou parâmetros diferentes), ou ela foi usada antes de ser declarada.`,
  },
  {
    re: new RegExp(`(?:redefinition|redeclaration) of ${Q}${NAME}${QE}`),
    explain: (m) => `"${m[1]}" foi declarado duas vezes no mesmo bloco.`,
  },
  {
    re: /lvalue required as left operand of assignment/,
    explain: () =>
      'O lado esquerdo do = precisa ser uma variável. Talvez você quisesse comparar (==) ou escreveu algo como a + b = c.',
  },
  {
    re: /invalid operands to binary %/,
    explain: () => 'O operador % só funciona com inteiros. Para double, use fmod() da math.h ou converta para int.',
  },
  {
    re: new RegExp(`this ${Q}(?:if|else|for|while)${QE} clause does not guard`),
    explain: () =>
      'A indentação engana: sem chaves, só a PRIMEIRA instrução depois do if/for/while faz parte dele. Use { }.',
  },
  {
    re: /statement with no effect/,
    explain: () => 'Esta instrução não faz nada (ex.: x == 5; no lugar de x = 5;).',
  },
  {
    re: /this statement may fall through/,
    explain: () => 'Faltou break neste case do switch: a execução vai continuar no case seguinte.',
  },
  {
    re: /comparison between pointer and integer/,
    explain: () =>
      'Comparou um texto (endereço) com número ou caractere. Para caractere use aspas simples (\'a\'); para comparar strings use strcmp.',
  },
  {
    re: /assignment to expression with array type/,
    explain: () => 'Não se atribui string com =. Use strcpy(destino, "texto") ou leia com scanf/fgets.',
  },
  {
    re: /makes (?:pointer from integer|integer from pointer) without a cast/,
    explain: () => 'Misturou número com endereço: quase sempre é & faltando/sobrando ou aspas trocadas (\'a\' vs. "a").',
  },
  {
    re: /comparison of integer expressions of different signedness/,
    explain: () =>
      'Comparou int com unsigned (ex.: i < strlen(s)). Costuma funcionar, mas um negativo viraria um número gigante. Guarde o tamanho num int antes.',
  },
  {
    re: /array subscript .* (?:above|below|outside) array bounds/,
    explain: () => 'O compilador viu um acesso fora dos limites do vetor. Os índices vão de 0 a N-1.',
  },
  {
    re: /division by zero/,
    explain: () => 'Divisão por zero detectada pelo compilador.',
  },
  {
    re: /integer overflow in expression/,
    explain: () =>
      'A conta passa do limite do int (±2,1 bilhões). Use long long e converta ANTES de multiplicar: (long long)a * b.',
  },
  {
    re: /excess elements in (?:array|scalar) initializer/,
    explain: () => 'Há mais valores entre { } do que o tamanho declarado do vetor.',
  },
  {
    re: /variable-sized object may not be initialized/,
    explain: () => 'Vetor de tamanho variável (int v[n]) não aceita = { }. Zere com um laço ou use tamanho constante.',
  },
  {
    re: new RegExp(`${Q}else${QE} without a previous ${Q}if${QE}`),
    explain: () => 'else sem if: provavelmente há um ; logo depois do if (...) ou faltam chaves { }.',
  },
  {
    re: /expected expression before/,
    explain: () => 'Expressão incompleta: falta um valor ou variável aqui (operador sobrando, parêntese vazio...).',
  },
  {
    re: /expected identifier or .\(. before/,
    explain: () =>
      'Algo fora do lugar: código solto fora de função ou ; sobrando depois do cabeçalho (ex.: int main(void); { ... }).',
  },
  {
    re: new RegExp(`return type of ${Q}main${QE} is not ${Q}int${QE}`),
    explain: () => 'O main deve ser int main(void) e terminar com return 0;.',
  },
  {
    re: new RegExp(`${Q}${NAME}${QE} defined but not used`),
    explain: (m) => `A função "${m[1]}" foi escrita mas nunca chamada.`,
  },
  {
    re: /ld returned \d+ exit status/,
    explain: () => 'A etapa de linkagem falhou — o motivo está na mensagem acima desta.',
  },
];

export function explainGccMessage(message: string): string | null {
  for (const rule of RULES) {
    const m = rule.re.exec(message);
    if (m) return rule.explain(m);
  }
  return null;
}

const DIAG_RE = /^(?:[A-Za-z]:)?[^:]*?([^:\\/]+\.[ch]):(\d+):(?:(\d+):)? (fatal error|error|warning|note): (.*)$/;

export function parseGccOutput(stderr: string): GccDiagnostic[] {
  const out: GccDiagnostic[] = [];
  const seen = new Set<string>();
  for (const rawLine of stderr.replace(/\r\n/g, '\n').split('\n')) {
    const line = rawLine.trimEnd();
    if (!line || /^\s/.test(line) || /In function|At top level|In file included/.test(line)) continue;

    let diag: GccDiagnostic | null = null;
    const m = DIAG_RE.exec(line);
    if (m) {
      const kind = m[4];
      const message = m[5];
      diag = {
        linha: Number(m[2]),
        coluna: m[3] ? Number(m[3]) : null,
        tipo: kind === 'warning' ? 'aviso' : kind === 'note' ? 'nota' : 'erro',
        original: message,
        explicacao: explainGccMessage(message),
      };
      // Notas que apontam para cabeçalhos do sistema só confundem o iniciante.
      if (diag.tipo === 'nota' && !/main\.c$/.test(m[1])) continue;
    } else if (/undefined reference to|ld returned \d+ exit status/.test(line)) {
      const message = line.slice(line.search(/undefined reference to|ld returned/));
      diag = { linha: null, coluna: null, tipo: 'link', original: message, explicacao: explainGccMessage(message) };
    }

    if (diag) {
      const key = `${diag.tipo}|${diag.linha}|${diag.original}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(diag);
      }
    }
  }
  return out;
}
