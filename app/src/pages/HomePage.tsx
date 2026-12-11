import { useMemo } from 'react';
import { ArrowRight, Check, Play, Shield, Sparkles, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/didactic/StatusBadge.tsx';
import { useSessionActions } from '../components/session/SessionContext.tsx';
import { ButtonLink, Card, ProgressBar } from '../components/ui/index.ts';
import { BEECROWD_INDEX, CHALLENGE_INDEX, SPRINTS, TRAILS } from '../content/catalog-index.ts';
import { LESSON_CATALOG, getLessonCatalogItem } from '../content/lessons/index.ts';
import { buildDailyQueue } from '../engines/fsrs/engine.ts';
import { computeDomainMetrics } from '../engines/metrics/engine.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';
import { LoadingState } from '../components/ui/LoadingState.tsx';

const DAY_LABELS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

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

  const isFirstVisit =
    snapshot.lessonProgress.length === 0 &&
    snapshot.studySessions.length === 0 &&
    snapshot.reviewLogs.length === 0 &&
    snapshot.beecrowdProgress.length === 0;

  // Determinar Sprint Ativo + Próximo Passo Recomendado
  const activeSprintOrNull = useMemo(() => {
    for (const sp of SPRINTS) {
      const doneCount = sp.licoesOrdenadas.filter(
        (id) => snapshot.lessonProgress.find((lp) => lp.lessonId === id)?.status === 'concluida',
      ).length;
      const bossDone = snapshot.sprintBossResults.some(
        (b) => b.sprint === sp.sprint && b.seloConquistado,
      );
      if (doneCount < sp.licoesOrdenadas.length || !bossDone) {
        return sp;
      }
    }
    return null;
  }, [snapshot.lessonProgress, snapshot.sprintBossResults]);

  const allSprintsCompleted = activeSprintOrNull === null;
  const activeSprint = activeSprintOrNull ?? SPRINTS[SPRINTS.length - 1];

  const activeSprintDoneCount = activeSprint.licoesOrdenadas.filter(
    (id) => snapshot.lessonProgress.find((lp) => lp.lessonId === id)?.status === 'concluida',
  ).length;
  const activeSprintBossDone = snapshot.sprintBossResults.some(
    (b) => b.sprint === activeSprint.sprint && b.seloConquistado,
  );
  const allSprintLessonsDone = activeSprintDoneCount === activeSprint.licoesOrdenadas.length;

  const inProgressLesson = [...snapshot.lessonProgress]
    .filter((lp) => lp.status === 'em_andamento')
    .sort((a, b) => {
      const ta = Date.parse(a.atualizadaEm ?? a.iniciadaEm) || 0;
      const tb = Date.parse(b.atualizadaEm ?? b.iniciadaEm) || 0;
      return tb - ta;
    })[0];
  const nextPendingInSprint = activeSprint.licoesOrdenadas
    .map((id) => getLessonCatalogItem(id))
    .find(
      (meta) =>
        meta &&
        meta.disponivel &&
        snapshot.lessonProgress.find((lp) => lp.lessonId === meta.id)?.status !== 'concluida',
    );
  const firstAvailableLesson =
    nextPendingInSprint ??
    LESSON_CATALOG.find((l) => l.disponivel) ??
    getLessonCatalogItem('L1.3');

  const recommendedLesson = inProgressLesson
    ? getLessonCatalogItem(inProgressLesson.lessonId) ?? firstAvailableLesson
    : firstAvailableLesson;

  const lastZeigarnikHook = useMemo(() => {
    const withHook = [...snapshot.studySessions]
      .reverse()
      .find((s) => s.ganchoZeigarnik.trim().length > 0);
    return withHook?.ganchoZeigarnik ?? null;
  }, [snapshot.studySessions]);

  const primaryPlan = snapshot.settings.planosSeEntao[0];

  function handleStartFocusIfIdle() {
    if (!running) {
      void startMode('foco_25');
    }
  }

  if (loading) {
    return (
      <LoadingState label="Carregando seu painel de estudos..." />
    );
  }

  // Caso A — Primeira Visita (Onboarding de 1 Passo)
  if (isFirstVisit) {
    const starterLesson = firstAvailableLesson ?? LESSON_CATALOG[0];
    const sprint1 = SPRINTS[0];

    return (
      <div className="space-y-6">
        <Card variant="highlight" padding="lg" className="space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-3 py-1 text-xs font-semibold text-[var(--sem-blue-text)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Bem-vindo ao Project Horizon</span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">
              Seu 2º Monitor do 1º Período de SI (UNIPAM)
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)] prose-66ch">
              Feito para ficar aberto ao lado do VS Code e do Beecrowd sem distrações e sem
              gamificação vazia.
            </p>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <li className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
              <div className="font-mono font-bold text-[var(--sem-blue-text)]">1. Aqui no 2º Monitor</div>
              <p className="mt-1 text-[var(--text-secondary)]">
                Entenda o conceito visualmente com simuladores vivos e previsão antes de revelar.
              </p>
            </li>
            <li className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
              <div className="font-mono font-bold text-[var(--sem-amber-text)]">2. No 1º Monitor (VS Code)</div>
              <p className="mt-1 text-[var(--text-secondary)]">
                Resolva os exercícios reais do Beecrowd e do Painel Web usando dicas em 3 camadas só se travar.
              </p>
            </li>
            <li className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
              <div className="font-mono font-bold text-[var(--sem-green-text)]">3. Em 5 min/dia (FSRS)</div>
              <p className="mt-1 text-[var(--text-secondary)]">
                Retenha fórmulas, código C e armadilhas com revisão espaçada inteligente até a prova.
              </p>
            </li>
          </ol>

          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-3 text-xs">
            <span className="eyebrow text-[var(--sem-green-text)] mr-2">
              Marco do Sprint 1:
            </span>
            <span className="text-[var(--text-primary)]">{sprint1.marcoSprint.titulo}</span>
            <span className="text-[var(--text-secondary)]">
              {' '}
              — {sprint1.marcoSprint.entregavelPratico}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <ButtonLink
              to={`/licao/${starterLesson.id}`}
              onClick={handleStartFocusIfIdle}
              variant="primary"
              size="md"
              leftIcon={<Play className="h-4 w-4" />}
            >
              Começar Sprint {starterLesson.sprint} agora — {starterLesson.id} ({starterLesson.tempoEstimadoMin} min)
            </ButtonLink>
            <Link
              to="/trilhas"
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4 transition-colors"
            >
              Ver mapa das {LESSON_CATALOG.length} lições
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // Caso B — Aluno Ativo (1 Foco Primário)
  const recommendBoss = allSprintLessonsDone && !activeSprintBossDone;

  return (
    <div className="space-y-5">
      {/* Faixa compacta de 1 linha (Se -> Então) */}
      {primaryPlan ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs">
          <div className="min-w-0 truncate">
            <span className="eyebrow text-[var(--sem-blue-text)] mr-2">
              Se → Então:
            </span>
            <span className="text-[var(--text-secondary)]">
              "{primaryPlan.se},{' '}
              <strong className="font-medium text-[var(--text-primary)]">
                {primaryPlan.entao}
              </strong>
              ."
            </span>
          </div>
          <Link
            to="/config"
            className="shrink-0 text-[var(--text-muted)] hover:text-[var(--text-primary)] underline transition-colors"
          >
            Editar
          </Link>
        </div>
      ) : null}

      {/* Hero Card Único ("Próximo Passo Recomendado") */}
      <Card variant="highlight" padding="lg" className="space-y-4">
        <div className="eyebrow flex flex-wrap items-center justify-between gap-2">
          <span className={allSprintsCompleted ? 'text-[var(--sem-green-text)]' : 'text-[var(--sem-blue-text)]'}>
            {allSprintsCompleted
              ? 'TODOS OS 4 SPRINTS CONCLUÍDOS • REVISÃO & BEECROWD'
              : `SPRINT ${activeSprint.sprint} ATIVO • ${activeSprintDoneCount}/${activeSprint.licoesOrdenadas.length} lições • Marco: "${activeSprint.marcoSprint.titulo}"`}
          </span>
          <span className="font-mono text-[var(--text-muted)] tabular-nums">
            {dailyQueue.queue.length} FSRS hoje
          </span>
        </div>

        {allSprintsCompleted ? (
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              Ciclo completo do 1º Período concluído!
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)] prose-66ch">
              {lastZeigarnikHook ? (
                <>
                  <strong className="text-[var(--sem-green-text)] font-medium">
                    Gancho salvo:
                  </strong>{' '}
                  "{lastZeigarnikHook}"
                </>
              ) : (
                'Mantenha a memória fresca na revisão FSRS ou avance nos problemas de Reforço do Beecrowd.'
              )}
            </p>
          </div>
        ) : recommendBoss ? (
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              Chefão do Sprint {activeSprint.sprint} liberado!
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)] prose-66ch">
              Você concluiu todas as lições deste Sprint. Feche o simulado misto para conquistar o
              Selo "{activeSprint.marcoSprint.titulo}".
            </p>
          </div>
        ) : recommendedLesson ? (
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              {recommendedLesson.id} — {recommendedLesson.titulo}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)] prose-66ch">
              {lastZeigarnikHook ? (
                <>
                  <strong className="text-[var(--sem-green-text)] font-medium">
                    Gancho salvo:
                  </strong>{' '}
                  "{lastZeigarnikHook}"
                </>
              ) : (
                recommendedLesson.objetivoPratico
              )}
            </p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5">
          {allSprintsCompleted ? (
            <ButtonLink
              to="/beecrowd"
              variant="primary"
              size="md"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Praticar no Beecrowd
            </ButtonLink>
          ) : recommendBoss ? (
            <ButtonLink
              to={`/sprint/${activeSprint.sprint}/boss`}
              variant="primary"
              size="md"
              leftIcon={<Shield className="h-4 w-4" />}
            >
              Enfrentar Chefão do Sprint {activeSprint.sprint}
            </ButtonLink>
          ) : recommendedLesson ? (
            <ButtonLink
              to={`/licao/${recommendedLesson.id}`}
              onClick={handleStartFocusIfIdle}
              variant="primary"
              size="md"
              leftIcon={<Play className="h-4 w-4" />}
            >
              {inProgressLesson ? 'Continuar Lição' : 'Iniciar Próxima Lição'}
            </ButtonLink>
          ) : null}

          {dailyQueue.queue.length > 0 ? (
            <ButtonLink
              to="/revisao"
              onClick={() => {
                if (!running) void startMode('arranque_5');
              }}
              variant="secondary"
              size="md"
              leftIcon={<Zap className="h-4 w-4 text-[var(--sem-amber-text)]" />}
            >
              Arranque 5 min ({dailyQueue.queue.length} FSRS)
            </ButtonLink>
          ) : (
            <ButtonLink
              to="/trilhas"
              variant="secondary"
              size="md"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Mapa do Sprint
            </ButtonLink>
          )}
        </div>
      </Card>

      {/* Faixa Pulso da Semana (1 linha limpa) */}
      <Card padding="sm" className="px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              Meta: {metrics.consistenciaSemanal.atual}/{metrics.consistenciaSemanal.alvo}{' '}
              {metrics.consistenciaSemanal.tipo === 'dias' ? 'dias' : 'blocos'}
            </span>
            <div className="flex items-center gap-1">
              {metrics.consistenciaSemanal.diasAtivosSemana.map((ativo, idx) => (
                <span
                  key={idx}
                  title={`Dia ${idx + 1}`}
                  className={`inline-flex h-6 w-6 items-center justify-center rounded border text-2xs font-semibold ${
                    ativo
                      ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]'
                  }`}
                >
                  {ativo ? <Check className="h-3 w-3" /> : DAY_LABELS[idx]}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[var(--text-secondary)] tabular-nums">
            <span>
              Beecrowd Essenciais:{' '}
              <strong className="font-mono text-[var(--text-primary)]">
                {metrics.beecrowd.essenciaisResolvidos}/20
              </strong>
            </span>
            <span>
              Armadilhas Superadas:{' '}
              <strong className="font-mono text-[var(--sem-green-text)]">
                {metrics.armadilhasSuperadas}
              </strong>
            </span>
          </div>
        </div>
      </Card>

      {/* Grade Compacta das Trilhas */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="eyebrow text-[var(--text-muted)]">
            Suas {TRAILS.length} Trilhas do 1º Período (UNIPAM)
          </h2>
          <div className="flex items-center gap-3 text-xs">
            <Link to="/trilhas" className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
              Ver 4 Sprints →
            </Link>
            <Link to="/dominio" className="text-[var(--sem-blue-text)] hover:underline transition-colors">
              Domínio Real →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {metrics.trilhas.map((t, index) => (
            <Link
              key={t.trilha}
              to={`/trilhas?trilha=${t.trilha}`}
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hover:border-[var(--border-strong)] transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {index}. {t.tituloCurto}
                </span>
                <span className="font-mono text-sm font-bold text-[var(--text-primary)] tabular-nums">
                  {t.dominioPct}%
                </span>
              </div>

              <div className="mt-2.5">
                <ProgressBar value={t.dominioPct} size="xs" />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {t.licoesConcluidas}/{t.totalLicoes} lições
                </span>
                <StatusBadge
                  variant={t.memoriaStatus}
                  customLabel={
                    t.memoriaMediaR !== null
                      ? `${Math.round(t.memoriaMediaR * 100)}% R`
                      : 'Sem cards'
                  }
                />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
