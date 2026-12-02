import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, Award, RotateCcw, Shield } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Button, Card, EmptyState, ProgressBar } from '../components/ui/index.ts';
import {
  getSprintBossBySprint,
  getSprintByNumber,
  getTrailById,
} from '../content/catalog.ts';
import {
  evaluateSprintBossSubmission,
  type BossEvaluationSummary,
  type BossQuestionOutcome,
} from '../engines/sprint-boss/engine.ts';
import { CodeChallengeRunner } from '../features/simulators/CodeChallengeRunner.tsx';
import type { TrailId } from '../schemas/lesson.schema.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';

export function SprintBossPage() {
  const { sprintId = '1' } = useParams();
  const sprintNum = Number(sprintId) as 1 | 2 | 3 | 4;
  const sprintPlan = [1, 2, 3, 4].includes(sprintNum)
    ? getSprintByNumber(sprintNum)
    : undefined;
  const boss = [1, 2, 3, 4].includes(sprintNum)
    ? getSprintBossBySprint(sprintNum)
    : undefined;
  const { snapshot, port, refresh } = usePersistence();

  const [questionIdx, setQuestionIdx] = useState(0);
  const [outcomes, setOutcomes] = useState<Record<string, BossQuestionOutcome>>({});
  const [summary, setSummary] = useState<BossEvaluationSummary | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setQuestionIdx(0);
    setOutcomes({});
    setSummary(null);
  }, [sprintId]);

  if (!sprintPlan) {
    return (
      <EmptyState
        icon={<Shield className="h-5 w-5" />}
        title="Chefão de Sprint não encontrado"
        description="Selecione um dos 4 Sprints do 1º período no mapa curricular."
        action={
          <Link to="/trilhas">
            <Button variant="primary">Voltar ao Mapa de Sprints</Button>
          </Link>
        }
      />
    );
  }

  const completedInSprint = sprintPlan.licoesOrdenadas.filter(
    (id) => snapshot.lessonProgress.find((lp) => lp.lessonId === id)?.status === 'concluida',
  ).length;
  const incomplete = completedInSprint < sprintPlan.licoesOrdenadas.length;
  const existingResult = snapshot.sprintBossResults.find((b) => b.sprint === sprintPlan.sprint);

  if (!boss) {
    return (
      <div className="space-y-5">
        <Link
          to="/trilhas"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao Mapa de Sprints
        </Link>

        <Card variant="highlight" padding="lg" className="space-y-4">
          <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-blue-text)]">
            Chefão do Sprint {sprintPlan.sprint} • Marco de Conclusão
          </div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            {sprintPlan.marcoSprint.titulo}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] prose-66ch">
            Entregável esperado: {sprintPlan.marcoSprint.entregavelPratico}. Este Chefão não foi
            encontrado no catálogo atual.
          </p>
          <Link to="/trilhas">
            <Button variant="primary">Voltar ao Mapa de Sprints</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const currentQuestion = boss.questoes[questionIdx];
  const answeredCount = Object.keys(outcomes).length;
  const allAnswered = answeredCount === boss.questoes.length;

  async function handleFinishBoss() {
    if (!boss || saving) return;
    setSaving(true);
    try {
      const evalSummary = evaluateSprintBossSubmission(boss, outcomes);
      const prevBest = existingResult?.melhorNotaPct ?? 0;
      const prevSelo = existingResult?.seloConquistado ?? false;

      await port.saveSprintBossResult({
        sprint: boss.sprint,
        tentativas: (existingResult?.tentativas ?? 0) + 1,
        melhorNotaPct: Math.max(prevBest, evalSummary.notaPct),
        acertos: evalSummary.acertos,
        totalQuestoes: evalSummary.totalQuestoes,
        diagnosticoPorTrilha: evalSummary.diagnosticoPorTrilha,
        seloConquistado: prevSelo || evalSummary.seloConquistado,
        concluidoEm: new Date().toISOString(),
      });

      for (const mistake of evalSummary.mistakesToPersist) {
        await port.recordChallengeMistake(mistake);
      }

      await refresh();
      setSummary(evalSummary);
    } finally {
      setSaving(false);
    }
  }

  function handleRetry() {
    setQuestionIdx(0);
    setOutcomes({});
    setSummary(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/trilhas"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao Mapa de Sprints
        </Link>
        <span className="font-mono text-xs text-[var(--text-muted)]">
          Meta para Selo: ≥ {boss.notaCorteSeloPct}% • ~{boss.tempoSugeridoMin} min
        </span>
      </div>

      <Card padding="md" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-amber-text)]">
              Chefão do Sprint {boss.sprint}
            </div>
            <h1 className="text-lg font-bold text-[var(--text-primary)]">{boss.titulo}</h1>
            <p className="text-xs text-[var(--text-secondary)]">{boss.subtitulo}</p>
          </div>
          {existingResult?.seloConquistado ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-3 py-1 text-xs font-semibold text-[var(--sem-green-text)]">
              <Award className="h-4 w-4" />
              Selo Conquistado ({existingResult.melhorNotaPct}%)
            </span>
          ) : null}
        </div>

        {incomplete && !summary ? (
          <div className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] px-3 py-2 text-xs text-[var(--sem-amber-text)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Aviso gentil: você concluiu {completedInSprint}/{sprintPlan.licoesOrdenadas.length}{' '}
              lições deste Sprint. Você pode testar seu nível agora, mas concluir as lições
              antes ajuda muito!
            </span>
          </div>
        ) : null}
      </Card>

      {summary ? (
        <Card
          variant={summary.seloConquistado ? 'highlight' : 'default'}
          padding="lg"
          className="space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--sem-blue-text)]">
                Resultado do Chefão
              </div>
              <h2 className="mt-1 text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {summary.acertos}/{summary.totalQuestoes} acertos ({summary.notaPct}%)
              </h2>
            </div>

            {summary.seloConquistado ? (
              <div className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-4 py-2 text-sm font-bold text-[var(--sem-green-text)]">
                <Award className="h-5 w-5" />
                Selo "{sprintPlan.marcoSprint.titulo}" Conquistado!
              </div>
            ) : (
              <div className="rounded-[var(--radius-md)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] px-4 py-2 text-xs text-[var(--sem-amber-text)]">
                Faltou pouco para os {boss.notaCorteSeloPct}% — seus erros já entraram no FSRS!
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Diagnóstico por Trilha
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {Object.entries(summary.diagnosticoPorTrilha).map(([trilhaId, stats]) => {
                const tr = getTrailById(trilhaId as TrailId);
                return (
                  <div
                    key={trilhaId}
                    className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-xs"
                  >
                    <div className="font-semibold text-[var(--text-primary)]">
                      {tr?.tituloCurto ?? trilhaId}
                    </div>
                    <div className="mt-1 font-mono text-[var(--text-secondary)]">
                      {stats.acertos}/{stats.total} acertos
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleRetry}
            >
              Tentar Novamente
            </Button>
            {summary.mistakesToPersist.length > 0 ? (
              <Link to="/revisao">
                <Button variant="primary" size="sm">
                  Revisar {summary.mistakesToPersist.length} Erro(s) no FSRS
                </Button>
              </Link>
            ) : (
              <Link to="/dominio">
                <Button variant="primary" size="sm">
                  Ver Selo no Painel de Domínio
                </Button>
              </Link>
            )}
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--text-secondary)] tabular-nums">
              Questão <strong className="text-[var(--text-primary)]">{questionIdx + 1}</strong> de{' '}
              <strong className="text-[var(--text-primary)]">{boss.questoes.length}</strong> •
              Respondidas: {answeredCount}/{boss.questoes.length}
            </span>
            <div className="w-44">
              <ProgressBar
                value={(answeredCount / boss.questoes.length) * 100}
                tone="blue"
                size="sm"
              />
            </div>
          </div>

          {currentQuestion ? (
            <CodeChallengeRunner
              key={currentQuestion.id}
              challenge={currentQuestion}
              suppressAutoPersist
              onAttemptComplete={(info) => {
                setOutcomes((prev) => {
                  if (prev[currentQuestion.id]) return prev;
                  return {
                    ...prev,
                    [currentQuestion.id]: {
                      questionId: currentQuestion.id,
                      correct: info.correct,
                      confidence: info.confidence,
                    },
                  };
                });
              }}
            />
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={questionIdx === 0}
              onClick={() => setQuestionIdx((i) => Math.max(0, i - 1))}
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
            >
              Questão anterior
            </Button>

            <div className="flex items-center gap-2">
              {questionIdx < boss.questoes.length - 1 ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setQuestionIdx((i) => Math.min(boss.questoes.length - 1, i + 1))}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Próxima questão
                </Button>
              ) : (
                <Button
                  variant="success"
                  size="sm"
                  disabled={!allAnswered || saving}
                  onClick={() => void handleFinishBoss()}
                >
                  {saving ? 'Calculando...' : 'Finalizar Chefão e Gerar Diagnóstico'}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
