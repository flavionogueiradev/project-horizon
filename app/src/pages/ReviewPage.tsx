import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, RotateCw } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { StatusBadge } from '../components/didactic/StatusBadge.tsx';
import { Button, Card, EmptyState, ProgressBar } from '../components/ui/index.ts';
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

const ORIGIN_LABEL: Record<string, string> = {
  base: 'Card-Base da Lição',
  hipercorrecao: 'Hipercorreção (Erro)',
  autoexplicacao: 'Autoexplicação',
  vocabulario: 'Vocabulário PT ↔ EN',
};

export function ReviewPage() {
  const { snapshot, loading, port, refresh } = usePersistence();
  const [searchParams] = useSearchParams();
  const filterTrilha = (searchParams.get('trilha') as TrailId | null) ?? undefined;
  const forceGentle = searchParams.get('modo') === 'recuperacao';

  const [sessionQueue, setSessionQueue] = useState<FsrsCardRecord[]>([]);
  const [sessionMeta, setSessionMeta] = useState<{
    initialTotal: number;
    gentleRecoveryActive: boolean;
    hiddenBacklogCount: number;
  }>({ initialTotal: 0, gentleRecoveryActive: false, hiddenBacklogCount: 0 });
  const [initializedKey, setInitializedKey] = useState<string | null>(null);

  const [revealed, setRevealed] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [requeuedCount, setRequeuedCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const filterKey = `${filterTrilha ?? 'all'}:${forceGentle ? 'gentle' : 'normal'}`;

  // Congelar a fila inicial da sessão quando carregar ou quando o filtro mudar
  useEffect(() => {
    if (loading) return;
    if (initializedKey === filterKey) return;

    const daily = buildDailyQueue(snapshot.fsrsCards, snapshot.settings, new Date(), {
      forceGentleRecovery: forceGentle,
      filterTrilha,
      reviewLogs: snapshot.reviewLogs,
    });

    setSessionQueue(daily.queue);
    setSessionMeta({
      initialTotal: daily.queue.length,
      gentleRecoveryActive: daily.gentleRecoveryActive,
      hiddenBacklogCount: daily.hiddenBacklogCount,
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
      <div className="py-12 text-center text-sm text-[var(--text-secondary)]">
        Carregando fila de revisão FSRS...
      </div>
    );
  }

  if (snapshot.fsrsCards.length === 0) {
    const firstLesson = getLessonCatalogItem('M0.1')?.disponivel ? 'M0.1' : 'L1.3';
    return (
      <EmptyState
        icon={<RotateCw className="h-5 w-5" />}
        title="Sua fila de Revisão Espaçada (FSRS) ainda está vazia"
        description="Para evitar revisões sem contexto, os cards são destravados ao concluir uma micro-lição ou ao registrar erros nos desafios."
        action={
          <>
            <Link to={`/licao/${firstLesson}`}>
              <Button variant="primary">Ir para Micro-lição {firstLesson}</Button>
            </Link>
            <Link to="/trilhas">
              <Button variant="secondary">Ver Mapa de Sprints</Button>
            </Link>
          </>
        }
      />
    );
  }

  if (!currentCard) {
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
              ? 'Sessão FSRS concluída por hoje!'
              : 'Nenhum card vencido na fila neste momento'}
          </h1>
        </div>
        <p className="text-sm text-[var(--text-secondary)] prose-66ch">
          {completedCount > 0
            ? `Você concluiu ${completedCount} card(s) hoje${
                requeuedCount > 0 ? ` (com ${requeuedCount} reforço(s) reaprendido(s) na sessão)` : ''
              }. Os próximos intervalos já foram agendados para manter 90% de retenção.`
            : 'Seus cards já estão dentro do intervalo ideal de memória ou atingiram o teto diário anti-burnout.'}
        </p>
        <div className="flex flex-wrap gap-2.5">
          {filterTrilha ? (
            <Link to="/revisao">
              <Button variant="primary">Ver toda a fila</Button>
            </Link>
          ) : (
            <Link to="/">
              <Button variant="primary">Voltar para a Home</Button>
            </Link>
          )}
          <Link to="/dominio">
            <Button variant="secondary">Ver Painel de Domínio</Button>
          </Link>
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
          <strong className="text-[var(--text-primary)]">{totalSessionTarget}</strong> • Fila
          Intercalada ({sessionQueue.length} restante{sessionQueue.length === 1 ? '' : 's'})
        </div>
        <div className="w-40">
          <ProgressBar value={progressPct} tone="green" size="sm" />
        </div>
      </div>

      {sessionMeta.gentleRecoveryActive ? (
        <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-4 py-3 text-xs text-[var(--text-primary)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sem-blue-text)]" />
          <span>
            <strong>Modo Recuperação Gentil ativo:</strong> selecionamos apenas os{' '}
            {sessionMeta.initialTotal} cards mais críticos de hoje (
            {sessionMeta.hiddenBacklogCount} restantes foram suavizados para os próximos dias).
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
              Tente lembrar mentalmente antes de virar (Atalho: Space ou Enter)
            </span>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<RotateCw className="h-3.5 w-3.5" />}
              onClick={() => setRevealed(true)}
            >
              Mostrar Resposta
            </Button>
          </div>
        ) : (
          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4 space-y-4">
            <div>
              <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-green-text)]">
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
                Como foi lembrar disso? (Atalhos 1 a 4 — [1] Errei volta para o fim desta sessão)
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
                      <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                        {p.rating === 1 ? 'volta nesta sessão' : p.intervalLabel}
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
