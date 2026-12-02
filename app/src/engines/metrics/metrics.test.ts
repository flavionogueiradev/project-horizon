import { describe, expect, it } from 'vitest';
import type { BeecrowdProblem } from '../../schemas/beecrowd.schema.ts';
import type { Trail } from '../../schemas/lesson.schema.ts';
import { createFsrsCardRecord, reviewFsrsCard } from '../fsrs/engine.ts';
import { classifyMemoryHealth, computeDomainMetrics } from './engine.ts';

const trailsFixture: Trail[] = [
  {
    id: 'base-matematica',
    ordem: 0,
    titulo: 'Base Matemática',
    tituloCurto: 'Base Mat.',
    disciplinaOficial: 'Apoio',
    cargaHoraria: null,
    corSemantica: 'blue',
    totalLicoes: 4,
    licoesIds: ['M0.1', 'M0.2', 'M0.3', 'M0.4'],
  },
  {
    id: 'logica-aplicada',
    ordem: 1,
    titulo: 'Lógica Aplicada',
    tituloCurto: 'Lógica',
    disciplinaOficial: 'Lógica Aplicada',
    cargaHoraria: 40,
    corSemantica: 'green',
    totalLicoes: 7,
    licoesIds: ['L1.1', 'L1.2', 'L1.3', 'L1.4', 'L1.5', 'L1.6', 'L1.7'],
  },
  {
    id: 'algoritmos-1',
    ordem: 2,
    titulo: 'Algoritmos I',
    tituloCurto: 'Alg. I (C)',
    disciplinaOficial: 'Algoritmos I',
    cargaHoraria: 60,
    corSemantica: 'amber',
    totalLicoes: 8,
    licoesIds: ['A2.1', 'A2.2', 'A2.3', 'A2.4', 'A2.5', 'A2.6', 'A2.7', 'A2.8'],
  },
  {
    id: 'web-1',
    ordem: 3,
    titulo: 'Web I',
    tituloCurto: 'Web I',
    disciplinaOficial: 'Web I',
    cargaHoraria: 60,
    corSemantica: 'blue',
    totalLicoes: 6,
    licoesIds: ['W3.1', 'W3.2', 'W3.3', 'W3.4', 'W3.5', 'W3.6'],
  },
  {
    id: 'projetos-comunicacao',
    ordem: 4,
    titulo: 'Projetos & Com.',
    tituloCurto: 'Git & Com.',
    disciplinaOficial: 'Projetos',
    cargaHoraria: 60,
    corSemantica: 'green',
    totalLicoes: 4,
    licoesIds: ['P4.1', 'P4.2', 'P4.3', 'P4.4'],
  },
];

const beeFixture: BeecrowdProblem[] = [
  {
    id: 1018,
    titulo: 'Cédulas',
    prioridade: 'essencial',
    bloco: 'B',
    microLicaoRef: 'A2.3',
    urlOficial: 'https://judge.beecrowd.com/pt/problems/view/1018',
    conceitoPrincipal: 'Divisão inteira',
    armadilhaClassica: 'Imprimir N',
    resumoEnunciado: 'Decompor notas',
    dicas3Camadas: {
      camada1IO: 'int N',
      camada2Armadilha: 'Imprimir N',
      camada3RoteiroLogico: ['Passo 1', 'Passo 2'],
    },
    checklistBordas: ['Imprimiu N?'],
  },
];

describe('Motor metrics', () => {
  it('classifica saúde da memória corretamente', () => {
    expect(classifyMemoryHealth(0.95)).toBe('fresco');
    expect(classifyMemoryHealth(0.82)).toBe('pedindo_revisao');
    expect(classifyMemoryHealth(0.65)).toBe('esfriando');
    expect(classifyMemoryHealth(null)).toBe('sem_cards');
  });

  it('retorna autonomiaCPct === null sem resolvidos e computa dias ativos sem depender de timer', () => {
    const now = new Date('2026-03-11T12:00:00');
    const empty = computeDomainMetrics({
      trails: trailsFixture,
      beecrowdProblems: beeFixture,
      lessonProgress: [
        {
          lessonId: 'L1.3',
          trilha: 'logica-aplicada',
          status: 'concluida',
          passoAtual: 6,
          missoesConcluidas: ['m1'],
          checklistDominio: [true],
          autoexplicacaoTexto: 'Explicação clara aqui.',
          iniciadaEm: '2026-03-09T10:00:00',
          concluidaEm: '2026-03-09T10:20:00',
        },
      ],
      beecrowdProgress: [],
      fsrsCards: [],
      trapsVault: [],
      studySessions: [],
      reviewLogs: [
        { cardId: 'c1', rating: 3, recuperabilidadeAntes: 0.9, reviewedAt: '2026-03-11T09:00:00' },
      ],
      settings: { metaSemanalTipo: 'dias', metaSemanalAlvo: 4 },
      now,
    });

    expect(empty.beecrowd.autonomiaCPct).toBeNull();
    expect(empty.consistenciaSemanal.atual).toBe(2); // segunda (lição) + quarta (FSRS)
  });

  it('calcula Autonomia em C, Termômetro Monitoria e Consistência Semanal', () => {
    const now = new Date('2026-03-11T12:00:00Z'); // Quarta-feira
    const card = createFsrsCardRecord(
      {
        id: 'c1',
        trilha: 'logica-aplicada',
        origem: 'base',
        microLicaoRef: 'L1.3',
        frente: 'F',
        verso: 'V',
      },
      now,
    );
    const { updatedCard } = reviewFsrsCard(card, 3, now);

    const vocabCard = createFsrsCardRecord(
      {
        id: 'v1',
        trilha: 'logica-aplicada',
        origem: 'vocabulario',
        microLicaoRef: 'L1.3',
        frente: 'Subformula',
        verso: 'Subfórmula',
      },
      now,
    );
    const { updatedCard: updatedVocab } = reviewFsrsCard(vocabCard, 3, now);

    const metrics = computeDomainMetrics({
      trails: trailsFixture,
      beecrowdProblems: beeFixture,
      lessonProgress: [
        {
          lessonId: 'L1.3',
          trilha: 'logica-aplicada',
          status: 'concluida',
          passoAtual: 6,
          missoesConcluidas: ['m1'],
          checklistDominio: [true],
          autoexplicacaoTexto: 'Explicação clara com mais de dez caracteres.',
          iniciadaEm: now.toISOString(),
          concluidaEm: now.toISOString(),
        },
      ],
      beecrowdProgress: [
        {
          problemId: 1018,
          prioridade: 'essencial',
          status: 'resolvido',
          camadaMaximaAberta: 2,
          bordasMarcadas: [true],
          armadilhaNota: '',
          resolvidoEm: now.toISOString(),
        },
        {
          problemId: 1019,
          prioridade: 'essencial',
          status: 'resolvido',
          camadaMaximaAberta: 3,
          bordasMarcadas: [true],
          armadilhaNota: '',
          resolvidoEm: now.toISOString(),
        },
      ],
      fsrsCards: [updatedCard, updatedVocab],
      trapsVault: [],
      studySessions: [
        {
          dataDia: '2026-03-09',
          modo: 'foco_25',
          iniciadaEm: '2026-03-09T18:00:00Z',
          duracaoSeg: 1500,
          concluida: true,
          ganchoZeigarnik: 'Voltar para 1018',
        },
        {
          dataDia: '2026-03-11',
          modo: 'arranque_5',
          iniciadaEm: '2026-03-11T10:00:00Z',
          duracaoSeg: 300,
          concluida: true,
          ganchoZeigarnik: '',
        },
      ],
      settings: { metaSemanalTipo: 'dias', metaSemanalAlvo: 4 },
      now,
    });

    expect(metrics.beecrowd.essenciaisResolvidos).toBe(2);
    expect(metrics.beecrowd.autonomiaCPct).toBe(50);
    expect(metrics.consistenciaSemanal.atual).toBe(2);
    expect(metrics.consistenciaSemanal.mostrarCheckInGentil).toBe(false);
    expect(metrics.termometroMonitoriaPct).toBeGreaterThan(0);
    const logicMetric = metrics.trilhas.find((t) => t.trilha === 'logica-aplicada');
    expect(logicMetric?.memoriaStatus).toBe('fresco');
  });
});
