import type {
  BeecrowdProgressRecord,
  LessonProgressRecord,
  ReviewLogRecord,
} from '../../storage/persistence-port.ts';
import { toLocalDayKey } from '../fsrs/engine.ts';

export interface PaceInfo {
  diasRestantes: number;
  licoesRestantes: number;
  porSemana: number;
  /** Mais de 2 lições por dia: melhor escolher prioridades do que correr. */
  apertado: boolean;
}

/** Ritmo para ver a grade antes das aulas. Devolve null quando a data já passou ou é inválida. */
export function computePace(params: {
  inicioAulas: string;
  licoesRestantes: number;
  now?: Date;
}): PaceInfo | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.inicioAulas);
  if (!m) return null;
  const now = params.now ?? new Date();
  const inicio = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const hoje = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Math.round absorve a hora a mais ou a menos de um eventual horário de verão.
  const diasRestantes = Math.round((inicio.getTime() - hoje.getTime()) / 86_400_000);
  if (Number.isNaN(diasRestantes) || diasRestantes <= 0) return null;
  const porSemana = Math.ceil(params.licoesRestantes / Math.max(1, diasRestantes / 7));
  return {
    diasRestantes,
    licoesRestantes: params.licoesRestantes,
    porSemana,
    apertado: porSemana > 14,
  };
}

export interface TodayStatus {
  aquecer: boolean;
  aprender: boolean;
  praticar: boolean;
}

/** O que do roteiro de hoje (aquecer, aprender, praticar) já foi cumprido. */
export function computeTodayStatus(params: {
  cardsNaFila: number;
  reviewLogs: readonly Pick<ReviewLogRecord, 'reviewedAt'>[];
  lessonProgress: readonly Pick<LessonProgressRecord, 'concluidaEm'>[];
  beecrowdProgress: readonly Pick<BeecrowdProgressRecord, 'resolvidoEm'>[];
  ultimaPratica: string | null;
  now?: Date;
}): TodayStatus {
  const hoje = toLocalDayKey(params.now ?? new Date());
  const ehHoje = (iso: string | null | undefined): boolean =>
    Boolean(iso) && toLocalDayKey(new Date(iso as string)) === hoje;
  return {
    aquecer: params.cardsNaFila === 0 && params.reviewLogs.some((l) => ehHoje(l.reviewedAt)),
    aprender: params.lessonProgress.some((lp) => ehHoje(lp.concluidaEm)),
    praticar:
      params.ultimaPratica === hoje || params.beecrowdProgress.some((b) => ehHoje(b.resolvidoEm)),
  };
}
