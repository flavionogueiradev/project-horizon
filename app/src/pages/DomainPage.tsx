import { useMemo, useState } from 'react';
import { Award, Download, RotateCw, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/didactic/StatusBadge.tsx';
import { Button, Card, ProgressBar } from '../components/ui/index.ts';
import { BEECROWD_PROBLEMS, OWN_CHALLENGES, SPRINTS, TRAILS } from '../content/catalog.ts';
import { computeDomainMetrics } from '../engines/metrics/engine.ts';
import { exportAndDownloadBackup } from '../storage/backup.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';

export function DomainPage() {
  const { snapshot, port, refresh } = usePersistence();
  const [trapFilter, setTrapFilter] = useState<'todas' | 'superada' | 'ativa'>('todas');

  const metrics = useMemo(
    () =>
      computeDomainMetrics({
        trails: TRAILS,
        beecrowdProblems: BEECROWD_PROBLEMS,
        lessonProgress: snapshot.lessonProgress,
        beecrowdProgress: snapshot.beecrowdProgress,
        fsrsCards: snapshot.fsrsCards,
        trapsVault: snapshot.trapsVault,
        studySessions: snapshot.studySessions,
        settings: snapshot.settings,
        challengeProgress: snapshot.challengeProgress,
        reviewLogs: snapshot.reviewLogs,
        ownChallenges: OWN_CHALLENGES,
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            Painel de Domínio Real (1º Período)
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            5 indicadores objetivos de preparo para provas, Beecrowd e monitoria (zero XP vazio).
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Download className="h-3.5 w-3.5" />}
          onClick={() => {
            void exportAndDownloadBackup(port).then(() => refresh());
          }}
        >
          Exportar JSON
        </Button>
      </div>

      {/* Indicadores 1 e 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card padding="lg">
          <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            1. Placar Beecrowd
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-sm text-[var(--text-secondary)]">Núcleo Essencial</span>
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
            <span>Reforço Opcional</span>
            <span className="font-mono tabular-nums">
              {metrics.beecrowd.reforcoResolvidos} / {metrics.beecrowd.reforcoTotal}
            </span>
          </div>

          <div className="mt-3 border-t border-[var(--border-subtle)] pt-3 flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">Autonomia em C (sem Camada 3):</span>
            <span className="font-mono font-semibold text-[var(--sem-green-text)] tabular-nums">
              {metrics.beecrowd.autonomiaCPct === null
                ? '— (resolva 1 problema)'
                : `${metrics.beecrowd.autonomiaCPct}%`}
            </span>
          </div>
        </Card>

        <Card padding="lg">
          <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            2. Termômetro "Pronto para Monitoria"
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-sm text-[var(--text-secondary)]">Índice composto</span>
            <span className="font-mono text-lg font-bold text-[var(--sem-green-text)] tabular-nums">
              {metrics.termometroMonitoriaPct}%
            </span>
          </div>
          <div className="mt-1.5">
            <ProgressBar value={metrics.termometroMonitoriaPct} tone="green" />
          </div>
          <p className="mt-3 text-xs text-[var(--text-secondary)]">
            Combina Domínio de Lógica (35%), Algoritmos I em C (35%), Vocabulário PT↔EN real (15%)
            e Autoexplicações ({metrics.autoexplicacoesConcluidas}/{metrics.totalLicoesSistema}).
          </p>
        </Card>
      </div>

      {/* Indicadores 3 e 4 (com ações reais por trilha) */}
      <Card padding="lg">
        <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
          3. Mapa de Domínio & 4. Saúde da Memória por Trilha (R médio)
        </div>
        <div className="mt-4 space-y-3.5">
          {metrics.trilhas.map((t) => (
            <div
              key={t.trilha}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3 last:border-b-0 last:pb-0"
            >
              <div className="min-w-[180px]">
                <div className="text-sm font-medium text-[var(--text-primary)]">
                  {t.tituloCurto}
                </div>
                <div className="text-xs text-[var(--text-muted)] tabular-nums">
                  {t.licoesConcluidas}/{t.totalLicoes} lições • {t.cardsAtivos} cards FSRS ativos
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
                      : 'Sem cards ativos'
                  }
                />
                {t.memoriaStatus === 'esfriando' || t.memoriaStatus === 'pedindo_revisao' ? (
                  <Link to={`/revisao?trilha=${t.trilha}`}>
                    <Button variant="secondary" size="sm">
                      Revisar trilha
                    </Button>
                  </Link>
                ) : t.dominioPct === 0 ? (
                  <Link to={`/trilhas?trilha=${t.trilha}`}>
                    <Button variant="ghost" size="sm">
                      Iniciar
                    </Button>
                  </Link>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Selos dos 4 Marcos de Sprint */}
      <Card padding="lg">
        <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
          Selos de Marco de Sprint (Chefões ≥ 75%)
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
                <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                  {res ? `Melhor nota: ${res.melhorNotaPct}%` : 'Não realizado'}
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
            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              5. Cofre de Armadilhas Superadas
            </div>
            <div className="mt-0.5 text-sm font-semibold text-[var(--text-primary)] tabular-nums">
              {metrics.armadilhasSuperadas} superadas • {metrics.armadilhasEmTreino} em treino
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {metrics.armadilhasEmTreino > 0 ? (
              <Link to="/revisao">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<RotateCw className="h-3.5 w-3.5 text-[var(--sem-amber-text)]" />}
                >
                  Treinar armadilhas no FSRS
                </Button>
              </Link>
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
              Nenhuma armadilha registrada ainda neste filtro. Ao errar um desafio ou salvar um
              aprendizado do Beecrowd, ele entra aqui e vira "Superada" após 2 acertos em dias
              distintos no FSRS.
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
                  {Math.min(2, trap.acertosConsecutivosFSRS)}/2 FSRS
                </span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
