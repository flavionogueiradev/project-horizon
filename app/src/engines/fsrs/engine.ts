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
  const nextCardState: Card = {
    ...hydrated,
    due: now,
  };

  return {
    ...existing,
    frente: input.frente,
    verso: input.verso,
    explicacaoExtra: input.explicacaoExtra ?? existing.explicacaoExtra,
    altaPrioridade: existing.altaPrioridade || input.altaPrioridade || false,
    dueAt: now.toISOString(),
    cardState: nextCardState,
  };
}

export function upsertHypercorrectionCard(
  existingCards: FsrsCardRecord[],
  input: NewFsrsCardInput,
  now: Date = new Date(),
): FsrsCardRecord[] {
  const idx = existingCards.findIndex((c) => c.id === input.id);
  const updated = upsertSingleHypercorrectionCard(
    idx === -1 ? undefined : existingCards[idx],
    input,
    now,
  );
  if (idx === -1) {
    return [...existingCards, updated];
  }
  const copy = [...existingCards];
  copy[idx] = updated;
  return copy;
}

export function getCardRetrievability(card: FsrsCardRecord, now: Date = new Date()): number {
  const hydrated = hydrateCardDates(card.cardState);
  if (hydrated.state === State.New && hydrated.reps === 0) {
    return 1;
  }
  const value = FSRS_ENGINE.get_retrievability(hydrated, now, false);
  return typeof value === 'number' && !Number.isNaN(value) ? value : 1;
}

export function formatIntervalPt(from: Date, to: Date): string {
  const diffMs = Math.max(0, to.getTime() - from.getTime());
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 60) {
    return `${Math.max(1, diffMin)} min`;
  }
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours} h`;
  }
  const diffDays = Math.round(diffHours / 24);
  if (diffDays === 1) {
    return '1 dia';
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
    const nextCard = outcomes[item.grade].card;
    return {
      rating: item.rating,
      label: item.label,
      intervalLabel: formatIntervalPt(now, nextCard.due),
      nextDue: nextCard.due,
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
  const nextState = result.card;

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
  const buckets = new Map<TrailId, FsrsCardRecord[]>();
  const trailOrder: TrailId[] = [
    'logica-aplicada',
    'algoritmos-1',
    'base-matematica',
    'web-1',
    'projetos-comunicacao',
  ];

  for (const t of trailOrder) {
    buckets.set(t, []);
  }

  for (const card of cards) {
    const list = buckets.get(card.trilha) ?? [];
    list.push(card);
    buckets.set(card.trilha, list);
  }

  const result: FsrsCardRecord[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const t of trailOrder) {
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
  },
): DailyQueueResult {
  const filtered = options?.filterTrilha
    ? allCards.filter((c) => c.trilha === options.filterTrilha)
    : allCards;

  const todayKey = toLocalDayKey(now);
  const distinctReviewedTodayIds = new Set<string>();
  const earliestDayByCard = new Map<string, string>();

  for (const log of options?.reviewLogs ?? []) {
    const logDate = new Date(log.reviewedAt);
    if (Number.isNaN(logDate.getTime())) continue;
    const dayKey = toLocalDayKey(logDate);
    if (dayKey === todayKey) {
      distinctReviewedTodayIds.add(log.cardId);
    }
    const prevEarliest = earliestDayByCard.get(log.cardId);
    if (!prevEarliest || dayKey < prevEarliest) {
      earliestDayByCard.set(log.cardId, dayKey);
    }
  }

  const newStartedTodayCount = Array.from(earliestDayByCard.values()).filter(
    (dayKey) => dayKey === todayKey,
  ).length;
  const dueReviewedTodayCount = Math.max(
    0,
    distinctReviewedTodayIds.size - newStartedTodayCount,
  );

  const dueReviews: FsrsCardRecord[] = [];
  const newCards: FsrsCardRecord[] = [];

  for (const card of filtered) {
    const hydrated = hydrateCardDates(card.cardState);
    if (hydrated.state === State.New && hydrated.reps === 0) {
      newCards.push(card);
    } else if (hydrated.due.getTime() <= now.getTime()) {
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

    const selected = sortedCritical.slice(0, 8);
    const remainingSlots = Math.max(0, 8 - selected.length);
    const remainingNewBudget = Math.max(0, settings.tetoNovosDia - newStartedTodayCount);
    const extraNew =
      options?.forceGentleRecovery && selected.length < 8
        ? newCards.slice(0, Math.min(remainingNewBudget, remainingSlots))
        : [];

    const queue = interleaveByTrail([...selected, ...extraNew]);
    return {
      queue,
      totalDue: dueReviews.length,
      totalNew: newCards.length,
      gentleRecoveryActive: true,
      hiddenBacklogCount: Math.max(0, dueReviews.length + newCards.length - queue.length),
    };
  }

  const remainingDailyBudget = Math.max(
    0,
    settings.tetoRevisoesDia - distinctReviewedTodayIds.size,
  );
  const remainingDueBudget = Math.max(0, settings.tetoRevisoesDia - dueReviewedTodayCount);
  const allowedReviews = dueReviews.slice(
    0,
    Math.min(remainingDailyBudget, remainingDueBudget),
  );
  const slotsLeftToday = Math.max(0, remainingDailyBudget - allowedReviews.length);
  const remainingNewBudget = Math.max(0, settings.tetoNovosDia - newStartedTodayCount);
  const allowedNewCount = Math.min(remainingNewBudget, slotsLeftToday);
  const allowedNew = newCards.slice(0, allowedNewCount);

  const queue = interleaveByTrail([...allowedReviews, ...allowedNew]);

  return {
    queue,
    totalDue: dueReviews.length,
    totalNew: newCards.length,
    gentleRecoveryActive: false,
    hiddenBacklogCount: Math.max(0, dueReviews.length + newCards.length - queue.length),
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
