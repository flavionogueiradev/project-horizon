import { State } from 'ts-fsrs';
import type { BeecrowdProblem } from '../../schemas/beecrowd.schema.ts';
import type { OwnChallenge } from '../../schemas/challenge.schema.ts';
import type { Trail, TrailId } from '../../schemas/lesson.schema.ts';
import type {
  BeecrowdProgressRecord,
  ChallengeProgressRecord,
  FsrsCardRecord,
  LessonProgressRecord,
  ReviewLogRecord,
  StudySessionRecord,
  TrapVaultRecord,
  UserSettingsRecord,
} from '../../storage/persistence-port.ts';
import { getCardRetrievability, hydrateCardDates, toLocalDayKey } from '../fsrs/engine.ts';

export const DEFAULT_TOTAL_VOCAB_CARDS = 7;

export type MemoryHealthStatus = 'fresco' | 'pedindo_revisao' | 'esfriando' | 'sem_cards';

export interface TrailDomainMetric {
  trilha: TrailId;
  tituloCurto: string;
  /** Trilha além da grade (Arsenal): aparece no mapa, mas não pesa no termômetro. */
  extra: boolean;
  licoesConcluidas: number;
  totalLicoes: number;
  praticasConcluidas: number;
  totalPraticas: number;
  dominioPct: number;
  memoriaMediaR: number | null;
  memoriaStatus: MemoryHealthStatus;
  cardsAtivos: number;
}

export interface BeecrowdMetrics {
  essenciaisResolvidos: number;
  essenciaisTotal: number;
  reforcoResolvidos: number;
  reforcoTotal: number;
  totalResolvidos: number;
  autonomiaCPct: number | null;
}

export interface WeeklyConsistencyMetric {
  tipo: 'dias' | 'blocos';
  alvo: number;
  atual: number;
  diasAtivosSemana: boolean[]; // 7 dias (Seg=0 .. Dom=6)
  diasDesdeUltimaAtividade: number;
  mostrarCheckInGentil: boolean;
}

export interface DomainDashboardMetrics {
  trilhas: TrailDomainMetric[];
  beecrowd: BeecrowdMetrics;
  armadilhasSuperadas: number;
  armadilhasEmTreino: number;
  termometroMonitoriaPct: number;
  autoexplicacoesConcluidas: number;
  totalLicoesSistema: number;
  consistenciaSemanal: WeeklyConsistencyMetric;
}

export function classifyMemoryHealth(avgR: number | null): MemoryHealthStatus {
  if (avgR === null) return 'sem_cards';
  if (avgR >= 0.9) return 'fresco';
  if (avgR >= 0.75) return 'pedindo_revisao';
  return 'esfriando';
}

function getMondayOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay(); // 0=Dom, 1=Seg .. 6=Sab
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diffToMonday);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function computeWeeklyConsistency(
  sessions: StudySessionRecord[],
  settings: Pick<UserSettingsRecord, 'metaSemanalTipo' | 'metaSemanalAlvo'>,
  now: Date = new Date(),
  extraActivity?: {
    reviewLogs?: ReviewLogRecord[];
    lessonProgress?: LessonProgressRecord[];
    beecrowdProgress?: BeecrowdProgressRecord[];
    challengeProgress?: ChallengeProgressRecord[];
  },
): WeeklyConsistencyMetric {
  const monday = getMondayOfWeek(now);
  const weekDayKeys = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return toLocalDayKey(d);
  });
  const weekKeySet = new Set(weekDayKeys);

  const activeDaySet = new Set<string>();
  const validActivityTimestamps: number[] = [];
  let blocksThisWeek = 0;

  for (const s of sessions) {
    if (s.concluida || s.duracaoSeg >= 60) {
      if (weekKeySet.has(s.dataDia)) {
        activeDaySet.add(s.dataDia);
        if (s.concluida) blocksThisWeek++;
      }
      const ts = new Date(s.iniciadaEm).getTime();
      if (!Number.isNaN(ts)) validActivityTimestamps.push(ts);
    }
  }

  for (const log of extraActivity?.reviewLogs ?? []) {
    const dt = new Date(log.reviewedAt);
    if (Number.isNaN(dt.getTime())) continue;
    const key = toLocalDayKey(dt);
    if (weekKeySet.has(key)) activeDaySet.add(key);
    validActivityTimestamps.push(dt.getTime());
  }

  for (const lp of extraActivity?.lessonProgress ?? []) {
    if (lp.status === 'concluida' && lp.concluidaEm) {
      const dt = new Date(lp.concluidaEm);
      if (Number.isNaN(dt.getTime())) continue;
      const key = toLocalDayKey(dt);
      if (weekKeySet.has(key)) activeDaySet.add(key);
      validActivityTimestamps.push(dt.getTime());
    }
  }

  for (const bp of extraActivity?.beecrowdProgress ?? []) {
    if (bp.status === 'resolvido' && bp.resolvidoEm) {
      const dt = new Date(bp.resolvidoEm);
      if (Number.isNaN(dt.getTime())) continue;
      const key = toLocalDayKey(dt);
      if (weekKeySet.has(key)) activeDaySet.add(key);
      validActivityTimestamps.push(dt.getTime());
    }
  }

  for (const cp of extraActivity?.challengeProgress ?? []) {
    const dt = new Date(cp.concluidoEm);
    if (Number.isNaN(dt.getTime())) continue;
    const key = toLocalDayKey(dt);
    if (weekKeySet.has(key)) activeDaySet.add(key);
    validActivityTimestamps.push(dt.getTime());
  }

  const diasAtivosSemana = weekDayKeys.map((key) => activeDaySet.has(key));
  const atual =
    settings.metaSemanalTipo === 'dias' ? activeDaySet.size : blocksThisWeek;

  let diasDesdeUltimaAtividade = 0;
  if (validActivityTimestamps.length > 0) {
    const latestMs = Math.max(...validActivityTimestamps);
    const diffMs = Math.max(0, now.getTime() - latestMs);
    diasDesdeUltimaAtividade = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  }

  return {
    tipo: settings.metaSemanalTipo,
    alvo: settings.metaSemanalAlvo,
    atual,
    diasAtivosSemana,
    diasDesdeUltimaAtividade,
    mostrarCheckInGentil: validActivityTimestamps.length > 0 && diasDesdeUltimaAtividade > 3,
  };
}

export function computeDomainMetrics(params: {
  trails: Trail[];
  beecrowdProblems: readonly Pick<BeecrowdProblem, 'id' | 'prioridade' | 'microLicaoRef'>[];
  lessonProgress: LessonProgressRecord[];
  beecrowdProgress: BeecrowdProgressRecord[];
  fsrsCards: FsrsCardRecord[];
  trapsVault: TrapVaultRecord[];
  studySessions: StudySessionRecord[];
  settings: Pick<UserSettingsRecord, 'metaSemanalTipo' | 'metaSemanalAlvo'>;
  challengeProgress?: ChallengeProgressRecord[];
  reviewLogs?: ReviewLogRecord[];
  ownChallenges?: readonly Pick<OwnChallenge, 'id' | 'trilha'>[];
  totalVocabCards?: number;
  now?: Date;
}): DomainDashboardMetrics {
  const now = params.now ?? new Date();
  const challengeProgress = params.challengeProgress ?? [];
  const reviewLogs = params.reviewLogs ?? [];
  const ownChallenges = params.ownChallenges ?? [];

  const lessonById = new Map(params.lessonProgress.map((lp) => [lp.lessonId, lp]));
  const beeProgressById = new Map(params.beecrowdProgress.map((bp) => [bp.problemId, bp]));
  const beeMetaById = new Map(params.beecrowdProblems.map((b) => [b.id, b]));
  const completedChallengeIds = new Set(challengeProgress.map((c) => c.challengeId));

  const trilhas: TrailDomainMetric[] = params.trails.map((trail) => {
    const licoesConcluidas = trail.licoesIds.filter(
      (id) => lessonById.get(id)?.status === 'concluida',
    ).length;

    const beeEssenciaisDaTrilha = params.beecrowdProblems.filter(
      (p) => p.prioridade === 'essencial' && trail.licoesIds.includes(p.microLicaoRef),
    );
    const beeEssenciaisResolvidos = beeEssenciaisDaTrilha.filter(
      (p) => beeProgressById.get(p.id)?.status === 'resolvido',
    ).length;

    const desafiosDaTrilha = ownChallenges.filter((ch) => ch.trilha === trail.id);
    const desafiosResolvidosDaTrilha =
      desafiosDaTrilha.length > 0
        ? desafiosDaTrilha.filter((ch) => completedChallengeIds.has(ch.id)).length
        : challengeProgress.filter((cp) => cp.trilha === trail.id).length;

    const totalPraticas = beeEssenciaisDaTrilha.length + desafiosDaTrilha.length;
    const praticasValidadas = beeEssenciaisResolvidos + desafiosResolvidosDaTrilha;

    const licaoRatio = trail.totalLicoes > 0 ? licoesConcluidas / trail.totalLicoes : 0;
    const praticaRatio =
      totalPraticas > 0 ? Math.min(1, praticasValidadas / totalPraticas) : licaoRatio;
    const dominioPct = Math.round((0.6 * licaoRatio + 0.4 * praticaRatio) * 100);

    // Saúde da Memória por Trilha (cards ativos = reps > 0 ou não-novos/desbloqueados)
    const trailCards = params.fsrsCards.filter((c) => {
      if (c.trilha !== trail.id) return false;
      const hydrated = hydrateCardDates(c.cardState);
      return hydrated.reps > 0 || hydrated.state !== State.New;
    });

    let memoriaMediaR: number | null = null;
    if (trailCards.length > 0) {
      const sumR = trailCards.reduce((acc, c) => acc + getCardRetrievability(c, now), 0);
      memoriaMediaR = sumR / trailCards.length;
    }

    return {
      trilha: trail.id,
      tituloCurto: trail.tituloCurto,
      extra: trail.extra === true,
      licoesConcluidas,
      totalLicoes: trail.totalLicoes,
      praticasConcluidas: Math.min(totalPraticas, praticasValidadas),
      totalPraticas,
      dominioPct,
      memoriaMediaR,
      memoriaStatus: classifyMemoryHealth(memoriaMediaR),
      cardsAtivos: trailCards.length,
    };
  });

  // Placar Beecrowd (totais fixos do currículo: 20 Essenciais e 24 Reforço)
  const resolvedRecords = params.beecrowdProgress.filter((b) => b.status === 'resolvido');
  const essenciaisResolvidos = resolvedRecords.filter((b) => {
    const meta = beeMetaById.get(b.problemId);
    return (meta?.prioridade ?? b.prioridade) === 'essencial';
  }).length;
  const reforcoResolvidos = resolvedRecords.filter((b) => {
    const meta = beeMetaById.get(b.problemId);
    return (meta?.prioridade ?? b.prioridade) === 'reforco';
  }).length;

  const resolvidosComAutonomia = resolvedRecords.filter(
    (b) => b.camadaMaximaAberta <= 2,
  ).length;
  const autonomiaCPct: number | null =
    resolvedRecords.length > 0
      ? Math.round((resolvidosComAutonomia / resolvedRecords.length) * 100)
      : null;

  const armadilhasSuperadas = params.trapsVault.filter((t) => t.status === 'superada').length;
  const armadilhasEmTreino = params.trapsVault.filter((t) => t.status === 'ativa').length;

  // Termômetro "Pronto para Monitoria": Lógica (35%) + Alg C (35%) + Autoexplicações (15%) + Vocabulário PT/EN real (15%)
  // (só as trilhas da grade; as extras não podem baixar a nota de quem ainda não chegou nelas)
  const trilhasDaGrade = params.trails.filter((t) => !t.extra);
  const licoesDaGrade = new Set(trilhasDaGrade.flatMap((t) => t.licoesIds));
  const totalLicoesSistema = trilhasDaGrade.reduce((acc, t) => acc + t.totalLicoes, 0);
  const autoexplicacoesConcluidas = params.lessonProgress.filter(
    (lp) => licoesDaGrade.has(lp.lessonId) && lp.autoexplicacaoTexto.trim().length >= 10,
  ).length;

  const domLogica = trilhas.find((t) => t.trilha === 'logica-aplicada')?.dominioPct ?? 0;
  const domAlgC = trilhas.find((t) => t.trilha === 'algoritmos-1')?.dominioPct ?? 0;
  const taxaAutoexplicacaoPct =
    totalLicoesSistema > 0 ? (autoexplicacoesConcluidas / totalLicoesSistema) * 100 : 0;

  const latestReviewByCard = new Map<string, { ts: number; rating: ReviewLogRecord['rating'] }>();
  for (const log of reviewLogs) {
    const ts = Date.parse(log.reviewedAt);
    if (Number.isNaN(ts)) continue;
    const prev = latestReviewByCard.get(log.cardId);
    if (!prev || ts >= prev.ts) {
      latestReviewByCard.set(log.cardId, { ts, rating: log.rating });
    }
  }

  const vocabCards = params.fsrsCards.filter((c) => c.origem === 'vocabulario');
  const vocabMastered = vocabCards.filter((c) => {
    const latest = latestReviewByCard.get(c.id);
    if (latest) {
      return latest.rating >= 3;
    }
    const hydrated = hydrateCardDates(c.cardState);
    return hydrated.reps > 0 && hydrated.lapses === 0 && hydrated.state === State.Review;
  });
  const totalVocabExpected = Math.max(
    params.totalVocabCards ?? DEFAULT_TOTAL_VOCAB_CARDS,
    vocabCards.length,
  );
  const p44Done = lessonById.get('P4.4')?.status === 'concluida';
  const vocabScorePct = Math.min(
    100,
    Math.round(
      (totalVocabExpected > 0 ? (vocabMastered.length / totalVocabExpected) * 80 : 0) +
        (p44Done ? 20 : 0),
    ),
  );

  const termometroMonitoriaPct = Math.round(
    0.35 * domLogica +
      0.35 * domAlgC +
      0.15 * taxaAutoexplicacaoPct +
      0.15 * vocabScorePct,
  );

  const consistenciaSemanal = computeWeeklyConsistency(
    params.studySessions,
    params.settings,
    now,
    {
      reviewLogs,
      lessonProgress: params.lessonProgress,
      beecrowdProgress: params.beecrowdProgress,
      challengeProgress,
    },
  );

  return {
    trilhas,
    beecrowd: {
      essenciaisResolvidos,
      essenciaisTotal: 20,
      reforcoResolvidos,
      reforcoTotal: 24,
      totalResolvidos: resolvedRecords.length,
      autonomiaCPct,
    },
    armadilhasSuperadas,
    armadilhasEmTreino,
    termometroMonitoriaPct,
    autoexplicacoesConcluidas,
    totalLicoesSistema,
    consistenciaSemanal,
  };
}
