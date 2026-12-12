import { describe, expect, it } from 'vitest';
import { CHALLENGE_INDEX } from '../../content/catalog-index.ts';
import type { TrailId } from '../../schemas/lesson.schema.ts';
import {
  getStudiedLessonIds,
  pickMixedTraining,
  summarizeTraining,
  trainingWeight,
  type MixItem,
} from './mix.ts';

const now = new Date('2026-12-11T12:00:00Z');
const semHistorico = { challengeProgress: [], trapsVault: [], now };

function item(id: string, trilha: TrailId, microLicao: string): MixItem {
  return { id, trilha, microLicao };
}

function lote(trilha: TrailId, licao: string, n: number): MixItem[] {
  return Array.from({ length: n }, (_, i) => item(`${licao}-q${i}`, trilha, licao));
}

describe('treino misto', () => {
  it('nunca repete a matéria duas vezes seguidas quando há opção, em 200 sorteios do conteúdo real', () => {
    for (let seed = 0; seed < 200; seed++) {
      const quiz = pickMixedTraining({ items: CHALLENGE_INDEX, quantidade: 10, seed, ...semHistorico });
      expect(quiz).toHaveLength(10);
      expect(new Set(quiz.map((q) => q.id)).size).toBe(10);
      for (let i = 1; i < quiz.length; i++) {
        expect(quiz[i].trilha).not.toBe(quiz[i - 1].trilha);
      }
    }
  });

  it('com uma matéria só, mistura as lições dela', () => {
    const items = [...lote('algoritmos-1', 'A2.1', 4), ...lote('algoritmos-1', 'A2.2', 4)];
    const quiz = pickMixedTraining({ items, quantidade: 6, seed: 7, ...semHistorico });
    for (let i = 1; i < quiz.length; i++) {
      expect(quiz[i].microLicao).not.toBe(quiz[i - 1].microLicao);
    }
  });

  it('é repetível com a mesma semente e aceita pedir mais questões do que existem', () => {
    const items = lote('web-1', 'W3.1', 3);
    const a = pickMixedTraining({ items, quantidade: 10, seed: 1, ...semHistorico });
    const b = pickMixedTraining({ items, quantidade: 10, seed: 1, ...semHistorico });
    expect(a).toEqual(b);
    expect(a).toHaveLength(3);
    expect(pickMixedTraining({ items: [], quantidade: 5, seed: 1, ...semHistorico })).toEqual([]);
  });

  it('dá preferência ao que o aluno errou e evita o que acabou de acertar', () => {
    const items = lote('logica-aplicada', 'L1.1', 6);
    const recente = '2026-12-11T10:00:00Z';
    const challengeProgress = items.slice(1).map((i) => ({
      challengeId: i.id,
      tentativas: 1,
      concluidoEm: recente,
    }));
    let vezes = 0;
    for (let seed = 0; seed < 300; seed++) {
      const [primeira] = pickMixedTraining({
        items,
        quantidade: 1,
        seed,
        now,
        challengeProgress,
        trapsVault: [{ id: `trap-${items[0].id}`, status: 'ativa' }],
      });
      if (primeira.id === items[0].id) vezes++;
    }
    expect(vezes).toBeGreaterThan(220); // peso 4 contra 5 x 0,15
  });

  it('ordena os pesos: erro vivo > nunca visto > acerto suado > acerto antigo > acerto recente', () => {
    const p = (tentativas: number, dias: number) => ({
      tentativas,
      concluidoEm: new Date(now.getTime() - dias * 86_400_000).toISOString(),
    });
    const pesos = [
      trainingWeight(p(1, 30), true, now),
      trainingWeight(undefined, false, now),
      trainingWeight(p(3, 1), false, now),
      trainingWeight(p(1, 30), false, now),
      trainingWeight(p(1, 3), false, now),
      trainingWeight(p(1, 0), false, now),
    ];
    expect([...pesos].sort((a, b) => b - a)).toEqual(pesos);
  });

  it('só considera estudada a lição concluída ou que já passou da explicação', () => {
    const ids = getStudiedLessonIds([
      { lessonId: 'A2.1', status: 'concluida', passoAtual: 6 },
      { lessonId: 'A2.2', status: 'em_andamento', passoAtual: 4 },
      { lessonId: 'A2.3', status: 'em_andamento', passoAtual: 2 },
    ]);
    expect([...ids]).toEqual(['A2.1', 'A2.2']);
  });
});

describe('resumo do treino', () => {
  const base = { trilha: 'algoritmos-1' as const, microLicao: 'A2.3' };

  it('separa por matéria, lista lições para rever e conta erros com certeza', () => {
    const r = summarizeTraining([
      { ...base, id: '1', correct: true, confidence: 'certeza' },
      { ...base, id: '2', correct: false, confidence: 'certeza' },
      { ...base, id: '3', correct: false, confidence: 'certeza' },
      { id: '4', trilha: 'portugues', microLicao: 'LC5.1', correct: true },
    ]);
    expect(r).toMatchObject({ total: 4, acertos: 2, errosComCerteza: 2, licoesParaRever: ['A2.3'] });
    expect(r.porTrilha).toEqual([
      { trilha: 'algoritmos-1', acertos: 1, total: 3 },
      { trilha: 'portugues', acertos: 1, total: 1 },
    ]);
    expect(r.leitura).toBe('confiante_demais');
  });

  it('percebe quem chuta certo, quem está calibrado e quando faltam dados', () => {
    const chutes = ['1', '2', '3'].map((id) => ({
      ...base,
      id,
      correct: true,
      confidence: 'chute' as const,
    }));
    expect(summarizeTraining(chutes).leitura).toBe('sabe_mais_do_que_acha');
    expect(
      summarizeTraining([
        { ...base, id: '1', correct: true, confidence: 'certeza' },
        { ...base, id: '2', correct: true, confidence: 'certeza' },
        { ...base, id: '3', correct: false, confidence: 'chute' },
      ]).leitura,
    ).toBe('calibrado');
    expect(summarizeTraining([{ ...base, id: '1', correct: true }]).leitura).toBe('poucos_dados');
  });
});
