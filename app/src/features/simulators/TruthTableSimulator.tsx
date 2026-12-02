import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import {
  buildTruthTable,
  compareExpressions,
  validateBuilderCells,
  type CellInput,
  type FormulaClassification,
} from '../../engines/truth-table/index.ts';
import type { TruthTableConfig, TruthTableMission } from '../../schemas/challenge.schema.ts';

interface TruthTableSimulatorProps {
  config: TruthTableConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

function cycleCell(current: CellInput | undefined): CellInput {
  if (!current || current === '?') return 'V';
  if (current === 'V') return 'F';
  return '?';
}

export function TruthTableSimulator({
  config,
  completedMissionIds,
  onCompleteMission,
}: TruthTableSimulatorProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const mission: TruthTableMission = config.missoes[activeIdx] ?? config.missoes[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="text-xs font-medium text-[var(--text-secondary)]">
          Missão {activeIdx + 1} de {config.missoes.length}:{' '}
          <span className="text-[var(--text-primary)]">{mission.titulo}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {config.missoes.map((m, i) => {
            const done = completedMissionIds.includes(m.id);
            const active = i === activeIdx;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveIdx(i)}
                className={`inline-flex items-center gap-1 rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                    : done
                      ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                }`}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                <span>Missão {i + 1}</span>
              </button>
            );
          })}
        </div>
      </div>

      {mission.modo === 'builder' ? (
        <BuilderMissionView
          key={mission.id}
          mission={mission}
          alreadyCompleted={completedMissionIds.includes(mission.id)}
          onSuccess={() => onCompleteMission(mission.id)}
        />
      ) : (
        <CompareMissionView
          key={mission.id}
          mission={mission}
          alreadyCompleted={completedMissionIds.includes(mission.id)}
          onSuccess={() => onCompleteMission(mission.id)}
        />
      )}
    </div>
  );
}

function BuilderMissionView({
  mission,
  alreadyCompleted,
  onSuccess,
}: {
  mission: TruthTableMission;
  alreadyCompleted: boolean;
  onSuccess: () => void;
}) {
  const model = useMemo(() => buildTruthTable(mission.expressaoA), [mission.expressaoA]);
  const [inputs, setInputs] = useState<Record<string, CellInput>>({});
  const [classificationChoice, setClassificationChoice] =
    useState<FormulaClassification | null>(null);
  const [validation, setValidation] = useState<ReturnType<typeof validateBuilderCells> | null>(
    null,
  );
  const [classFeedback, setClassFeedback] = useState<string | null>(null);

  function handleCellClick(rowIndex: number, colText: string) {
    const key = `${rowIndex}:${colText}`;
    setInputs((prev) => ({
      ...prev,
      [key]: cycleCell(prev[key]),
    }));
    setValidation(null);
  }

  function handleValidate() {
    const res = validateBuilderCells(model, inputs);
    setValidation(res);

    if (!res.allCorrect) {
      setClassFeedback(null);
      return;
    }

    if (mission.classificacaoEsperada) {
      if (!classificationChoice) {
        setClassFeedback(
          'Células corretas! Agora escolha se a fórmula é Tautologia, Contradição ou Contingência.',
        );
        return;
      }
      if (classificationChoice !== model.classification) {
        setClassFeedback(
          'Todas as células estão certas, mas revise a coluna final: se todas as linhas dão V é Tautologia; todas F é Contradição; mista é Contingência.',
        );
        return;
      }
    }

    setClassFeedback(
      mission.explicacaoConclusao ??
        (mission.classificacaoEsperada
          ? 'Perfeito! Tabela construída e classificada corretamente.'
          : 'Perfeito! Todas as células da tabela foram construídas corretamente.'),
    );
    onSuccess();
  }

  function handleReset() {
    setInputs({});
    setValidation(null);
    setClassificationChoice(null);
    setClassFeedback(null);
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>
          <div className="mt-2 inline-block rounded bg-[var(--bg-inset)] px-3 py-1 font-mono text-sm font-semibold text-[var(--sem-blue-text)] border border-[var(--border-subtle)]">
            {mission.expressaoA}
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Limpar
        </button>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-center font-mono text-sm tabular-nums">
          <thead>
            <tr className="border-b border-[var(--border-subtle)]">
              {model.variables.map((v) => (
                <th
                  key={v}
                  className="px-3 py-2 text-xs font-semibold text-[var(--sem-blue-text)] bg-[var(--bg-inset)]"
                >
                  {v}
                </th>
              ))}
              {model.editableColumns.map((sub) => (
                <th
                  key={sub.text}
                  className="px-3 py-2 text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-inset)]"
                >
                  {sub.text}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {model.rows.map((row) => (
              <tr key={row.rowIndex}>
                {model.variables.map((v) => (
                  <td key={v} className="px-3 py-2 text-[var(--text-secondary)]">
                    {row.env[v] ? 'V' : 'F'}
                  </td>
                ))}
                {model.editableColumns.map((sub) => {
                  const key = `${row.rowIndex}:${sub.text}`;
                  const val = inputs[key] ?? '?';
                  const status = validation?.cellStatus[key];

                  let cellClasses =
                    'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]';
                  if (status === 'correct') {
                    cellClasses =
                      'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]';
                  } else if (status === 'wrong') {
                    cellClasses =
                      'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]';
                  } else if (val === 'V') {
                    cellClasses =
                      'border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]';
                  } else if (val === 'F') {
                    cellClasses =
                      'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]';
                  }

                  return (
                    <td key={sub.text} className="px-2 py-1.5">
                      <button
                        type="button"
                        onClick={() => handleCellClick(row.rowIndex, sub.text)}
                        className={`min-h-[36px] min-w-[48px] rounded-[var(--radius-sm)] border px-3 py-1 font-mono font-semibold transition-colors duration-150 ${cellClasses}`}
                      >
                        {val}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {mission.classificacaoEsperada ? (
        <div className="mt-4">
          <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
            Classificação da coluna final:
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'tautologia', label: 'Tautologia (sempre V)' },
                { id: 'contradicao', label: 'Contradição (sempre F)' },
                { id: 'contingencia', label: 'Contingência (mista)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setClassificationChoice(opt.id)}
                className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  classificationChoice === opt.id
                    ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleValidate}
          className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          Validar Tabela
        </button>
        {alreadyCompleted ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sem-green-text)]">
            <CheckCircle2 className="h-4 w-4" />
            Missão concluída
          </span>
        ) : null}
      </div>

      {validation && !validation.allCorrect ? (
        <div className="mt-4 rounded-[var(--radius-md)] border border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] p-3 text-xs text-[var(--text-primary)] space-y-1">
          <div className="font-semibold text-[var(--sem-coral-text)]">
            Acertos: {validation.correctCells}/{validation.totalCells} células
          </div>
          {validation.hints.map((h, i) => (
            <p key={i} className="text-[var(--text-secondary)]">
              • {h}
            </p>
          ))}
        </div>
      ) : null}

      {classFeedback ? (
        <div
          className={`mt-3 rounded-[var(--radius-md)] border p-3 text-xs ${
            validation?.allCorrect &&
            (!mission.classificacaoEsperada || classificationChoice === model.classification)
              ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
              : 'border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] text-[var(--sem-amber-text)]'
          }`}
        >
          {classFeedback}
        </div>
      ) : null}
    </div>
  );
}

function CompareMissionView({
  mission,
  alreadyCompleted,
  onSuccess,
}: {
  mission: TruthTableMission;
  alreadyCompleted: boolean;
  onSuccess: () => void;
}) {
  const comparison = useMemo(
    () => compareExpressions(mission.expressaoA, mission.expressaoB ?? mission.expressaoA),
    [mission.expressaoA, mission.expressaoB],
  );

  // Recuperação ativa: o aluno marca linha a linha se A e B coincidem (V/F/Igual) ou dá o veredito antes de revelar "Iguais?"
  const [rowChoices, setRowChoices] = useState<Record<number, 'igual' | 'diverge' | undefined>>({});
  const [userVerdict, setUserVerdict] = useState<'equivalente' | 'diferente' | null>(null);
  const [checked, setChecked] = useState(false);

  const expectedEquiv = mission.esperaEquivalencia ?? comparison.equivalentes;
  const allRowsMarked = comparison.rows.every((r) => Boolean(rowChoices[r.rowIndex]));
  const wrongRows = comparison.rows.filter((r) => {
    const pick = rowChoices[r.rowIndex];
    return (pick === 'igual') !== r.equal;
  });

  const isCorrect =
    checked &&
    wrongRows.length === 0 &&
    ((userVerdict === 'equivalente' && expectedEquiv) ||
      (userVerdict === 'diferente' && !expectedEquiv));

  function handleConfirm() {
    if (!userVerdict || !allRowsMarked) return;
    setChecked(true);
    if (
      wrongRows.length === 0 &&
      ((userVerdict === 'equivalente' && expectedEquiv) ||
        (userVerdict === 'diferente' && !expectedEquiv))
    ) {
      onSuccess();
    }
  }

  function buildSuccessMessage(): string {
    if (mission.explicacaoConclusao) return mission.explicacaoConclusao;
    if (comparison.equivalentes) {
      return `Exato! Todas as ${comparison.rows.length} linhas coincidem: ${comparison.expressionA} equivale logicamente a ${comparison.expressionB}.`;
    }
    const linesList = comparison.contraexemplos.map((idx) => idx + 1).join(', ');
    return `Exato! ${comparison.expressionA} e ${comparison.expressionB} NÃO são equivalentes — há contraexemplo na(s) linha(s) ${linesList}.`;
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-center font-mono text-sm tabular-nums">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)]">
              {comparison.variables.map((v) => (
                <th key={v} className="px-3 py-2 text-xs text-[var(--sem-blue-text)]">
                  {v}
                </th>
              ))}
              <th className="px-3 py-2 text-xs text-[var(--text-primary)]">
                {comparison.expressionA}
              </th>
              <th className="px-3 py-2 text-xs text-[var(--text-primary)]">
                {comparison.expressionB}
              </th>
              <th className="px-3 py-2 text-xs text-[var(--text-muted)]">
                Iguais? (marque)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {comparison.rows.map((r) => {
              const pick = rowChoices[r.rowIndex];
              const rowWrong = checked && (pick === 'igual') !== r.equal;
              return (
                <tr key={r.rowIndex}>
                  {comparison.variables.map((v) => (
                    <td key={v} className="px-3 py-2 text-[var(--text-secondary)]">
                      {r.env[v] ? 'V' : 'F'}
                    </td>
                  ))}
                  <td className="px-3 py-2 font-semibold text-[var(--text-primary)]">
                    {r.valueA ? 'V' : 'F'}
                  </td>
                  <td className="px-3 py-2 font-semibold text-[var(--text-primary)]">
                    {r.valueB ? 'V' : 'F'}
                  </td>
                  <td className="px-3 py-2">
                    <div className="inline-flex items-center gap-1">
                      {(['igual', 'diverge'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setRowChoices((prev) => ({ ...prev, [r.rowIndex]: opt }));
                            setChecked(false);
                          }}
                          className={`rounded px-2 py-0.5 text-xs font-semibold border transition-colors ${
                            pick === opt
                              ? rowWrong
                                ? 'border-[var(--sem-coral)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
                                : opt === 'igual'
                                  ? 'border-[var(--sem-green)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                                  : 'border-[var(--sem-amber)] bg-[var(--sem-amber-bg)] text-[var(--sem-amber-text)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {opt === 'igual' ? 'Igual' : 'Diverge'}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
          Com base nas comparações linha a linha, qual é o veredito final?
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setUserVerdict('equivalente');
              setChecked(false);
            }}
            className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-medium ${
              userVerdict === 'equivalente'
                ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
            }`}
          >
            São logicamente equivalentes (todas linhas iguais)
          </button>
          <button
            type="button"
            onClick={() => {
              setUserVerdict('diferente');
              setChecked(false);
            }}
            className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-medium ${
              userVerdict === 'diferente'
                ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
            }`}
          >
            Não são equivalentes (há contraexemplo)
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={!userVerdict || !allRowsMarked}
          onClick={handleConfirm}
          className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
        >
          Confirmar Comparação
        </button>
        {alreadyCompleted ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sem-green-text)]">
            <CheckCircle2 className="h-4 w-4" />
            Missão concluída
          </span>
        ) : null}
      </div>

      {checked ? (
        <div
          className={`mt-3 rounded-[var(--radius-md)] border p-3 text-xs ${
            isCorrect
              ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
              : 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
          }`}
        >
          {isCorrect
            ? buildSuccessMessage()
            : wrongRows.length > 0
              ? `Revise ${wrongRows.length} linha(s) marcada(s) em "Iguais?" onde os valores de ${comparison.expressionA} e ${comparison.expressionB} foram comparados incorretamente.`
              : `Suas linhas estão certas, mas revise o veredito final entre ${comparison.expressionA} e ${comparison.expressionB}.`}
        </div>
      ) : null}
    </div>
  );
}
