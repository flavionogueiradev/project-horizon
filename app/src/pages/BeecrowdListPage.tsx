import { useMemo, useState } from 'react';
import { Code2, ExternalLink } from 'lucide-react';
import { StatusBadge } from '../components/didactic/StatusBadge.tsx';
import { Button, ButtonLink, Card, EmptyState, Tabs } from '../components/ui/index.ts';
import { BEECROWD_INDEX } from '../content/catalog-index.ts';
import type { BeecrowdBlock } from '../schemas/beecrowd.schema.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';

const BLOCK_FILTERS: ('todos' | BeecrowdBlock)[] = ['todos', 'A', 'B', 'C', 'D', 'E', 'F'];

const BLOCK_LABEL: Record<BeecrowdBlock, string> = {
  A: 'Entrada, saída e contas',
  B: 'Divisão inteira e resto',
  C: 'Decisões (if e switch)',
  D: 'Repetição com for',
  E: 'Repetição com while',
  F: 'Vetores',
};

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

  const essSolved = BEECROWD_INDEX.filter(
    (p) => p.prioridade === 'essencial' && progressMap.get(p.id)?.status === 'resolvido',
  ).length;
  const refSolved = BEECROWD_INDEX.filter(
    (p) => p.prioridade === 'reforco' && progressMap.get(p.id)?.status === 'resolvido',
  ).length;

  const filtered = BEECROWD_INDEX.filter((p) => {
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
          Beecrowd: problemas de verdade em C
        </h1>
        <p className="text-sm text-[var(--text-secondary)] prose-66ch">
          {BEECROWD_INDEX.length} problemas, cada um ligado à lição que ensina o que ele pede. Faça os 20
          essenciais primeiro; o reforço é para quando um assunto ainda estiver bambo.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          activeId={priorityFilter}
          onChange={(id) => setPriorityFilter(id as 'todos' | 'essencial' | 'reforco')}
          tabs={[
            { id: 'essencial', label: 'Essenciais', badge: `${essSolved}/20` },
            { id: 'reforco', label: 'Reforço', badge: `${refSolved}/24` },
            { id: 'todos', label: 'Todos', badge: BEECROWD_INDEX.length },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filtrar por status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'todos' | 'pendente' | 'resolvido')}
            className="min-h-[34px] rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          >
            <option value="todos">Todos</option>
            <option value="pendente">Faltam resolver</option>
            <option value="resolvido">Já resolvidos</option>
          </select>

          <select
            aria-label="Filtrar por assunto"
            value={blockFilter}
            onChange={(e) => setBlockFilter(e.target.value as 'todos' | BeecrowdBlock)}
            className="min-h-[34px] rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
          >
            {BLOCK_FILTERS.map((blk) => (
              <option key={blk} value={blk}>
                {blk === 'todos' ? 'Todos os assuntos' : BLOCK_LABEL[blk]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Code2 className="h-5 w-5" />}
            title="Nenhum problema neste filtro"
            description="Troque o assunto ou a situação para ver outros problemas."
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
                className="flex flex-wrap items-center justify-between gap-3 hover:border-[var(--border-strong)] transition-colors"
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
                      {BLOCK_LABEL[prob.bloco]} • Lição {prob.microLicaoRef}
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

                  <ButtonLink to={`/beecrowd/${prob.id}`} variant="primary" size="sm">
                    Abrir
                  </ButtonLink>
                  <a
                    href={prob.urlOficial}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Abrir ${prob.id} no Beecrowd`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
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
