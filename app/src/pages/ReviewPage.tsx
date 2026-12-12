import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, RotateCw } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { StatusBadge } from '../components/didactic/StatusBadge.tsx';
import { Button, ButtonLink, Card, EmptyState, ProgressBar } from '../components/ui/index.ts';
import { getTrailById } from '../content/catalog-index.ts';
import { getLessonCatalogItem } from '../content/lessons/index.ts';
import {
  buildDailyQueue,
  getSchedulingPreviews,
  type FsrsRatingNumber,
} from '../engines/fsrs/engine.ts';
import { shouldIgnorePageShortcut } from '../lib/keyboard.ts';
import type { TrailId } from '../schemas/lesson.schema.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';
import type { FsrsCardRecord } from '../storage/persistence-port.ts';
import { LoadingState } from '../components/ui/LoadingState.tsx';

const ORIGIN_LABEL: Record<string, string> = {
  base: 'Ideia da lição',
  hipercorrecao: 'Erro que você cometeu',
  autoexplicacao: 'Autoexplicação',
  vocabulario: 'Vocabulário PT ↔ EN',
};

export function ReviewPage() {
  const { snapshot, loading, port, refresh } = usePersistence();
  const [searchParams] = useSearchParams();
  const filterTrilha = (searchParams.get('trilha') as TrailId | null) ?? undefined;
  const forceGentle = searchParams.get('modo') === 'recuperacao';
  // Pedido explícito do aluno (ex.: revisar os erros do Chefão na hora).
  const incluirNovosDeHoje = searchParams.get('modo') === 'hoje';

  const [sessionQueue, setSessionQueue] = useState<FsrsCardRecord[]>([]);
  const [sessionMeta, setSessionMeta] = useState<{
    initialTotal: number;
    gentleRecoveryActive: boolean;
    hiddenBacklogCount: number;
    novosDeHoje: number;
  }>({ initialTotal: 0, gentleRecoveryActive: false, hiddenBacklogCount: 0, novosDeHoje: 0 });
  const [initializedKey, setInitializedKey] = useState<string | null>(null);

  const [revealed, setRevealed] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [requeuedCount, setRequeuedCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const filterKey = `${filterTrilha ?? 'all'}:${forceGentle ? 'gentle' : incluirNovosDeHoje ? 'hoje' : 'normal'}`;

  // Congelar a fila inicial da sessão quando carregar ou quando o filtro mudar
  useEffect(() => {
    if (loading) return;
    if (initializedKey === filterKey) return;

    const daily = buildDailyQueue(snapshot.fsrsCards, snapshot.settings, new Date(), {
      forceGentleRecovery: forceGentle,
      filterTrilha,
      reviewLogs: snapshot.reviewLogs,
      incluirNovosDeHoje,
    });

    setSessionQueue(daily.queue);
    setSessionMeta({
      initialTotal: daily.queue.length,
      gentleRecoveryActive: daily.gentleRecoveryActive,
      hiddenBacklogCount: daily.hiddenBacklogCount,
      novosDeHoje: daily.novosDeHoje,
    });
    setCompletedCount(0);
    setRequeuedCount(0);
    setRevealed(false);
    setInitializedKey(filterKey);
  }, [
    loading,
    initializedKey,
    filterKey,
    snapshot.fsrsCards,
    snapshot.settings,
    snapshot.reviewLogs,
    forceGentle,
    filterTrilha,
    incluirNovosDeHoje,
  ]);

  const currentCard = sessionQueue[0] ?? null;

  const previews = useMemo(
    () => (currentCard ? getSchedulingPreviews(currentCard) : []),
    [currentCard],
  );

  const handleRate = useCallback(
    async (rating: FsrsRatingNumber) => {
      if (!currentCard || isSubmittingRef.current) return;
      isSubmittingRef.current = true;
      setIsSubmitting(true);

      try {
        const updatedCard = await port.submitFsrsReview(currentCard.id, rating);

        setSessionQueue((prev) => {
          const [head, ...rest] = prev;
          if (!head) return [];
          // [1] Errei re-enfileira o card atualizado ao fim da sessão atual até o aluno acertar
          if (rating === 1) {
            return [...rest, updatedCard ?? head];
          }
          return rest;
        });

        if (rating === 1) {
          setRequeuedCount((c) => c + 1);
        } else {
          setCompletedCount((c) => c + 1);
        }

        setRevealed(false);
        await refresh();
      } finally {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [currentCard, port, refresh],
  );

  // Atalhos de teclado seguros: Space/Enter para virar; 1..4 para avaliar
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (shouldIgnorePageShortcut(e, { blockSpaceEnterOnInteractive: true })) return;
      if (!currentCard || isSubmittingRef.current) return;

      if (!revealed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setRevealed(true);
        return;
      }

      if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        void handleRate(Number(e.key) as FsrsRatingNumber);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentCard, revealed, handleRate]);

  const activeFilterTrail = filterTrilha ? getTrailById(filterTrilha) : undefined;

  if (loading || initializedKey !== filterKey) {
    return (
      <LoadingState label="Carregando sua revisão..." />
    );
  }

  if (snapshot.fsrsCards.length === 0) {
    const firstLesson = getLessonCatalogItem('M0.1')?.disponivel ? 'M0.1' : 'L1.3';
    return (
      <EmptyState
        icon={<RotateCw className="h-5 w-5" />}
        title="Sua Revisão ainda está vazia"
        description="Os cards aparecem quando você conclui uma lição ou erra um desafio. Cada um volta no dia certo para você não esquecer."
        action={
          <>
            <ButtonLink to={`/licao/${firstLesson}`} variant="primary">
              Ir para a lição {firstLesson}
            </ButtonLink>
            <ButtonLink to="/trilhas" variant="secondary">
              Ver Mapa de Sprints
            </ButtonLink>
          </>
        }
      />
    );
  }

  if (!currentCard) {
    const novosAmanha = incluirNovosDeHoje ? 0 : sessionMeta.novosDeHoje;
    return (
      <Card padding="lg" className="border-[var(--sem-green-border)] space-y-4">
        {filterTrilha ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-3 py-2 text-xs">
            <span className="text-[var(--text-primary)]">
              Filtro ativo: <strong>{activeFilterTrail?.tituloCurto ?? filterTrilha}</strong>
            </span>
            <Link to="/revisao" className="font-semibold text-[var(--sem-blue-text)] underline">
              Ver toda a fila
            </Link>
          </div>
        ) : null}

        <div className="flex items-center gap-2 text-[var(--sem-green-text)]">
          <CheckCircle2 className="h-6 w-6" />
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            {completedCount > 0
              ? 'Revisão de hoje concluída!'
              : 'Nada para revisar agora'}
          </h1>
        </div>
        <p className="text-sm text-[var(--text-secondary)] prose-66ch">
          {completedCount > 0
            ? `${completedCount} ${completedCount === 1 ? 'card revisado' : 'cards revisados'}${
                requeuedCount > 0
                  ? `, repetindo até acertar (${requeuedCount} ${requeuedCount === 1 ? 'vez' : 'vezes'})`
                  : ''
              }. Cada um já tem o próximo dia marcado.`
            : 'Seus cards ainda estão frescos na memória, ou você já chegou ao limite de revisões do dia.'}
          {novosAmanha > 0
            ? ` ${novosAmanha === 1 ? 'O card novo de hoje entra' : `Os ${novosAmanha} cards novos de hoje entram`} na fila amanhã: revisar no dia seguinte fixa mais do que agora.`
            : ''}
        </p>
        <div className="flex flex-wrap gap-2.5">
          {filterTrilha ? (
            <ButtonLink to="/revisao" variant="primary">
              Ver toda a fila
            </ButtonLink>
          ) : (
            <ButtonLink to="/" variant="primary">
              Voltar ao roteiro de hoje
            </ButtonLink>
          )}
          {novosAmanha > 0 ? (
            <ButtonLink to="/revisao?modo=hoje" variant="secondary">
              Revisar os de hoje mesmo assim
            </ButtonLink>
          ) : (
            <ButtonLink to="/dominio" variant="secondary">
              Ver Domínio Real
            </ButtonLink>
          )}
        </div>
      </Card>
    );
  }

  const totalSessionTarget = Math.max(1, sessionMeta.initialTotal);
  const currentPosition = Math.min(completedCount + 1, totalSessionTarget);
  const progressPct = Math.round((completedCount / totalSessionTarget) * 100);
  const trail = getTrailById(currentCard.trilha);

  return (
    <div className="space-y-4">
      {filterTrilha ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-4 py-2 text-xs">
          <span className="text-[var(--text-primary)]">
            Filtrando fila pela trilha:{' '}
            <strong>{activeFilterTrail?.tituloCurto ?? filterTrilha}</strong>
          </span>
          <Link to="/revisao" className="font-semibold text-[var(--sem-blue-text)] underline">
            Ver toda a fila
          </Link>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-[var(--text-secondary)] tabular-nums">
          Card <strong className="text-[var(--text-primary)]">{currentPosition}</strong> de{' '}
          <strong className="text-[var(--text-primary)]">{totalSessionTarget}</strong>
        </div>
        <div className="w-40">
          <ProgressBar value={progressPct} tone="green" size="sm" />
        </div>
      </div>

      {sessionMeta.gentleRecoveryActive ? (
        <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-4 py-3 text-xs text-[var(--text-primary)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sem-blue-text)]" />
          <span>
            <strong>Acumulou, e tudo bem.</strong> Hoje só os {sessionMeta.initialTotal} cards mais
            importantes. Os outros {sessionMeta.hiddenBacklogCount} ficam para os próximos dias.
          </span>
        </div>
      ) : null}

      {/* Cartão FSRS */}
      <Card padding="lg">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-2 py-0.5 text-xs font-medium text-[var(--sem-blue-text)]">
            {trail?.tituloCurto ?? currentCard.trilha}
          </span>
          <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
            {ORIGIN_LABEL[currentCard.origem] ?? currentCard.origem} • {currentCard.microLicaoRef}
          </span>
          {currentCard.altaPrioridade ? (
            <StatusBadge variant="em_treino" customLabel="Alta Prioridade" />
          ) : null}
        </div>

        <div className="mt-5 min-h-[96px] text-base sm:text-lg font-medium leading-relaxed text-[var(--text-primary)] prose-66ch">
          {currentCard.frente}
        </div>

        {!revealed ? (
          <div className="mt-6 border-t border-[var(--border-subtle)] pt-4 flex items-center justify-between gap-3">
            <span className="text-xs text-[var(--text-muted)]">
              Tente lembrar antes de virar. Atalho: barra de espaço.
            </span>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<RotateCw className="h-3.5 w-3.5" />}
              onClick={() => setRevealed(true)}
            >
              Mostrar resposta
            </Button>
          </div>
        ) : (
          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4 space-y-4">
            <div>
              <div className="eyebrow text-[var(--sem-green-text)]">
                Resposta
              </div>
              <p className="mt-1.5 text-sm sm:text-base leading-relaxed text-[var(--text-primary)] prose-66ch">
                {currentCard.verso}
              </p>
              {currentCard.explicacaoExtra ? (
                <p className="mt-2 text-xs text-[var(--text-secondary)] prose-66ch">
                  {currentCard.explicacaoExtra}
                </p>
              ) : null}
            </div>

            <div>
              <div className="mb-2 text-xs text-[var(--text-secondary)]">
                Como foi lembrar? Seja sincero: é isso que acerta o próximo dia. Atalhos: teclas 1 a 4.
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {previews.map((p) => {
                  const colorClasses =
                    p.rating === 1
                      ? 'hover:border-[var(--sem-coral)] text-[var(--sem-coral-text)]'
                      : p.rating === 2
                        ? 'hover:border-[var(--sem-amber)] text-[var(--sem-amber-text)]'
                        : p.rating === 3
                          ? 'hover:border-[var(--sem-blue)] text-[var(--sem-blue-text)]'
                          : 'hover:border-[var(--sem-green)] text-[var(--sem-green-text)]';

                  return (
                    <button
                      key={p.rating}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleRate(p.rating)}
                      className={`rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-left transition-colors disabled:opacity-50 ${colorClasses}`}
                    >
                      <div className="text-xs font-semibold">
                        [{p.rating}] {p.label}
                      </div>
                      <div className="mt-0.5 font-mono text-2xs text-[var(--text-muted)]">
                        {p.rating === 1 ? 'volta já, no fim' : p.intervalLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
