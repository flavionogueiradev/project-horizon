import type {
  BugHuntPayload,
  ClassifyMatchPayload,
  FadedCodePayload,
  ParsonsBlock,
  ParsonsPayload,
  PredictCodePayload,
} from '../../schemas/challenge.schema.ts';
import { createMulberry32, hashSeed } from '../../lib/random.ts';

export type ConfidenceLevel = 'chute' | 'acho' | 'certeza';

export interface ChallengeEvaluationResult {
  correto: boolean;
  gerarCardFSRS: boolean;
  altaPrioridade: boolean;
  registrarArmadilha: boolean;
  feedback: string;
}

/**
 * Ordem em que as opções aparecem na tela, como índices do conteúdo original.
 * Sem isso, o hábito de escrever a resposta certa primeiro deixaria acertar só pela posição.
 * A semente muda a cada abertura do desafio, para o aluno também não decorar o lugar.
 */
export function shuffledOptionOrder(total: number, seed: number): number[] {
  const rng = createMulberry32(seed);
  const order = Array.from({ length: total }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Embaralha blocos de Parsons de forma determinística usando challengeId como semente.
 * Garante que a ordem resultante nunca coincida com a ordem gabarito e mistura distratores no meio.
 */
export function shuffleParsonsBlocksDeterministic(
  challengeId: string,
  blocos: ParsonsBlock[],
  ordemCorretaIds: string[],
): ParsonsBlock[] {
  if (blocos.length <= 1) return [...blocos];
  const rng = createMulberry32(hashSeed(challengeId));
  const shuffled = [...blocos];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  // Se coincidiu com ordemCorretaIds no prefixo ou nos não-distratores, rotaciona
  const nonDistractorIds = shuffled.filter((b) => !b.distrator).map((b) => b.id);
  const matchesSolution =
    nonDistractorIds.length === ordemCorretaIds.length &&
    nonDistractorIds.every((id, idx) => id === ordemCorretaIds[idx]);

  if (matchesSolution && shuffled.length >= 2) {
    const first = shuffled[0];
    shuffled[0] = shuffled[shuffled.length - 1];
    shuffled[shuffled.length - 1] = first;
  }

  // Evita deixar distrator trivialmente na última posição se houver >= 3 blocos
  const lastIdx = shuffled.length - 1;
  if (shuffled.length >= 3 && shuffled[lastIdx].distrator) {
    const midIdx = Math.floor(shuffled.length / 2);
    const tmp = shuffled[midIdx];
    shuffled[midIdx] = shuffled[lastIdx];
    shuffled[lastIdx] = tmp;
  }

  return shuffled;
}

export function evaluatePredictCode(
  payload: PredictCodePayload,
  respostaUsuario: string,
  confidence: ConfidenceLevel,
  feedbackErroComum: string,
): ChallengeEvaluationResult {
  const userNorm = respostaUsuario.trim();
  const expectedNorm = payload.respostaEsperada.trim();
  const correto = userNorm === expectedNorm;

  if (correto) {
    return {
      correto: true,
      gerarCardFSRS: false,
      altaPrioridade: false,
      registrarArmadilha: false,
      feedback: payload.explicacaoAcerto,
    };
  }

  const altaPrioridade = confidence === 'certeza';
  return {
    correto: false,
    gerarCardFSRS: true,
    altaPrioridade,
    registrarArmadilha: true,
    feedback: feedbackErroComum,
  };
}

export function evaluateParsons(
  payload: ParsonsPayload,
  selectedBlockIds: string[],
  feedbackErroComum: string,
  confidence?: ConfidenceLevel,
): ChallengeEvaluationResult {
  const distractorIds = new Set(payload.blocos.filter((b) => b.distrator).map((b) => b.id));
  const usedDistractor = selectedBlockIds.some((id) => distractorIds.has(id));
  const altaPrioridade = confidence === 'certeza';

  if (usedDistractor) {
    return {
      correto: false,
      gerarCardFSRS: true,
      altaPrioridade,
      registrarArmadilha: true,
      feedback: `Você incluiu um bloco distrator (armadilha). ${payload.dicaOrdem}`,
    };
  }

  const sameLength = selectedBlockIds.length === payload.ordemCorretaIds.length;
  const exactOrder =
    sameLength && selectedBlockIds.every((id, idx) => id === payload.ordemCorretaIds[idx]);

  if (exactOrder) {
    return {
      correto: true,
      gerarCardFSRS: false,
      altaPrioridade: false,
      registrarArmadilha: false,
      feedback: 'Sequência perfeita! Todos os blocos estão na ordem lógica correta.',
    };
  }

  return {
    correto: false,
    gerarCardFSRS: true,
    altaPrioridade,
    registrarArmadilha: true,
    feedback: `${feedbackErroComum} Dica: ${payload.dicaOrdem}`,
  };
}

export function evaluateBugHunt(
  payload: BugHuntPayload,
  selectedLine: number,
  selectedCorrectionIndex: number,
  feedbackErroComum: string,
  options?: { confidence?: ConfidenceLevel; attemptNumber?: number },
): ChallengeEvaluationResult {
  const correto =
    selectedLine === payload.linhaBug &&
    selectedCorrectionIndex === payload.correcaoCorretaIndex;

  if (correto) {
    const diagPrefix =
      payload.linguagem === 'c'
        ? 'Tradução do gcc:'
        : payload.linguagem === 'pt'
          ? 'Regra:'
          : 'Diagnóstico:';
    const okPrefix = payload.linguagem === 'pt' ? 'Erro corrigido!' : 'Bug corrigido!';
    return {
      correto: true,
      gerarCardFSRS: false,
      altaPrioridade: false,
      registrarArmadilha: false,
      feedback: `${okPrefix} ${diagPrefix} ${payload.avisoGccTraduzido}`,
    };
  }

  const attempt = options?.attemptNumber ?? 1;
  const altaPrioridade = options?.confidence === 'certeza';

  if (attempt < 2) {
    const hint = payload.dicaPrimeiroErro ?? feedbackErroComum;
    return {
      correto: false,
      gerarCardFSRS: true,
      altaPrioridade,
      registrarArmadilha: true,
      feedback: `${hint} Tente localizar a linha exata e a correção correta antes de revelar.`,
    };
  }

  return {
    correto: false,
    gerarCardFSRS: true,
    altaPrioridade,
    registrarArmadilha: true,
    feedback: `${feedbackErroComum} A linha problemática é a ${payload.linhaBug}.`,
  };
}

export function evaluateClassifyMatch(
  payload: ClassifyMatchPayload,
  answersByItemId: Record<string, string>,
): {
  allCorrect: boolean;
  correctCount: number;
  totalCount: number;
  wrongItemIds: string[];
} {
  const wrongItemIds: string[] = [];
  let correctCount = 0;

  for (const item of payload.itens) {
    if (answersByItemId[item.id] === item.categoriaCorreta) {
      correctCount++;
    } else {
      wrongItemIds.push(item.id);
    }
  }

  return {
    allCorrect: wrongItemIds.length === 0,
    correctCount,
    totalCount: payload.itens.length,
    wrongItemIds,
  };
}

function normalizeBlankAnswer(raw: string, language: FadedCodePayload['linguagem']): string {
  const collapsed = raw.trim().replace(/\s+/g, ' ');
  if (language === 'git') {
    return collapsed;
  }
  if (language === 'pt') {
    // Português: ignora maiúsculas e pontuação final, mas acento continua valendo (a ≠ à)
    return collapsed.toLocaleLowerCase('pt-BR').replace(/[.,;:!?]+$/, '');
  }

  const cased =
    language === 'logica' || language === 'html' || language === 'css'
      ? collapsed.toLowerCase()
      : collapsed;

  return cased.replace(/\s*(<->|->|===|!==|==|!=|<=|>=|&&|\|\||[,;:=<>!+\-*/%&|^~∧∨→↔¬()])\s*/g, '$1');
}

function matchesFadedAnswer(
  userNorm: string,
  acceptedNorm: string,
  language: FadedCodePayload['linguagem'],
): boolean {
  if (userNorm === acceptedNorm) return true;
  if (
    language === 'logica' &&
    userNorm.includes(',') &&
    acceptedNorm.includes(',') &&
    !/[()=→↔∧∨<>!]/.test(userNorm) &&
    !/[()=→↔∧∨<>!]/.test(acceptedNorm)
  ) {
    const userTokens = userNorm.split(',').map((t) => t.trim());
    const acceptedTokens = acceptedNorm.split(',').map((t) => t.trim());
    if (
      userTokens.length === acceptedTokens.length &&
      userTokens.every((t) => t.length > 0) &&
      acceptedTokens.every((t) => t.length > 0)
    ) {
      const sortedUser = [...userTokens].sort();
      const sortedAccepted = [...acceptedTokens].sort();
      return sortedUser.every((t, idx) => t === sortedAccepted[idx]);
    }
  }
  return false;
}

export function evaluateFadedCode(
  payload: FadedCodePayload,
  userAnswersById: Record<string, string>,
  feedbackErroComum: string,
  confidence?: ConfidenceLevel,
): ChallengeEvaluationResult & { lacunasCorretas: Record<string, boolean> } {
  const lacunasCorretas: Record<string, boolean> = {};
  const failedHints: string[] = [];

  for (const blank of payload.lacunas) {
    const userVal = normalizeBlankAnswer(userAnswersById[blank.id] ?? '', payload.linguagem);
    const accepted = blank.respostasAceitas.some((ans) =>
      matchesFadedAnswer(userVal, normalizeBlankAnswer(ans, payload.linguagem), payload.linguagem),
    );
    lacunasCorretas[blank.id] = accepted;
    if (!accepted) {
      failedHints.push(blank.dicaCurta);
    }
  }

  const allOk = payload.lacunas.every((b) => lacunasCorretas[b.id]);
  if (allOk) {
    return {
      correto: true,
      gerarCardFSRS: false,
      altaPrioridade: false,
      registrarArmadilha: false,
      feedback: payload.explicacaoCompleta,
      lacunasCorretas,
    };
  }

  const altaPrioridade = confidence === 'certeza';
  return {
    correto: false,
    gerarCardFSRS: true,
    altaPrioridade,
    registrarArmadilha: true,
    feedback: `${feedbackErroComum} Pista: ${failedHints[0] ?? ''}`.trim(),
    lacunasCorretas,
  };
}
