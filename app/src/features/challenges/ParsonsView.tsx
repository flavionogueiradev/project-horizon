import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import {
  evaluateParsons,
  shuffleParsonsBlocksDeterministic,
  type ChallengeEvaluationResult,
  type ConfidenceLevel,
} from '../../engines/code-challenge/engine.ts';
import type { OwnChallenge } from '../../schemas/challenge.schema.ts';

interface ParsonsViewProps {
  challenge: Extract<OwnChallenge, { tipo: 'parsons' }>;
  onMistake: (erro: string, altaPrioridade: boolean, confidence?: ConfidenceLevel) => Promise<void>;
  onSuccess: (tentativas: number, concluidoComCerteza: boolean) => Promise<void>;
}

export function ParsonsView({
  challenge,
  onMistake,
  onSuccess,
}: ParsonsViewProps) {
  const shuffledBlocks = useMemo(
    () =>
      shuffleParsonsBlocksDeterministic(
        challenge.id,
        challenge.payload.blocos,
        challenge.payload.ordemCorretaIds,
      ),
    [challenge.id, challenge.payload.blocos, challenge.payload.ordemCorretaIds],
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [result, setResult] = useState<ChallengeEvaluationResult | null>(null);

  const blocksById = new Map(shuffledBlocks.map((b) => [b.id, b]));
  const availableBlocks = shuffledBlocks.filter((b) => !selectedIds.includes(b.id));

  function addBlock(id: string) {
    setSelectedIds((prev) => [...prev, id]);
    setFocusedBlockId(id);
    setResult(null);
  }

  function removeBlock(id: string) {
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    if (focusedBlockId === id) setFocusedBlockId(null);
    setResult(null);
  }

  function moveBlock(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= selectedIds.length) return;
    setSelectedIds((prev) => {
      const next = [...prev];
      const tmp = next[index];
      next[index] = next[target];
      next[target] = tmp;
      return next;
    });
    setResult(null);
  }

  async function handleValidate() {
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    const evalRes = evaluateParsons(
      challenge.payload,
      selectedIds,
      challenge.feedbackErroComum,
    );
    setResult(evalRes);
    if (evalRes.correto) {
      await onSuccess(nextAttempts, false);
    } else {
      await onMistake('Ordem ou bloco distrator no Parsons', false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div>
        <div className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
          Banco de blocos disponíveis (clique para montar)
        </div>
        <div className="space-y-2">
          {availableBlocks.length === 0 ? (
            <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--border-subtle)] p-3 text-xs text-[var(--text-muted)]">
              Todos os blocos foram movidos para a montagem.
            </div>
          ) : (
            availableBlocks.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => addBlock(b.id)}
                className="w-full min-h-[38px] flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-left font-mono text-xs text-[var(--text-primary)] hover:border-[var(--sem-blue)]"
              >
                <span className="whitespace-pre-wrap">{b.codigo}</span>
                <Plus className="h-3.5 w-3.5 shrink-0 text-[var(--sem-blue-text)]" />
              </button>
            ))
          )}
        </div>
      </div>

      <div>
        <div className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-green-text)]">
          Sua sequência montada (selecione e use ↑ / ↓ para ordenar)
        </div>
        <div className="min-h-[140px] space-y-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
          {selectedIds.length === 0 ? (
            <div className="py-6 text-center text-xs text-[var(--text-muted)]">
              Adicione os blocos na ordem correta da lógica.
            </div>
          ) : (
            selectedIds.map((id, idx) => {
              const block = blocksById.get(id);
              if (!block) return null;
              const isFocused = focusedBlockId === id;
              return (
                <div
                  key={id}
                  tabIndex={0}
                  onFocus={() => setFocusedBlockId(id)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      moveBlock(idx, -1);
                    } else if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      moveBlock(idx, 1);
                    } else if (e.key === 'Delete' || e.key === 'Backspace') {
                      e.preventDefault();
                      removeBlock(id);
                    }
                  }}
                  style={{ paddingLeft: `${10 + (block.indentacao ?? 0) * 14}px` }}
                  className={`flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-2.5 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--sem-blue)] ${
                    isFocused
                      ? 'border-[var(--sem-blue)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <span className="font-mono text-xs text-[var(--text-primary)] whitespace-pre-wrap">
                    <span className="mr-2 text-[var(--text-muted)]">{idx + 1}.</span>
                    {block.codigo}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label="Mover para cima"
                      disabled={idx === 0}
                      onClick={() => moveBlock(idx, -1)}
                      className="flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Mover para baixo"
                      disabled={idx === selectedIds.length - 1}
                      onClick={() => moveBlock(idx, 1)}
                      className="flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Remover bloco"
                      onClick={() => removeBlock(id)}
                      className="flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] text-[var(--sem-coral-text)] hover:bg-[var(--sem-coral-bg)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => void handleValidate()}
            className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
          >
            Validar Sequência
          </button>
          {selectedIds.length === 0 ? (
            <span className="text-xs text-[var(--text-muted)]">
              Adicione ao menos um bloco à sequência montada para validar.
            </span>
          ) : null}
        </div>

        {result ? (
          <div
            className={`mt-3 rounded-[var(--radius-md)] border p-3 text-xs ${
              result.correto
                ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                : 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
            }`}
          >
            {result.feedback}
          </div>
        ) : null}
      </div>
    </div>
  );
}
