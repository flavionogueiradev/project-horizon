import { useMemo, useState } from 'react';
import { Award, RotateCw, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/didactic/StatusBadge.tsx';
import { ButtonLink, Card, ProgressBar } from '../components/ui/index.ts';
import { BEECROWD_INDEX, CHALLENGE_INDEX, SPRINTS, TRAILS } from '../content/catalog-index.ts';
import { computeDomainMetrics } from '../engines/metrics/engine.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';

export function DomainPage() {
  const { snapshot } = usePersistence();
  const [trapFilter, setTrapFilter] = useState<'todas' | 'superada' | 'ativa'>('todas');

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

  const filteredTraps = snapshot.trapsVault.filter((t) => {
    if (trapFilter === 'todas') return true;
    return t.status === trapFilter;
  });

  const bossResultBySprint = new Map(
    snapshot.sprintBossResults.map((b) => [b.sprint, b]),
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          Domínio Real
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          O que você já sabe fazer de verdade e o que está esfriando. Só conta o que foi praticado.
        </p>
      </div>

      {/* Indicadores 1 e 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card padding="lg">
          <div className="eyebrow text-[var(--text-muted)]">
            Problemas do Beecrowd
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-sm text-[var(--text-secondary)]">Essenciais resolvidos</span>
            <span className="font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
              {metrics.beecrowd.essenciaisResolvidos} / {metrics.beecrowd.essenciaisTotal}
            </span>
          </div>
          <div className="mt-1.5">
            <ProgressBar
              value={
                (metrics.beecrowd.essenciaisResolvidos / metrics.beecrowd.essenciaisTotal) * 100
              }
              tone="blue"
            />
          </div>

          <div className="mt-3 flex items-baseline justify-between text-xs text-[var(--text-secondary)]">
            <span>Reforço (opcional)</span>
            <span className="font-mono tabular-nums">
              {metrics.beecrowd.reforcoResolvidos} / {metrics.beecrowd.reforcoTotal}
            </span>
          </div>

          <div className="mt-3 border-t border-[var(--border-subtle)] pt-3 flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">Resolvidos sem abrir a última dica</span>
            <span className="font-mono font-semibold text-[var(--sem-green-text)] tabular-nums">
              {metrics.beecrowd.autonomiaCPct === null
                ? 'resolva o primeiro'
                : `${metrics.beecrowd.autonomiaCPct}%`}
            </span>
          </div>
        </Card>

        <Card padding="lg">
          <div className="eyebrow text-[var(--text-muted)]">
            Quão pronto você está para ensinar
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-sm text-[var(--text-secondary)]">Termômetro geral</span>
            <span className="font-mono text-lg font-bold text-[var(--sem-green-text)] tabular-nums">
              {metrics.termometroMonitoriaPct}%
            </span>
          </div>
          <div className="mt-1.5">
            <ProgressBar value={metrics.termometroMonitoriaPct} tone="green" />
          </div>
          <p className="mt-3 text-xs text-[var(--text-secondary)]">
            Soma seu domínio de Lógica (35%) e de Algoritmos (35%), o vocabulário (15%) e as lições
            que você explicou com suas palavras (15%): {metrics.autoexplicacoesConcluidas} de{' '}
            {metrics.totalLicoesSistema} até agora.
          </p>
        </Card>
      </div>

      {/* Indicadores 3 e 4 (com ações reais por trilha) */}
      <Card padding="lg">
        <div className="eyebrow text-[var(--text-muted)]">
          Por matéria: o que você domina e o que está na memória
        </div>
        <div className="mt-4 space-y-3.5">
          {metrics.trilhas.map((t) => (
            <div
              key={t.trilha}
              className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] pb-3 last:border-b-0 last:pb-0"
            >
              <div className="md:min-w-[180px]">
                <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                  {t.tituloCurto}
                  {t.extra ? (
                    <span
                      title="Além da grade: não entra no termômetro nem nos totais"
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-2xs font-normal text-[var(--text-muted)]"
                    >
                      além da grade
                    </span>
                  ) : null}
                </div>
                <div className="text-xs text-[var(--text-muted)] tabular-nums">
                  {t.licoesConcluidas}/{t.totalLicoes} lições
                  {t.totalPraticas > 0 ? ` • ${t.praticasConcluidas}/${t.totalPraticas} práticas` : ''}
                  {` • ${t.cardsAtivos} cards na Revisão`}
                </div>
              </div>

              <div className="flex flex-1 items-center gap-3">
                <ProgressBar value={t.dominioPct} tone="blue" className="flex-1" />
                <span className="w-10 text-right font-mono text-xs font-bold tabular-nums">
                  {t.dominioPct}%
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  variant={t.memoriaStatus}
                  customLabel={
                    t.memoriaMediaR !== null
                      ? `${
                          t.memoriaStatus === 'fresco'
                            ? 'Fresco'
                            : t.memoriaStatus === 'pedindo_revisao'
                              ? 'Pedindo revisão'
                              : 'Esfriando'
                        } (${Math.round(t.memoriaMediaR * 100)}%)`
                      : 'Sem cards ainda'
                  }
                />
                {t.memoriaStatus === 'esfriando' || t.memoriaStatus === 'pedindo_revisao' ? (
                  <ButtonLink to={`/revisao?trilha=${t.trilha}`} variant="secondary" size="sm">
                    Revisar
                  </ButtonLink>
                ) : t.dominioPct === 0 ? (
                  <ButtonLink to={`/trilhas?trilha=${t.trilha}`} variant="ghost" size="sm">
                    Começar
                  </ButtonLink>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Selos dos 4 Marcos de Sprint */}
      <Card padding="lg">
        <div className="eyebrow text-[var(--text-muted)]">
          Selos dos Chefões (75% ou mais)
        </div>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SPRINTS.map((sp) => {
            const res = bossResultBySprint.get(sp.sprint);
            const earned = Boolean(res?.seloConquistado);
            return (
              <Link
                key={sp.sprint}
                to={`/sprint/${sp.sprint}/boss`}
                className={`rounded-[var(--radius-md)] border p-3.5 transition-colors ${
                  earned
                    ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span
                    className={
                      earned ? 'text-[var(--sem-green-text)]' : 'text-[var(--text-secondary)]'
                    }
                  >
                    Sprint {sp.sprint}
                  </span>
                  {earned ? (
                    <Award className="h-4 w-4 text-[var(--sem-green-text)]" />
                  ) : (
                    <Shield className="h-4 w-4 text-[var(--text-muted)]" />
                  )}
                </div>
                <div className="mt-1 text-xs font-medium text-[var(--text-primary)]">
                  {sp.marcoSprint.titulo}
                </div>
                <div className="mt-1 font-mono text-2xs text-[var(--text-muted)]">
                  {res ? `Melhor nota: ${res.melhorNotaPct}%` : 'Ainda não feito'}
                </div>
              </Link>
            );
          })}
        </div>
      </Card>

      {/* Indicador 5: Cofre de Armadilhas Superadas */}
      <Card padding="lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="eyebrow text-[var(--text-muted)]">
              Cofre de Armadilhas
            </div>
            <div className="mt-0.5 text-sm font-semibold text-[var(--text-primary)] tabular-nums">
              {metrics.armadilhasSuperadas} superadas • {metrics.armadilhasEmTreino} em treino
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              São os seus erros. Cada um é superado com 2 acertos em dias diferentes; um
              &quot;Errei&quot; zera a conta.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {metrics.armadilhasEmTreino > 0 ? (
              <ButtonLink
                to="/revisao"
                variant="secondary"
                size="sm"
                leftIcon={<RotateCw className="h-3.5 w-3.5 text-[var(--sem-amber-text)]" />}
              >
                Treinar armadilhas na Revisão
              </ButtonLink>
            ) : null}

            <div className="flex gap-1.5 text-xs">
              {(
                [
                  { id: 'todas', label: 'Todas' },
                  { id: 'superada', label: 'Superadas' },
                  { id: 'ativa', label: 'Em treino' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTrapFilter(f.id)}
                  className={`rounded-full border px-3 py-1 ${
                    trapFilter === f.id
                      ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {filteredTraps.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-3">
              Nada por aqui ainda. Quando você erra um desafio ou guarda uma armadilha do Beecrowd,
              ela aparece aqui e volta na Revisão até você superar.
            </p>
          ) : (
            filteredTraps.map((trap) => (
              <div
                key={trap.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      variant={trap.status === 'superada' ? 'superada' : 'em_treino'}
                    />
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {trap.tituloArmadilha}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[var(--text-secondary)]">
                    {trap.origemRef} — {trap.erroCometido}
                  </div>
                </div>

                <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                  {Math.min(2, trap.acertosConsecutivosFSRS)}/2 acertos
                </span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
