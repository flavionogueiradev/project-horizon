import { Play } from 'lucide-react';
import { Button, Card } from '../../components/ui/index.ts';
import { TRAILS } from '../../content/catalog-index.ts';
import type { TrailId } from '../../schemas/lesson.schema.ts';

export type TrainingScope = 'estudado' | 'tudo';

export const TRAINING_SIZES = [5, 10, 15] as const;

interface TrainingSetupProps {
  quantidade: number;
  onQuantidade: (n: number) => void;
  escopo: TrainingScope;
  onEscopo: (e: TrainingScope) => void;
  /** Quantas questões há por matéria no escopo atual. */
  porTrilha: Map<TrailId, number>;
  desligadas: ReadonlySet<TrailId>;
  onAlternarTrilha: (id: TrailId) => void;
  /** Questões que sobram depois dos filtros. */
  disponiveis: number;
  licoesEstudadas: number;
  onComecar: () => void;
}

function chipClass(active: boolean): string {
  return `min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
    active
      ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
  }`;
}

export function TrainingSetup({
  quantidade,
  onQuantidade,
  escopo,
  onEscopo,
  porTrilha,
  desligadas,
  onAlternarTrilha,
  disponiveis,
  licoesEstudadas,
  onComecar,
}: TrainingSetupProps) {
  const total = Math.min(quantidade, disponiveis);

  return (
    <Card variant="highlight" padding="lg" className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Treino misto</h1>
        <p className="prose-66ch mt-1 text-sm text-[var(--text-secondary)]">
          Questões de matérias diferentes, embaralhadas. Parece mais difícil do que repetir um
          assunto só, e é por isso que funciona: você treina descobrir qual técnica usar, como na
          prova.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold text-[var(--text-primary)]">
          Quantas questões?
        </legend>
        <div className="flex flex-wrap gap-2">
          {TRAINING_SIZES.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={quantidade === n}
              onClick={() => onQuantidade(n)}
              className={chipClass(quantidade === n)}
            >
              {n}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold text-[var(--text-primary)]">De onde?</legend>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={escopo === 'estudado'}
            disabled={licoesEstudadas === 0}
            onClick={() => onEscopo('estudado')}
            className={`${chipClass(escopo === 'estudado')} disabled:opacity-50`}
          >
            Só o que já estudei ({licoesEstudadas} {licoesEstudadas === 1 ? 'lição' : 'lições'})
          </button>
          <button
            type="button"
            aria-pressed={escopo === 'tudo'}
            onClick={() => onEscopo('tudo')}
            className={chipClass(escopo === 'tudo')}
          >
            Tudo, para me testar
          </button>
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold text-[var(--text-primary)]">Matérias</legend>
        <div className="flex flex-wrap gap-2">
          {TRAILS.filter((t) => (porTrilha.get(t.id) ?? 0) > 0).map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={!desligadas.has(t.id)}
              onClick={() => onAlternarTrilha(t.id)}
              className={chipClass(!desligadas.has(t.id))}
            >
              {t.tituloCurto} · {porTrilha.get(t.id)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          size="md"
          disabled={total === 0}
          leftIcon={<Play className="h-4 w-4" />}
          onClick={onComecar}
        >
          {total === 0
            ? 'Escolha pelo menos uma matéria'
            : `Começar com ${total} ${total === 1 ? 'questão' : 'questões'}`}
        </Button>
        {total > 0 && total < quantidade ? (
          <span className="text-xs text-[var(--text-muted)]">
            Só há {disponiveis} no que você escolheu. Estudando mais lições, aparecem mais.
          </span>
        ) : null}
      </div>
    </Card>
  );
}
