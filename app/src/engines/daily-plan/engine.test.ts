import { describe, expect, it } from 'vitest';
import { computePace, computeTodayStatus } from './engine.ts';

const now = new Date(2026, 11, 11, 22, 30); // 11/12/2026 à noite, hora local

describe('ritmo até as aulas', () => {
  it('conta dias de calendário e arredonda as lições por semana para cima', () => {
    expect(computePace({ inicioAulas: '2027-02-01', licoesRestantes: 43, now })).toEqual({
      diasRestantes: 52,
      licoesRestantes: 43,
      porSemana: 6,
      apertado: false,
    });
  });

  it('avisa quando o ritmo fica impossível e some quando a data passou', () => {
    expect(computePace({ inicioAulas: '2026-12-18', licoesRestantes: 43, now })?.apertado).toBe(true);
    expect(computePace({ inicioAulas: '2026-12-13', licoesRestantes: 3, now })?.porSemana).toBe(3);
    expect(computePace({ inicioAulas: '2026-12-11', licoesRestantes: 43, now })).toBeNull();
    expect(computePace({ inicioAulas: 'fevereiro', licoesRestantes: 43, now })).toBeNull();
  });
});

describe('roteiro de hoje', () => {
  const vazio = {
    cardsNaFila: 0,
    reviewLogs: [],
    lessonProgress: [],
    beecrowdProgress: [],
    ultimaPratica: null,
    now,
  };

  it('começa com tudo por fazer', () => {
    expect(computeTodayStatus(vazio)).toEqual({ aquecer: false, aprender: false, praticar: false });
  });

  it('marca só o que foi feito hoje', () => {
    const hoje = now.toISOString();
    const ontem = new Date(now.getTime() - 86_400_000).toISOString();
    expect(
      computeTodayStatus({
        ...vazio,
        reviewLogs: [{ reviewedAt: hoje }],
        lessonProgress: [{ concluidaEm: ontem }, { concluidaEm: null }],
        ultimaPratica: '2026-12-11',
      }),
    ).toEqual({ aquecer: true, aprender: false, praticar: true });
    expect(
      computeTodayStatus({
        ...vazio,
        cardsNaFila: 3,
        reviewLogs: [{ reviewedAt: hoje }],
        lessonProgress: [{ concluidaEm: hoje }],
        beecrowdProgress: [{ resolvidoEm: hoje }],
        ultimaPratica: '2026-12-10',
      }),
    ).toEqual({ aquecer: false, aprender: true, praticar: true });
  });
});
