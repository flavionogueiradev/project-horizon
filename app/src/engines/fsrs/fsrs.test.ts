import { describe, expect, it } from 'vitest';
import type { ReviewLogRecord, TrapVaultRecord } from '../../storage/persistence-port.ts';
import {
  applyTrapVaultReview,
  buildDailyQueue,
  createFsrsCardRecord,
  getCardRetrievability,
  reviewFsrsCard,
  upsertHypercorrectionCard,
} from './engine.ts';

function makeOverdueCards(count: number, past: Date) {
  return Array.from({ length: count }, (_, idx) => {
    const base = createFsrsCardRecord(
      {
        id: `c-${idx}`,
        trilha: idx % 2 === 0 ? 'logica-aplicada' : 'algoritmos-1',
        origem: 'base',
        microLicaoRef: 'L1.3',
        frente: `F ${idx}`,
        verso: `V ${idx}`,
      },
      past,
    );
    const { updatedCard } = reviewFsrsCard(base, 1, past);
    return {
      ...updatedCard,
      dueAt: past.toISOString(),
      cardState: { ...updatedCard.cardState, due: past },
    };
  });
}

describe('Motor FSRS e Cofre de Armadilhas', () => {
  it('calcula recuperabilidade decrescente com o passar dos dias', () => {
    const day0 = new Date('2026-03-01T10:00:00Z');
    const card = createFsrsCardRecord(
      {
        id: 'card-1',
        trilha: 'algoritmos-1',
        origem: 'base',
        microLicaoRef: 'A2.3',
        frente: 'Pergunta',
        verso: 'Resposta',
      },
      day0,
    );

    const { updatedCard } = reviewFsrsCard(card, 3, day0);
    const rSameDay = getCardRetrievability(updatedCard, new Date('2026-03-01T12:00:00Z'));
    const rLater = getCardRetrievability(updatedCard, new Date('2026-03-20T12:00:00Z'));

    expect(rSameDay).toBeGreaterThan(rLater);
    expect(rSameDay).toBeGreaterThan(0.85);
  });

  it('usa limiar suave de Recuperação Gentil (15 não ativa, 18+ limita a 8 cards)', () => {
    const now = new Date('2026-03-10T10:00:00Z');
    const past = new Date('2026-03-01T10:00:00Z');

    const res15 = buildDailyQueue(makeOverdueCards(15, past), { tetoRevisoesDia: 12, tetoNovosDia: 5 }, now);
    expect(res15.gentleRecoveryActive).toBe(false);
    expect(res15.queue).toHaveLength(12);

    const res19 = buildDailyQueue(makeOverdueCards(19, past), { tetoRevisoesDia: 12, tetoNovosDia: 5 }, now);
    expect(res19.gentleRecoveryActive).toBe(true);
    expect(res19.queue).toHaveLength(8);
    expect(res19.hiddenBacklogCount).toBe(11);
  });

  it('desconta cardIds distintos revisados hoje sem punir re-enfileiramento do mesmo card', () => {
    const now = new Date('2026-03-10T14:00:00');
    const past = new Date('2026-03-01T10:00:00');
    const cards = makeOverdueCards(12, past);

    // 3 logs hoje para o mesmo card c-0 (ex.: errou 2x e acertou) + 1 log para c-1 = apenas 2 cards distintos!
    const logs: ReviewLogRecord[] = [
      { cardId: 'c-0', rating: 1, recuperabilidadeAntes: 0.5, reviewedAt: '2026-03-10T09:00:00' },
      { cardId: 'c-0', rating: 1, recuperabilidadeAntes: 0.5, reviewedAt: '2026-03-10T09:02:00' },
      { cardId: 'c-0', rating: 3, recuperabilidadeAntes: 0.5, reviewedAt: '2026-03-10T09:05:00' },
      { cardId: 'c-1', rating: 3, recuperabilidadeAntes: 0.6, reviewedAt: '2026-03-10T09:10:00' },
    ];

    const res = buildDailyQueue(cards, { tetoRevisoesDia: 12, tetoNovosDia: 5 }, now, {
      reviewLogs: logs,
    });
    expect(res.queue).toHaveLength(10);
  });

  it('intercala trilhas na fila diária normal', () => {
    const now = new Date('2026-03-10T10:00:00Z');
    const cards = [
      createFsrsCardRecord(
        { id: 'l1', trilha: 'logica-aplicada', origem: 'base', microLicaoRef: 'L1.3', frente: '1', verso: '1' },
        now,
      ),
      createFsrsCardRecord(
        { id: 'l2', trilha: 'logica-aplicada', origem: 'base', microLicaoRef: 'L1.3', frente: '2', verso: '2' },
        now,
      ),
      createFsrsCardRecord(
        { id: 'a1', trilha: 'algoritmos-1', origem: 'base', microLicaoRef: 'A2.3', frente: '3', verso: '3' },
        now,
      ),
      createFsrsCardRecord(
        { id: 'a2', trilha: 'algoritmos-1', origem: 'base', microLicaoRef: 'A2.3', frente: '4', verso: '4' },
        now,
      ),
    ];

    const res = buildDailyQueue(cards, { tetoRevisoesDia: 12, tetoNovosDia: 5 }, now);
    expect(res.queue.map((c) => c.trilha)).toEqual([
      'logica-aplicada',
      'algoritmos-1',
      'logica-aplicada',
      'algoritmos-1',
    ]);
  });

  it('promove armadilha de ativa para superada após 2 acertos em dias locais distintos e reseta em Errei', () => {
    const t0 = new Date('2026-03-01T10:00:00');
    let trap: TrapVaultRecord = {
      id: 'trap-1',
      trilha: 'algoritmos-1',
      origemRef: 'A2.3',
      tituloArmadilha: 'Divisão inteira antes do cast',
      erroCometido: 'Marcou 3.5',
      fsrsCardId: 'card-trap-1',
      status: 'ativa',
      acertosConsecutivosFSRS: 0,
      ultimaRevisaoContadaEm: null,
      criadaEm: t0.toISOString(),
      superadaEm: null,
    };

    trap = applyTrapVaultReview(trap, 3, new Date('2026-03-02T09:00:00'));
    expect(trap.status).toBe('ativa');
    expect(trap.acertosConsecutivosFSRS).toBe(1);

    // Mesmo dia local (mesmo após > 1h) não conta como 2º dia distinto
    trap = applyTrapVaultReview(trap, 3, new Date('2026-03-02T22:00:00'));
    expect(trap.acertosConsecutivosFSRS).toBe(1);

    // Dia local seguinte promove para superada
    trap = applyTrapVaultReview(trap, 4, new Date('2026-03-03T08:00:00'));
    expect(trap.status).toBe('superada');
    expect(trap.acertosConsecutivosFSRS).toBe(2);
    expect(trap.superadaEm).not.toBeNull();

    // Se errar depois, volta para ativa
    trap = applyTrapVaultReview(trap, 1, new Date('2026-03-10T10:00:00'));
    expect(trap.status).toBe('ativa');
    expect(trap.acertosConsecutivosFSRS).toBe(0);
  });

  it('não duplica card de hipercorreção e antecipa due ao re-errar', () => {
    const t0 = new Date('2026-03-01T10:00:00Z');
    const tFuture = new Date('2026-03-05T10:00:00Z');
    const payload = {
      id: 'trap-d21',
      trilha: 'algoritmos-1' as const,
      origem: 'hipercorrecao' as const,
      microLicaoRef: 'A2.3',
      frente: 'Frente antiga',
      verso: 'Verso antigo',
      altaPrioridade: false,
    };

    let list = upsertHypercorrectionCard([], payload, t0);
    list = upsertHypercorrectionCard(
      list,
      { ...payload, frente: 'Frente atualizada', altaPrioridade: true },
      tFuture,
    );

    expect(list).toHaveLength(1);
    expect(list[0].altaPrioridade).toBe(true);
    expect(list[0].frente).toBe('Frente atualizada');
    expect(list[0].dueAt).toBe(tFuture.toISOString());
  });
});
