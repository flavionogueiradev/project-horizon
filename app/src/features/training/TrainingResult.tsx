import { RotateCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, ButtonLink, Card, ProgressBar } from '../../components/ui/index.ts';
import { getTrailById } from '../../content/catalog-index.ts';
import { getLessonCatalogItem } from '../../content/lessons/index.ts';
import type { CalibrationReading, TrainingSummary } from '../../engines/training/mix.ts';

const NIVEL_LABEL = { certeza: 'Certeza', acho: 'Acho que sim', chute: 'Chute' } as const;

const LEITURA: Record<CalibrationReading, string> = {
  confiante_demais:
    'Você teve certeza e errou mais do que devia. Antes de marcar "certeza", faça o teste de mesa no papel: é ali que o erro aparece.',
  sabe_mais_do_que_acha:
    'Você chamou de chute coisas que acertou. Confie um pouco mais e tente explicar o porquê: se conseguir, já sabe.',
  calibrado: 'Sua certeza combina com seus acertos. Saber o que você não sabe já é meio caminho.',
  poucos_dados: 'Poucas respostas com nível de certeza para dizer algo. Faça mais um treino.',
};

interface TrainingResultProps {
  summary: TrainingSummary;
  onDeNovo: () => void;
}

export function TrainingResult({ summary, onDeNovo }: TrainingResultProps) {
  const pct = summary.total > 0 ? Math.round((summary.acertos / summary.total) * 100) : 0;
  const erros = summary.total - summary.acertos;

  return (
    <Card variant="highlight" padding="lg" className="space-y-5">
      <div>
        <div className="eyebrow text-[var(--sem-blue-text)]">Resultado do treino</div>
        <h1 className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
          {summary.acertos} de {summary.total} de primeira
        </h1>
        <div className="mt-2 max-w-sm">
          <ProgressBar
            value={pct}
            tone={pct >= 75 ? 'green' : pct >= 50 ? 'blue' : 'amber'}
            label={`${pct}% de acerto de primeira`}
          />
        </div>
        <p className="prose-66ch mt-2 text-sm text-[var(--text-secondary)]">
          {erros === 0
            ? 'Tudo certo de primeira. Na próxima, aumente o número de questões ou inclua o Arsenal.'
            : 'Errar aqui é barato e útil: cada erro virou um card na sua revisão e volta no dia certo.'}
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-xs font-semibold text-[var(--text-primary)]">Por matéria</h2>
        <div className="flex flex-wrap gap-2">
          {summary.porTrilha.map((t) => (
            <span
              key={t.trilha}
              className={`rounded-full border px-3 py-1 text-xs tabular-nums ${
                t.acertos === t.total
                  ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
              }`}
            >
              {getTrailById(t.trilha)?.tituloCurto ?? t.trilha}: {t.acertos}/{t.total}
            </span>
          ))}
        </div>
      </section>

      {summary.calibracao.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold text-[var(--text-primary)]">
            Sua certeza bateu com a realidade?
          </h2>
          <ul className="space-y-1 text-sm tabular-nums text-[var(--text-secondary)]">
            {summary.calibracao.map((c) => (
              <li key={c.nivel}>
                {NIVEL_LABEL[c.nivel]}: acertou {c.acertos} de {c.total}
              </li>
            ))}
          </ul>
          <p className="prose-66ch text-sm text-[var(--text-primary)]">{LEITURA[summary.leitura]}</p>
        </section>
      ) : null}

      {summary.licoesParaRever.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold text-[var(--text-primary)]">Vale rever</h2>
          <ul className="space-y-1 text-sm">
            {summary.licoesParaRever.map((id) => (
              <li key={id}>
                <Link to={`/licao/${id}`} className="text-[var(--sem-blue-text)] hover:underline">
                  {id}: {getLessonCatalogItem(id)?.titulo ?? 'lição'}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2.5">
        <Button
          variant="primary"
          size="md"
          leftIcon={<RotateCw className="h-4 w-4" />}
          onClick={onDeNovo}
        >
          Treinar de novo
        </Button>
        <ButtonLink to="/" variant="secondary" size="md">
          Voltar ao início
        </ButtonLink>
      </div>
    </Card>
  );
}
