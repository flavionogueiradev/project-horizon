import { useEffect, useRef, useState } from 'react';
import { Brain, Loader2 } from 'lucide-react';
import { AiSetupNotice } from '../../ai/AiAnswer.tsx';
import { cleanLatex } from '../../ai/markdown.ts';
import { InlineMarkdown } from '../../ai/MarkdownLite.tsx';
import { AiError, isAbort, runAiJson } from '../../ai/orchestrator.ts';
import { feynmanSchema, promptFeynman, type FeynmanResult } from '../../ai/prompts.ts';
import { Button } from '../../components/ui/index.ts';
import { useLocalHealth } from '../../lib/useLocalHealth.ts';
import type { MicroLesson } from '../../schemas/lesson.schema.ts';

const NOTA_LABEL = ['Vamos de novo', 'Faltou bastante', 'Quase lá', 'Explicou como monitor!'];

function Pontos({ titulo, tom, itens }: { titulo: string; tom: string; itens: string[] }) {
  if (itens.length === 0) return null;
  return (
    <div>
      <div className={`text-xs font-semibold ${tom}`}>{titulo}</div>
      <ul className="list-disc pl-5 text-[var(--text-primary)]">
        {itens.map((item, i) => (
          <li key={i}>
            <InlineMarkdown text={cleanLatex(item)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

type CheckState =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'done'; result: FeynmanResult; model: string }
  | { status: 'error'; message: string; kind: AiError['kind'] | null };

/** Técnica Feynman com correção: a IA compara a SUA explicação com os pontos-chave da lição. */
export function FeynmanCheck({ lesson, explicacao }: { lesson: MicroLesson; explicacao: string }) {
  const { health, loading } = useLocalHealth();
  const [state, setState] = useState<CheckState>({ status: 'idle' });
  const controller = useRef<AbortController | null>(null);
  const ready = Boolean(health?.ia.configurada);

  useEffect(() => () => controller.current?.abort(), []);

  async function avaliar() {
    if (explicacao.trim().split(/\s+/).length < 8) {
      setState({ status: 'error', message: 'Escreva pelo menos uma ou duas frases completas antes de pedir a avaliação.', kind: null });
      return;
    }
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setState({ status: 'running' });
    try {
      const { data, model } = await runAiJson({
        role: 'rapido',
        schema: feynmanSchema(lesson.fechamento.pontosChaveMonitoria.length),
        temperature: 0.1,
        maxTokens: 1200,
        signal: ctrl.signal,
        messages: promptFeynman({
          titulo: `${lesson.id} — ${lesson.titulo}`,
          pergunta: lesson.fechamento.promptAutoexplicacao,
          pontosChave: lesson.fechamento.pontosChaveMonitoria,
          explicacao,
        }),
      });
      setState({ status: 'done', result: data, model });
    } catch (err) {
      if (isAbort(err)) return;
      setState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Falha na avaliação.',
        kind: err instanceof AiError ? err.kind : null,
      });
    }
  }

  if (!loading && !ready) {
    return (
      <div className="space-y-1.5">
        <p className="text-xs text-[var(--text-muted)]">
          Com a IA ligada, o Monitor corrige sua explicação contra os pontos-chave (técnica Feynman).
        </p>
        <AiSetupNotice compact />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Button
        size="sm"
        variant="secondary"
        disabled={loading || state.status === 'running'}
        leftIcon={state.status === 'running' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
        onClick={() => void avaliar()}
      >
        {state.status === 'running' ? 'Avaliando sua explicação…' : 'Corrigir minha explicação com a IA'}
      </Button>

      {state.status === 'error' ? (
        <div className="space-y-1.5">
          <p className="text-xs text-[var(--sem-coral-text)]">{state.message}</p>
          {state.kind === 'nao-configurada' ? <AiSetupNotice compact /> : null}
        </div>
      ) : null}

      {state.status === 'done' ? (
        <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-lg font-bold text-[var(--text-primary)]">{state.result.nota}/3</span>
              <span
                className={`text-sm font-semibold ${
                  state.result.nota === 3
                    ? 'text-[var(--sem-green-text)]'
                    : state.result.nota === 2
                      ? 'text-[var(--sem-blue-text)]'
                      : 'text-[var(--sem-amber-text)]'
                }`}
              >
                {NOTA_LABEL[state.result.nota]}
              </span>
            </div>
            <span title={state.model} className="font-mono text-2xs text-[var(--text-muted)]">
              {state.model.split('/').pop()}
            </span>
          </div>
          <Pontos titulo="Você acertou" tom="text-[var(--sem-green-text)]" itens={state.result.acertos} />
          <Pontos titulo="Corrija isto" tom="text-[var(--sem-coral-text)]" itens={state.result.erros} />
          <Pontos titulo="Tente lembrar o que faltou" tom="text-[var(--sem-amber-text)]" itens={state.result.faltou} />
          {state.result.dica ? (
            <p className="text-[var(--text-secondary)]">
              <InlineMarkdown text={cleanLatex(state.result.dica)} />
            </p>
          ) : null}
          {state.result.nota < 3 ? (
            <p className="text-2xs text-[var(--text-muted)]">
              Reescreva sem olhar a lista e peça a correção de novo: cada reescrita de cabeça fortalece a memória.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
