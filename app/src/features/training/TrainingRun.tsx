import { ArrowRight, ExternalLink, EyeOff } from 'lucide-react';
import { Button, ProgressBar, buttonClasses } from '../../components/ui/index.ts';
import { getTrailById } from '../../content/catalog-index.ts';
import { getLessonCatalogItem } from '../../content/lessons/index.ts';
import type { TrainingOutcome } from '../../engines/training/mix.ts';
import type { OwnChallenge } from '../../schemas/challenge.schema.ts';
import { CodeChallengeRunner } from '../challenges/CodeChallengeRunner.tsx';

interface TrainingRunProps {
  quiz: OwnChallenge[];
  indice: number;
  outcomes: TrainingOutcome[];
  onOutcome: (o: TrainingOutcome) => void;
  onProxima: () => void;
  onEncerrar: () => void;
}

export function TrainingRun({
  quiz,
  indice,
  outcomes,
  onOutcome,
  onProxima,
  onEncerrar,
}: TrainingRunProps) {
  const questao = quiz[indice];
  const resultado = outcomes.find((o) => o.id === questao.id);
  const ultima = indice === quiz.length - 1;
  const licao = getLessonCatalogItem(questao.microLicao);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-[var(--text-secondary)] tabular-nums">
          Questão <strong className="text-[var(--text-primary)]">{indice + 1}</strong> de{' '}
          <strong className="text-[var(--text-primary)]">{quiz.length}</strong>
        </span>
        <div className="flex items-center gap-3">
          <div className="w-40">
            <ProgressBar value={(outcomes.length / quiz.length) * 100} label="Progresso do treino" />
          </div>
          <button
            type="button"
            onClick={onEncerrar}
            className="text-[var(--text-muted)] underline underline-offset-2 hover:text-[var(--text-primary)]"
          >
            {outcomes.length > 0 ? 'Encerrar e ver resultado' : 'Sair'}
          </button>
        </div>
      </div>

      <CodeChallengeRunner
        key={questao.id}
        challenge={questao}
        onAttemptComplete={(info) => {
          if (resultado) return;
          onOutcome({
            id: questao.id,
            trilha: questao.trilha,
            microLicao: questao.microLicao,
            correct: info.correct,
            confidence: info.confidence,
          });
        }}
      />

      <div
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3"
      >
        {resultado ? (
          <>
            <div className="min-w-0 text-xs text-[var(--text-secondary)]">
              <div>
                Esta veio de{' '}
                <strong className="text-[var(--text-primary)]">
                  {getTrailById(questao.trilha)?.tituloCurto ?? questao.trilha}
                </strong>
                {licao ? `, lição ${licao.id}: ${licao.titulo}` : ''}.
              </div>
              {!resultado.correct ? (
                <div className="mt-1">
                  Leia o porquê e tente de novo, ou siga em frente: ela já entrou na sua revisão.
                </div>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!resultado.correct && licao ? (
                <a
                  href={`#/licao/${licao.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClasses({ variant: 'ghost', size: 'sm' })}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Rever a lição
                </a>
              ) : null}
              <Button
                variant="primary"
                size="sm"
                onClick={onProxima}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                {ultima ? 'Ver resultado' : 'Próxima'}
              </Button>
            </div>
          </>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <EyeOff className="h-3.5 w-3.5 shrink-0" />
            De que matéria é esta? Aparece depois da resposta: reconhecer o assunto faz parte do
            treino.
          </span>
        )}
      </div>
    </div>
  );
}
