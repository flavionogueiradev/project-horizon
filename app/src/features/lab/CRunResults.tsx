import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { CLintAlert } from '../../engines/c-linter-local.ts';
import type { GccDiagnostic } from '../../engines/gcc-translate.ts';
import { describeExit, type JudgeResult, type Verdict } from '../../engines/judge/engine.ts';
import type { RunCaseResult } from '../../lib/local-api.ts';

export interface RunTest {
  nome: string;
  entrada: string;
  /** null = sem saída esperada (só executa e mostra). */
  saida: string | null;
  borda: boolean;
}

const VERDICT_STYLE: Record<Verdict | 'executou', string> = {
  aceito: 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]',
  'erro-apresentacao': 'border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] text-[var(--sem-amber-text)]',
  'resposta-errada': 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]',
  'tempo-limite': 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]',
  'erro-execucao': 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]',
  'saida-excessiva': 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]',
  executou: 'border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-secondary)]',
};

const MAX_LINES_SHOWN = 200;
/** Testes de carga têm linhas com centenas de milhares de caracteres: mostra só o começo. */
const MAX_LINE_CHARS = 600;

function OutputBlock({
  title,
  text,
  showWs,
  highlightLine,
  tone,
}: {
  title: string;
  text: string;
  showWs: boolean;
  highlightLine?: number;
  tone?: 'expected' | 'got';
}) {
  const all = text.split('\n');
  const endsWithNewline = text.endsWith('\n');
  const lines = endsWithNewline ? all.slice(0, -1) : all;
  const shown = lines.slice(0, MAX_LINES_SHOWN);
  const hl =
    tone === 'expected'
      ? 'bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
      : 'bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]';
  return (
    <div className="min-w-0 space-y-1">
      <div className="eyebrow text-[var(--text-muted)]">{title}</div>
      <pre className="m-0 max-h-64 overflow-auto rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-2 font-mono text-xs leading-5 text-[var(--text-primary)]">
        {text === '' ? (
          <span className="text-[var(--text-muted)]">(vazia)</span>
        ) : (
          shown.map((line, i) => {
            const hasNewline = i < lines.length - 1 || endsWithNewline;
            const cut = line.length > MAX_LINE_CHARS;
            const visible = cut ? line.slice(0, MAX_LINE_CHARS) : line;
            const display = showWs ? visible.replace(/ /g, '·').replace(/\t/g, '→') : visible;
            return (
              <div key={i} className={highlightLine === i + 1 ? hl : undefined}>
                {display === '' && !showWs ? ' ' : display}
                {cut ? (
                  <span className="text-[var(--text-muted)]">
                    … (+{(line.length - MAX_LINE_CHARS).toLocaleString('pt-BR')} caracteres)
                  </span>
                ) : null}
                {showWs && hasNewline ? <span className="text-[var(--text-muted)]">⏎</span> : null}
              </div>
            );
          })
        )}
        {lines.length > MAX_LINES_SHOWN ? (
          <div className="text-[var(--text-muted)]">… mais {lines.length - MAX_LINES_SHOWN} linhas</div>
        ) : null}
      </pre>
    </div>
  );
}

export function DiagnosticsList({
  diagnostics,
  onGoToLine,
}: {
  diagnostics: GccDiagnostic[];
  onGoToLine: (linha: number) => void;
}) {
  return (
    <ul className="space-y-2">
      {diagnostics.map((d, i) => (
        <li
          key={`${d.tipo}-${d.linha}-${i}`}
          className="space-y-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`rounded-full border px-2 py-0.5 text-2xs font-semibold ${
                d.tipo === 'aviso'
                  ? VERDICT_STYLE['erro-apresentacao']
                  : d.tipo === 'nota'
                    ? VERDICT_STYLE.executou
                    : VERDICT_STYLE['resposta-errada']
              }`}
            >
              {d.tipo === 'erro' ? 'Erro' : d.tipo === 'aviso' ? 'Aviso' : d.tipo === 'link' ? 'Linkagem' : 'Nota'}
            </span>
            {d.linha !== null ? (
              <button
                type="button"
                onClick={() => onGoToLine(d.linha ?? 1)}
                className="font-mono text-[var(--sem-blue-text)] underline-offset-2 hover:underline"
              >
                linha {d.linha}
                {d.coluna !== null ? `:${d.coluna}` : ''} → ir
              </button>
            ) : null}
          </div>
          <p className="text-sm leading-relaxed text-[var(--text-primary)]">
            {d.explicacao ??
              'Ainda não tenho tradução pronta para esta mensagem. Leia o original abaixo e confira a linha indicada — e a de cima, porque o erro costuma começar antes.'}
          </p>
          <p className="break-words font-mono text-2xs text-[var(--text-muted)]">gcc: {d.original}</p>
        </li>
      ))}
    </ul>
  );
}

function TestResultCard({
  test,
  run,
  verdict,
  index,
  showWs,
}: {
  test: RunTest;
  run: RunCaseResult;
  verdict: JudgeResult | null;
  index: number;
  showWs: boolean;
}) {
  const crash = describeExit(run.exitCode, run.signal);
  const status: Verdict | 'executou' = verdict
    ? verdict.verdict
    : run.timedOut
      ? 'tempo-limite'
      : run.outputLimitExceeded
        ? 'saida-excessiva'
        : crash
          ? 'erro-execucao'
          : 'executou';
  const label = verdict
    ? verdict.titulo
    : status === 'executou'
      ? 'Executou'
      : status === 'tempo-limite'
        ? 'Tempo limite excedido'
        : status === 'saida-excessiva'
          ? 'Saída excessiva'
          : 'Erro de execução';
  const [open, setOpen] = useState(status !== 'aceito');
  const Icon = status === 'aceito' ? CheckCircle2 : status === 'executou' ? ChevronRight : status === 'tempo-limite' ? Clock : XCircle;

  return (
    <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--bg-elevated)]"
      >
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
        )}
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-2xs font-semibold ${VERDICT_STYLE[status]}`}
        >
          <Icon className="h-3 w-3" />
          {label}
        </span>
        <span className="min-w-0 truncate font-medium text-[var(--text-primary)]">
          Teste {index + 1} — {test.nome}
        </span>
        <span className="ml-auto shrink-0 font-mono text-2xs text-[var(--text-muted)]">{run.ms} ms</span>
      </button>

      {open ? (
        <div className="space-y-3 border-t border-[var(--border-subtle)] px-3 py-3">
          {verdict && verdict.verdict !== 'aceito' ? (
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {verdict.explicacao}
              {verdict.linhaDiferenca ? (
                <span className="text-[var(--text-secondary)]"> (primeira diferença na linha {verdict.linhaDiferenca} da saída)</span>
              ) : null}
            </p>
          ) : null}
          {!verdict && status !== 'executou' ? (
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {status === 'tempo-limite'
                ? 'O programa não terminou a tempo: laço infinito, leitura esperando entrada que não veio ou algoritmo lento demais.'
                : status === 'saida-excessiva'
                  ? 'O programa imprimiu demais — quase sempre um printf dentro de um laço infinito.'
                  : crash}
            </p>
          ) : null}
          <div className={`grid gap-3 ${test.saida !== null ? 'lg:grid-cols-3' : 'sm:grid-cols-2'}`}>
            <OutputBlock title={test.borda ? 'Entrada (caso de borda)' : 'Entrada'} text={test.entrada} showWs={showWs} />
            {test.saida !== null ? (
              <OutputBlock
                title="Saída esperada"
                text={test.saida}
                showWs={showWs}
                highlightLine={verdict?.linhaDiferenca}
                tone="expected"
              />
            ) : null}
            <OutputBlock
              title="Saída do seu programa"
              text={run.stdout}
              showWs={showWs}
              highlightLine={verdict?.linhaDiferenca}
              tone="got"
            />
          </div>
          {run.stderr.trim() !== '' ? (
            <OutputBlock title="Saída de erro (stderr — o juiz ignora)" text={run.stderr} showWs={false} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export interface RunView {
  /** Muda a cada execução: os cartões dos testes reabrem do zero. */
  runId: number;
  tests: RunTest[];
  compileOk: boolean;
  compileStderr: string;
  compileMs: number;
  runs: RunCaseResult[];
  diagnostics: GccDiagnostic[];
  verdicts: (JudgeResult | null)[];
  lint: CLintAlert[];
  error: string | null;
}

export function CRunResults({ view, onGoToLine }: { view: RunView; onGoToLine: (linha: number) => void }) {
  const [showWs, setShowWs] = useState(false);

  if (view.error) {
    return (
      <div className="rounded-[var(--radius-md)] border border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] px-4 py-3 text-sm text-[var(--text-primary)]">
        {view.error}
      </div>
    );
  }

  const errors = view.diagnostics.filter((d) => d.tipo === 'erro' || d.tipo === 'link');
  const warnings = view.diagnostics.filter((d) => d.tipo === 'aviso');
  const judged = view.verdicts.filter((v): v is JudgeResult => v !== null);
  const accepted = judged.filter((v) => v.verdict === 'aceito').length;
  const allAccepted = view.compileOk && judged.length > 0 && accepted === judged.length;

  return (
    <div className="space-y-3">
      {!view.compileOk ? (
        <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--sem-coral-text)]">
            <XCircle className="h-4 w-4" /> Não compilou — o gcc parou antes de rodar
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Corrija o PRIMEIRO erro da lista e rode de novo: um erro costuma gerar vários outros em cascata.
          </p>
          <DiagnosticsList diagnostics={errors.length > 0 ? [...errors, ...warnings] : view.diagnostics} onGoToLine={onGoToLine} />
          <details className="text-xs">
            <summary className="cursor-pointer text-[var(--text-secondary)]">Mensagem completa do gcc</summary>
            <pre className="mt-2 max-h-64 overflow-auto rounded-[var(--radius-sm)] bg-[var(--bg-inset)] p-2 font-mono text-2xs text-[var(--text-primary)]">
              {view.compileStderr || '(sem mensagem)'}
            </pre>
          </details>
        </div>
      ) : null}

      {view.compileOk && warnings.length > 0 ? (
        <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--sem-amber-text)]">
            <AlertTriangle className="h-4 w-4" /> Compilou com {warnings.length} aviso{warnings.length > 1 ? 's' : ''} — aviso
            costuma ser bug de verdade
          </h3>
          <DiagnosticsList diagnostics={warnings} onGoToLine={onGoToLine} />
        </div>
      ) : null}

      {view.compileOk ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {judged.length > 0 ? (
                <span className={allAccepted ? 'text-[var(--sem-green-text)]' : undefined}>
                  {accepted} de {judged.length} teste{judged.length > 1 ? 's' : ''} aceito{judged.length > 1 ? 's' : ''}
                </span>
              ) : (
                'Execução concluída'
              )}
              <span className="ml-2 font-mono text-2xs font-normal text-[var(--text-muted)]">
                compilou em {view.compileMs} ms
              </span>
            </p>
            <button
              type="button"
              onClick={() => setShowWs((v) => !v)}
              aria-pressed={showWs}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-2 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {showWs ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showWs ? 'Esconder espaços' : 'Mostrar espaços (· e ⏎)'}
            </button>
          </div>
          <div className="space-y-2">
            {view.runs.map((run, i) => (
              <TestResultCard
                key={`${view.runId}-${i}`}
                index={i}
                test={view.tests[i]}
                run={run}
                verdict={view.verdicts[i] ?? null}
                showWs={showWs}
              />
            ))}
          </div>
        </>
      ) : null}

      {!allAccepted && view.lint.length > 0 ? (
        <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <ShieldAlert className="h-4 w-4 text-[var(--sem-amber-text)]" /> Revisor local encontrou{' '}
            {view.lint.length} ponto{view.lint.length > 1 ? 's' : ''} suspeito{view.lint.length > 1 ? 's' : ''}
          </h3>
          <ul className="space-y-2">
            {view.lint.map((alert, i) => (
              <li key={`${alert.ruleId}-${i}`} className="text-sm leading-relaxed">
                <button
                  type="button"
                  onClick={() => onGoToLine(alert.line)}
                  className="mr-1.5 font-mono text-xs text-[var(--sem-blue-text)] hover:underline"
                >
                  linha {alert.line}
                </button>
                <strong className="text-[var(--text-primary)]">{alert.title}.</strong>{' '}
                <span className="text-[var(--text-secondary)]">
                  {alert.explanation} {alert.suggestion}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
