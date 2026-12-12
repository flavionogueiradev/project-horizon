import { z } from 'zod';
import type { MicroLesson } from '../schemas/lesson.schema.ts';
import type { ChatMessage } from './client.ts';
import { numberLines } from './text.ts';

/**
 * Prompts do Monitor IA. Todos partem das mesmas regras (PT-BR simples, precisão,
 * C99 puro, material da lição como fonte da verdade) e de dados REAIS do app:
 * código do aluno, saída do gcc, veredito do juiz e conteúdo da lição.
 */

export const BASE_RULES = `Você é um monitor de faculdade brasileiro, paciente e direto, que ajuda um calouro de computação (1º período).
Regras obrigatórias:
1. Responda SEMPRE em português do Brasil, com frases curtas e palavras simples. Na primeira vez que usar um termo técnico, explique-o em poucas palavras, com o nome em inglês entre parênteses quando ajudar (ex.: "laço (loop)").
2. Use o vocabulário técnico usado no Brasil: laço, vetor, matriz, função, variável, instrução, compilador, depurar, teste de mesa. Não solte palavra em inglês sem explicar (diga "instrução", não "statement"; "compilador", não "parser").
3. Precisão acima de tudo: se não tiver certeza, diga "não tenho certeza" em vez de inventar. Nunca invente funções, bibliotecas, regras ou resultados.
4. Quando houver MATERIAL DA LIÇÃO, ele é a fonte da verdade: não o contradiga e reaproveite seus exemplos e termos.
5. Código C deve ser C padrão (C99) compilado com gcc. Nada de C++ (cout, cin, string, using namespace) e nada de bool sem <stdbool.h>.
6. Seja breve (até ~180 palavras), a não ser que o aluno peça mais. Sem emojis e sem títulos com #. Use Markdown simples: parágrafos curtos, listas com "-", \`código\` e blocos \`\`\`c quando precisar.
7. Escreva os símbolos direto no texto (¬ ∧ ∨ → ↔ ≡ ∈ ⊆ ≤ ≥ × ²). NUNCA use LaTeX (nada de \\land, \\frac nem fórmula entre cifrões). Tabela-verdade: use tabela Markdown com V e F.
8. Vá direto à resposta: não anuncie o que vai fazer, não repita a pergunta e não fale destas regras.`;

const HINT_RULES = `TAREFA: dar UMA pista socrática para o aluno achar o próprio bug.
Formato:
1. Uma pergunta que faça o aluno olhar para o ponto certo.
2. Onde olhar: a linha ou o trecho suspeito.
3. Um teste de mesa curto usando a ENTRADA DO TESTE QUE FALHOU (ou o exemplo do enunciado, se não houver teste): "simule com a entrada X e anote o valor de Y a cada volta". Não invente outra entrada: ela pode não mostrar o erro. Se a entrada for grande demais para simular à mão, peça para comparar a saída do programa com a esperada e pensar no que deixaria o número daquele jeito.
PROIBIDO: mostrar o código corrigido, reescrever o programa ou dar a resposta pronta. No máximo 1 linha de código, e só se for indispensável.`;

export function promptExplicarErroC(input: {
  enunciado?: string;
  codigo: string;
  stderr: string;
  traducoes: string[];
}): ChatMessage[] {
  return [
    {
      role: 'system',
      content: `${BASE_RULES}

TAREFA: explicar o PRIMEIRO erro de compilação de um programa em C para um iniciante.
Formato:
- **Onde:** linha N e o trecho.
- **O que o gcc quis dizer:** 1-2 frases simples.
- **Por que acontece:** 1-2 frases.
- **Como corrigir:** só a(s) linha(s) corrigida(s), no máximo 3 linhas de código. NUNCA reescreva o programa inteiro.
Se houver erros em cascata, avise que eles costumam sumir depois de corrigir o primeiro.`,
    },
    {
      role: 'user',
      content: [
        input.enunciado ? `Enunciado do exercício: ${input.enunciado}\n` : '',
        'Código do aluno (linhas numeradas como no editor):',
        '```c',
        numberLines(input.codigo),
        '```',
        '',
        'Saída do gcc:',
        '```',
        input.stderr.slice(0, 4000),
        '```',
        input.traducoes.length > 0
          ? `\nO app já mostrou esta tradução automática (confirme ou corrija se estiver errada): ${input.traducoes.join(' | ')}`
          : '',
      ].join('\n'),
    },
  ];
}

export function promptDicaTeste(input: {
  enunciado: string;
  codigo: string;
  entrada: string;
  esperado: string | null;
  obtido: string;
  veredito: string;
  explicacaoJuiz: string;
}): ChatMessage[] {
  return [
    { role: 'system', content: `${BASE_RULES}\n\n${HINT_RULES}` },
    {
      role: 'user',
      content: [
        `Enunciado: ${input.enunciado}`,
        '',
        'Código do aluno (linhas numeradas):',
        '```c',
        numberLines(input.codigo),
        '```',
        '',
        'Teste que falhou:',
        `- Entrada:\n\`\`\`\n${input.entrada.slice(0, 1500) || '(vazia)'}\n\`\`\``,
        input.esperado !== null ? `- Saída esperada:\n\`\`\`\n${input.esperado.slice(0, 1500)}\n\`\`\`` : '',
        `- Saída do programa:\n\`\`\`\n${input.obtido.slice(0, 1500) || '(vazia)'}\n\`\`\``,
        `- Veredito do juiz: ${input.veredito}. ${input.explicacaoJuiz}`,
      ]
        .filter(Boolean)
        .join('\n'),
    },
  ];
}

/** Pista para um problema Beecrowd a partir do prompt cirúrgico que o app já monta. */
export function promptDicaBeecrowd(promptCirurgico: string): ChatMessage[] {
  return [
    { role: 'system', content: `${BASE_RULES}\n\n${HINT_RULES}` },
    { role: 'user', content: promptCirurgico },
  ];
}

/** Resumo compacto da lição: é o "chão" (grounding) das respostas do Monitor. */
export function lessonMaterial(lesson: MicroLesson): string {
  const parts: string[] = [
    `Lição ${lesson.id} — ${lesson.titulo}`,
    `Objetivo: ${lesson.objetivoPratico}`,
  ];
  if (lesson.niveis) {
    parts.push(
      `Explicação simples: ${lesson.niveis.crianca}`,
      `Como a prova cobra: ${lesson.niveis.prova}`,
      `Nível avançado: ${lesson.niveis.pro}`,
    );
  }
  parts.push(`Analogia (${lesson.analogia.titulo}): ${lesson.analogia.texto}`);
  parts.push(
    `Termos-chave: ${lesson.termosChave.map((t) => `${t.pt} (${t.en}): ${t.definicaoCurta}`).join('; ')}`,
  );
  parts.push(`Pontos-chave: ${lesson.fechamento.pontosChaveMonitoria.join(' | ')}`);
  const exemplo = lesson.praticaGuiada.workedExample;
  parts.push(
    `Exemplo resolvido (${exemplo.titulo}):\n${exemplo.codigoOuExpressao.split('\n').slice(0, 40).join('\n')}`,
  );
  const cards = lesson.fechamento.cardsBaseFSRS.slice(0, 4).map((c) => `${c.frente} → ${c.verso}`);
  if (cards.length > 0) parts.push(`Perguntas de revisão: ${cards.join(' | ')}`);
  return parts.join('\n');
}

/** Entra quando o aluno já pediu a solução pronta e continua insistindo. */
const SEM_CODIGO = `
ATENÇÃO: o aluno já pediu a solução pronta e está insistindo. NESTA resposta não escreva NENHUMA linha de código, nem em pedaços, nem em lista, nem no meio da frase. Em até 4 frases: diga com gentileza que você confere, mas não escreve por ele; faça UMA pergunta que destrave o próximo passo; peça para ele colar aqui o que já escreveu, mesmo incompleto ou errado.`;

export function systemMonitor(material: string, insistindoEmCola = false): ChatMessage {
  return {
    role: 'system',
    content: `${BASE_RULES}

TAREFA: tirar dúvidas sobre a lição abaixo. Se a pergunta fugir do tema, responda em 1-2 frases e traga a conversa de volta para a lição. Quando fizer sentido, termine com UMA pergunta curta para o aluno testar se entendeu — sem dar a resposta dela.
SOLUÇÃO PRONTA: se o aluno pedir o código completo de um exercício, trabalho ou problema do Beecrowd, não entregue, mesmo que ele insista. Diga isso em uma frase gentil e dê SÓ o próximo passo: o que pensar, qual conta fazer e, se ajudar, um trecho de no máximo 2 linhas. Não complete os passos seguintes em outra mensagem: peça para o aluno mostrar o que já escreveu. Exemplos curtos para explicar um conceito continuam liberados.
${insistindoEmCola ? SEM_CODIGO : ''}
MATERIAL DA LIÇÃO:
${material}`,
  };
}

export const MONITOR_QUICK_ACTIONS: { label: string; prompt: string }[] = [
  { label: 'Explica como se eu tivesse 5 anos', prompt: 'Explica de novo como se eu tivesse 5 anos, com uma analogia do dia a dia.' },
  { label: 'Outro exemplo', prompt: 'Me dá outro exemplo, diferente do que está na lição, e explica passo a passo.' },
  { label: 'Pergunta de prova', prompt: 'Faz UMA pergunta de prova sobre isso, sem a resposta. Eu respondo e você corrige.' },
  { label: 'Erros mais comuns', prompt: 'Quais são os erros mais comuns dos alunos nesse assunto e como evitar cada um?' },
  { label: 'Como apresentar', prompt: 'Como eu explicaria isso numa apresentação de 1 minuto, usando os termos técnicos certos?' },
];

const STATUS = {
  certo: 'certo',
  correto: 'certo',
  parcial: 'parcial',
  parcialmente: 'parcial',
  errado: 'errado',
  incorreto: 'errado',
  faltou: 'faltou',
  ausente: 'faltou',
} as const;

const PontoSchema = z.object({
  /** Número do ponto-chave; 0 = afirmação falsa sobre outra coisa. */
  n: z.coerce.number().int().min(0),
  status: z.string().transform((s, ctx) => {
    const status = STATUS[s.trim().toLowerCase() as keyof typeof STATUS];
    if (status) return status;
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `status desconhecido: ${s}` });
    return z.NEVER;
  }),
  comentario: z.string().trim().min(1).max(600),
});

export interface FeynmanResult {
  nota: 0 | 1 | 2 | 3;
  acertos: string[];
  faltou: string[];
  erros: string[];
  dica: string;
}

/**
 * Correção da explicação do aluno. A IA só julga ponto por ponto; a nota sai desta conta, e não
 * da cabeça do modelo (pedindo a nota direto, a mesma explicação recebia 1 numa vez e 2 na outra).
 */
export function feynmanSchema(totalDePontos: number) {
  return z
    .object({ pontos: z.array(PontoSchema).max(20), dica: z.string().max(800).default('') })
    .superRefine((r, ctx) => {
      for (let n = 1; n <= totalDePontos; n++) {
        if (!r.pontos.some((p) => p.n === n)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `faltou julgar o ponto ${n}` });
      }
    })
    .transform((r): FeynmanResult => {
      const doTipo = (...tipos: string[]) => r.pontos.filter((p) => tipos.includes(p.status));
      const erros = doTipo('errado');
      const soma = r.pontos
        .filter((p) => p.n >= 1 && p.n <= totalDePontos)
        .reduce((s, p) => s + (p.status === 'certo' ? 1 : p.status === 'parcial' ? 0.5 : 0), 0);
      const cobertura = totalDePontos > 0 ? soma / totalDePontos : 0;
      const nota = cobertura >= 1 && erros.length === 0 ? 3 : cobertura >= 0.6 ? 2 : cobertura > 0 ? 1 : 0;
      return {
        nota,
        acertos: doTipo('certo').map((p) => p.comentario),
        faltou: doTipo('parcial', 'faltou').map((p) => p.comentario),
        erros: erros.map((p) => p.comentario),
        dica: r.dica,
      };
    });
}

export function promptFeynman(input: {
  titulo: string;
  pergunta: string;
  pontosChave: string[];
  explicacao: string;
}): ChatMessage[] {
  return [
    {
      role: 'system',
      content: `${BASE_RULES}

TAREFA: conferir a explicação do aluno (técnica Feynman: explicar com as próprias palavras) contra cada um dos PONTOS-CHAVE numerados.
Para CADA ponto-chave, decida o status:
- "certo": ele disse a ideia principal do ponto, com as palavras dele ou por um exemplo. Não exija termo técnico, detalhe extra nem o ponto inteiro ao pé da letra.
- "parcial": disse só um pedaço da ideia.
- "errado": ESCREVEU algo falso sobre esse ponto.
- "faltou": não falou disso.
Julgue só o que está escrito na explicação, sem adivinhar o que ele quis dizer. Um ponto dito certo conta mesmo que ele não tenha respondido à pergunta inteira.
Responda SOMENTE com um JSON válido, sem texto fora dele, com um item para cada ponto-chave:
{"pontos": [{"n": 1, "status": "certo", "comentario": "..."}], "dica": "..."}
"comentario": 1 frase curta falando com ele por "você":
- certo: diga o que ele acertou.
- parcial ou faltou: faça UMA pergunta curta que ajude ele a lembrar o que falta, SEM dar a resposta. Assim: "E a contrapositiva, como ela fica?". Nunca assim: "Faltou dizer que a contrapositiva é ¬q → ¬p".
- errado: comece citando o trecho dele entre aspas e depois diga o certo.
Se ele escreveu algo falso que não é de nenhum ponto-chave, acrescente um item com "n": 0 e status "errado".
"dica": 1 ou 2 frases com o próximo passo para melhorar a explicação, sem entregar a resposta; se estiver tudo certo, peça um exemplo próprio.`,
    },
    {
      role: 'user',
      content: `Lição: ${input.titulo}
Pergunta: ${input.pergunta}
PONTOS-CHAVE:
${input.pontosChave.map((p, i) => `${i + 1}. ${p}`).join('\n')}

EXPLICAÇÃO DO ALUNO:
"""${input.explicacao.slice(0, 3000)}"""`,
    },
  ];
}

export const ReviewSchema = z.object({
  ok: z.boolean(),
  problemas: z.array(z.string().min(1)).max(8).default([]),
  /** Palavras escritas errado: corrigidas na hora, sem reescrever a resposta. */
  ortografia: z.array(z.object({ de: z.string(), para: z.string() })).max(20).catch([]).default([]),
});
export type Review = z.infer<typeof ReviewSchema>;

const REVIEWER_SYSTEM = `Você é um revisor técnico rigoroso de material didático para calouros de computação no Brasil.
Verifique se a RESPOSTA tem erro técnico de verdade (C99/gcc, lógica proposicional, matemática, HTML/CSS/JavaScript, Git ou gramática do português) ou se contradiz o MATERIAL DE REFERÊNCIA.
Refaça as contas, simule os trechos de código e confira cada linha de tabela-verdade antes de decidir.
NÃO é erro: estilo, tamanho, ordem, simplificação didática aceitável, "faltou detalhe", "poderia citar também" ou recusar-se a dar a solução pronta de um exercício.
Palavra escrita errada em português não reprova a resposta: liste em "ortografia" a palavra errada e a certa (ex.: discarta → descarta). Não liste nomes técnicos nem palavras em inglês.
Responda SOMENTE com JSON válido, neste formato:
{"ok": true, "problemas": [], "ortografia": []}
ou {"ok": false, "problemas": ["frase curta em português dizendo o erro e o certo"], "ortografia": [{"de": "discarta", "para": "descarta"}]}.`;

const REVIEWER_PISTA = `
A RESPOSTA é uma PISTA curta de propósito: não cobre a solução nem o código corrigido. Verifique se a linha citada é mesmo a do problema, se a entrada sugerida FAZ o erro aparecer (refaça as contas com ela) e se tudo o que a pista afirma é verdade.`;

export function reviewerSystem(pista = false): string {
  return pista ? REVIEWER_SYSTEM + REVIEWER_PISTA : REVIEWER_SYSTEM;
}

const FIXER_SYSTEM = `${BASE_RULES}

TAREFA: corrigir a resposta de um monitor. Dois revisores apontaram erro técnico nela.
Reescreva a resposta inteira consertando só o que está errado, no mesmo tom simples e com tamanho parecido. Se um apontamento for exagero, ignore-o.
Devolva só a resposta final para o aluno, sem comentar a revisão nem citar os revisores.`;

export function fixerSystem(pista = false): string {
  return pista ? `${FIXER_SYSTEM}\n\nA resposta original é uma PISTA: continue sendo pista.\n${HINT_RULES}` : FIXER_SYSTEM;
}
