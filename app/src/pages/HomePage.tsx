import { useMemo } from 'react';
import { Check, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/didactic/StatusBadge.tsx';
import { useSessionActions } from '../components/session/SessionContext.tsx';
import { ButtonLink, Card, LoadingState, ProgressBar } from '../components/ui/index.ts';
import {
  BEECROWD_INDEX,
  CHALLENGE_INDEX,
  EXTRA_TRAILS,
  GRADE_LESSON_COUNT,
  GRADE_TRAILS,
  SPRINTS,
  TRAILS,
} from '../content/catalog-index.ts';
import { getLabExercisesForLesson } from '../content/lab/c-exercises.ts';
import { LESSON_CATALOG, getLessonCatalogItem } from '../content/lessons/index.ts';
import { computeTodayStatus } from '../engines/daily-plan/engine.ts';
import { buildDailyQueue } from '../engines/fsrs/engine.ts';
import { computeDomainMetrics } from '../engines/metrics/engine.ts';
import { PaceLine } from '../features/home/PaceLine.tsx';
import { TodayPlanCard, type PlanStep } from '../features/home/TodayPlanCard.tsx';
import { loadSolvedExercises } from '../features/lab/lab-storage.ts';
import { loadUltimaPratica } from '../lib/study-prefs.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';

const DAYS = [
  { letra: 'S', nome: 'Segunda' },
  { letra: 'T', nome: 'Terça' },
  { letra: 'Q', nome: 'Quarta' },
  { letra: 'Q', nome: 'Quinta' },
  { letra: 'S', nome: 'Sexta' },
  { letra: 'S', nome: 'Sábado' },
  { letra: 'D', nome: 'Domingo' },
];

const HOW_IT_WORKS = [
  {
    nome: 'Aprender',
    texto: 'Lições curtas com simulador: você prevê, testa e só então vê a explicação.',
  },
  {
    nome: 'Praticar',
    texto: 'Laboratório que roda C de verdade, treino misto e problemas do Beecrowd com dicas.',
  },
  {
    nome: 'Lembrar',
    texto: 'Cinco minutos de revisão por dia, no dia certo, para não reaprender tudo na véspera.',
  },
];

export function HomePage() {
  const { snapshot, loading } = usePersistence();
  const { running, startMode } = useSessionActions();

  const metrics = useMemo(
    () =>
      computeDomainMetrics({
        trails: TRAILS,
        beecrowdProblems: BEECROWD_INDEX,
        lessonProgress: snapshot.lessonProgress,
        beecrowdProgress: snapshot.beecrowdProgress,
        fsrsCards: snapshot.fsrsCards,
        trapsVault: snapshot.trapsVault,
        studySessions: snapshot.studySessions,
        settings: snapshot.settings,
        challengeProgress: snapshot.challengeProgress,
        reviewLogs: snapshot.reviewLogs,
        ownChallenges: CHALLENGE_INDEX,
      }),
    [snapshot],
  );

  const dailyQueue = useMemo(
    () =>
      buildDailyQueue(snapshot.fsrsCards, snapshot.settings, new Date(), {
        reviewLogs: snapshot.reviewLogs,
      }),
    [snapshot.fsrsCards, snapshot.settings, snapshot.reviewLogs],
  );

  const statusById = useMemo(
    () => new Map(snapshot.lessonProgress.map((lp) => [lp.lessonId, lp.status])),
    [snapshot.lessonProgress],
  );
  const bossDone = (sprint: number) =>
    snapshot.sprintBossResults.some((b) => b.sprint === sprint && b.seloConquistado);
  const doneIn = (ids: string[]) => ids.filter((id) => statusById.get(id) === 'concluida').length;

  const lastHook = useMemo(
    () =>
      [...snapshot.studySessions].reverse().find((s) => s.ganchoZeigarnik.trim().length > 0)
        ?.ganchoZeigarnik ?? null,
    [snapshot.studySessions],
  );

  function startIfIdle(mode: 'foco_25' | 'arranque_5') {
    if (!running) void startMode(mode);
  }

  if (loading) return <LoadingState label="Carregando seu painel de estudos..." />;

  const isFirstVisit =
    snapshot.lessonProgress.length === 0 &&
    snapshot.studySessions.length === 0 &&
    snapshot.reviewLogs.length === 0 &&
    snapshot.beecrowdProgress.length === 0;

  if (isFirstVisit) {
    const sprint1 = SPRINTS[0];
    const starter = getLessonCatalogItem(sprint1.licoesOrdenadas[0]) ?? LESSON_CATALOG[0];

    return (
      <Card variant="highlight" padding="lg" className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Seu cursinho particular do 1º período
          </h1>
          <p className="prose-66ch mt-1.5 text-sm text-[var(--text-secondary)]">
            Um passo por vez, do zero. Deixe aberto ao lado do VS Code e siga o roteiro: o guia
            escolhe a ordem, você só estuda.
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => (
            <li key={item.nome} className="border-t-2 border-[var(--sem-blue-border)] pt-2.5">
              <div className="text-sm font-semibold text-[var(--text-primary)]">{item.nome}</div>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{item.texto}</p>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <ButtonLink
            to={`/licao/${starter.id}`}
            onClick={() => startIfIdle('foco_25')}
            variant="primary"
            size="md"
            leftIcon={<Play className="h-4 w-4" />}
          >
            Começar pela primeira lição ({starter.tempoEstimadoMin} min)
          </ButtonLink>
          <Link
            to="/metodo"
            className="text-sm text-[var(--text-secondary)] underline underline-offset-4 transition-colors hover:text-[var(--text-primary)]"
          >
            Como estudar aqui
          </Link>
          <Link
            to="/trilhas"
            className="text-sm text-[var(--text-secondary)] underline underline-offset-4 transition-colors hover:text-[var(--text-primary)]"
          >
            Ver as {GRADE_LESSON_COUNT} lições
          </Link>
        </div>

        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <p className="text-xs text-[var(--text-secondary)]">
            No fim do Sprint 1 você terá:{' '}
            <span className="text-[var(--text-primary)]">
              {sprint1.marcoSprint.entregavelPratico}
            </span>
            .
          </p>
          <PaceLine />
        </div>
      </Card>
    );
  }

  // Sprint ativo: o primeiro com lição ou Chefão pendente
  const pendingSprint = SPRINTS.find(
    (sp) => doneIn(sp.licoesOrdenadas) < sp.licoesOrdenadas.length || !bossDone(sp.sprint),
  );
  const activeSprint = pendingSprint ?? SPRINTS[SPRINTS.length - 1];
  const sprintDoneCount = doneIn(activeSprint.licoesOrdenadas);
  const sprintLessonsDone = sprintDoneCount === activeSprint.licoesOrdenadas.length;

  const inProgress = [...snapshot.lessonProgress]
    .filter((lp) => lp.status === 'em_andamento')
    .sort(
      (a, b) =>
        (Date.parse(b.atualizadaEm ?? b.iniciadaEm) || 0) -
        (Date.parse(a.atualizadaEm ?? a.iniciadaEm) || 0),
    )[0];
  const lastDone = [...snapshot.lessonProgress]
    .filter((lp) => lp.status === 'concluida' && lp.concluidaEm)
    .sort((a, b) => Date.parse(b.concluidaEm ?? '') - Date.parse(a.concluidaEm ?? ''))[0];

  const nextLessonId =
    inProgress?.lessonId ??
    activeSprint.licoesOrdenadas.find((id) => statusById.get(id) !== 'concluida') ??
    EXTRA_TRAILS.flatMap((t) => t.licoesIds).find((id) => statusById.get(id) !== 'concluida');
  const nextLesson = nextLessonId ? getLessonCatalogItem(nextLessonId) : undefined;

  const today = computeTodayStatus({
    cardsNaFila: dailyQueue.queue.length,
    reviewLogs: snapshot.reviewLogs,
    lessonProgress: snapshot.lessonProgress,
    beecrowdProgress: snapshot.beecrowdProgress,
    ultimaPratica: loadUltimaPratica(),
  });

  const cards = dailyQueue.queue.length;
  const aquecer: PlanStep = {
    id: 'aquecer',
    nome: 'Aquecer',
    tempo: '5 min',
    titulo:
      cards > 0
        ? `${cards} ${cards === 1 ? 'card' : 'cards'} para revisar`
        : today.aquecer
          ? 'Revisão de hoje feita'
          : 'Nada para revisar hoje',
    detalhe:
      cards > 0
        ? 'Tente lembrar antes de virar. É isso que grava.'
        : dailyQueue.novosDeHoje > 0
          ? `${dailyQueue.novosDeHoje === 1 ? 'O card novo de hoje entra' : `Os ${dailyQueue.novosDeHoje} cards novos de hoje entram`} aqui amanhã.`
          : today.aquecer
            ? undefined
            : 'Os cards aparecem aqui conforme você conclui lições.',
    rota: '/revisao',
    acao: 'Revisar',
    feito: today.aquecer,
    vazio: cards === 0,
    onAbrir: () => startIfIdle('arranque_5'),
  };

  const recommendBoss = Boolean(pendingSprint) && sprintLessonsDone && !inProgress;
  const aprender: PlanStep = recommendBoss
    ? {
        id: 'aprender',
        nome: 'Aprender',
        tempo: '30 min',
        titulo: `Chefão do Sprint ${activeSprint.sprint}`,
        detalhe: 'Você concluiu todas as lições deste Sprint. Agora prove para você mesmo.',
        rota: `/sprint/${activeSprint.sprint}/boss`,
        acao: 'Enfrentar o Chefão',
        feito: false,
        onAbrir: () => startIfIdle('foco_25'),
      }
    : nextLesson
      ? {
          id: 'aprender',
          nome: 'Aprender',
          tempo: `${nextLesson.tempoEstimadoMin} min`,
          titulo: today.aprender ? 'Lição de hoje feita' : nextLesson.titulo,
          detalhe: today.aprender
            ? `Quer mais uma? A próxima é ${nextLesson.id}: ${nextLesson.titulo}.`
            : inProgress
              ? `Você está no passo ${inProgress.passoAtual} de 6.`
              : nextLesson.objetivoPratico,
          rota: `/licao/${nextLesson.id}`,
          acao: today.aprender ? 'Fazer mais uma' : inProgress ? 'Continuar' : 'Começar lição',
          feito: today.aprender,
          onAbrir: () => startIfIdle('foco_25'),
        }
      : {
          id: 'aprender',
          nome: 'Aprender',
          tempo: '30 min',
          titulo: 'Grade e Arsenal completos',
          detalhe: 'Mantenha a forma com os problemas de reforço do Beecrowd.',
          rota: '/beecrowd',
          acao: 'Abrir o Beecrowd',
          feito: today.aprender,
        };

  const solved = loadSolvedExercises();
  const labExercise = lastDone
    ? getLabExercisesForLesson(lastDone.lessonId).find((e) => !solved.has(e.id))
    : undefined;
  const praticar: PlanStep = {
    id: 'praticar',
    nome: 'Praticar',
    tempo: '20 min',
    ...(today.praticar
      ? {
          titulo: 'Prática de hoje feita',
          detalhe: 'Dá para fazer mais um treino misto quando quiser.',
          rota: '/treino',
          acao: 'Treinar mais',
        }
      : labExercise
        ? {
            titulo: `Laboratório: ${labExercise.titulo}`,
            detalhe: `Escreva o código da lição ${labExercise.licaoRef} e deixe o juiz conferir.`,
            rota: `/lab?aba=c&ex=${labExercise.id}`,
            acao: 'Abrir exercício',
          }
        : {
            titulo: 'Treino misto',
            detalhe: 'Questões embaralhadas do que você já estudou.',
            rota: '/treino',
            acao: 'Treinar',
          }),
    feito: today.praticar,
    onAbrir: () => startIfIdle('foco_25'),
  };

  const primaryPlan = snapshot.settings.planosSeEntao[0];
  const { consistenciaSemanal: semana } = metrics;

  return (
    <div className="space-y-5">
      <TodayPlanCard
        steps={[aquecer, aprender, praticar]}
        contexto={
          pendingSprint
            ? `Sprint ${activeSprint.sprint}, ${sprintDoneCount} de ${activeSprint.licoesOrdenadas.length} lições`
            : 'Os 4 Sprints concluídos'
        }
        gancho={lastHook}
        rodape={<PaceLine />}
      />

      {primaryPlan ? (
        <p className="px-1 text-xs text-[var(--text-secondary)]">
          Seu combinado: {primaryPlan.se},{' '}
          <strong className="font-medium text-[var(--text-primary)]">
            {primaryPlan.entao.charAt(0).toLowerCase() + primaryPlan.entao.slice(1)}
          </strong>
          .{' '}
          <Link
            to="/config"
            className="text-[var(--text-muted)] underline underline-offset-2 transition-colors hover:text-[var(--text-primary)]"
          >
            Editar
          </Link>
        </p>
      ) : null}

      <Card padding="sm" className="px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold tabular-nums text-[var(--text-primary)]">
              Esta semana: {semana.atual} de {semana.alvo}{' '}
              {semana.tipo === 'dias' ? 'dias' : 'blocos'}
            </span>
            <div className="flex items-center gap-1">
              {semana.diasAtivosSemana.map((ativo, idx) => (
                <span
                  key={DAYS[idx].nome}
                  title={`${DAYS[idx].nome}: ${ativo ? 'estudou' : 'sem estudo'}`}
                  className={`inline-flex h-6 w-6 items-center justify-center rounded border text-2xs font-semibold ${
                    ativo
                      ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]'
                  }`}
                >
                  {ativo ? <Check className="h-3 w-3" /> : DAYS[idx].letra}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 tabular-nums text-[var(--text-secondary)]">
            <span>
              Beecrowd essenciais:{' '}
              <strong className="font-mono text-[var(--text-primary)]">
                {metrics.beecrowd.essenciaisResolvidos}/{metrics.beecrowd.essenciaisTotal}
              </strong>
            </span>
            <span>
              Armadilhas superadas:{' '}
              <strong className="font-mono text-[var(--sem-green-text)]">
                {metrics.armadilhasSuperadas}
              </strong>
            </span>
          </div>
        </div>
      </Card>

      <section>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Suas {GRADE_TRAILS.length} matérias e o Arsenal
          </h2>
          <Link
            to="/dominio"
            className="text-xs text-[var(--sem-blue-text)] transition-colors hover:underline"
          >
            Ver Domínio Real
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {metrics.trilhas.map((t) => (
            <Link
              key={t.trilha}
              to={`/trilhas?trilha=${t.trilha}`}
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.tituloCurto}
                </span>
                <span className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)]">
                  {t.dominioPct}%
                </span>
              </div>

              <div className="mt-2.5">
                <ProgressBar value={t.dominioPct} size="xs" />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs tabular-nums text-[var(--text-muted)]">
                  {t.licoesConcluidas}/{t.totalLicoes} lições{t.extra ? ', além da grade' : ''}
                </span>
                {t.memoriaMediaR !== null ? (
                  <StatusBadge
                    variant={t.memoriaStatus}
                    customLabel={`Memória ${Math.round(t.memoriaMediaR * 100)}%`}
                  />
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
