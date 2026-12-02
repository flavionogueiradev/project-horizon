import { useMemo, useState } from 'react';
import { Code2, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/didactic/StatusBadge.tsx';
import { Button, Card, EmptyState, Tabs } from '../components/ui/index.ts';
import { BEECROWD_PROBLEMS } from '../content/catalog.ts';
import type { BeecrowdBlock } from '../schemas/beecrowd.schema.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';

const BLOCK_FILTERS: ('todos' | BeecrowdBlock)[] = ['todos', 'A', 'B', 'C', 'D', 'E', 'F'];

export function BeecrowdListPage() {
  const [priorityFilter, setPriorityFilter] = useState<'todos' | 'essencial' | 'reforco'>(
    'essencial',
  );
  const [blockFilter, setBlockFilter] = useState<'todos' | BeecrowdBlock>('todos');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pendente' | 'resolvido'>('todos');
  const { snapshot } = usePersistence();

  const progressMap = useMemo(
    () => new Map(snapshot.beecrowdProgress.map((p) => [p.problemId, p])),
    [snapshot.beecrowdProgress],
  );

  const essSolved = BEECROWD_PROBLEMS.filter(
    (p) => p.prioridade === 'essencial' && progressMap.get(p.id)?.status === 'resolvido',
  ).length;
  const refSolved = BEECROWD_PROBLEMS.filter(
    (p) => p.prioridade === 'reforco' && progressMap.get(p.id)?.status === 'resolvido',
  ).length;

  const filtered = BEECROWD_PROBLEMS.filter((p) => {
    if (priorityFilter !== 'todos' && p.prioridade !== priorityFilter) return false;
    if (blockFilter !== 'todos' && p.bloco !== blockFilter) return false;
    const st = progressMap.get(p.id)?.status ?? 'pendente';
    if (statusFilter === 'resolvido') return st === 'resolvido';
    if (statusFilter === 'pendente') return st !== 'resolvido';
    return true;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          Companheiro Beecrowd — 1º Período (C)
        </h1>
        <p className="text-sm text-[var(--text-secondary)] prose-66ch">
          44 problemas Iniciante organizados em 6 blocos (20 Essenciais + 24 Reforço) com Dicas
          em 3 Camadas e checklist de bordas para o seu 2º monitor.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          activeId={priorityFilter}
          onChange={(id) => setPriorityFilter(id as 'todos' | 'essencial' | 'reforco')}
          tabs={[
            { id: 'essencial', label: 'Essenciais', badge: `${essSolved}/20` },
            { id: 'reforco', label: 'Reforço', badge: `${refSolved}/24` },
            { id: 'todos', label: 'Todos', badge: BEECROWD_PROBLEMS.length },
          ]}
        />

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['todos', 'pendente', 'resolvido'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[32px] rounded-full border px-3 py-1 capitalize ${
                statusFilter === st
                  ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Filtro por Bloco A..F */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-[var(--text-muted)] mr-1">Bloco:</span>
        {BLOCK_FILTERS.map((blk) => (
          <button
            key={blk}
            type="button"
            onClick={() => setBlockFilter(blk)}
            className={`min-h-[30px] rounded-[var(--radius-sm)] border px-2.5 py-1 font-mono ${
              blockFilter === blk
                ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {blk === 'todos' ? 'Todos' : `Bloco ${blk}`}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Code2 className="h-5 w-5" />}
            title="Nenhum problema neste filtro"
            description="Ajuste o bloco, a prioridade ou o status para visualizar outros exercícios curados."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setPriorityFilter('todos');
                  setBlockFilter('todos');
                  setStatusFilter('todos');
                }}
              >
                Limpar filtros
              </Button>
            }
          />
        ) : (
          filtered.map((prob) => {
            const prog = progressMap.get(prob.id);
            const status = prog?.status ?? 'pendente';

            return (
              <Card
                key={prob.id}
                padding="md"
                className="flex flex-wrap items-center justify-between gap-3 hover:border-[var(--border-strong)]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[var(--sem-blue-text)]">
                      {prob.id}
                    </span>
                    <StatusBadge
                      variant={prob.prioridade === 'essencial' ? 'essencial' : 'reforco'}
                    />
                    <span className="text-xs text-[var(--text-muted)]">
                      Bloco {prob.bloco} • Lição {prob.microLicaoRef}
                    </span>
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {prob.titulo}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] prose-66ch">
                    {prob.conceitoPrincipal}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {status === 'resolvido' ? (
                    <StatusBadge variant="concluida" customLabel="Resolvido" />
                  ) : status === 'tentando' ? (
                    <StatusBadge variant="em_andamento" customLabel="Tentando" />
                  ) : null}

                  <Link to={`/beecrowd/${prob.id}`}>
                    <Button variant="primary" size="sm">
                      Abrir Apoio
                    </Button>
                  </Link>
                  <a
                    href={prob.urlOficial}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Abrir ${prob.id} no Beecrowd`}
                    className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
