import { describe, expect, it } from 'vitest';
import type { ReviewLogRecord, TrapVaultRecord } from '../../storage/persistence-port.ts';
import {
  applyTrapVaultReview,
  buildDailyQueue,
  createFsrsCardRecord,
  getCardRetrievability,
  getSchedulingPreviews,
  reviewFsrsCard,
  upsertSingleHypercorrectionCard,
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
    const ontem = new Date('2026-03-09T10:00:00Z');
    const cards = [
      createFsrsCardRecord(
        { id: 'l1', trilha: 'logica-aplicada', origem: 'base', microLicaoRef: 'L1.3', frente: '1', verso: '1' },
        ontem,
      ),
      createFsrsCardRecord(
        { id: 'l2', trilha: 'logica-aplicada', origem: 'base', microLicaoRef: 'L1.3', frente: '2', verso: '2' },
        ontem,
      ),
      createFsrsCardRecord(
        { id: 'a1', trilha: 'algoritmos-1', origem: 'base', microLicaoRef: 'A2.3', frente: '3', verso: '3' },
        ontem,
      ),
      createFsrsCardRecord(
        { id: 'a2', trilha: 'algoritmos-1', origem: 'base', microLicaoRef: 'A2.3', frente: '4', verso: '4' },
        ontem,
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

    // Se errar depois, volta para ativa e limpa ultimaRevisaoContadaEm
    trap = applyTrapVaultReview(trap, 1, new Date('2026-03-10T10:00:00'));
    expect(trap.status).toBe('ativa');
    expect(trap.acertosConsecutivosFSRS).toBe(0);
    expect(trap.ultimaRevisaoContadaEm).toBeNull();

    // Novo acerto no mesmo dia após o erro volta a contar porque ultimaRevisaoContadaEm foi limpo
    trap = applyTrapVaultReview(trap, 3, new Date('2026-03-10T18:00:00'));
    expect(trap.acertosConsecutivosFSRS).toBe(1);
    expect(trap.ultimaRevisaoContadaEm).not.toBeNull();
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

    const created = upsertSingleHypercorrectionCard(undefined, payload, t0);
    const updated = upsertSingleHypercorrectionCard(
      created,
      { ...payload, frente: 'Frente atualizada', altaPrioridade: true },
      tFuture,
    );

    expect(updated.id).toBe('trap-d21');
    expect(updated.altaPrioridade).toBe(true);
    expect(updated.frente).toBe('Frente atualizada');
    expect(updated.dueAt).toBe(tFuture.toISOString());
  });

  it('errar de novo um card já revisado traz ele de volta amanhã, não daqui a semanas', () => {
    const limites = { tetoRevisoesDia: 12, tetoNovosDia: 5 };
    const payload = {
      id: 'trap-d21',
      trilha: 'algoritmos-1' as const,
      origem: 'hipercorrecao' as const,
      microLicaoRef: 'A2.3',
      frente: 'F',
      verso: 'V',
    };
    const criado = upsertSingleHypercorrectionCard(undefined, payload, new Date('2026-03-01T10:00:00'));
    const { updatedCard } = reviewFsrsCard(criado, 4, new Date('2026-03-02T10:00:00'));
    const errouDeNovo = upsertSingleHypercorrectionCard(updatedCard, payload, new Date('2026-03-03T10:00:00'));

    expect(buildDailyQueue([errouDeNovo], limites, new Date('2026-03-03T22:00:00')).queue).toHaveLength(0);
    expect(buildDailyQueue([errouDeNovo], limites, new Date('2026-03-04T07:00:00')).queue).toHaveLength(1);
  });

  it('aplica teto diário na Recuperação Gentil, separa orçamento de novos e filtra reviewLogs por trilha', () => {
    const now = new Date('2026-03-10T14:00:00');
    const past = new Date('2026-03-01T10:00:00');
    const overdue = makeOverdueCards(19, past);

    // 5 cards distintos revisados hoje reduzem a fila da Recuperação Gentil de 8 para 3
    const logsToday: ReviewLogRecord[] = ['c-0', 'c-1', 'c-2', 'c-3', 'c-4'].map((cardId) => ({
      cardId,
      rating: 3,
      recuperabilidadeAntes: 0.6,
      reviewedAt: '2026-03-10T09:00:00',
    }));
    const gentleWithLogs = buildDailyQueue(overdue, { tetoRevisoesDia: 12, tetoNovosDia: 5 }, now, {
      reviewLogs: logsToday,
    });
    expect(gentleWithLogs.gentleRecoveryActive).toBe(true);
    expect(gentleWithLogs.queue).toHaveLength(3);

    // Quando filterTrilha está ativo, logs de outra trilha não consomem orçamento da trilha filtrada
    const logicaOnlyLogs: ReviewLogRecord[] = Array.from({ length: 12 }, (_, idx) => ({
      cardId: `c-${idx * 2}`, // c-0, c-2, ... são logica-aplicada
      rating: 3 as const,
      recuperabilidadeAntes: 0.6,
      reviewedAt: '2026-03-10T09:00:00',
    }));
    const algFiltered = buildDailyQueue(overdue, { tetoRevisoesDia: 12, tetoNovosDia: 5 }, now, {
      filterTrilha: 'algoritmos-1',
      reviewLogs: logicaOnlyLogs,
    });
    expect(algFiltered.queue.every((c) => c.trilha === 'algoritmos-1')).toBe(true);
    expect(algFiltered.queue.length).toBeGreaterThan(0);

    // Orçamento de novos (tetoNovosDia) permanece independente mesmo com revisões vencidas preenchendo tetoRevisoesDia
    const sixDue = makeOverdueCards(6, past);
    const threeNew = [0, 1, 2].map((i) =>
      createFsrsCardRecord(
        {
          id: `new-${i}`,
          trilha: 'web-1',
          origem: 'base',
          microLicaoRef: 'W3.1',
          frente: `N ${i}`,
          verso: `V ${i}`,
        },
        past,
      ),
    );
    const separateBudgets = buildDailyQueue(
      [...sixDue, ...threeNew],
      { tetoRevisoesDia: 5, tetoNovosDia: 2 },
      now,
    );
    expect(separateBudgets.gentleRecoveryActive).toBe(false);
    expect(separateBudgets.queue).toHaveLength(7); // 5 vencidos + 2 novos
  });

  it('não descarta cards em interleaveByTrail quando trilha estiver fora da lista padrão', () => {
    const now = new Date('2026-03-10T10:00:00Z');
    const extraCard = {
      ...createFsrsCardRecord(
        {
          id: 'extra-1',
          trilha: 'web-1',
          origem: 'base',
          microLicaoRef: 'W3.1',
          frente: 'F',
          verso: 'V',
        },
        new Date('2026-03-09T10:00:00Z'),
      ),
      trilha: 'trilha-custom' as never,
    };

    const res = buildDailyQueue([extraCard], { tetoRevisoesDia: 12, tetoNovosDia: 5 }, now);
    expect(res.queue).toHaveLength(1);
    expect(res.queue[0].id).toBe('extra-1');
  });

  describe('conta por dia, não por minuto', () => {
    const limites = { tetoRevisoesDia: 12, tetoNovosDia: 5 };
    const noite = new Date('2026-03-10T20:00:00');
    const criar = (em: Date) =>
      createFsrsCardRecord(
        {
          id: 'dia-1',
          trilha: 'algoritmos-1',
          origem: 'base',
          microLicaoRef: 'A2.3',
          frente: 'F',
          verso: 'V',
        },
        em,
      );

    it('card criado hoje entra na fila só amanhã, a não ser que o aluno peça', () => {
      const card = criar(noite);
      const hoje = buildDailyQueue([card], limites, noite);
      expect(hoje.queue).toHaveLength(0);
      expect(hoje.novosDeHoje).toBe(1);
      expect(buildDailyQueue([card], limites, noite, { incluirNovosDeHoje: true }).queue).toHaveLength(1);
      expect(buildDailyQueue([card], limites, new Date('2026-03-11T07:00:00')).queue).toHaveLength(1);
    });

    it('quem lembrou não revê o card no mesmo dia; quem errou revê', () => {
      const card = criar(new Date('2026-03-09T20:00:00'));
      const maisTarde = new Date('2026-03-10T21:00:00');
      for (const nota of [2, 3, 4] as const) {
        const { updatedCard } = reviewFsrsCard(card, nota, noite);
        expect(buildDailyQueue([updatedCard], limites, maisTarde).queue).toHaveLength(0);
      }
      const { updatedCard: errou } = reviewFsrsCard(card, 1, noite);
      expect(buildDailyQueue([errou], limites, maisTarde).queue).toHaveLength(1);
    });

    it('no dia marcado o card já aparece de manhã, mesmo revisado à noite', () => {
      const card = criar(new Date('2026-03-09T20:00:00'));
      const { updatedCard } = reviewFsrsCard(card, 3, noite);
      const marcado = new Date(updatedCard.dueAt);
      const manha = new Date(marcado.getFullYear(), marcado.getMonth(), marcado.getDate(), 6);
      expect(buildDailyQueue([updatedCard], limites, manha).queue).toHaveLength(1);
    });

    it('mostra o próximo encontro em dias do calendário', () => {
      const previas = getSchedulingPreviews(criar(new Date('2026-03-09T20:00:00')), noite);
      expect(previas[2].intervalLabel).toBe('amanhã');
      expect(previas[3].intervalLabel).toMatch(/^\d+ dias$/);
    });
  });
});
