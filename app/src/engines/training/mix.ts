import { createMulberry32 } from '../../lib/random.ts';
import type { TrailId } from '../../schemas/lesson.schema.ts';
import type {
  ChallengeProgressRecord,
  LessonProgressRecord,
  TrapVaultRecord,
} from '../../storage/persistence-port.ts';
import type { ConfidenceLevel } from '../code-challenge/engine.ts';

/**
 * Treino misto (prática intercalada): escolhe questões de matérias diferentes e nunca deixa duas
 * da mesma matéria seguidas quando dá para evitar. Assim o aluno treina também a parte que a prova
 * cobra e a lição não: descobrir qual técnica usar.
 */

export interface MixItem {
  id: string;
  trilha: TrailId;
  microLicao: string;
}

const DIA_MS = 24 * 60 * 60 * 1000;

/** Lições que o aluno já estudou: concluídas ou que já passaram da explicação (passo 4 em diante). */
export function getStudiedLessonIds(
  lessonProgress: readonly Pick<LessonProgressRecord, 'lessonId' | 'status' | 'passoAtual'>[],
): Set<string> {
  return new Set(
    lessonProgress
      .filter((lp) => lp.status === 'concluida' || lp.passoAtual >= 4)
      .map((lp) => lp.lessonId),
  );
}

/** Quanto maior o peso, mais chance de cair: erro ainda vivo > nunca visto > acerto suado > acerto antigo. */
export function trainingWeight(
  progress: Pick<ChallengeProgressRecord, 'tentativas' | 'concluidoEm'> | undefined,
  temArmadilhaAtiva: boolean,
  now: Date,
): number {
  if (temArmadilhaAtiva) return 4;
  if (!progress) return 3;
  if (progress.tentativas > 1) return 2;
  const dias = (now.getTime() - Date.parse(progress.concluidoEm)) / DIA_MS;
  if (Number.isNaN(dias) || dias >= 7) return 1.5;
  return dias >= 2 ? 0.8 : 0.15;
}

function weightedIndex(weights: number[], rng: () => number): number {
  const total = weights.reduce((acc, w) => acc + w, 0);
  let alvo = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    alvo -= weights[i];
    if (alvo < 0) return i;
  }
  return weights.length - 1;
}

export function pickMixedTraining<T extends MixItem>(params: {
  items: readonly T[];
  quantidade: number;
  challengeProgress: readonly Pick<
    ChallengeProgressRecord,
    'challengeId' | 'tentativas' | 'concluidoEm'
  >[];
  trapsVault: readonly Pick<TrapVaultRecord, 'id' | 'status'>[];
  seed: number;
  now?: Date;
}): T[] {
  const now = params.now ?? new Date();
  const rng = createMulberry32(params.seed);
  const progressById = new Map(params.challengeProgress.map((p) => [p.challengeId, p]));
  const armadilhas = new Set(
    params.trapsVault.filter((t) => t.status === 'ativa').map((t) => t.id),
  );

  // Com uma matéria só, mistura as lições dela; com duas ou mais, mistura as matérias.
  const misturaTrilhas = new Set(params.items.map((i) => i.trilha)).size >= 2;
  const grupoDe = (item: T): string => (misturaTrilhas ? item.trilha : item.microLicao);

  const grupos = new Map<string, T[]>();
  for (const item of params.items) {
    const g = grupoDe(item);
    grupos.set(g, [...(grupos.get(g) ?? []), item]);
  }

  // 1) Escolha equilibrada: cada rodada tira do grupo que cedeu menos questões até agora.
  const escolhidos = new Map<string, T[]>();
  const licoesUsadas = new Map<string, number>();
  const alvo = Math.min(params.quantidade, params.items.length);
  let total = 0;
  while (total < alvo) {
    const abertos = [...grupos.entries()].filter(([, itens]) => itens.length > 0);
    const menor = Math.min(...abertos.map(([g]) => escolhidos.get(g)?.length ?? 0));
    const empatados = abertos.filter(([g]) => (escolhidos.get(g)?.length ?? 0) === menor);
    const [grupo, itens] = empatados[Math.floor(rng() * empatados.length)];

    const pesos = itens.map(
      (item) =>
        trainingWeight(progressById.get(item.id), armadilhas.has(`trap-${item.id}`), now) *
        0.25 ** (licoesUsadas.get(item.microLicao) ?? 0),
    );
    const [item] = itens.splice(weightedIndex(pesos, rng), 1);
    escolhidos.set(grupo, [...(escolhidos.get(grupo) ?? []), item]);
    licoesUsadas.set(item.microLicao, (licoesUsadas.get(item.microLicao) ?? 0) + 1);
    total++;
  }

  // 2) Ordem: sempre o grupo com mais questões sobrando, desde que não repita o anterior.
  const ordem: T[] = [];
  let anterior: string | null = null;
  while (ordem.length < total) {
    const comSobra = [...escolhidos.entries()].filter(([, itens]) => itens.length > 0);
    const semRepetir = comSobra.filter(([g]) => g !== anterior);
    const opcoes = semRepetir.length > 0 ? semRepetir : comSobra;
    const maior = Math.max(...opcoes.map(([, itens]) => itens.length));
    const empatados = opcoes.filter(([, itens]) => itens.length === maior);
    const [grupo, itens] = empatados[Math.floor(rng() * empatados.length)];
    ordem.push(itens.shift() as T);
    anterior = grupo;
  }
  return ordem;
}

export interface TrainingOutcome extends MixItem {
  correct: boolean;
  confidence?: ConfidenceLevel;
}

export type CalibrationReading = 'confiante_demais' | 'sabe_mais_do_que_acha' | 'calibrado' | 'poucos_dados';

export interface TrainingSummary {
  total: number;
  acertos: number;
  porTrilha: { trilha: TrailId; acertos: number; total: number }[];
  /** Lições com pelo menos um erro de primeira, na ordem em que apareceram. */
  licoesParaRever: string[];
  calibracao: { nivel: ConfidenceLevel; acertos: number; total: number }[];
  /** Errou dizendo "certeza": o tipo de erro que mais vale corrigir. */
  errosComCerteza: number;
  leitura: CalibrationReading;
}

const NIVEIS: ConfidenceLevel[] = ['certeza', 'acho', 'chute'];

/** Só a primeira tentativa de cada questão entra na conta. */
export function summarizeTraining(outcomes: readonly TrainingOutcome[]): TrainingSummary {
  const porTrilha = new Map<TrailId, { acertos: number; total: number }>();
  const licoesParaRever = new Set<string>();
  for (const o of outcomes) {
    const atual = porTrilha.get(o.trilha) ?? { acertos: 0, total: 0 };
    porTrilha.set(o.trilha, {
      acertos: atual.acertos + (o.correct ? 1 : 0),
      total: atual.total + 1,
    });
    if (!o.correct) licoesParaRever.add(o.microLicao);
  }

  const calibracao = NIVEIS.map((nivel) => {
    const doNivel = outcomes.filter((o) => o.confidence === nivel);
    return { nivel, acertos: doNivel.filter((o) => o.correct).length, total: doNivel.length };
  }).filter((c) => c.total > 0);

  const certeza = calibracao.find((c) => c.nivel === 'certeza');
  const chute = calibracao.find((c) => c.nivel === 'chute');
  const comNivel = calibracao.reduce((acc, c) => acc + c.total, 0);

  let leitura: CalibrationReading = 'calibrado';
  if (comNivel < 3) leitura = 'poucos_dados';
  else if (certeza && certeza.total >= 2 && certeza.acertos / certeza.total < 0.75)
    leitura = 'confiante_demais';
  else if (chute && chute.total >= 3 && chute.acertos / chute.total >= 0.7)
    leitura = 'sabe_mais_do_que_acha';

  return {
    total: outcomes.length,
    acertos: outcomes.filter((o) => o.correct).length,
    porTrilha: [...porTrilha.entries()].map(([trilha, v]) => ({ trilha, ...v })),
    licoesParaRever: [...licoesParaRever],
    calibracao,
    errosComCerteza: certeza ? certeza.total - certeza.acertos : 0,
    leitura,
  };
}
