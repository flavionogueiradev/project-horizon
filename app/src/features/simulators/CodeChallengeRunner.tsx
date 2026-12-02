import { useMemo, useState } from 'react';
import { AlertCircle, ArrowDown, ArrowUp, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { CodeBlock } from '../../components/didactic/CodeBlock.tsx';
import { ConfidencePicker } from '../../components/didactic/ConfidencePicker.tsx';
import {
  evaluateBugHunt,
  evaluateClassifyMatch,
  evaluateFadedCode,
  evaluateParsons,
  evaluatePredictCode,
  shuffleParsonsBlocksDeterministic,
  type ChallengeEvaluationResult,
  type ConfidenceLevel,
} from '../../engines/code-challenge/engine.ts';
import type { OwnChallenge } from '../../schemas/challenge.schema.ts';
import { usePersistence } from '../../storage/PersistenceContext.tsx';

export interface ChallengeCompletionInfo {
  challengeId: string;
  correct: boolean;
  confidence?: ConfidenceLevel;
}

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

  async function recordSuccess(tentativas: number, concluidoComCerteza: boolean) {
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
      confidence: concluidoComCerteza ? 'certeza' : 'acho',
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
        <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-blue-text)]">
          Desafio Próprio • {challenge.tipo}
        </div>
        <div className="flex items-center gap-2">
          {alreadySolved && !suppressAutoPersist ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--sem-green-text)]">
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

function PredictCodeView({
  challenge,
  onMistake,
  onSuccess,
}: {
  challenge: Extract<OwnChallenge, { tipo: 'predict-code' }>;
  onMistake: (erro: string, altaPrioridade: boolean, confidence?: ConfidenceLevel) => Promise<void>;
  onSuccess: (tentativas: number, concluidoComCerteza: boolean) => Promise<void>;
}) {
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [confidence, setConfidence] = useState<ConfidenceLevel | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [result, setResult] = useState<ChallengeEvaluationResult | null>(null);

  async function handleVerify() {
    if (!selectedAnswer.trim()) return;
    if (challenge.pedirNivelCerteza && !confidence) return;

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    const evalResult = evaluatePredictCode(
      challenge.payload,
      selectedAnswer,
      confidence ?? 'acho',
      challenge.feedbackErroComum,
    );
    setResult(evalResult);

    if (evalResult.correto) {
      await onSuccess(nextAttempts, confidence === 'certeza');
    } else {
      await onMistake(
        `Respondeu "${selectedAnswer}" (${confidence ?? 'acho'})`,
        evalResult.altaPrioridade,
        confidence ?? 'acho',
      );
    }
  }

  const canVerify =
    selectedAnswer.trim().length > 0 &&
    (!challenge.pedirNivelCerteza || confidence !== null);

  return (
    <div>
      <CodeBlock
        code={challenge.payload.codigo}
        language={challenge.payload.linguagem}
        highlightedLine={result ? challenge.payload.linhaDestaque : undefined}
      />

      {challenge.payload.modoResposta === 'alternativas' &&
      challenge.payload.alternativas ? (
        <div className="mt-4">
          <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
            Sua resposta:
          </div>
          <div className="flex flex-wrap gap-2">
            {challenge.payload.alternativas.map((alt) => {
              const active = selectedAnswer === alt;
              return (
                <button
                  key={alt}
                  type="button"
                  onClick={() => {
                    setSelectedAnswer(alt);
                    setResult(null);
                  }}
                  className={`min-h-[36px] rounded-[var(--radius-sm)] border px-3.5 py-1.5 font-mono text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {alt}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <input
            type="text"
            value={selectedAnswer}
            onChange={(e) => {
              setSelectedAnswer(e.target.value);
              setResult(null);
            }}
            placeholder="Digite a saída esperada..."
            className="w-full max-w-xs rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
          />
        </div>
      )}

      {challenge.pedirNivelCerteza ? (
        <ConfidencePicker
          value={confidence}
          onChange={(lvl) => {
            setConfidence(lvl);
            setResult(null);
          }}
        />
      ) : null}

      <div className="mt-4">
        <button
          type="button"
          disabled={!canVerify}
          onClick={() => void handleVerify()}
          className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
        >
          Verificar Resposta →
        </button>
      </div>

      {result ? (
        <div
          className={`mt-4 rounded-[var(--radius-md)] border p-3.5 text-sm ${
            result.correto
              ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
              : 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--text-primary)]'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {result.correto ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-[var(--sem-green-text)]" />
                <span>Correto!</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4 text-[var(--sem-coral-text)]" />
                <span className="text-[var(--sem-coral-text)]">
                  Pegadinha!{' '}
                  {result.altaPrioridade ? 'Marcado com alta prioridade (Hipercorreção)' : ''}
                </span>
              </>
            )}
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)] prose-66ch">
            {result.feedback}
          </p>
          {!result.correto ? (
            <p className="mt-1.5 text-[11px] text-[var(--sem-amber-text)]">
              Card salvo automaticamente na sua fila FSRS e no Cofre de Armadilhas.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function ParsonsView({
  challenge,
  onMistake,
  onSuccess,
}: {
  challenge: Extract<OwnChallenge, { tipo: 'parsons' }>;
  onMistake: (erro: string, altaPrioridade: boolean, confidence?: ConfidenceLevel) => Promise<void>;
  onSuccess: (tentativas: number, concluidoComCerteza: boolean) => Promise<void>;
}) {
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
                <span>{b.codigo}</span>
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
                  <span className="font-mono text-xs text-[var(--text-primary)]">
                    <span className="mr-2 text-[var(--text-muted)]">{idx + 1}.</span>
                    {block.codigo}
                  </span>
                  <div className="flex items-center gap-1">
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

        <button
          type="button"
          disabled={selectedIds.length === 0}
          onClick={() => void handleValidate()}
          className="mt-3 min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
        >
          Validar Sequência
        </button>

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

function ClassifyMatchView({
  challenge,
  onMistake,
  onSuccess,
}: {
  challenge: Extract<OwnChallenge, { tipo: 'classify-match' }>;
  onMistake: (erro: string, altaPrioridade: boolean, confidence?: ConfidenceLevel) => Promise<void>;
  onSuccess: (tentativas: number, concluidoComCerteza: boolean) => Promise<void>;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [attempts, setAttempts] = useState(0);
  const [checked, setChecked] = useState(false);

  const allAnswered = challenge.payload.itens.every((it) => Boolean(answers[it.id]));
  const evalRes = evaluateClassifyMatch(challenge.payload, answers);

  async function handleValidate() {
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setChecked(true);
    if (evalRes.allCorrect) {
      await onSuccess(nextAttempts, false);
    } else {
      await onMistake(
        `Acertou ${evalRes.correctCount}/${evalRes.totalCount} em ${challenge.titulo}`,
        false,
      );
    }
  }

  return (
    <div className="space-y-3">
      {challenge.payload.itens.map((item) => {
        const chosen = answers[item.id];
        const isWrong = checked && chosen !== item.categoriaCorreta;
        const isRight = checked && chosen === item.categoriaCorreta;

        return (
          <div
            key={item.id}
            className={`rounded-[var(--radius-sm)] border p-3 ${
              isRight
                ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)]'
                : isWrong
                  ? 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)]'
            }`}
          >
            <div className="text-sm font-medium text-[var(--text-primary)]">{item.texto}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {challenge.payload.categorias.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => ({ ...prev, [item.id]: cat }));
                    setChecked(false);
                  }}
                  className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-medium ${
                    chosen === cat
                      ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            {checked ? (
              <p className="mt-2 text-xs text-[var(--text-secondary)]">{item.explicacao}</p>
            ) : null}
          </div>
        );
      })}

      <button
        type="button"
        disabled={!allAnswered}
        onClick={() => void handleValidate()}
        className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
      >
        Conferir Classificação
      </button>

      {checked ? (
        <div
          className={`rounded-[var(--radius-md)] border p-3 text-xs ${
            evalRes.allCorrect
              ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
              : 'border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] text-[var(--sem-amber-text)]'
          }`}
        >
          {evalRes.allCorrect
            ? 'Todos os casos classificados com precisão!'
            : `${evalRes.correctCount}/${evalRes.totalCount} acertos. ${challenge.feedbackErroComum}`}
        </div>
      ) : null}
    </div>
  );
}

function BugHuntView({
  challenge,
  onMistake,
  onSuccess,
}: {
  challenge: Extract<OwnChallenge, { tipo: 'bug-hunt' }>;
  onMistake: (erro: string, altaPrioridade: boolean, confidence?: ConfidenceLevel) => Promise<void>;
  onSuccess: (tentativas: number, concluidoComCerteza: boolean) => Promise<void>;
}) {
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [selectedFix, setSelectedFix] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<ConfidenceLevel | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [showLineHint, setShowLineHint] = useState(false);
  const [result, setResult] = useState<ChallengeEvaluationResult | null>(null);

  async function handleValidate() {
    if (selectedLine === null || selectedFix === null) return;
    if (challenge.pedirNivelCerteza && !confidence) return;

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    const evalRes = evaluateBugHunt(
      challenge.payload,
      selectedLine,
      selectedFix,
      challenge.feedbackErroComum,
      {
        confidence: confidence ?? 'acho',
        attemptNumber: nextAttempts,
      },
    );
    setResult(evalRes);
    if (evalRes.correto) {
      await onSuccess(nextAttempts, confidence === 'certeza');
    } else {
      await onMistake(
        `Marcou linha ${selectedLine}`,
        evalRes.altaPrioridade,
        confidence ?? 'acho',
      );
    }
  }

  const canValidate =
    selectedLine !== null &&
    selectedFix !== null &&
    (!challenge.pedirNivelCerteza || confidence !== null);

  return (
    <div className="space-y-3">
      <div className="text-xs text-[var(--text-secondary)]">
        1. Clique (ou use Tab + Enter) na linha com bug no código abaixo:
      </div>
      <CodeBlock
        code={challenge.payload.codigo}
        language={challenge.payload.linguagem}
        clickableLines
        selectedLine={selectedLine}
        onSelectLine={(line) => {
          setSelectedLine(line);
          setResult(null);
        }}
      />

      <div className="text-xs text-[var(--text-secondary)]">2. Escolha a correção adequada:</div>
      <div className="space-y-1.5">
        {challenge.payload.opcoesCorrecao.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setSelectedFix(idx);
              setResult(null);
            }}
            className={`w-full min-h-[36px] rounded-[var(--radius-sm)] border px-3 py-2 text-left font-mono text-xs ${
              selectedFix === idx
                ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)]'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>

      {challenge.pedirNivelCerteza ? (
        <ConfidencePicker
          value={confidence}
          onChange={(lvl) => {
            setConfidence(lvl);
            setResult(null);
          }}
        />
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!canValidate}
          onClick={() => void handleValidate()}
          className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
        >
          Verificar Correção
        </button>

        {attempts >= 1 && !result?.correto ? (
          <button
            type="button"
            onClick={() => setShowLineHint(true)}
            className="min-h-[36px] rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Ver dica da linha
          </button>
        ) : null}
      </div>

      {showLineHint && !result?.correto ? (
        <div className="rounded-[var(--radius-sm)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] p-2.5 text-xs text-[var(--sem-amber-text)]">
          Pista: observe cuidadosamente a linha {challenge.payload.linhaBug}.
        </div>
      ) : null}

      {result ? (
        <div
          className={`rounded-[var(--radius-md)] border p-3 text-xs ${
            result.correto
              ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
              : 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
          }`}
        >
          {result.feedback}
        </div>
      ) : null}
    </div>
  );
}

function SelfExplainView({
  challenge,
  onMistake,
  onSuccess,
}: {
  challenge: Extract<OwnChallenge, { tipo: 'self-explain' }>;
  onMistake: (erro: string, altaPrioridade: boolean) => Promise<void>;
  onSuccess: (tentativas: number, concluidoComCerteza: boolean) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [evaluationDone, setEvaluationDone] = useState<'covered' | 'missed' | null>(null);

  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--text-primary)]">{challenge.payload.pergunta}</p>
      <textarea
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Escreva em 1 ou 2 frases simples como se explicasse para um colega..."
        className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] p-3 text-sm text-[var(--text-primary)]"
      />

      {!revealed ? (
        <button
          type="button"
          disabled={text.trim().length < 10}
          onClick={() => setRevealed(true)}
          className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
        >
          Comparar com Pontos-Chave
        </button>
      ) : null}

      {revealed ? (
        <div className="space-y-3">
          <div className="rounded-[var(--radius-md)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] p-3.5 text-xs space-y-1.5">
            <div className="font-semibold text-[var(--sem-green-text)]">
              Pontos-chave esperados:
            </div>
            <ul className="list-disc pl-5 text-[var(--text-primary)] space-y-1">
              {challenge.payload.pontosChave.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
            <div className="pt-1 text-[var(--text-secondary)]">
              <strong>Exemplo-modelo:</strong> {challenge.payload.exemploResposta}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEvaluationDone('covered');
                void onSuccess(1, true);
              }}
              className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-green)] px-3.5 py-1.5 text-xs font-semibold text-black hover:opacity-90"
            >
              Cobri os pontos-chave
            </button>
            <button
              type="button"
              onClick={() => {
                setEvaluationDone('missed');
                void onMistake('Faltou ponto-chave na autoexplicação', false);
                void onSuccess(1, false);
              }}
              className="min-h-[36px] rounded-[var(--radius-sm)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--sem-amber-text)] hover:opacity-90"
            >
              Faltou ponto-chave (enviar para revisão FSRS)
            </button>
          </div>

          {evaluationDone === 'covered' ? (
            <p className="text-xs text-[var(--sem-green-text)]">
              Ótimo! Autoexplicação registrada como dominada.
            </p>
          ) : evaluationDone === 'missed' ? (
            <p className="text-xs text-[var(--sem-amber-text)]">
              Card salvo na sua fila FSRS para você revisar esses pontos depois!
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function FadedCodeView({
  challenge,
  onMistake,
  onSuccess,
}: {
  challenge: Extract<OwnChallenge, { tipo: 'faded-code' }>;
  onMistake: (erro: string, altaPrioridade: boolean, confidence?: ConfidenceLevel) => Promise<void>;
  onSuccess: (tentativas: number, concluidoComCerteza: boolean) => Promise<void>;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confidence, setConfidence] = useState<ConfidenceLevel | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [result, setResult] = useState<
    (ChallengeEvaluationResult & { lacunasCorretas: Record<string, boolean> }) | null
  >(null);

  const allFilled = challenge.payload.lacunas.every(
    (b) => (answers[b.id] ?? '').trim().length > 0,
  );
  const canVerify = allFilled && (!challenge.pedirNivelCerteza || confidence !== null);

  async function handleVerify() {
    if (!canVerify) return;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    const evalRes = evaluateFadedCode(
      challenge.payload,
      answers,
      challenge.feedbackErroComum,
      confidence ?? 'acho',
    );
    setResult(evalRes);
    if (evalRes.correto) {
      await onSuccess(nextAttempts, confidence === 'certeza');
    } else {
      await onMistake(
        `Preencheu lacunas incorretas (${confidence ?? 'acho'})`,
        evalRes.altaPrioridade,
        confidence ?? 'acho',
      );
    }
  }

  // Renderiza o código com placeholders visuais para {{b1}}, {{b2}}
  const parts = challenge.payload.codigoComLacunas.split(/(\{\{[^}]+\}\})/g);
  const blankById = new Map(challenge.payload.lacunas.map((b) => [b.id, b]));

  return (
    <div className="space-y-4">
      <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 font-mono text-xs sm:text-sm leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap overflow-x-auto">
        {parts.map((part, idx) => {
          const m = /^\{\{([^}]+)\}\}$/.exec(part);
          if (!m) return <span key={idx}>{part}</span>;
          const bId = m[1];
          const blank = blankById.get(bId);
          if (!blank) return <span key={idx}>{part}</span>;
          const ok = result?.lacunasCorretas[bId];
          return (
            <input
              key={idx}
              type="text"
              value={answers[bId] ?? ''}
              onChange={(e) => {
                setAnswers((prev) => ({ ...prev, [bId]: e.target.value }));
                setResult(null);
              }}
              placeholder={blank.placeholder}
              aria-label={`Lacuna ${bId}`}
              className={`mx-1 inline-block w-24 sm:w-28 rounded border px-2 py-0.5 font-mono text-xs focus:outline-none ${
                ok === true
                  ? 'border-[var(--sem-green)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                  : ok === false
                    ? 'border-[var(--sem-coral)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
                    : 'border-[var(--sem-blue-border)] bg-[var(--bg-surface)] text-[var(--sem-blue-text)]'
              }`}
            />
          );
        })}
      </div>

      {challenge.pedirNivelCerteza ? (
        <ConfidencePicker
          value={confidence}
          onChange={(lvl) => {
            setConfidence(lvl);
            setResult(null);
          }}
        />
      ) : null}

      <button
        type="button"
        disabled={!canVerify}
        onClick={() => void handleVerify()}
        className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
      >
        Verificar Lacunas →
      </button>

      {result ? (
        <div
          className={`rounded-[var(--radius-md)] border p-3 text-xs ${
            result.correto
              ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
              : 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
          }`}
        >
          {result.feedback}
        </div>
      ) : null}
    </div>
  );
}
