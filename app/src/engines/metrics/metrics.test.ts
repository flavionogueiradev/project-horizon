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

  it('mostra a trilha extra no mapa sem mexer nos totais da grade nem no termômetro', () => {
    const now = new Date('2026-03-11T12:00:00Z');
    const arsenal: Trail = {
      id: 'arsenal',
      ordem: 6,
      titulo: 'Arsenal',
      tituloCurto: 'Arsenal',
      disciplinaOficial: 'Extra',
      cargaHoraria: null,
      corSemantica: 'green',
      totalLicoes: 2,
      licoesIds: ['AR6.1', 'AR6.2'],
      extra: true,
    };
    const feita = (lessonId: string, trilha: 'arsenal' | 'logica-aplicada') => ({
      lessonId,
      trilha,
      status: 'concluida' as const,
      passoAtual: 6 as const,
      missoesConcluidas: [],
      checklistDominio: [true],
      autoexplicacaoTexto: 'Explicação com mais de dez caracteres.',
      iniciadaEm: now.toISOString(),
      concluidaEm: now.toISOString(),
    });
    const comum = {
      beecrowdProblems: beeFixture,
      beecrowdProgress: [],
      fsrsCards: [],
      trapsVault: [],
      studySessions: [],
      settings: { metaSemanalTipo: 'dias' as const, metaSemanalAlvo: 4 },
      now,
    };

    const soGrade = computeDomainMetrics({
      ...comum,
      trails: trailsFixture,
      lessonProgress: [feita('L1.3', 'logica-aplicada')],
    });
    const comArsenal = computeDomainMetrics({
      ...comum,
      trails: [...trailsFixture, arsenal],
      lessonProgress: [feita('L1.3', 'logica-aplicada'), feita('AR6.1', 'arsenal')],
    });

    const metricaArsenal = comArsenal.trilhas.find((t) => t.trilha === 'arsenal');
    expect(metricaArsenal).toMatchObject({ extra: true, licoesConcluidas: 1, totalLicoes: 2 });
    expect(comArsenal.trilhas.filter((t) => t.extra)).toHaveLength(1);
    expect(comArsenal.totalLicoesSistema).toBe(soGrade.totalLicoesSistema);
    expect(comArsenal.autoexplicacoesConcluidas).toBe(soGrade.autoexplicacoesConcluidas);
    expect(comArsenal.termometroMonitoriaPct).toBe(soGrade.termometroMonitoriaPct);
  });

  it('não conta lições em dobro no dominioPct e exige acerto em reviewLogs para vocabScorePct', () => {
    const now = new Date('2026-03-11T12:00:00Z');
    const baseMatChallenges = [
      {
        id: 'D0.1-predict',
        trilha: 'base-matematica' as const,
        microLicao: 'M0.1',
        tipo: 'predict-code' as const,
        titulo: 'T',
        enunciado: 'E',
        tempoEstimadoMin: 2,
        pedirNivelCerteza: true,
        payload: {
          linguagem: 'logica' as const,
          codigo: '1',
          modoResposta: 'alternativas' as const,
          alternativas: ['A', 'B'],
          respostaEsperada: 'A',
          explicacaoAcerto: 'Exp',
        },
        feedbackErroComum: 'Err',
        cardRevisaoGerado: { frente: 'F', verso: 'V' },
      },
    ];

    // 100% das lições de base-matematica concluídas + 0% dos desafios próprios => exatamente 60%
    const onlyLessons = computeDomainMetrics({
      trails: trailsFixture,
      beecrowdProblems: beeFixture,
      lessonProgress: ['M0.1', 'M0.2', 'M0.3', 'M0.4'].map((lessonId) => ({
        lessonId,
        trilha: 'base-matematica',
        status: 'concluida',
        passoAtual: 6,
        missoesConcluidas: [],
        checklistDominio: [true],
        autoexplicacaoTexto: '',
        iniciadaEm: now.toISOString(),
        concluidaEm: now.toISOString(),
      })),
      beecrowdProgress: [],
      fsrsCards: [],
      trapsVault: [],
      studySessions: [],
      ownChallenges: baseMatChallenges,
      challengeProgress: [],
      settings: { metaSemanalTipo: 'dias', metaSemanalAlvo: 4 },
      now,
    });

    const baseMatMetric = onlyLessons.trilhas.find((t) => t.trilha === 'base-matematica');
    expect(baseMatMetric?.dominioPct).toBe(60);
    expect(baseMatMetric?.totalPraticas).toBe(1);
    expect(baseMatMetric?.praticasConcluidas).toBe(0);

    // 1 card de vocabulário avaliado com rating=1 (Errei) NÃO deve inflacionar vocabScorePct
    const vocab1 = createFsrsCardRecord(
      {
        id: 'v-only-1',
        trilha: 'logica-aplicada',
        origem: 'vocabulario',
        microLicaoRef: 'L1.1',
        frente: 'Termo',
        verso: 'Tradução',
      },
      now,
    );
    const { updatedCard: vocabFailed } = reviewFsrsCard(vocab1, 1, now);

    const withFailedVocab = computeDomainMetrics({
      trails: trailsFixture,
      beecrowdProblems: [],
      lessonProgress: [],
      beecrowdProgress: [],
      fsrsCards: [vocabFailed],
      trapsVault: [],
      studySessions: [],
      reviewLogs: [
        {
          cardId: 'v-only-1',
          rating: 1,
          recuperabilidadeAntes: 1,
          reviewedAt: now.toISOString(),
        },
      ],
      settings: { metaSemanalTipo: 'dias', metaSemanalAlvo: 4 },
      now,
    });
    expect(withFailedVocab.termometroMonitoriaPct).toBe(0);

    // Mesmo card reavaliado como Bom (rating=3) passa a pontuar 1/7 * 80% * 15%
    const withGoodVocab = computeDomainMetrics({
      trails: trailsFixture,
      beecrowdProblems: [],
      lessonProgress: [],
      beecrowdProgress: [],
      fsrsCards: [vocabFailed],
      trapsVault: [],
      studySessions: [],
      reviewLogs: [
        {
          cardId: 'v-only-1',
          rating: 1,
          recuperabilidadeAntes: 1,
          reviewedAt: '2026-03-11T10:00:00Z',
        },
        {
          cardId: 'v-only-1',
          rating: 3,
          recuperabilidadeAntes: 0.9,
          reviewedAt: '2026-03-11T12:00:00Z',
        },
      ],
      settings: { metaSemanalTipo: 'dias', metaSemanalAlvo: 4 },
      now,
    });
    expect(withGoodVocab.termometroMonitoriaPct).toBeGreaterThan(0);
  });
});
