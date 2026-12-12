import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Lightbulb,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { CodeBlock } from '../../components/didactic/CodeBlock.tsx';
import { Button, buttonClasses, Card } from '../../components/ui/index.ts';
import { getBeecrowdIndexById, type BeecrowdIndexItem } from '../../content/catalog-index.ts';
import {
  LAB_C_EXERCISES,
  getLabCExercise,
  resolveLabTest,
  type LabCExercise,
} from '../../content/lab/c-exercises.ts';
import { analyzeCommonCBugs } from '../../engines/c-linter-local.ts';
import { parseGccOutput } from '../../engines/gcc-translate.ts';
import { judgeOutput } from '../../engines/judge/engine.ts';
import { LocalApiError, runCProgram, type LocalHealth } from '../../lib/local-api.ts';
import { CodeEditor, type EditorMark } from './CodeEditor.tsx';
import { CRunResults, type RunTest, type RunView } from './CRunResults.tsx';
import { LabAiHelper } from '../ai/AiButtons.tsx';
import {
  downloadTextFile,
  loadJson,
  loadText,
  saveJson,
  saveText,
  useDebouncedSave,
  useSolvedExercises,
} from './lab-storage.ts';

type Workspace =
  | { kind: 'exercicio'; exercise: LabCExercise }
  | { kind: 'livre' }
  | { kind: 'beecrowd'; problem: BeecrowdIndexItem };

interface EditableTest {
  entrada: string;
  saida: string;
}

const LIVRE_TEMPLATE = `#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) {
        return 0;
    }
    printf("Voce digitou %d\\n", n);
    return 0;
}
`;

const BEECROWD_TEMPLATE = `#include <stdio.h>

int main(void) {
    // 1) leia a entrada exatamente como o enunciado descreve
    // 2) calcule
    // 3) imprima no formato exato (espaços, maiúsculas e \\n contam)

    return 0;
}
`;

const MAX_TESTS = 12;

const EXERCISE_GROUPS = [
  { label: 'Base — trilha de Algoritmos', exercises: LAB_C_EXERCISES.filter((e) => !e.licaoRef.startsWith('AR')) },
  { label: 'Arsenal — otimização e técnicas', exercises: LAB_C_EXERCISES.filter((e) => e.licaoRef.startsWith('AR')) },
];

function workspaceId(ws: Workspace): string {
  if (ws.kind === 'exercicio') return ws.exercise.id;
  if (ws.kind === 'beecrowd') return `bee-${ws.problem.id}`;
  return 'livre';
}

/** Saída colada do site costuma perder o \n final; entrada idem. */
function withFinalNewline(text: string): string {
  const normalized = text.replace(/\r\n?/g, '\n');
  return normalized !== '' && !normalized.endsWith('\n') ? `${normalized}\n` : normalized;
}

function ServerStatus({ health, loading }: { health: LocalHealth | null; loading: boolean }) {
  if (loading) return <span className="text-2xs text-[var(--text-muted)]">verificando servidor…</span>;
  if (!health) {
    return (
      <span className="rounded-full border border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] px-2 py-0.5 text-2xs font-semibold text-[var(--sem-coral-text)]">
        servidor local desligado
      </span>
    );
  }
  if (!health.c.disponivel) {
    return (
      <span className="rounded-full border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] px-2 py-0.5 text-2xs font-semibold text-[var(--sem-amber-text)]">
        gcc não encontrado
      </span>
    );
  }
  const version = /(\d+\.\d+\.\d+)/.exec(health.c.versao ?? '')?.[1];
  return (
    <span
      title={health.c.versao ?? undefined}
      className="rounded-full border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-2 py-0.5 text-2xs font-semibold text-[var(--sem-green-text)]"
    >
      gcc {version ?? ''} pronto
    </span>
  );
}

function CannotRunNotice({ health, onRetry }: { health: LocalHealth | null; onRetry: () => void }) {
  return (
    <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] px-4 py-3 text-sm text-[var(--text-primary)]">
      {!health ? (
        <p>
          Para compilar e rodar C, abra o app pelo <code className="font-mono">scripts\start-guide.ps1</code> (ou{' '}
          <code className="font-mono">npm run dev</code> dentro da pasta <code className="font-mono">app</code>). No site
          publicado (estático) só as abas Web e Lógica funcionam. Pode escrever o código mesmo assim: ele fica salvo.
        </p>
      ) : (
        <p>
          O servidor está no ar, mas não achei o <strong>gcc</strong>. Instale o MSYS2 (msys2.org), rode no terminal
          &quot;MSYS2 UCRT64&quot; o comando <code className="font-mono">pacman -S mingw-w64-ucrt-x86_64-gcc</code> e
          coloque <code className="font-mono">C:\msys64\ucrt64\bin</code> no PATH do Windows.
        </p>
      )}
      <Button size="xs" variant="secondary" onClick={onRetry}>
        Verificar de novo
      </Button>
    </div>
  );
}

function ExerciseHeader({ exercise, solved }: { exercise: LabCExercise; solved: boolean }) {
  const exemplos = exercise.testes.filter((t) => !t.borda);
  const bordas = exercise.testes.length - exemplos.length;
  return (
    <Card padding="lg" className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="eyebrow text-[var(--text-muted)]">
            {exercise.id} · nível {exercise.nivel} · {exercise.conceito}
          </div>
          <h2 className="mt-1 flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
            {exercise.titulo}
            {solved ? <CheckCircle2 className="h-5 w-5 text-[var(--sem-green-text)]" aria-label="Resolvido" /> : null}
          </h2>
        </div>
        <Link to={`/licao/${exercise.licaoRef}`} className={buttonClasses({ variant: 'ghost', size: 'xs' })}>
          Rever a lição {exercise.licaoRef}
        </Link>
      </div>
      <p className="prose-66ch text-sm leading-relaxed text-[var(--text-primary)]">{exercise.enunciado}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="eyebrow text-[var(--text-muted)]">Entrada</div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{exercise.entrada}</p>
        </div>
        <div>
          <div className="eyebrow text-[var(--text-muted)]">Saída</div>
          <pre className="m-0 mt-1 whitespace-pre-wrap font-mono text-xs text-[var(--text-secondary)]">{exercise.saida}</pre>
        </div>
      </div>
      <div className="space-y-2">
        <div className="eyebrow text-[var(--text-muted)]">Exemplo{exemplos.length > 1 ? 's' : ''}</div>
        <div className="grid gap-2 sm:grid-cols-2">
          {exemplos.map((t) => (
            <div key={t.nome} className="grid grid-cols-2 gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2">
              <div className="min-w-0">
                <div className="text-2xs text-[var(--text-muted)]">entrada</div>
                <pre className="m-0 overflow-x-auto font-mono text-xs text-[var(--text-primary)]">{t.entrada || '(nenhuma)'}</pre>
              </div>
              <div className="min-w-0">
                <div className="text-2xs text-[var(--text-muted)]">saída</div>
                <pre className="m-0 overflow-x-auto font-mono text-xs text-[var(--text-primary)]">{t.saida}</pre>
              </div>
            </div>
          ))}
        </div>
        {bordas > 0 ? (
          <p className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <Lock className="h-3.5 w-3.5 text-[var(--sem-amber-text)]" />
            +{bordas} caso{bordas > 1 ? 's' : ''} de borda escondido{bordas > 1 ? 's' : ''}, como no juiz. Antes de rodar,
            pergunte: que entrada quebraria meu código?
          </p>
        ) : null}
      </div>
    </Card>
  );
}

function TestsEditor({ tests, onChange }: { tests: EditableTest[]; onChange: (next: EditableTest[]) => void }) {
  const update = (i: number, patch: Partial<EditableTest>) =>
    onChange(tests.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));
  return (
    <Card padding="md" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[var(--text-primary)]">
          Testes ({tests.length}/{MAX_TESTS})
        </h3>
        <Button
          size="xs"
          variant="secondary"
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          disabled={tests.length >= MAX_TESTS}
          onClick={() => onChange([...tests, { entrada: '', saida: '' }])}
        >
          Adicionar teste
        </Button>
      </div>
      <p className="text-xs text-[var(--text-secondary)]">
        Cada teste roda o programa do zero com a entrada escrita. A saída esperada é opcional: se preencher, o juiz
        compara letra por letra.
      </p>
      {tests.map((t, i) => (
        <div key={i} className="grid gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2.5 sm:grid-cols-[1fr_1fr_auto]">
          <label className="space-y-1 text-2xs text-[var(--text-muted)]">
            <span>Entrada {i + 1}</span>
            <textarea
              value={t.entrada}
              onChange={(e) => update(i, { entrada: e.target.value })}
              rows={3}
              spellCheck={false}
              className="block w-full resize-y rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--sem-blue)]"
            />
          </label>
          <label className="space-y-1 text-2xs text-[var(--text-muted)]">
            <span>Saída esperada (opcional)</span>
            <textarea
              value={t.saida}
              onChange={(e) => update(i, { saida: e.target.value })}
              rows={3}
              spellCheck={false}
              className="block w-full resize-y rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-[var(--sem-blue)]"
            />
          </label>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => onChange(tests.filter((_, idx) => idx !== i))}
              disabled={tests.length <= 1}
              aria-label={`Remover teste ${i + 1}`}
              className="rounded p-1.5 text-[var(--text-muted)] hover:text-[var(--sem-coral-text)] disabled:opacity-30"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </Card>
  );
}

function HintsCard({
  exercise,
  solved,
  attempts,
}: {
  exercise: LabCExercise;
  solved: boolean;
  attempts: number;
}) {
  const [opened, setOpened] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const solutionUnlocked = solved || attempts >= 3;

  return (
    <Card padding="md" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Lightbulb className="h-4 w-4 text-[var(--sem-amber-text)]" /> Dicas em camadas
        </h3>
        <span className="text-2xs text-[var(--text-muted)]">
          {opened}/3 abertas · {attempts} tentativa{attempts === 1 ? '' : 's'}
        </span>
      </div>
      {!solved && attempts >= 2 && opened === 0 ? (
        <p className="text-xs text-[var(--sem-amber-text)]">
          Duas tentativas sem passar: abra a dica 1. Travar um pouco é ótimo; travar muito só cansa.
        </p>
      ) : null}
      {exercise.dicas.slice(0, opened).map((dica, i) => (
        <p
          key={i}
          className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-sm leading-relaxed text-[var(--text-primary)]"
        >
          <strong>Dica {i + 1}:</strong> {dica}
        </p>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        {opened < 3 ? (
          <Button size="xs" variant="secondary" onClick={() => setOpened((n) => n + 1)}>
            Abrir dica {opened + 1}
          </Button>
        ) : null}
        {solutionUnlocked && !showSolution ? (
          <Button
            size="xs"
            variant={solved ? 'secondary' : 'ghost'}
            onClick={() => (solved || confirming ? setShowSolution(true) : setConfirming(true))}
          >
            {solved ? 'Comparar com a solução de referência' : confirming ? 'Sim, mostrar a solução' : 'Ver a solução'}
          </Button>
        ) : null}
      </div>
      {confirming && !showSolution && !solved ? (
        <p className="text-xs text-[var(--text-secondary)]">
          Certeza? Tentar mais uma vez com a dica 3 aberta fixa muito mais do que ler a resposta.
        </p>
      ) : null}
      {!solutionUnlocked ? (
        <p className="text-2xs text-[var(--text-muted)]">
          A solução de referência libera quando você acertar ou depois de 3 tentativas.
        </p>
      ) : null}
      {showSolution ? (
        <div className="space-y-2">
          <CodeBlock code={exercise.solucao} language="c" />
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">Por que funciona:</strong> {exercise.porQueFunciona}
          </p>
        </div>
      ) : null}
    </Card>
  );
}

function CWorkspace({
  workspace,
  health,
  onRetryHealth,
  solved,
  onSolved,
  onNext,
}: {
  workspace: Workspace;
  health: LocalHealth | null;
  onRetryHealth: () => void;
  solved: Set<string>;
  onSolved: (id: string) => void;
  onNext: (() => void) | null;
}) {
  const id = workspaceId(workspace);
  const codeKey = `c:codigo:${id}`;
  const testsKey = `c:testes:${id}`;
  const attemptsKey = `c:tentativas:${id}`;
  const initialCode =
    workspace.kind === 'exercicio'
      ? workspace.exercise.codigoInicial
      : workspace.kind === 'beecrowd'
        ? BEECROWD_TEMPLATE
        : LIVRE_TEMPLATE;

  const [code, setCode] = useState(() => loadText(codeKey) ?? initialCode);
  useDebouncedSave(codeKey, code);
  const [customTests, setCustomTests] = useState<EditableTest[]>(() =>
    loadJson<EditableTest[]>(testsKey, [{ entrada: '', saida: '' }]),
  );
  const [attempts, setAttempts] = useState(() => Number(loadText(attemptsKey) ?? '0') || 0);
  const [view, setView] = useState<RunView | null>(null);
  const [viewCode, setViewCode] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [focusLine, setFocusLine] = useState<{ linha: number; nonce: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const canRun = health?.c.disponivel === true;
  const exercise = workspace.kind === 'exercicio' ? workspace.exercise : null;
  const isSolved = exercise ? solved.has(exercise.id) : false;

  useEffect(() => {
    if (workspace.kind !== 'exercicio') saveJson(testsKey, customTests);
  }, [customTests, testsKey, workspace.kind]);

  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  function currentTests(): RunTest[] {
    if (exercise) return exercise.testes.map(resolveLabTest);
    const filled = customTests.filter((t) => t.entrada.trim() !== '' || t.saida.trim() !== '');
    const source = filled.length > 0 ? filled : [{ entrada: '', saida: '' }];
    return source.map((t, i) => ({
      nome: `Teste ${i + 1}`,
      entrada: withFinalNewline(t.entrada),
      saida: t.saida.trim() === '' ? null : withFinalNewline(t.saida),
      borda: false,
    }));
  }

  async function handleRun() {
    if (running || !canRun) return;
    const tests = currentTests();
    const snapshot = code;
    setRunning(true);
    try {
      const result = await runCProgram(snapshot, tests.map((t) => t.entrada), 2000);
      const verdicts = result.compile.ok
        ? result.runs.map((run, i) => (tests[i]?.saida != null ? judgeOutput(run, tests[i].saida ?? '') : null))
        : [];
      const judged = verdicts.filter((v) => v !== null);
      const allAccepted = result.compile.ok && judged.length > 0 && judged.every((v) => v?.verdict === 'aceito');
      setView({
        runId: Date.now(),
        tests,
        compileOk: result.compile.ok,
        compileStderr: result.compile.stderr,
        compileMs: result.compile.ms,
        runs: result.runs,
        diagnostics: parseGccOutput(result.compile.stderr),
        verdicts,
        lint: allAccepted ? [] : analyzeCommonCBugs(snapshot),
        error: null,
      });
      setViewCode(snapshot);
      if (exercise) {
        if (allAccepted) {
          onSolved(exercise.id);
        } else {
          const next = attempts + 1;
          setAttempts(next);
          saveText(attemptsKey, String(next));
        }
      }
    } catch (err) {
      setView({
        runId: Date.now(),
        tests,
        compileOk: false,
        compileStderr: '',
        compileMs: 0,
        runs: [],
        diagnostics: [],
        verdicts: [],
        lint: [],
        error: err instanceof LocalApiError ? err.message : 'Falha inesperada ao rodar o programa.',
      });
      setViewCode(snapshot);
    } finally {
      setRunning(false);
      window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
    }
  }

  const marks: EditorMark[] =
    view && viewCode === code
      ? [
          ...view.diagnostics
            .filter((d) => d.linha !== null && (d.tipo === 'erro' || d.tipo === 'aviso'))
            .map((d) => ({ linha: d.linha ?? 1, tipo: d.tipo === 'erro' ? ('erro' as const) : ('aviso' as const) })),
        ]
      : [];

  const aiEnunciado = exercise
    ? `${exercise.titulo}: ${exercise.enunciado}\nEntrada: ${exercise.entrada}\nSaída: ${exercise.saida}`
    : workspace.kind === 'beecrowd'
      ? `Beecrowd ${workspace.problem.id} — ${workspace.problem.titulo} (conceito: ${workspace.problem.conceitoPrincipal}). O enunciado completo está no site do Beecrowd; os testes do aluno vêm dos exemplos dele.`
      : 'Programa livre do aluno (sem enunciado definido).';

  const judged = view ? view.verdicts.filter((v) => v !== null) : [];
  const allAccepted = Boolean(view?.compileOk) && judged.length > 0 && judged.every((v) => v?.verdict === 'aceito');
  const fileName = exercise ? `${exercise.id.toLowerCase()}.c` : workspace.kind === 'beecrowd' ? `beecrowd-${workspace.problem.id}.c` : 'rascunho.c';

  return (
    <div className="space-y-4">
      {exercise ? <ExerciseHeader exercise={exercise} solved={isSolved} /> : null}
      {workspace.kind === 'beecrowd' ? (
        <Card padding="lg" className="space-y-3">
          <div className="eyebrow text-[var(--text-muted)]">
            Beecrowd {workspace.problem.id} · {workspace.problem.conceitoPrincipal}
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">{workspace.problem.titulo}</h2>
          <p className="prose-66ch text-sm leading-relaxed text-[var(--text-secondary)]">
            Cole nos testes abaixo a entrada e a saída de exemplo do enunciado oficial. Depois invente pelo menos uma
            entrada de borda (o menor valor, o maior, zero, negativo…) antes de enviar no site.
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={workspace.problem.urlOficial}
              target="_blank"
              rel="noreferrer"
              className={buttonClasses({ variant: 'secondary', size: 'xs' })}
            >
              <ExternalLink className="h-3.5 w-3.5" /> Enunciado oficial
            </a>
            <Link to={`/beecrowd/${workspace.problem.id}`} className={buttonClasses({ variant: 'ghost', size: 'xs' })}>
              Dicas e checklist do problema
            </Link>
          </div>
        </Card>
      ) : null}
      {workspace.kind === 'livre' ? (
        <Card padding="md" className="space-y-1">
          <div className="eyebrow text-[var(--text-muted)]">Modo livre</div>
          <p className="text-sm text-[var(--text-secondary)]">
            Seu rascunho de C para testar qualquer ideia. Cada teste roda o programa com a entrada que você escrever; o
            código fica salvo neste navegador.
          </p>
        </Card>
      ) : null}

      <CodeEditor
        value={code}
        onChange={setCode}
        language="c"
        ariaLabel={`Código C — ${exercise ? exercise.titulo : workspace.kind === 'beecrowd' ? workspace.problem.titulo : 'modo livre'}`}
        onRun={() => void handleRun()}
        marks={marks}
        focusLine={focusLine}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          size="md"
          onClick={() => void handleRun()}
          disabled={!canRun || running}
          leftIcon={<Play className="h-4 w-4" />}
        >
          {running ? 'Compilando e rodando…' : exercise ? 'Rodar testes' : 'Compilar e rodar'}
        </Button>
        <Button
          size="xs"
          variant="ghost"
          leftIcon={<Copy className="h-3.5 w-3.5" />}
          onClick={() => {
            void navigator.clipboard?.writeText(code).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            });
          }}
        >
          {copied ? 'Copiado!' : 'Copiar'}
        </Button>
        <Button
          size="xs"
          variant="ghost"
          leftIcon={<Download className="h-3.5 w-3.5" />}
          onClick={() => downloadTextFile(fileName, code)}
        >
          Baixar .c
        </Button>
        <Button
          size="xs"
          variant={confirmReset ? 'danger' : 'ghost'}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          onClick={() => {
            if (!confirmReset) {
              setConfirmReset(true);
              return;
            }
            setCode(initialCode);
            setConfirmReset(false);
          }}
        >
          {confirmReset ? 'Confirmar: apagar e restaurar' : 'Restaurar código inicial'}
        </Button>
      </div>

      {!canRun ? <CannotRunNotice health={health} onRetry={onRetryHealth} /> : null}

      {workspace.kind !== 'exercicio' ? <TestsEditor tests={customTests} onChange={setCustomTests} /> : null}

      <div ref={resultsRef} aria-live="polite" className="scroll-mt-20 space-y-3">
        {view ? (
          <CRunResults
            view={view}
            onGoToLine={(linha) => setFocusLine({ linha, nonce: Date.now() })}
          />
        ) : null}
        {view ? <LabAiHelper view={view} code={viewCode ?? code} enunciado={aiEnunciado} /> : null}
        {exercise && allAccepted ? (
          <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] p-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-[var(--sem-green-text)]">
              <CheckCircle2 className="h-5 w-5" /> Aceito em todos os testes, inclusive nas bordas!
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">{exercise.porQueFunciona}</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Fixação: explique em voz alta, em uma frase, qual foi a armadilha deste exercício. Se não souber dizer,
              compare com a solução de referência nas dicas.
            </p>
            {onNext ? (
              <Button size="sm" variant="success" rightIcon={<ChevronRight className="h-4 w-4" />} onClick={onNext}>
                Próximo exercício
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {exercise ? <HintsCard key={exercise.id} exercise={exercise} solved={isSolved} attempts={attempts} /> : null}
    </div>
  );
}

export function CLab({
  health,
  healthLoading,
  onRetryHealth,
}: {
  health: LocalHealth | null;
  healthLoading: boolean;
  onRetryHealth: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const [solved, markSolved] = useSolvedExercises();
  const [defaultExerciseId] = useState(
    () => (LAB_C_EXERCISES.find((e) => !solved.has(e.id)) ?? LAB_C_EXERCISES[0]).id,
  );

  const beeId = Number(params.get('beecrowd') ?? '');
  const problem = Number.isInteger(beeId) && beeId > 0 ? getBeecrowdIndexById(beeId) : undefined;
  const livre = params.get('modo') === 'livre';
  const exercise = !problem && !livre ? (getLabCExercise(params.get('ex') ?? '') ?? getLabCExercise(defaultExerciseId)) : undefined;

  const workspace: Workspace | null = problem
    ? { kind: 'beecrowd', problem }
    : livre
      ? { kind: 'livre' }
      : exercise
        ? { kind: 'exercicio', exercise }
        : null;

  function go(patch: Record<string, string | null>) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('aba', 'c');
        for (const [k, v] of Object.entries(patch)) {
          if (v === null) next.delete(k);
          else next.set(k, v);
        }
        return next;
      },
      { replace: true },
    );
  }

  const index = exercise ? LAB_C_EXERCISES.findIndex((e) => e.id === exercise.id) : -1;
  const prev = index > 0 ? LAB_C_EXERCISES[index - 1] : null;
  const next = index >= 0 && index < LAB_C_EXERCISES.length - 1 ? LAB_C_EXERCISES[index + 1] : null;
  const goExercise = (id: string) => go({ ex: id, modo: null, beecrowd: null });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="lab-exercicio" className="sr-only">
          Exercício de C
        </label>
        <select
          id="lab-exercicio"
          value={exercise?.id ?? ''}
          onChange={(e) => goExercise(e.target.value)}
          className="h-9 min-w-0 max-w-full flex-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-2 text-sm text-[var(--text-primary)] sm:flex-none"
        >
          {!exercise ? <option value="">Escolha um exercício…</option> : null}
          {EXERCISE_GROUPS.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.exercises.map((e) => (
                <option key={e.id} value={e.id}>
                  {solved.has(e.id) ? '✓ ' : ''}
                  {e.id} · {e.titulo} ({e.licaoRef})
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <Button
          size="xs"
          variant="ghost"
          aria-label="Exercício anterior"
          disabled={!prev}
          onClick={() => prev && goExercise(prev.id)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          size="xs"
          variant="ghost"
          aria-label="Próximo exercício"
          disabled={!next}
          onClick={() => next && goExercise(next.id)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button size="xs" variant={livre ? 'primary' : 'secondary'} onClick={() => go({ modo: 'livre', ex: null, beecrowd: null })}>
          Modo livre
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-[var(--text-secondary)] tabular-nums">
            {LAB_C_EXERCISES.filter((e) => solved.has(e.id)).length}/{LAB_C_EXERCISES.length} resolvidos
          </span>
          <ServerStatus health={health} loading={healthLoading} />
        </div>
      </div>

      {workspace ? (
        <CWorkspace
          key={workspaceId(workspace)}
          workspace={workspace}
          health={health}
          onRetryHealth={onRetryHealth}
          solved={solved}
          onSolved={markSolved}
          onNext={exercise && next ? () => goExercise(next.id) : null}
        />
      ) : null}
    </div>
  );
}
