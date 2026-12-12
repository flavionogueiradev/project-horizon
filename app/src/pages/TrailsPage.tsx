import { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Clock, Lock, Shield, Wrench } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { StatusBadge } from '../components/didactic/StatusBadge.tsx';
import { Accordion, ButtonLink, Card, Tabs } from '../components/ui/index.ts';
import {
  EXTRA_TRAILS,
  GRADE_LESSON_COUNT,
  GRADE_TRAILS,
  SPRINTS,
} from '../content/catalog-index.ts';
import { getLessonCatalogItem } from '../content/lessons/index.ts';
import type { TrailId } from '../schemas/lesson.schema.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';

type ViewMode = 'sprints' | 'materias' | 'arsenal';

const ARSENAL = EXTRA_TRAILS.find((t) => t.id === 'arsenal');

/** A própria URL diz qual aba está aberta: ?trilha=<id>, ?ver=materias ou nada (Sprints). */
function resolveView(trilha: TrailId | null, ver: string | null): ViewMode {
  if (trilha && trilha === ARSENAL?.id) return 'arsenal';
  if (trilha || ver === 'materias') return 'materias';
  return 'sprints';
}

export function TrailsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const trilhaParam = searchParams.get('trilha') as TrailId | null;
  const viewMode = resolveView(trilhaParam, searchParams.get('ver'));
  const { snapshot, loading } = usePersistence();
  const trailCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [openSprints, setOpenSprints] = useState<Record<number, boolean>>({ 1: true });
  const [userToggledSprints, setUserToggledSprints] = useState(false);

  useEffect(() => {
    if (viewMode === 'materias' && trilhaParam) {
      trailCardRefs.current[trilhaParam]?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [viewMode, trilhaParam]);

  const progressMap = new Map(snapshot.lessonProgress.map((lp) => [lp.lessonId, lp]));
  const bossMap = new Map(snapshot.sprintBossResults.map((b) => [b.sprint, b]));

  // Determina qual Sprint está ativo (primeiro com lição ou Chefão pendente; null se todos concluídos)
  const activeSprintNum =
    SPRINTS.find((sp) => {
      const done = sp.licoesOrdenadas.filter(
        (id) => progressMap.get(id)?.status === 'concluida',
      ).length;
      const bossOk = bossMap.get(sp.sprint)?.seloConquistado;
      return done < sp.licoesOrdenadas.length || !bossOk;
    })?.sprint ?? null;

  const allSprintsCompleted = activeSprintNum === null;

  useEffect(() => {
    if (loading || userToggledSprints) return;
    const targetSprint = activeSprintNum ?? 4;
    setOpenSprints({
      1: targetSprint === 1,
      2: targetSprint === 2,
      3: targetSprint === 3,
      4: targetSprint === 4,
    });
  }, [loading, activeSprintNum, userToggledSprints]);

  function renderLessonRow(lessonId: string) {
    const meta = getLessonCatalogItem(lessonId);
    if (!meta) return null;
    const prog = progressMap.get(lessonId);
    const faltaAntes = (meta.depoisDe ?? []).filter(
      (id) => progressMap.get(id)?.status !== 'concluida',
    );

    return (
      <Link
        key={lessonId}
        to={`/licao/${lessonId}`}
        className={`flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border p-3.5 transition-colors ${
          meta.disponivel
            ? 'border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:border-[var(--sem-blue)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-inset)]/60 opacity-80 hover:border-[var(--border-strong)]'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span
            className={`mt-0.5 shrink-0 rounded px-2 py-0.5 font-mono text-xs font-bold ${
              meta.disponivel
                ? 'bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)] border border-[var(--sem-blue-border)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
            }`}
          >
            {meta.id}
          </span>
          <div className="min-w-0">
            <div className="text-sm font-medium text-[var(--text-primary)]">{meta.titulo}</div>
            <p className="prose-66ch mt-0.5 text-xs text-[var(--text-secondary)]">
              {meta.objetivoPratico}
            </p>
            <div className="mt-1 flex items-center gap-3 text-2xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {meta.tempoEstimadoMin} min
              </span>
              {meta.sprint !== null ? (
                <span>Sprint {meta.sprint}</span>
              ) : faltaAntes.length > 0 ? (
                <span>Faça antes: {faltaAntes.join(' e ')}</span>
              ) : (
                <span className="text-[var(--sem-green-text)]">Base pronta, pode entrar</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {prog?.status === 'concluida' ? (
            <StatusBadge variant="concluida" />
          ) : prog?.status === 'em_andamento' ? (
            <StatusBadge variant="em_andamento" customLabel={`Passo ${prog.passoAtual}/6`} />
          ) : meta.disponivel ? (
            <span className="rounded-full border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--sem-blue-text)]">
              Disponível
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-xs text-[var(--text-muted)]">
              <Lock className="h-3 w-3" />
              Indisponível
            </span>
          )}
        </div>
      </Link>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            Mapa do curso: {GRADE_LESSON_COUNT} lições da grade
            {ARSENAL ? ` + ${ARSENAL.totalLicoes} do Arsenal` : ''}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Na dúvida, siga os 4 Sprints na ordem: eles já misturam as {GRADE_TRAILS.length} matérias
            do jeito certo.
          </p>
        </div>

        <Tabs
          activeId={viewMode}
          onChange={(next) => {
            const mode = next as ViewMode;
            setSearchParams(
              mode === 'arsenal' && ARSENAL
                ? { trilha: ARSENAL.id }
                : mode === 'materias'
                  ? { ver: 'materias' }
                  : {},
              { replace: true },
            );
          }}
          tabs={[
            { id: 'sprints', label: 'Jornada em Sprints', badge: SPRINTS.length },
            { id: 'materias', label: 'Por matéria', badge: GRADE_TRAILS.length },
            ...(ARSENAL
              ? [{ id: 'arsenal', label: 'Arsenal', badge: ARSENAL.totalLicoes }]
              : []),
          ]}
        />
      </div>

      {viewMode === 'sprints' ? (
        <div className="space-y-4">
          {allSprintsCompleted ? (
            <Card variant="highlight" padding="md" className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm text-[var(--sem-green-text)]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <div>
                  <strong className="font-semibold text-[var(--text-primary)]">
                    Todos os 4 Sprints e Chefões foram concluídos!
                  </strong>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Mantenha a Revisão e o treino misto em dia e parta para o Arsenal.
                  </p>
                </div>
              </div>
              <ButtonLink to="/dominio" variant="secondary" size="sm">
                Ver Domínio Real
              </ButtonLink>
            </Card>
          ) : null}

          {SPRINTS.map((sp) => {
            const doneCount = sp.licoesOrdenadas.filter(
              (id) => progressMap.get(id)?.status === 'concluida',
            ).length;
            const remainingMin = sp.licoesOrdenadas.reduce((acc, id) => {
              if (progressMap.get(id)?.status === 'concluida') return acc;
              return acc + (getLessonCatalogItem(id)?.tempoEstimadoMin ?? 20);
            }, 0);
            const bossResult = bossMap.get(sp.sprint);
            const isActiveSprint = activeSprintNum === sp.sprint;
            const isSprintDone =
              doneCount === sp.licoesOrdenadas.length && Boolean(bossResult?.seloConquistado);

            return (
              <Accordion
                key={sp.sprint}
                open={Boolean(openSprints[sp.sprint])}
                onToggle={(nextOpen) => {
                  setUserToggledSprints(true);
                  setOpenSprints((prev) => ({ ...prev, [sp.sprint]: nextOpen }));
                }}
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    <span>{sp.titulo}</span>
                    {isActiveSprint ? (
                      <span className="rounded-full border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-2 py-0.5 text-2xs font-semibold text-[var(--sem-blue-text)]">
                        Sprint Ativo
                      </span>
                    ) : isSprintDone ? (
                      <span className="rounded-full border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-2 py-0.5 text-2xs font-semibold text-[var(--sem-green-text)]">
                        Concluído
                      </span>
                    ) : null}
                  </span>
                }
                subtitle={sp.objetivo}
                rightMeta={
                  <span className="font-mono tabular-nums">
                    {doneCount}/{sp.licoesOrdenadas.length} lições • ~{remainingMin} min
                  </span>
                }
              >
                <div className="space-y-4">
                  <div className="rounded-[var(--radius-sm)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-3.5 py-2 text-xs">
                    <span className="font-semibold text-[var(--sem-green-text)]">
                      Marco do Sprint:{' '}
                    </span>
                    <span className="text-[var(--text-primary)]">
                      {sp.marcoSprint.titulo}
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      {' '}
                      — {sp.marcoSprint.entregavelPratico}
                    </span>
                  </div>

                  <div className="space-y-2">{sp.licoesOrdenadas.map(renderLessonRow)}</div>

                  {/* Card do Chefão do Sprint no rodapé */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] p-3.5">
                    <div className="flex items-start gap-2.5">
                      <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sem-amber-text)]" />
                      <div>
                        <div className="text-xs font-bold text-[var(--sem-amber-text)]">
                          Chefão do Sprint {sp.sprint} — {sp.marcoSprint.titulo}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {bossResult?.seloConquistado
                            ? `Selo conquistado (${bossResult.melhorNotaPct}% de acerto)!`
                            : bossResult
                              ? `Melhor tentativa: ${bossResult.melhorNotaPct}% (meta ≥ 75% para Selo)`
                              : 'Simulado misto (6–8 questões) para consolidar o marco do Sprint.'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {bossResult?.seloConquistado ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--sem-green-text)]">
                          <Award className="h-3.5 w-3.5" />
                          Selo Obtido
                        </span>
                      ) : null}
                      <ButtonLink to={`/sprint/${sp.sprint}/boss`} variant="secondary" size="sm">
                        {bossResult ? 'Refazer Chefão' : 'Abrir Chefão'}
                      </ButtonLink>
                    </div>
                  </div>
                </div>
              </Accordion>
            );
          })}
        </div>
      ) : viewMode === 'arsenal' && ARSENAL ? (
        <div className="space-y-4">
          <Card variant="highlight" padding="md" className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 shrink-0 text-[var(--sem-green-text)]" />
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {ARSENAL.titulo}
              </h2>
            </div>
            <p className="prose-66ch text-sm text-[var(--text-secondary)]">
              São {ARSENAL.totalLicoes} técnicas que costumam ficar de fora do 1º período: prever se
              o código vai estourar o tempo, achar um valor em milhões sem olhar todos, depurar sem
              chute. Nada aqui é obrigatório nem atrasa a grade.
            </p>
            <p className="prose-66ch text-sm text-[var(--text-secondary)]">
              <strong className="font-medium text-[var(--text-primary)]">Quando entrar:</strong> a
              partir de vetores (A2.8). Cada lição avisa o que fazer antes e tem exercício no
              Laboratório. A maioria traz teste de carga: solução certa, mas lenta, é reprovada.
            </p>
            <div className="flex flex-wrap gap-2 pt-0.5">
              <ButtonLink to="/lab?aba=c&ex=C13" variant="secondary" size="sm">
                Exercícios do Arsenal no Lab
              </ButtonLink>
            </div>
          </Card>
          <div className="space-y-2">{ARSENAL.licoesIds.map(renderLessonRow)}</div>
        </div>
      ) : (
        <div className="space-y-4">
          {GRADE_TRAILS.map((tr) => {
            const isHighlighted = trilhaParam === tr.id;
            return (
              <div
                key={tr.id}
                ref={(el) => {
                  trailCardRefs.current[tr.id] = el;
                }}
                className="scroll-mt-16"
              >
                <Card
                  variant={isHighlighted ? 'highlight' : 'default'}
                  padding="md"
                >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                      Trilha {tr.ordem} — {tr.titulo}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {tr.disciplinaOficial}
                      {tr.cargaHoraria ? ` • ${tr.cargaHoraria}h` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {tr.totalLicoes} lições
                  </span>
                </div>
                <div className="space-y-2">{tr.licoesIds.map(renderLessonRow)}</div>
              </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
