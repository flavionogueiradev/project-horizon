import { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Delete, Dumbbell, Equal, Table2 } from 'lucide-react';
import { Button, Card } from '../../components/ui/index.ts';
import {
  buildTruthTable,
  compareExpressions,
  validateBuilderCells,
  type CellInput,
  type CellValidationResult,
  type TruthTableModel,
} from '../../engines/truth-table/evaluator.ts';
import { parseLogicExpression } from '../../engines/truth-table/parser.ts';
import { toCExpression } from '../../engines/truth-table/to-c.ts';
import { loadText, saveText } from './lab-storage.ts';

const SYMBOLS: { label: string; insert: string; title: string }[] = [
  { label: '¬', insert: '¬', title: 'não (negação) — também aceita ~ ou !' },
  { label: '∧', insert: ' ∧ ', title: 'e (conjunção) — também aceita &' },
  { label: '∨', insert: ' ∨ ', title: 'ou (disjunção) — também aceita |' },
  { label: '→', insert: ' → ', title: 'se… então (condicional) — também aceita ->' },
  { label: '↔', insert: ' ↔ ', title: 'se e somente se (bicondicional) — também aceita <->' },
  { label: '(', insert: '(', title: 'abre parêntese' },
  { label: ')', insert: ')', title: 'fecha parêntese' },
  { label: 'p', insert: 'p', title: 'variável p' },
  { label: 'q', insert: 'q', title: 'variável q' },
  { label: 'r', insert: 'r', title: 'variável r' },
];

const PRESETS = [
  { label: 'Condicional', expr: 'p → q' },
  { label: 'Terceiro excluído', expr: 'p ∨ ¬p' },
  { label: 'Contradição', expr: 'p ∧ ¬p' },
  { label: 'Modus ponens', expr: '((p → q) ∧ p) → q' },
  { label: 'Silogismo hipotético', expr: '((p → q) ∧ (q → r)) → (p → r)' },
  { label: 'Falácia do consequente', expr: '((p → q) ∧ q) → p' },
];

const EQUIV_PRESETS = [
  { label: 'De Morgan (∧)', a: '¬(p ∧ q)', b: '¬p ∨ ¬q' },
  { label: 'De Morgan (∨)', a: '¬(p ∨ q)', b: '¬p ∧ ¬q' },
  { label: 'Contrapositiva', a: 'p → q', b: '¬q → ¬p' },
  { label: 'Recíproca (pegadinha!)', a: 'p → q', b: 'q → p' },
  { label: 'Condicional como "ou"', a: 'p → q', b: '¬p ∨ q' },
  { label: 'Negação do condicional', a: '¬(p → q)', b: 'p ∧ ¬q' },
  { label: 'Distributiva', a: 'p ∧ (q ∨ r)', b: '(p ∧ q) ∨ (p ∧ r)' },
];

const CLASS_INFO = {
  tautologia: {
    label: 'Tautologia',
    text: 'Dá V em TODAS as linhas: é verdadeira só pela forma, não importa o conteúdo de p, q e r.',
    cls: 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]',
  },
  contradicao: {
    label: 'Contradição',
    text: 'Dá F em TODAS as linhas: impossível de ser verdadeira.',
    cls: 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]',
  },
  contingencia: {
    label: 'Contingência',
    text: 'Às vezes V, às vezes F: o resultado depende dos valores das variáveis.',
    cls: 'border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]',
  },
} as const;

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Expressão inválida.';
}

function ExpressionInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);

  function insert(text: string) {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const next = value.slice(0, start) + text + value.slice(end);
    onChange(next);
    window.requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const caret = start + text.length;
      el.setSelectionRange(caret, caret);
    });
  }

  function backspace() {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    if (start === end && start === 0) return;
    const from = start === end ? start - 1 : start;
    onChange(value.slice(0, from) + value.slice(end));
    window.requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(from, from);
    });
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="eyebrow block text-[var(--text-muted)]">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        autoComplete="off"
        className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 font-mono text-base text-[var(--text-primary)] outline-none focus:border-[var(--sem-blue)]"
      />
      <div className="flex flex-wrap gap-1">
        {SYMBOLS.map((s) => (
          <button
            key={s.label}
            type="button"
            title={s.title}
            aria-label={`Inserir ${s.title}`}
            onClick={() => insert(s.insert)}
            className="h-8 min-w-8 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 font-mono text-sm text-[var(--text-primary)] hover:border-[var(--sem-blue)]"
          >
            {s.label}
          </button>
        ))}
        <button
          type="button"
          aria-label="Apagar um símbolo"
          onClick={backspace}
          className="h-8 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 text-[var(--text-secondary)] hover:border-[var(--sem-blue)]"
        >
          <Delete className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function TruthTableView({
  model,
  trainMode,
  inputs,
  status,
  onCycle,
}: {
  model: TruthTableModel;
  trainMode: boolean;
  inputs: Record<string, CellInput>;
  status: CellValidationResult['cellStatus'] | null;
  onCycle: (key: string) => void;
}) {
  const lastCol = model.columns.length - 1;
  return (
    <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)]">
      <table className="min-w-full border-collapse font-mono text-sm">
        <thead className="bg-[var(--bg-elevated)]">
          <tr>
            {model.columns.map((col, ci) => (
              <th
                key={col}
                scope="col"
                className={`whitespace-nowrap border-b border-[var(--border-subtle)] px-3 py-2 text-center font-semibold ${
                  ci === lastCol ? 'text-[var(--sem-blue-text)]' : 'text-[var(--text-primary)]'
                } ${ci === model.variables.length - 1 ? 'border-r border-r-[var(--border-strong)]' : ''}`}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {model.rows.map((row) => (
            <tr key={row.rowIndex} className="odd:bg-[var(--bg-surface)] even:bg-[var(--bg-inset)]">
              {model.columns.map((col, ci) => {
                const isVar = ci < model.variables.length;
                const value = row.valuesByCol[col];
                const borderR = ci === model.variables.length - 1 ? 'border-r border-r-[var(--border-strong)]' : '';
                if (trainMode && !isVar) {
                  const key = `${row.rowIndex}:${col}`;
                  const input = inputs[key] ?? '?';
                  const st = status?.[key];
                  const tone =
                    st === 'correct'
                      ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                      : st === 'wrong'
                        ? 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)]';
                  return (
                    <td key={col} className={`px-2 py-1 text-center ${borderR}`}>
                      <button
                        type="button"
                        onClick={() => onCycle(key)}
                        aria-label={`Linha ${row.rowIndex + 1}, coluna ${col}: ${input === '?' ? 'vazia' : input}`}
                        className={`h-7 w-9 rounded border font-bold ${tone}`}
                      >
                        {input}
                      </button>
                    </td>
                  );
                }
                return (
                  <td
                    key={col}
                    className={`px-3 py-1.5 text-center font-semibold ${borderR} ${
                      value ? 'text-[var(--sem-green-text)]' : 'text-[var(--sem-coral-text)]'
                    } ${ci === lastCol ? 'bg-[var(--sem-blue-bg)]' : ''}`}
                  >
                    {value ? 'V' : 'F'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TruthTableCalculator() {
  const [expr, setExpr] = useState(() => loadText('logica:expr') ?? '(p → q) ∧ p');
  const [trainMode, setTrainMode] = useState(false);
  const [inputs, setInputs] = useState<Record<string, CellInput>>({});
  const [check, setCheck] = useState<CellValidationResult | null>(null);

  const parsed = useMemo(() => {
    try {
      const model = buildTruthTable(expr);
      return { model, c: toCExpression(parseLogicExpression(expr).ast), error: null as string | null };
    } catch (err) {
      return { model: null, c: null, error: errorMessage(err) };
    }
  }, [expr]);

  function changeExpr(next: string) {
    setExpr(next);
    saveText('logica:expr', next);
    setInputs({});
    setCheck(null);
  }

  function cycle(key: string) {
    setInputs((prev) => {
      const current = prev[key] ?? '?';
      const next: CellInput = current === '?' ? 'V' : current === 'V' ? 'F' : '?';
      return { ...prev, [key]: next };
    });
    setCheck(null);
  }

  const model = parsed.model;
  const info = model ? CLASS_INFO[model.classification] : null;

  return (
    <Card padding="lg" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
          <Table2 className="h-4 w-4 text-[var(--sem-blue-text)]" /> Calculadora de tabela-verdade
        </h2>
        <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={trainMode}
            onChange={(e) => {
              setTrainMode(e.target.checked);
              setInputs({});
              setCheck(null);
            }}
          />
          <Dumbbell className="h-3.5 w-3.5" /> Modo treino (eu preencho)
        </label>
      </div>

      <ExpressionInput id="logica-expr" label="Fórmula (até 3 variáveis: p, q, r)" value={expr} onChange={changeExpr} />

      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => changeExpr(p.expr)}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--sem-blue)] hover:text-[var(--text-primary)]"
          >
            {p.label}
          </button>
        ))}
      </div>

      {parsed.error ? (
        <p className="rounded-[var(--radius-sm)] border border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] px-3 py-2 text-sm text-[var(--text-primary)]">
          {parsed.error}
        </p>
      ) : null}

      {model && info ? (
        <div className="space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            {model.variables.length} variáve{model.variables.length === 1 ? 'l' : 'is'} → 2
            <sup>{model.variables.length}</sup> = {model.rows.length} linhas. Cada coluna do meio é um pedaço da
            fórmula, resolvido de dentro para fora.
          </p>
          <TruthTableView
            model={model}
            trainMode={trainMode}
            inputs={inputs}
            status={check?.cellStatus ?? null}
            onCycle={cycle}
          />

          {trainMode ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="primary" onClick={() => setCheck(validateBuilderCells(model, inputs))}>
                  Conferir
                </Button>
                {check ? (
                  <span className={`text-sm font-semibold ${check.allCorrect ? 'text-[var(--sem-green-text)]' : 'text-[var(--text-primary)]'}`}>
                    {check.correctCells}/{check.totalCells} células certas
                  </span>
                ) : (
                  <span className="text-xs text-[var(--text-muted)]">Clique nas células para alternar ? → V → F.</span>
                )}
              </div>
              {check && !check.allCorrect ? (
                <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                  {check.hints.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              ) : null}
              {check?.allCorrect ? (
                <p className="flex items-center gap-2 text-sm text-[var(--sem-green-text)]">
                  <CheckCircle2 className="h-4 w-4" /> Tabela perfeita! Desligue o modo treino para conferir a
                  classificação.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <div className={`rounded-[var(--radius-md)] border px-3 py-2 ${info.cls}`}>
                <div className="text-sm font-bold">{info.label}</div>
                <p className="mt-0.5 text-xs text-[var(--text-primary)]">{info.text}</p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2">
                <div className="text-xs font-semibold text-[var(--text-secondary)]">Em C (p, q, r valendo 0 ou 1):</div>
                <code className="mt-0.5 block break-words font-mono text-sm text-[var(--text-primary)]">{parsed.c}</code>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </Card>
  );
}

function EquivalenceChecker() {
  const [a, setA] = useState('¬(p ∧ q)');
  const [b, setB] = useState('¬p ∨ ¬q');

  const result = useMemo(() => {
    try {
      return { cmp: compareExpressions(a, b), error: null as string | null };
    } catch (err) {
      return { cmp: null, error: errorMessage(err) };
    }
  }, [a, b]);
  const cmp = result.cmp;
  const firstBad = cmp && cmp.contraexemplos.length > 0 ? cmp.rows[cmp.contraexemplos[0]] : null;

  return (
    <Card padding="lg" className="space-y-4">
      <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
        <Equal className="h-4 w-4 text-[var(--sem-green-text)]" /> Equivalência: as duas dizem a mesma coisa?
      </h2>
      <div className="flex flex-wrap gap-1.5">
        {EQUIV_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setA(p.a);
              setB(p.b);
            }}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--sem-blue)] hover:text-[var(--text-primary)]"
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <ExpressionInput id="logica-a" label="Fórmula A" value={a} onChange={setA} />
        <ExpressionInput id="logica-b" label="Fórmula B" value={b} onChange={setB} />
      </div>

      {result.error ? (
        <p className="rounded-[var(--radius-sm)] border border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] px-3 py-2 text-sm text-[var(--text-primary)]">
          {result.error}
        </p>
      ) : null}

      {cmp ? (
        <div className="space-y-3">
          <div
            className={`rounded-[var(--radius-md)] border px-3 py-2 text-sm ${
              cmp.equivalentes
                ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)]'
                : 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)]'
            }`}
          >
            {cmp.equivalentes ? (
              <p className="text-[var(--text-primary)]">
                <strong className="text-[var(--sem-green-text)]">Equivalentes (A ≡ B).</strong> Mesma tabela-verdade
                linha a linha: dá para trocar uma pela outra — inclusive dentro de um if em C.
              </p>
            ) : (
              <p className="text-[var(--text-primary)]">
                <strong className="text-[var(--sem-coral-text)]">Não equivalentes.</strong>{' '}
                {firstBad
                  ? `Contraexemplo na linha ${firstBad.rowIndex + 1} (${cmp.variables
                      .map((v) => `${v}=${firstBad.env[v] ? 'V' : 'F'}`)
                      .join(', ')}): A dá ${firstBad.valueA ? 'V' : 'F'} e B dá ${firstBad.valueB ? 'V' : 'F'}. Uma linha diferente já basta para derrubar a equivalência.`
                  : null}
              </p>
            )}
          </div>
          <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)]">
            <table className="min-w-full border-collapse font-mono text-sm">
              <thead className="bg-[var(--bg-elevated)]">
                <tr>
                  {cmp.variables.map((v) => (
                    <th key={v} scope="col" className="border-b border-[var(--border-subtle)] px-3 py-2 text-center">
                      {v}
                    </th>
                  ))}
                  <th scope="col" className="border-b border-l border-[var(--border-subtle)] px-3 py-2 text-center text-[var(--sem-blue-text)]">
                    A
                  </th>
                  <th scope="col" className="border-b border-[var(--border-subtle)] px-3 py-2 text-center text-[var(--sem-blue-text)]">
                    B
                  </th>
                  <th scope="col" className="border-b border-[var(--border-subtle)] px-3 py-2 text-center">
                    iguais?
                  </th>
                </tr>
              </thead>
              <tbody>
                {cmp.rows.map((row) => (
                  <tr key={row.rowIndex} className={row.equal ? 'odd:bg-[var(--bg-surface)] even:bg-[var(--bg-inset)]' : 'bg-[var(--sem-coral-bg)]'}>
                    {cmp.variables.map((v) => (
                      <td key={v} className="px-3 py-1.5 text-center text-[var(--text-secondary)]">
                        {row.env[v] ? 'V' : 'F'}
                      </td>
                    ))}
                    <td className={`border-l border-[var(--border-subtle)] px-3 py-1.5 text-center font-semibold ${row.valueA ? 'text-[var(--sem-green-text)]' : 'text-[var(--sem-coral-text)]'}`}>
                      {row.valueA ? 'V' : 'F'}
                    </td>
                    <td className={`px-3 py-1.5 text-center font-semibold ${row.valueB ? 'text-[var(--sem-green-text)]' : 'text-[var(--sem-coral-text)]'}`}>
                      {row.valueB ? 'V' : 'F'}
                    </td>
                    <td className="px-3 py-1.5 text-center">{row.equal ? '✓' : '✗'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </Card>
  );
}

export function LogicLab() {
  return (
    <div className="space-y-4">
      <p className="prose-66ch text-sm leading-relaxed text-[var(--text-secondary)]">
        Digite com os botões ou pelo teclado: <code className="font-mono">~</code> ou <code className="font-mono">!</code>{' '}
        para ¬, <code className="font-mono">&amp;</code> para ∧, <code className="font-mono">|</code> para ∨,{' '}
        <code className="font-mono">-&gt;</code> para → e <code className="font-mono">&lt;-&gt;</code> para ↔. Precedência:
        ¬ primeiro, depois ∧, ∨, → e por último ↔ — na dúvida, use parênteses.
      </p>
      <TruthTableCalculator />
      <EquivalenceChecker />
    </div>
  );
}
