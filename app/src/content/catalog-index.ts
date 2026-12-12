import trailsJson from './trails.json';
import type { BeecrowdBlock } from '../schemas/beecrowd.schema.ts';
import type {
  LessonCatalogMeta,
  SprintPlan,
  Trail,
  TrailId,
} from '../schemas/lesson.schema.ts';

export interface BeecrowdIndexItem {
  id: number;
  titulo: string;
  prioridade: 'essencial' | 'reforco';
  bloco: BeecrowdBlock;
  microLicaoRef: string;
  urlOficial: string;
  conceitoPrincipal: string;
}

export interface ChallengeIndexItem {
  id: string;
  trilha: TrailId;
  microLicao: string;
}

export const TRAILS: Trail[] = trailsJson.trails as Trail[];
/** As matérias da grade (as que entram nos 4 Sprints e nos totais). */
export const GRADE_TRAILS: Trail[] = TRAILS.filter((t) => !t.extra);
/** Trilhas além da grade (Arsenal): aparecem no mapa, mas não pesam nos totais. */
export const EXTRA_TRAILS: Trail[] = TRAILS.filter((t) => t.extra);
export const GRADE_LESSON_COUNT = GRADE_TRAILS.reduce((acc, t) => acc + t.totalLicoes, 0);
export const SPRINTS: SprintPlan[] = trailsJson.sprints as SprintPlan[];
export const LESSON_CATALOG_META: LessonCatalogMeta[] =
  trailsJson.catalogMeta as LessonCatalogMeta[];

export const BEECROWD_INDEX: readonly BeecrowdIndexItem[] = [
  {
    "id": 1000,
    "titulo": "Hello World!",
    "prioridade": "essencial",
    "bloco": "A",
    "microLicaoRef": "A2.1",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1000",
    "conceitoPrincipal": "Estrutura mínima de um programa C com stdio.h, main e quebra de linha"
  },
  {
    "id": 1001,
    "titulo": "Extremamente Básico",
    "prioridade": "essencial",
    "bloco": "A",
    "microLicaoRef": "A2.1",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1001",
    "conceitoPrincipal": "Leitura de dois inteiros, soma simples e saída formatada com espaços exatos"
  },
  {
    "id": 1002,
    "titulo": "Área do Círculo",
    "prioridade": "essencial",
    "bloco": "A",
    "microLicaoRef": "A2.2",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1002",
    "conceitoPrincipal": "Variáveis reais double de 64 bits, constante pi = 3.14159 e 4 casas decimais"
  },
  {
    "id": 1010,
    "titulo": "Cálculo Simples",
    "prioridade": "essencial",
    "bloco": "A",
    "microLicaoRef": "A2.2",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1010",
    "conceitoPrincipal": "Leitura de campos mistos (int, int, double) na mesma linha e totalização"
  },
  {
    "id": 1005,
    "titulo": "Média 1",
    "prioridade": "reforco",
    "bloco": "A",
    "microLicaoRef": "A2.2",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1005",
    "conceitoPrincipal": "Média ponderada com double (pesos 3.5 e 7.5) e 5 casas decimais"
  },
  {
    "id": 1008,
    "titulo": "Salário",
    "prioridade": "reforco",
    "bloco": "A",
    "microLicaoRef": "A2.2",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1008",
    "conceitoPrincipal": "Multiplicação entre int e double com saída em duas linhas distintas"
  },
  {
    "id": 1014,
    "titulo": "Consumo",
    "prioridade": "reforco",
    "bloco": "A",
    "microLicaoRef": "A2.2",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1014",
    "conceitoPrincipal": "Divisão de inteiro por double com sufixo literal 'km/l'"
  },
  {
    "id": 1015,
    "titulo": "Distância Entre Dois Pontos",
    "prioridade": "reforco",
    "bloco": "A",
    "microLicaoRef": "A2.2",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1015",
    "conceitoPrincipal": "Uso de raiz quadrada (math.h) e diferenças ao quadrado com 4 casas decimais"
  },
  {
    "id": 1018,
    "titulo": "Cédulas",
    "prioridade": "essencial",
    "bloco": "B",
    "microLicaoRef": "A2.3",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1018",
    "conceitoPrincipal": "Decomposição gulosa com divisão inteira (/) e módulo (%)"
  },
  {
    "id": 1019,
    "titulo": "Conversão de Tempo",
    "prioridade": "essencial",
    "bloco": "B",
    "microLicaoRef": "A2.3",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1019",
    "conceitoPrincipal": "Divisão inteira e resto em cascata (3600s e 60s)"
  },
  {
    "id": 1021,
    "titulo": "Notas e Moedas",
    "prioridade": "essencial",
    "bloco": "B",
    "microLicaoRef": "A2.3",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1021",
    "conceitoPrincipal": "Conversão de valor decimal para centavos inteiros para evitar imprecisão de ponto flutuante"
  },
  {
    "id": 1020,
    "titulo": "Idade em Dias",
    "prioridade": "reforco",
    "bloco": "B",
    "microLicaoRef": "A2.3",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1020",
    "conceitoPrincipal": "Decomposição sequencial em anos (365), meses (30) e dias"
  },
  {
    "id": 1035,
    "titulo": "Teste de Seleção 1",
    "prioridade": "essencial",
    "bloco": "C",
    "microLicaoRef": "A2.4",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1035",
    "conceitoPrincipal": "Condicional composta com operador lógico E (&&) e teste de paridade (%)"
  },
  {
    "id": 1036,
    "titulo": "Fórmula de Bhaskara",
    "prioridade": "essencial",
    "bloco": "C",
    "microLicaoRef": "A2.4",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1036",
    "conceitoPrincipal": "Proteção antes de raiz quadrada/divisão por zero e precedência em (2 * A)"
  },
  {
    "id": 1038,
    "titulo": "Lanche",
    "prioridade": "essencial",
    "bloco": "C",
    "microLicaoRef": "A2.5",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1038",
    "conceitoPrincipal": "Múltipla escolha discreta com switch/case + break obrigatório"
  },
  {
    "id": 1041,
    "titulo": "Coordenadas de um Ponto",
    "prioridade": "essencial",
    "bloco": "C",
    "microLicaoRef": "A2.4",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1041",
    "conceitoPrincipal": "Classificação ordenada de casos especiais (Origem e Eixos) antes dos quadrantes"
  },
  {
    "id": 1046,
    "titulo": "Tempo de Jogo",
    "prioridade": "essencial",
    "bloco": "C",
    "microLicaoRef": "A2.4",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1046",
    "conceitoPrincipal": "Diferença horária em ciclo de 24h tratando virada de dia e jogo de 24h inteiras"
  },
  {
    "id": 1037,
    "titulo": "Intervalo",
    "prioridade": "reforco",
    "bloco": "C",
    "microLicaoRef": "A2.5",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1037",
    "conceitoPrincipal": "Faixas contínuas mutuamente exclusivas com else if encadeado"
  },
  {
    "id": 1040,
    "titulo": "Média 3",
    "prioridade": "reforco",
    "bloco": "C",
    "microLicaoRef": "A2.4",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1040",
    "conceitoPrincipal": "Condicionais aninhados com leitura condicional da nota de exame"
  },
  {
    "id": 1042,
    "titulo": "Sort Simples",
    "prioridade": "reforco",
    "bloco": "C",
    "microLicaoRef": "A2.4",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1042",
    "conceitoPrincipal": "Ordenação de 3 inteiros preservando os valores originais para impressão ao final"
  },
  {
    "id": 1044,
    "titulo": "Múltiplos",
    "prioridade": "reforco",
    "bloco": "C",
    "microLicaoRef": "A2.4",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1044",
    "conceitoPrincipal": "Simetria do teste de divisibilidade com operador OU lógico (||) e módulo (%)"
  },
  {
    "id": 1048,
    "titulo": "Aumento de Salário",
    "prioridade": "reforco",
    "bloco": "C",
    "microLicaoRef": "A2.5",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1048",
    "conceitoPrincipal": "Faixas contínuas de reajuste salarial e impressão literal de '%' com '%%'"
  },
  {
    "id": 1050,
    "titulo": "DDD",
    "prioridade": "reforco",
    "bloco": "C",
    "microLicaoRef": "A2.5",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1050",
    "conceitoPrincipal": "Tabela discreta switch/case com break e cláusula default"
  },
  {
    "id": 1064,
    "titulo": "Positivos e Média",
    "prioridade": "essencial",
    "bloco": "D",
    "microLicaoRef": "A2.6",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1064",
    "conceitoPrincipal": "Contador + acumulador juntos dentro de laço for fixo de 6 iterações"
  },
  {
    "id": 1071,
    "titulo": "Soma de Impares Consecutivos I",
    "prioridade": "essencial",
    "bloco": "D",
    "microLicaoRef": "A2.6",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1071",
    "conceitoPrincipal": "Intervalo aberto com limites possivelmente invertidos (X > Y) e teste de ímpar negativo"
  },
  {
    "id": 1080,
    "titulo": "Maior e Posição",
    "prioridade": "essencial",
    "bloco": "D",
    "microLicaoRef": "A2.6",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1080",
    "conceitoPrincipal": "Rastreamento de máximo e sua posição 1-based durante leitura em fluxo"
  },
  {
    "id": 1059,
    "titulo": "Números Pares",
    "prioridade": "reforco",
    "bloco": "D",
    "microLicaoRef": "A2.6",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1059",
    "conceitoPrincipal": "Laço contado simples percorrendo pares de 2 a 100"
  },
  {
    "id": 1060,
    "titulo": "Números Positivos",
    "prioridade": "reforco",
    "bloco": "D",
    "microLicaoRef": "A2.6",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1060",
    "conceitoPrincipal": "Contador simples de valores estritamente positivos em sequência de 6 doubles"
  },
  {
    "id": 1067,
    "titulo": "Números Ímpares",
    "prioridade": "reforco",
    "bloco": "D",
    "microLicaoRef": "A2.6",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1067",
    "conceitoPrincipal": "Iteração inclusiva até X imprimindo ímpares de 1 a X"
  },
  {
    "id": 1073,
    "titulo": "Quadrado de Pares",
    "prioridade": "reforco",
    "bloco": "D",
    "microLicaoRef": "A2.6",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1073",
    "conceitoPrincipal": "Cálculo de i * i em inteiros evitando imprecisão/tipo double de pow"
  },
  {
    "id": 1078,
    "titulo": "Tabuada",
    "prioridade": "reforco",
    "bloco": "D",
    "microLicaoRef": "A2.6",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1078",
    "conceitoPrincipal": "Laço contado de 1 a 10 com formatação estrita da tabuada"
  },
  {
    "id": 1142,
    "titulo": "PUM",
    "prioridade": "reforco",
    "bloco": "D",
    "microLicaoRef": "A2.6",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1142",
    "conceitoPrincipal": "Padrão sequencial em blocos de 4 números por linha (3 números + 'PUM')"
  },
  {
    "id": 1114,
    "titulo": "Senha Fixa",
    "prioridade": "essencial",
    "bloco": "E",
    "microLicaoRef": "A2.7",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1114",
    "conceitoPrincipal": "Loop condicional while controlado por valor sentinela (2002)"
  },
  {
    "id": 1117,
    "titulo": "Validação de Nota",
    "prioridade": "essencial",
    "bloco": "E",
    "microLicaoRef": "A2.7",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1117",
    "conceitoPrincipal": "Validação de faixa com OU lógico (||) até acumular exatamente 2 entradas válidas"
  },
  {
    "id": 1154,
    "titulo": "Idades",
    "prioridade": "essencial",
    "bloco": "E",
    "microLicaoRef": "A2.7",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1154",
    "conceitoPrincipal": "Leitura controlada por sentinela negativa (< 0) e média com conversão explícita (double)"
  },
  {
    "id": 1165,
    "titulo": "Número Primo",
    "prioridade": "essencial",
    "bloco": "E",
    "microLicaoRef": "A2.7",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1165",
    "conceitoPrincipal": "Laços aninhados para N casos de teste resetando a flag booleana a cada caso"
  },
  {
    "id": 1115,
    "titulo": "Quadrante",
    "prioridade": "reforco",
    "bloco": "E",
    "microLicaoRef": "A2.7",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1115",
    "conceitoPrincipal": "Laço contínuo com condição de parada quando X == 0 ou Y == 0"
  },
  {
    "id": 1134,
    "titulo": "Tipo de Combustível",
    "prioridade": "reforco",
    "bloco": "E",
    "microLicaoRef": "A2.7",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1134",
    "conceitoPrincipal": "Menu contínuo com contagem de opções 1..3 ignorando inválidos até ler 4"
  },
  {
    "id": 1153,
    "titulo": "Fatorial Simples",
    "prioridade": "reforco",
    "bloco": "E",
    "microLicaoRef": "A2.7",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1153",
    "conceitoPrincipal": "Acumulador multiplicativo inicializado obrigatoriamente em 1"
  },
  {
    "id": 1180,
    "titulo": "Menor e Posição",
    "prioridade": "essencial",
    "bloco": "F",
    "microLicaoRef": "A2.8",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1180",
    "conceitoPrincipal": "Leitura e busca do menor valor e seu índice base-0 em vetor 1D"
  },
  {
    "id": 1172,
    "titulo": "Substituição em Vetor I",
    "prioridade": "reforco",
    "bloco": "F",
    "microLicaoRef": "A2.8",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1172",
    "conceitoPrincipal": "Varredura linear de vetor fixo de 10 posições substituindo valores <= 0 por 1"
  },
  {
    "id": 1173,
    "titulo": "Preenchimento de Vetor I",
    "prioridade": "reforco",
    "bloco": "F",
    "microLicaoRef": "A2.8",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1173",
    "conceitoPrincipal": "Recorrência em vetor N[i] = N[i - 1] * 2 começando do índice 1"
  },
  {
    "id": 1174,
    "titulo": "Seleção em Vetor I",
    "prioridade": "reforco",
    "bloco": "F",
    "microLicaoRef": "A2.8",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1174",
    "conceitoPrincipal": "Filtragem de vetor double de 100 elementos imprimindo valores <= 10.0 com 1 casa"
  },
  {
    "id": 1175,
    "titulo": "Troca em Vetor I",
    "prioridade": "reforco",
    "bloco": "F",
    "microLicaoRef": "A2.8",
    "urlOficial": "https://judge.beecrowd.com/pt/problems/view/1175",
    "conceitoPrincipal": "Inversão in-place de vetor de 20 elementos parando na metade (i < 10)"
  }
];

export const CHALLENGE_INDEX: readonly ChallengeIndexItem[] = [
  {
    "id": "D0.1-predict-pertinencia",
    "trilha": "base-matematica",
    "microLicao": "M0.1"
  },
  {
    "id": "D0.1-classifica-conjuntos",
    "trilha": "base-matematica",
    "microLicao": "M0.1"
  },
  {
    "id": "D0.1-p5-faded-operacoes",
    "trilha": "base-matematica",
    "microLicao": "M0.1"
  },
  {
    "id": "D0.2-predict-digito",
    "trilha": "base-matematica",
    "microLicao": "M0.2"
  },
  {
    "id": "D0.2-faded-relogio",
    "trilha": "base-matematica",
    "microLicao": "M0.2"
  },
  {
    "id": "D0.2-p5-classify-resto-div",
    "trilha": "base-matematica",
    "microLicao": "M0.2"
  },
  {
    "id": "D0.3-predict-byte",
    "trilha": "base-matematica",
    "microLicao": "M0.3"
  },
  {
    "id": "D0.3-faded-hex",
    "trilha": "base-matematica",
    "microLicao": "M0.3"
  },
  {
    "id": "D0.3-p5-classify-potencias",
    "trilha": "base-matematica",
    "microLicao": "M0.3"
  },
  {
    "id": "D0.4-predict-xor",
    "trilha": "base-matematica",
    "microLicao": "M0.4"
  },
  {
    "id": "D0.4-classifica-portas",
    "trilha": "base-matematica",
    "microLicao": "M0.4"
  },
  {
    "id": "D0.4-p5-faded-alarme",
    "trilha": "base-matematica",
    "microLicao": "M0.4"
  },
  {
    "id": "D1.3-predict-precedencia",
    "trilha": "logica-aplicada",
    "microLicao": "L1.3"
  },
  {
    "id": "D1.3-classifica-conectivos",
    "trilha": "logica-aplicada",
    "microLicao": "L1.3"
  },
  {
    "id": "D1.3-p5-tabela-precedencia",
    "trilha": "logica-aplicada",
    "microLicao": "L1.3"
  },
  {
    "id": "D1.1-predict-proposicao",
    "trilha": "logica-aplicada",
    "microLicao": "L1.1"
  },
  {
    "id": "D1.1-radar-proposicoes",
    "trilha": "logica-aplicada",
    "microLicao": "L1.1"
  },
  {
    "id": "D1.1-p5-explain-sentenca-aberta",
    "trilha": "logica-aplicada",
    "microLicao": "L1.1"
  },
  {
    "id": "D1.2-predict-condicional",
    "trilha": "logica-aplicada",
    "microLicao": "L1.2"
  },
  {
    "id": "D1.2-faded-traducao",
    "trilha": "logica-aplicada",
    "microLicao": "L1.2"
  },
  {
    "id": "D1.2-p5-classifica-conectivos",
    "trilha": "logica-aplicada",
    "microLicao": "L1.2"
  },
  {
    "id": "D1.4-predict-tautologia",
    "trilha": "logica-aplicada",
    "microLicao": "L1.4"
  },
  {
    "id": "D1.4-classifica-formulas",
    "trilha": "logica-aplicada",
    "microLicao": "L1.4"
  },
  {
    "id": "D1.4-p5-explain-contradicao-c",
    "trilha": "logica-aplicada",
    "microLicao": "L1.4"
  },
  {
    "id": "D1.5-predict-negacao-cond",
    "trilha": "logica-aplicada",
    "microLicao": "L1.5"
  },
  {
    "id": "D1.5-faded-demorgan",
    "trilha": "logica-aplicada",
    "microLicao": "L1.5"
  },
  {
    "id": "D1.5-p5-classify-equivalencias",
    "trilha": "logica-aplicada",
    "microLicao": "L1.5"
  },
  {
    "id": "D1.6-predict-negacao-todo",
    "trilha": "logica-aplicada",
    "microLicao": "L1.6"
  },
  {
    "id": "D1.6-classify-quantificadores",
    "trilha": "logica-aplicada",
    "microLicao": "L1.6"
  },
  {
    "id": "D1.6-p5-faded-contraexemplo",
    "trilha": "logica-aplicada",
    "microLicao": "L1.6"
  },
  {
    "id": "D1.7-predict-falacia",
    "trilha": "logica-aplicada",
    "microLicao": "L1.7"
  },
  {
    "id": "D1.7-classify-argumentos",
    "trilha": "logica-aplicada",
    "microLicao": "L1.7"
  },
  {
    "id": "D1.7-p5-explain-falacia",
    "trilha": "logica-aplicada",
    "microLicao": "L1.7"
  },
  {
    "id": "D2.1-divisao-inteira",
    "trilha": "algoritmos-1",
    "microLicao": "A2.3"
  },
  {
    "id": "D2.4-parsons-tempo",
    "trilha": "algoritmos-1",
    "microLicao": "A2.3"
  },
  {
    "id": "D2.3-p5-bug-centavos",
    "trilha": "algoritmos-1",
    "microLicao": "A2.3"
  },
  {
    "id": "D2.1-predict-hello-newline",
    "trilha": "algoritmos-1",
    "microLicao": "A2.1"
  },
  {
    "id": "D2.1-parsons-soma",
    "trilha": "algoritmos-1",
    "microLicao": "A2.1"
  },
  {
    "id": "D2.1-p5-bug-ponto-virgula",
    "trilha": "algoritmos-1",
    "microLicao": "A2.1"
  },
  {
    "id": "D2.2-predict-float-precisao",
    "trilha": "algoritmos-1",
    "microLicao": "A2.2"
  },
  {
    "id": "D2.2-faded-scanf-double",
    "trilha": "algoritmos-1",
    "microLicao": "A2.2"
  },
  {
    "id": "D2.2-p5-bug-falta-ecomercial",
    "trilha": "algoritmos-1",
    "microLicao": "A2.2"
  },
  {
    "id": "D2.4-predict-atribuicao-if",
    "trilha": "algoritmos-1",
    "microLicao": "A2.4"
  },
  {
    "id": "D2.4-parsons-bhaskara",
    "trilha": "algoritmos-1",
    "microLicao": "A2.4"
  },
  {
    "id": "D2.4-p5-bug-parenteses-bhaskara",
    "trilha": "algoritmos-1",
    "microLicao": "A2.4"
  },
  {
    "id": "D2.5-predict-fallthrough",
    "trilha": "algoritmos-1",
    "microLicao": "A2.5"
  },
  {
    "id": "D2.5-faded-switch",
    "trilha": "algoritmos-1",
    "microLicao": "A2.5"
  },
  {
    "id": "D2.5-p5-bug-fallthrough",
    "trilha": "algoritmos-1",
    "microLicao": "A2.5"
  },
  {
    "id": "D2.6-predict-impar-negativo",
    "trilha": "algoritmos-1",
    "microLicao": "A2.6"
  },
  {
    "id": "D2.6-parsons-positivos-media",
    "trilha": "algoritmos-1",
    "microLicao": "A2.6"
  },
  {
    "id": "D2.6-p5-bug-lixo-acumulador",
    "trilha": "algoritmos-1",
    "microLicao": "A2.6"
  },
  {
    "id": "D2.7-predict-sentinela",
    "trilha": "algoritmos-1",
    "microLicao": "A2.7"
  },
  {
    "id": "D2.7-parsons-validacao-nota",
    "trilha": "algoritmos-1",
    "microLicao": "A2.7"
  },
  {
    "id": "D2.7-p5-bug-primo-reset",
    "trilha": "algoritmos-1",
    "microLicao": "A2.7"
  },
  {
    "id": "D2.8-predict-indice-zero",
    "trilha": "algoritmos-1",
    "microLicao": "A2.8"
  },
  {
    "id": "D2.8-faded-inversao-vetor",
    "trilha": "algoritmos-1",
    "microLicao": "A2.8"
  },
  {
    "id": "D2.8-p5-bug-limite-vetor",
    "trilha": "algoritmos-1",
    "microLicao": "A2.8"
  },
  {
    "id": "D3.1-predict-http-404",
    "trilha": "web-1",
    "microLicao": "W3.1"
  },
  {
    "id": "D3.1-classify-http",
    "trilha": "web-1",
    "microLicao": "W3.1"
  },
  {
    "id": "D3.1-p5-explain-cliente-servidor",
    "trilha": "web-1",
    "microLicao": "W3.1"
  },
  {
    "id": "D3.2-predict-semantica",
    "trilha": "web-1",
    "microLicao": "W3.2"
  },
  {
    "id": "D3.2-faded-html-semantico",
    "trilha": "web-1",
    "microLicao": "W3.2"
  },
  {
    "id": "D3.2-p5-bug-sopa-divs",
    "trilha": "web-1",
    "microLicao": "W3.2"
  },
  {
    "id": "D3.3-predict-label-for",
    "trilha": "web-1",
    "microLicao": "W3.3"
  },
  {
    "id": "D3.3-faded-form-tabela",
    "trilha": "web-1",
    "microLicao": "W3.3"
  },
  {
    "id": "D3.3-p5-bug-form-acessivel",
    "trilha": "web-1",
    "microLicao": "W3.3"
  },
  {
    "id": "D3.4-predict-largura-box",
    "trilha": "web-1",
    "microLicao": "W3.4"
  },
  {
    "id": "D3.4-faded-border-box",
    "trilha": "web-1",
    "microLicao": "W3.4"
  },
  {
    "id": "D3.4-p5-classify-box-layers",
    "trilha": "web-1",
    "microLicao": "W3.4"
  },
  {
    "id": "D3.5-predict-eixos-flex",
    "trilha": "web-1",
    "microLicao": "W3.5"
  },
  {
    "id": "D3.5-faded-flexbox",
    "trilha": "web-1",
    "microLicao": "W3.5"
  },
  {
    "id": "D3.5-p5-classify-flex-grid",
    "trilha": "web-1",
    "microLicao": "W3.5"
  },
  {
    "id": "D3.6-predict-igualdade-js",
    "trilha": "web-1",
    "microLicao": "W3.6"
  },
  {
    "id": "D3.6-faded-dom-listener",
    "trilha": "web-1",
    "microLicao": "W3.6"
  },
  {
    "id": "D3.6-p5-bug-form-reload",
    "trilha": "web-1",
    "microLicao": "W3.6"
  },
  {
    "id": "D4.1-predict-staging",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.1"
  },
  {
    "id": "D4.1-faded-ciclo-git",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.1"
  },
  {
    "id": "D4.1-p5-classify-zonas-git",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.1"
  },
  {
    "id": "D4.2-predict-merge-branch",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.2"
  },
  {
    "id": "D4.2-faded-branch-merge",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.2"
  },
  {
    "id": "D4.2-p5-classify-commits",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.2"
  },
  {
    "id": "D4.3-predict-ghpages-raiz",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.3"
  },
  {
    "id": "D4.3-parsons-readme",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.3"
  },
  {
    "id": "D4.3-p5-explain-portfolio",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.3"
  },
  {
    "id": "D4.4-predict-vocabulario-bilingue",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.4"
  },
  {
    "id": "D4.4-classify-termos-en-pt",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.4"
  },
  {
    "id": "D4.4-p5-explain-sintese-periodo",
    "trilha": "projetos-comunicacao",
    "microLicao": "P4.4"
  },
  {
    "id": "D5.1-predict-porques",
    "trilha": "portugues",
    "microLicao": "LC5.1"
  },
  {
    "id": "D5.1-faded-porques",
    "trilha": "portugues",
    "microLicao": "LC5.1"
  },
  {
    "id": "D5.1-bug-email",
    "trilha": "portugues",
    "microLicao": "LC5.1"
  },
  {
    "id": "D5.2-predict-crase",
    "trilha": "portugues",
    "microLicao": "LC5.2"
  },
  {
    "id": "D5.2-classify-crase",
    "trilha": "portugues",
    "microLicao": "LC5.2"
  },
  {
    "id": "D5.2-bug-aviso",
    "trilha": "portugues",
    "microLicao": "LC5.2"
  },
  {
    "id": "D5.3-predict-ha-a",
    "trilha": "portugues",
    "microLicao": "LC5.3"
  },
  {
    "id": "D5.3-faded-impessoal",
    "trilha": "portugues",
    "microLicao": "LC5.3"
  },
  {
    "id": "D5.3-bug-relatorio",
    "trilha": "portugues",
    "microLicao": "LC5.3"
  },
  {
    "id": "D5.4-predict-concordancia",
    "trilha": "portugues",
    "microLicao": "LC5.4"
  },
  {
    "id": "D5.4-faded-concordancia",
    "trilha": "portugues",
    "microLicao": "LC5.4"
  },
  {
    "id": "D5.4-bug-ata",
    "trilha": "portugues",
    "microLicao": "LC5.4"
  },
  {
    "id": "D5.5-predict-virgula",
    "trilha": "portugues",
    "microLicao": "LC5.5"
  },
  {
    "id": "D5.5-classify-virgula",
    "trilha": "portugues",
    "microLicao": "LC5.5"
  },
  {
    "id": "D5.5-bug-paragrafo",
    "trilha": "portugues",
    "microLicao": "LC5.5"
  },
  {
    "id": "D5.6-predict-conectivo",
    "trilha": "portugues",
    "microLicao": "LC5.6"
  },
  {
    "id": "D5.6-classify-conectivos",
    "trilha": "portugues",
    "microLicao": "LC5.6"
  },
  {
    "id": "D5.6-bug-redacao",
    "trilha": "portugues",
    "microLicao": "LC5.6"
  },
  {
    "id": "D5.7-predict-inferencia",
    "trilha": "portugues",
    "microLicao": "LC5.7"
  },
  {
    "id": "D5.7-classify-inferencia",
    "trilha": "portugues",
    "microLicao": "LC5.7"
  },
  {
    "id": "D5.7-explain-resumo",
    "trilha": "portugues",
    "microLicao": "LC5.7"
  },
  {
    "id": "D2.9-predict-return-conta",
    "trilha": "algoritmos-1",
    "microLicao": "A2.9"
  },
  {
    "id": "D2.9-faded-media",
    "trilha": "algoritmos-1",
    "microLicao": "A2.9"
  },
  {
    "id": "D2.9-p5-bug-sem-return",
    "trilha": "algoritmos-1",
    "microLicao": "A2.9"
  },
  {
    "id": "D2.10-predict-strlen-sizeof",
    "trilha": "algoritmos-1",
    "microLicao": "A2.10"
  },
  {
    "id": "D2.10-faded-fgets",
    "trilha": "algoritmos-1",
    "microLicao": "A2.10"
  },
  {
    "id": "D2.10-p5-bug-igual-string",
    "trilha": "algoritmos-1",
    "microLicao": "A2.10"
  },
  {
    "id": "D2.11-predict-indice",
    "trilha": "algoritmos-1",
    "microLicao": "A2.11"
  },
  {
    "id": "D2.11-faded-leitura",
    "trilha": "algoritmos-1",
    "microLicao": "A2.11"
  },
  {
    "id": "D2.11-p5-bug-limite-coluna",
    "trilha": "algoritmos-1",
    "microLicao": "A2.11"
  },
  {
    "id": "D3.7-predict-filter",
    "trilha": "web-1",
    "microLicao": "W3.7"
  },
  {
    "id": "D3.7-faded-media",
    "trilha": "web-1",
    "microLicao": "W3.7"
  },
  {
    "id": "D3.7-p5-bug-sem-return",
    "trilha": "web-1",
    "microLicao": "W3.7"
  },
  {
    "id": "D3.8-predict-render",
    "trilha": "web-1",
    "microLicao": "W3.8"
  },
  {
    "id": "D3.8-faded-lista",
    "trilha": "web-1",
    "microLicao": "W3.8"
  },
  {
    "id": "D3.8-p5-classify-text-html",
    "trilha": "web-1",
    "microLicao": "W3.8"
  },
  {
    "id": "D5.8-predict-proparoxitona",
    "trilha": "portugues",
    "microLicao": "LC5.8"
  },
  {
    "id": "D5.8-classify-acento",
    "trilha": "portugues",
    "microLicao": "LC5.8"
  },
  {
    "id": "D5.8-explain-tem-teem",
    "trilha": "portugues",
    "microLicao": "LC5.8"
  },
  {
    "id": "D5.9-predict-topico",
    "trilha": "portugues",
    "microLicao": "LC5.9"
  },
  {
    "id": "D5.9-classify-partes",
    "trilha": "portugues",
    "microLicao": "LC5.9"
  },
  {
    "id": "D5.9-p5-parsons-paragrafo",
    "trilha": "portugues",
    "microLicao": "LC5.9"
  },
  {
    "id": "D6.1-predict-papeis",
    "trilha": "arsenal",
    "microLicao": "AR6.1"
  },
  {
    "id": "D6.1-faded-sentinela",
    "trilha": "arsenal",
    "microLicao": "AR6.1"
  },
  {
    "id": "D6.1-bug-maior-zero",
    "trilha": "arsenal",
    "microLicao": "AR6.1"
  },
  {
    "id": "D6.2-predict-dobrando",
    "trilha": "arsenal",
    "microLicao": "AR6.2"
  },
  {
    "id": "D6.2-classify-complexidade",
    "trilha": "arsenal",
    "microLicao": "AR6.2"
  },
  {
    "id": "D6.2-bug-strlen",
    "trilha": "arsenal",
    "microLicao": "AR6.2"
  },
  {
    "id": "D6.3-predict-double",
    "trilha": "arsenal",
    "microLicao": "AR6.3"
  },
  {
    "id": "D6.3-faded-longlong",
    "trilha": "arsenal",
    "microLicao": "AR6.3"
  },
  {
    "id": "D6.3-bug-cast-tarde",
    "trilha": "arsenal",
    "microLicao": "AR6.3"
  },
  {
    "id": "D6.4-predict-letras",
    "trilha": "arsenal",
    "microLicao": "AR6.4"
  },
  {
    "id": "D6.4-faded-moda",
    "trilha": "arsenal",
    "microLicao": "AR6.4"
  },
  {
    "id": "D6.4-bug-negativo",
    "trilha": "arsenal",
    "microLicao": "AR6.4"
  },
  {
    "id": "D6.5-predict-prefixo",
    "trilha": "arsenal",
    "microLicao": "AR6.5"
  },
  {
    "id": "D6.5-faded-consulta",
    "trilha": "arsenal",
    "microLicao": "AR6.5"
  },
  {
    "id": "D6.5-bug-off-by-one",
    "trilha": "arsenal",
    "microLicao": "AR6.5"
  },
  {
    "id": "D6.6-predict-janela",
    "trilha": "arsenal",
    "microLicao": "AR6.6"
  },
  {
    "id": "D6.6-faded-dois-ponteiros",
    "trilha": "arsenal",
    "microLicao": "AR6.6"
  },
  {
    "id": "D6.6-bug-desordenado",
    "trilha": "arsenal",
    "microLicao": "AR6.6"
  },
  {
    "id": "D6.7-predict-decrescente",
    "trilha": "arsenal",
    "microLicao": "AR6.7"
  },
  {
    "id": "D6.7-faded-qsort",
    "trilha": "arsenal",
    "microLicao": "AR6.7"
  },
  {
    "id": "D6.7-bug-subtracao",
    "trilha": "arsenal",
    "microLicao": "AR6.7"
  },
  {
    "id": "D6.8-predict-lower-bound",
    "trilha": "arsenal",
    "microLicao": "AR6.8"
  },
  {
    "id": "D6.8-faded-binaria",
    "trilha": "arsenal",
    "microLicao": "AR6.8"
  },
  {
    "id": "D6.8-bug-infinito",
    "trilha": "arsenal",
    "microLicao": "AR6.8"
  },
  {
    "id": "D6.9-predict-mdc",
    "trilha": "arsenal",
    "microLicao": "AR6.9"
  },
  {
    "id": "D6.9-faded-crivo",
    "trilha": "arsenal",
    "microLicao": "AR6.9"
  },
  {
    "id": "D6.9-bug-primo-raiz",
    "trilha": "arsenal",
    "microLicao": "AR6.9"
  },
  {
    "id": "D6.10-predict-recursao",
    "trilha": "arsenal",
    "microLicao": "AR6.10"
  },
  {
    "id": "D6.10-faded-memo",
    "trilha": "arsenal",
    "microLicao": "AR6.10"
  },
  {
    "id": "D6.10-bug-sem-base",
    "trilha": "arsenal",
    "microLicao": "AR6.10"
  },
  {
    "id": "D6.11-predict-xor",
    "trilha": "arsenal",
    "microLicao": "AR6.11"
  },
  {
    "id": "D6.11-faded-subconjuntos",
    "trilha": "arsenal",
    "microLicao": "AR6.11"
  },
  {
    "id": "D6.11-bug-precedencia",
    "trilha": "arsenal",
    "microLicao": "AR6.11"
  },
  {
    "id": "D6.12-predict-feof",
    "trilha": "arsenal",
    "microLicao": "AR6.12"
  },
  {
    "id": "D6.12-faded-eof",
    "trilha": "arsenal",
    "microLicao": "AR6.12"
  },
  {
    "id": "D6.12-bug-debug-stdout",
    "trilha": "arsenal",
    "microLicao": "AR6.12"
  }
];

export function getTrailById(id: TrailId): Trail | undefined {
  return TRAILS.find((t) => t.id === id);
}

export function getSprintByNumber(sprint: 1 | 2 | 3 | 4): SprintPlan | undefined {
  return SPRINTS.find((s) => s.sprint === sprint);
}

export function getBeecrowdIndexById(id: number): BeecrowdIndexItem | undefined {
  return BEECROWD_INDEX.find((p) => p.id === id);
}
