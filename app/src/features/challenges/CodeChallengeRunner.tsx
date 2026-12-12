import { CheckCircle2 } from 'lucide-react';
import type { ConfidenceLevel } from '../../engines/code-challenge/engine.ts';
import type { OwnChallenge } from '../../schemas/challenge.schema.ts';
import { usePersistence } from '../../storage/PersistenceContext.tsx';
import { BugHuntView } from './BugHuntView.tsx';
import { ClassifyMatchView } from './ClassifyMatchView.tsx';
import { FadedCodeView } from './FadedCodeView.tsx';
import { ParsonsView } from './ParsonsView.tsx';
import { PredictCodeView } from './PredictCodeView.tsx';
import { SelfExplainView } from './SelfExplainView.tsx';

export interface ChallengeCompletionInfo {
  challengeId: string;
  correct: boolean;
  confidence?: ConfidenceLevel;
}

/** Nome de cada tipo de desafio na tela (o id técnico fica só no conteúdo). */
const CHALLENGE_TYPE_LABEL: Record<OwnChallenge['tipo'], string> = {
  'predict-code': 'Preveja a resposta',
  'bug-hunt': 'Ache o erro',
  parsons: 'Monte na ordem certa',
  'classify-match': 'Classifique',
  'self-explain': 'Explique com suas palavras',
  'faded-code': 'Complete as lacunas',
};

interface CodeChallengeRunnerProps {
  challenge: OwnChallenge;
  onSuccess?: () => void;
  onAttemptComplete?: (info: ChallengeCompletionInfo) => void;
  suppressAutoPersist?: boolean;
}

export function CodeChallengeRunner({
  challenge,
  onSuccess,
  onAttemptComplete,
  suppressAutoPersist = false,
}: CodeChallengeRunnerProps) {
  const { port, snapshot, refresh } = usePersistence();

  async function recordSuccess(
    tentativas: number,
    concluidoComCerteza: boolean,
    confidence?: ConfidenceLevel,
  ) {
    if (!suppressAutoPersist) {
      await port.saveChallengeProgress({
        challengeId: challenge.id,
        trilha: challenge.trilha,
        microLicao: challenge.microLicao,
        tentativas,
        concluidoComCerteza,
        concluidoEm: new Date().toISOString(),
      });
      await refresh();
    }
    onAttemptComplete?.({
      challengeId: challenge.id,
      correct: true,
      confidence,
    });
    onSuccess?.();
  }

  async function handleMistake(
    erroCometido: string,
    altaPrioridade: boolean,
    confidence?: ConfidenceLevel,
  ) {
    if (!suppressAutoPersist) {
      await port.recordChallengeMistake({
        card: {
          id: `trap-card-${challenge.id}`,
          trilha: challenge.trilha,
          origem: 'hipercorrecao',
          microLicaoRef: challenge.microLicao,
          frente: challenge.cardRevisaoGerado.frente,
          verso: challenge.cardRevisaoGerado.verso,
          explicacaoExtra: challenge.feedbackErroComum,
          altaPrioridade,
        },
        trapId: `trap-${challenge.id}`,
        origemRef: `${challenge.microLicao} (${challenge.id})`,
        tituloArmadilha:
          challenge.cardRevisaoGerado.tituloArmadilha ?? challenge.titulo,
        erroCometido,
      });
      await refresh();
    }
    onAttemptComplete?.({
      challengeId: challenge.id,
      correct: false,
      confidence,
    });
  }

  const alreadySolved = snapshot.challengeProgress.some(
    (cp) => cp.challengeId === challenge.id,
  );

  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="eyebrow text-[var(--sem-blue-text)]">
          Desafio • {CHALLENGE_TYPE_LABEL[challenge.tipo]}
        </div>
        <div className="flex items-center gap-2">
          {alreadySolved && !suppressAutoPersist ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-2 py-0.5 text-2xs font-medium text-[var(--sem-green-text)]">
              <CheckCircle2 className="h-3 w-3" />
              Concluído
            </span>
          ) : null}
          <span className="text-xs text-[var(--text-muted)]">
            ~{challenge.tempoEstimadoMin} min
          </span>
        </div>
      </div>
      <h3 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
        {challenge.titulo}
      </h3>
      <p className="mt-1.5 text-sm text-[var(--text-secondary)] prose-66ch">
        {challenge.enunciado}
      </p>

      <div className="mt-4">
        {challenge.tipo === 'predict-code' ? (
          <PredictCodeView
            key={challenge.id}
            challenge={challenge}
            suppressAutoPersist={suppressAutoPersist}
            onMistake={handleMistake}
            onSuccess={recordSuccess}
          />
        ) : null}

        {challenge.tipo === 'parsons' ? (
          <ParsonsView
            key={challenge.id}
            challenge={challenge}
            onMistake={handleMistake}
            onSuccess={recordSuccess}
          />
        ) : null}

        {challenge.tipo === 'classify-match' ? (
          <ClassifyMatchView
            key={challenge.id}
            challenge={challenge}
            onMistake={handleMistake}
            onSuccess={recordSuccess}
          />
        ) : null}

        {challenge.tipo === 'bug-hunt' ? (
          <BugHuntView
            key={challenge.id}
            challenge={challenge}
            onMistake={handleMistake}
            onSuccess={recordSuccess}
          />
        ) : null}

        {challenge.tipo === 'self-explain' ? (
          <SelfExplainView
            key={challenge.id}
            challenge={challenge}
            suppressAutoPersist={suppressAutoPersist}
            onMistake={handleMistake}
            onSuccess={recordSuccess}
          />
        ) : null}

        {challenge.tipo === 'faded-code' ? (
          <FadedCodeView
            key={challenge.id}
            challenge={challenge}
            onMistake={handleMistake}
            onSuccess={recordSuccess}
          />
        ) : null}
      </div>
    </section>
  );
}
