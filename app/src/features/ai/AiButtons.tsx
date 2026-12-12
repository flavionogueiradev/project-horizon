import { useEffect, useState } from 'react';
import { Bot, Lightbulb } from 'lucide-react';
import { AiAnswer, AiSetupNotice } from '../../ai/AiAnswer.tsx';
import { promptDicaBeecrowd, promptDicaTeste, promptExplicarErroC } from '../../ai/prompts.ts';
import { useAiTask } from '../../ai/useAiTask.ts';
import { Button } from '../../components/ui/index.ts';
import { describeExit, VERDICT_LABEL } from '../../engines/judge/engine.ts';
import { useLocalHealth } from '../../lib/useLocalHealth.ts';
import type { RunView } from '../lab/CRunResults.tsx';

function useIaReady() {
  const { health, loading } = useLocalHealth();
  return { ready: Boolean(health?.ia.configurada), loading, serverUp: health !== null };
}

/** Ajuda da IA no Lab de C: explica o erro do gcc ou dá UMA pista para o teste que falhou. */
export function LabAiHelper({ view, code, enunciado }: { view: RunView; code: string; enunciado: string }) {
  const { ready, loading } = useIaReady();
  const { state, run, stop, reset } = useAiTask();
  const [showSetup, setShowSetup] = useState(false);

  useEffect(() => {
    reset();
  }, [view.runId, reset]);

  if (view.error) return null;

  const failingIndex = view.compileOk
    ? view.runs.findIndex((r, i) => {
        const v = view.verdicts[i];
        if (v) return v.verdict !== 'aceito';
        return r.timedOut || r.outputLimitExceeded || describeExit(r.exitCode, r.signal) !== null;
      })
    : -1;
  const compileHelp = !view.compileOk;
  if (!compileHelp && failingIndex < 0) return null;

  function ask() {
    if (!ready) {
      setShowSetup(true);
      return;
    }
    if (compileHelp) {
      const messages = promptExplicarErroC({
        enunciado,
        codigo: code,
        stderr: view.compileStderr,
        traducoes: view.diagnostics
          .filter((d) => d.explicacao && d.tipo !== 'nota')
          .slice(0, 3)
          .map((d) => `linha ${d.linha ?? '?'}: ${d.explicacao}`),
      });
      void run({
        role: 'codigo',
        redact: 4,
        maxTokens: 900,
        messages,
        review: { pergunta: `Explique o primeiro erro de compilação.\n${messages[1].content}`, material: '' },
      });
      return;
    }
    const test = view.tests[failingIndex];
    const runCase = view.runs[failingIndex];
    const verdict = view.verdicts[failingIndex];
    const crash = describeExit(runCase.exitCode, runCase.signal);
    const messages = promptDicaTeste({
      enunciado,
      codigo: code,
      entrada: test.entrada,
      esperado: test.saida,
      obtido: runCase.stdout,
      veredito: verdict ? VERDICT_LABEL[verdict.verdict] : runCase.timedOut ? 'Tempo limite excedido' : 'Erro de execução',
      explicacaoJuiz: verdict?.explicacao ?? crash ?? '',
    });
    void run({
      role: 'codigo',
      redact: 2,
      maxTokens: 900,
      messages,
      review: { pergunta: `Dê uma pista para este teste que falhou.\n${messages[1].content}`, material: '', pista: true },
    });
  }

  return (
    <div className="space-y-2">
      {state.status === 'idle' || state.status === 'error' ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={loading}
          leftIcon={compileHelp ? <Bot className="h-4 w-4" /> : <Lightbulb className="h-4 w-4" />}
          onClick={ask}
        >
          {compileHelp ? 'Explicar este erro com a IA' : 'Pedir uma pista à IA (sem entregar a resposta)'}
        </Button>
      ) : null}
      {showSetup && !ready ? <AiSetupNotice /> : null}
      <AiAnswer state={state} onStop={stop} title={compileHelp ? 'Monitor IA · erro do gcc' : 'Monitor IA · pista'} />
    </div>
  );
}

/** Pista da IA dentro do modal do Beecrowd, a partir do prompt cirúrgico que o app já monta. */
export function BeecrowdAiHint({ promptCirurgico }: { promptCirurgico: string }) {
  const { ready, loading } = useIaReady();
  const { state, run, stop } = useAiTask();
  const [showSetup, setShowSetup] = useState(false);

  return (
    <div className="space-y-2">
      <Button
        size="sm"
        variant="secondary"
        disabled={loading || state.status === 'running'}
        leftIcon={<Lightbulb className="h-4 w-4" />}
        onClick={() => {
          if (!ready) {
            setShowSetup(true);
            return;
          }
          void run({
            role: 'codigo',
            redact: 2,
            maxTokens: 800,
            messages: promptDicaBeecrowd(promptCirurgico),
            review: { pergunta: promptCirurgico, material: '', pista: true },
          });
        }}
      >
        Pedir uma pista à IA (sem a resposta pronta)
      </Button>
      {showSetup && !ready ? <AiSetupNotice /> : null}
      <AiAnswer state={state} onStop={stop} title="Monitor IA · pista Beecrowd" />
    </div>
  );
}
