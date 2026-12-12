import {
  createEmptyCard,
  fsrs,
  Rating,
  State,
  type Card,
  type Grade,
} from 'ts-fsrs';
import type { TrailId } from '../../schemas/lesson.schema.ts';
import type {
  FsrsCardRecord,
  NewFsrsCardInput,
  ReviewLogRecord,
  TrapVaultRecord,
  UserSettingsRecord,
} from '../../storage/persistence-port.ts';

export const FSRS_ENGINE = fsrs({
  request_retention: 0.9,
  enable_fuzz: true,
});

export type FsrsRatingNumber = 1 | 2 | 3 | 4;

export interface SchedulingPreview {
  rating: FsrsRatingNumber;
  label: 'Errei' | 'Difícil' | 'Bom' | 'Fácil';
  intervalLabel: string;
  nextDue: Date;
}

export interface DailyQueueResult {
  queue: FsrsCardRecord[];
  totalDue: number;
  totalNew: number;
  gentleRecoveryActive: boolean;
  hiddenBacklogCount: number;
  /** Cards criados hoje (lição ou erro de hoje): entram na fila amanhã. */
  novosDeHoje: number;
}

/** Meia-noite do dia seguinte, no horário local. */
function startOfNextDay(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
}

/**
 * O app conta em dias, não em minutos: quem lembrou só revê o card em outro dia.
 * Quem errou continua com o card para hoje.
 */
function scheduleByDay(due: Date, rating: FsrsRatingNumber, now: Date): Date {
  const amanha = startOfNextDay(now);
  return rating !== 1 && due < amanha ? amanha : due;
}

export function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toTsFsrsGrade(rating: FsrsRatingNumber): Grade {
  switch (rating) {
    case 1:
      return Rating.Again;
    case 2:
      return Rating.Hard;
    case 3:
      return Rating.Good;
    case 4:
      return Rating.Easy;
  }
}

export function hydrateCardDates(cardState: Card): Card {
  return {
    ...cardState,
    due: cardState.due instanceof Date ? cardState.due : new Date(cardState.due),
    last_review: cardState.last_review
      ? cardState.last_review instanceof Date
        ? cardState.last_review
        : new Date(cardState.last_review)
      : undefined,
  };
}

export function createFsrsCardRecord(
  input: NewFsrsCardInput,
  now: Date = new Date(),
): FsrsCardRecord {
  const cardState = createEmptyCard(now);
  return {
    id: input.id,
    trilha: input.trilha,
    origem: input.origem,
    microLicaoRef: input.microLicaoRef,
    frente: input.frente,
    verso: input.verso,
    explicacaoExtra: input.explicacaoExtra,
    altaPrioridade: input.altaPrioridade ?? false,
    dueAt: cardState.due.toISOString(),
    cardState,
  };
}

export function upsertSingleHypercorrectionCard(
  existing: FsrsCardRecord | undefined,
  input: NewFsrsCardInput,
  now: Date = new Date(),
): FsrsCardRecord {
  if (!existing) {
    return createFsrsCardRecord(input, now);
  }

  const hydrated = hydrateCardDates(existing.cardState);
  // Errou de novo: volta amanhã, sem esperar o intervalo antigo. Card nunca revisado guarda a data
  // de criação em `due`, e a fila já só o mostra no dia seguinte.
  const nuncaRevisado = hydrated.state === State.New && hydrated.reps === 0;
  const due = nuncaRevisado ? now : startOfNextDay(now);
  const nextCardState: Card = { ...hydrated, due };

  return {
    ...existing,
    frente: input.frente,
    verso: input.verso,
    explicacaoExtra: input.explicacaoExtra ?? existing.explicacaoExtra,
    altaPrioridade: existing.altaPrioridade || input.altaPrioridade || false,
    dueAt: due.toISOString(),
    cardState: nextCardState,
  };
}

export function getCardRetrievability(card: FsrsCardRecord, now: Date = new Date()): number {
  const hydrated = hydrateCardDates(card.cardState);
  if (hydrated.state === State.New && hydrated.reps === 0) {
    return 1;
  }
  const value = FSRS_ENGINE.get_retrievability(hydrated, now, false);
  return typeof value === 'number' && !Number.isNaN(value) ? value : 1;
}

/** Distância em dias do calendário: às 23h, "amanhã" é amanhã, não "1 h". */
export function formatIntervalPt(from: Date, to: Date): string {
  const inicio = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime();
  const fim = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime();
  const diffDays = Math.round((fim - inicio) / 86_400_000);
  if (diffDays <= 0) {
    return 'hoje';
  }
  if (diffDays === 1) {
    return 'amanhã';
  }
  if (diffDays < 30) {
    return `${diffDays} dias`;
  }
  const diffMonths = Math.round(diffDays / 30);
  return diffMonths === 1 ? '1 mês' : `${diffMonths} meses`;
}

export function getSchedulingPreviews(
  card: FsrsCardRecord,
  now: Date = new Date(),
): SchedulingPreview[] {
  const hydrated = hydrateCardDates(card.cardState);
  const outcomes = FSRS_ENGINE.repeat(hydrated, now);

  const items: { rating: FsrsRatingNumber; grade: Grade; label: SchedulingPreview['label'] }[] = [
    { rating: 1, grade: Rating.Again, label: 'Errei' },
    { rating: 2, grade: Rating.Hard, label: 'Difícil' },
    { rating: 3, grade: Rating.Good, label: 'Bom' },
    { rating: 4, grade: Rating.Easy, label: 'Fácil' },
  ];

  return items.map((item) => {
    const nextDue = scheduleByDay(outcomes[item.grade].card.due, item.rating, now);
    return {
      rating: item.rating,
      label: item.label,
      intervalLabel: formatIntervalPt(now, nextDue),
      nextDue,
    };
  });
}

export function reviewFsrsCard(
  card: FsrsCardRecord,
  rating: FsrsRatingNumber,
  now: Date = new Date(),
): {
  updatedCard: FsrsCardRecord;
  recuperabilidadeAntes: number;
} {
  const recuperabilidadeAntes = getCardRetrievability(card, now);
  const hydrated = hydrateCardDates(card.cardState);
  const result = FSRS_ENGINE.next(hydrated, now, toTsFsrsGrade(rating));
  const nextState: Card = { ...result.card, due: scheduleByDay(result.card.due, rating, now) };

  return {
    recuperabilidadeAntes,
    updatedCard: {
      ...card,
      dueAt: nextState.due.toISOString(),
      cardState: nextState,
    },
  };
}

/**
 * Intercala cards por trilha (round-robin) para aplicar Interleaving.
 */
function interleaveByTrail(cards: FsrsCardRecord[]): FsrsCardRecord[] {
  const buckets = new Map<string, FsrsCardRecord[]>();
  const orderedKeys: string[] = [
    'logica-aplicada',
    'algoritmos-1',
    'base-matematica',
    'web-1',
    'projetos-comunicacao',
    'portugues',
    'arsenal',
  ];

  for (const t of orderedKeys) {
    buckets.set(t, []);
  }

  for (const card of cards) {
    let list = buckets.get(card.trilha);
    if (!list) {
      list = [];
      buckets.set(card.trilha, list);
      orderedKeys.push(card.trilha);
    }
    list.push(card);
  }

  const result: FsrsCardRecord[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const t of orderedKeys) {
      const list = buckets.get(t);
      if (list && list.length > 0) {
        const next = list.shift();
        if (next) {
          result.push(next);
          added = true;
        }
      }
    }
  }

  return result;
}

export function buildDailyQueue(
  allCards: FsrsCardRecord[],
  settings: Pick<UserSettingsRecord, 'tetoRevisoesDia' | 'tetoNovosDia'>,
  now: Date = new Date(),
  options?: {
    forceGentleRecovery?: boolean;
    filterTrilha?: TrailId;
    reviewLogs?: ReviewLogRecord[];
    /** Só quando o aluno pede: revisar no mesmo dia o que acabou de ver fixa menos. */
    incluirNovosDeHoje?: boolean;
  },
): DailyQueueResult {
  const filtered = options?.filterTrilha
    ? allCards.filter((c) => c.trilha === options.filterTrilha)
    : allCards;

  const filteredCardIds = new Set(filtered.map((c) => c.id));
  const cardById = new Map(filtered.map((c) => [c.id, c]));

  const todayKey = toLocalDayKey(now);
  const distinctReviewedTodayIds = new Set<string>();
  const earliestDayByCard = new Map<string, string>();
  const todayLogCountByCard = new Map<string, number>();
  const firstTodayLogByCard = new Map<string, { ts: number; recuperabilidadeAntes: number }>();

  for (const log of options?.reviewLogs ?? []) {
    if (options?.filterTrilha && !filteredCardIds.has(log.cardId)) continue;
    const logDate = new Date(log.reviewedAt);
    const ts = logDate.getTime();
    if (Number.isNaN(ts)) continue;
    const dayKey = toLocalDayKey(logDate);
    if (dayKey === todayKey) {
      distinctReviewedTodayIds.add(log.cardId);
      todayLogCountByCard.set(log.cardId, (todayLogCountByCard.get(log.cardId) ?? 0) + 1);
      const prevFirst = firstTodayLogByCard.get(log.cardId);
      if (!prevFirst || ts < prevFirst.ts) {
        firstTodayLogByCard.set(log.cardId, {
          ts,
          recuperabilidadeAntes: log.recuperabilidadeAntes,
        });
      }
    }
    const prevEarliest = earliestDayByCard.get(log.cardId);
    if (!prevEarliest || dayKey < prevEarliest) {
      earliestDayByCard.set(log.cardId, dayKey);
    }
  }

  let newStartedTodayCount = 0;
  let dueReviewedTodayCount = 0;
  for (const cardId of distinctReviewedTodayIds) {
    const earliestDay = earliestDayByCard.get(cardId);
    const firstToday = firstTodayLogByCard.get(cardId);
    const card = cardById.get(cardId);
    const todayLogs = todayLogCountByCard.get(cardId) ?? 0;
    const isNewStartedToday =
      earliestDay === todayKey &&
      firstToday?.recuperabilidadeAntes === 1 &&
      (!card || card.cardState.reps <= todayLogs);

    if (isNewStartedToday) {
      newStartedTodayCount++;
    } else {
      dueReviewedTodayCount++;
    }
  }

  const dueReviews: FsrsCardRecord[] = [];
  const newCards: FsrsCardRecord[] = [];
  const tomorrow = startOfNextDay(now);
  let novosDeHoje = 0;

  for (const card of filtered) {
    const hydrated = hydrateCardDates(card.cardState);
    if (hydrated.state === State.New && hydrated.reps === 0) {
      const criadoHoje = toLocalDayKey(hydrated.due) === todayKey;
      if (criadoHoje) novosDeHoje++;
      if (!criadoHoje || options?.incluirNovosDeHoje) newCards.push(card);
    } else if (hydrated.due < tomorrow) {
      // Vale o dia, não a hora: card revisado às 20h já aparece de manhã no dia marcado.
      dueReviews.push(card);
    }
  }

  // Ordenar vencidos: menor recuperabilidade + altaPrioridade primeiro
  dueReviews.sort((a, b) => {
    const prioDiff = Number(Boolean(b.altaPrioridade)) - Number(Boolean(a.altaPrioridade));
    if (prioDiff !== 0) return prioDiff;
    return getCardRetrievability(a, now) - getCardRetrievability(b, now);
  });

  // Ordenar novos: altaPrioridade primeiro
  newCards.sort(
    (a, b) => Number(Boolean(b.altaPrioridade)) - Number(Boolean(a.altaPrioridade)),
  );

  const gentleThreshold = Math.max(18, Math.ceil(settings.tetoRevisoesDia * 1.5));
  const backlogExceeded = dueReviews.length >= gentleThreshold;
  const gentleRecoveryActive = Boolean(options?.forceGentleRecovery || backlogExceeded);

  if (gentleRecoveryActive) {
    const priorityScore = (c: FsrsCardRecord): number => {
      if (c.trilha === 'logica-aplicada' || c.trilha === 'algoritmos-1') return 0;
      return 1;
    };

    const sortedCritical = [...dueReviews].sort((a, b) => {
      const pDiff = priorityScore(a) - priorityScore(b);
      if (pDiff !== 0) return pDiff;
      return getCardRetrievability(a, now) - getCardRetrievability(b, now);
    });

    const gentleCap = Math.min(8, settings.tetoRevisoesDia);
    const remainingGentleSlots = Math.max(0, gentleCap - distinctReviewedTodayIds.size);
    const selected = sortedCritical.slice(0, remainingGentleSlots);
    const remainingSlots = Math.max(0, remainingGentleSlots - selected.length);
    const remainingNewBudget = Math.max(0, settings.tetoNovosDia - newStartedTodayCount);
    const extraNew =
      options?.forceGentleRecovery && remainingSlots > 0
        ? newCards.slice(0, Math.min(remainingNewBudget, remainingSlots))
        : [];

    const queue = interleaveByTrail([...selected, ...extraNew]);
    return {
      queue,
      totalDue: dueReviews.length,
      totalNew: newCards.length,
      gentleRecoveryActive: true,
      hiddenBacklogCount: Math.max(0, dueReviews.length + newCards.length - queue.length),
      novosDeHoje,
    };
  }

  const remainingDueBudget = Math.max(0, settings.tetoRevisoesDia - dueReviewedTodayCount);
  const allowedReviews = dueReviews.slice(0, remainingDueBudget);
  const remainingNewBudget = Math.max(0, settings.tetoNovosDia - newStartedTodayCount);
  const allowedNew = newCards.slice(0, remainingNewBudget);

  const queue = interleaveByTrail([...allowedReviews, ...allowedNew]);

  return {
    queue,
    totalDue: dueReviews.length,
    totalNew: newCards.length,
    gentleRecoveryActive: false,
    hiddenBacklogCount: Math.max(0, dueReviews.length + newCards.length - queue.length),
    novosDeHoje,
  };
}

/**
 * Atualiza armadilha no Cofre após uma revisão FSRS:
 * Passa de 'ativa' para 'superada' após 2 acertos (Bom/Fácil) em dias locais distintos (YYYY-MM-DD).
 */
export function applyTrapVaultReview(
  trap: TrapVaultRecord,
  rating: FsrsRatingNumber,
  now: Date = new Date(),
): TrapVaultRecord {
  if (rating === 1) {
    return {
      ...trap,
      status: 'ativa',
      acertosConsecutivosFSRS: 0,
      ultimaRevisaoContadaEm: null,
      superadaEm: null,
    };
  }

  if (rating === 2) {
    return trap;
  }

  const todayKey = toLocalDayKey(now);
  if (trap.ultimaRevisaoContadaEm) {
    const prevDate = new Date(trap.ultimaRevisaoContadaEm);
    if (!Number.isNaN(prevDate.getTime()) && toLocalDayKey(prevDate) === todayKey) {
      return trap;
    }
  }

  const nextStreak = trap.acertosConsecutivosFSRS + 1;
  const becameSuperada = nextStreak >= 2;

  return {
    ...trap,
    acertosConsecutivosFSRS: nextStreak,
    ultimaRevisaoContadaEm: now.toISOString(),
    status: becameSuperada ? 'superada' : 'ativa',
    superadaEm: becameSuperada ? trap.superadaEm ?? now.toISOString() : null,
  };
}
