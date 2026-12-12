import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from './client.ts';
import { loadAiConfig } from './config.ts';
import type { AiRole } from './models.ts';
import { AiError, isAbort, reviewAnswer, runAi } from './orchestrator.ts';
import { redactFullSolutions } from './text.ts';

export interface AiReviewState {
  status: 'running' | 'ok' | 'duvida' | 'corrigida' | 'erro';
  /** Em que passo a conferência está (só quando status = running). */
  etapa?: 'revisando' | 'confirmando' | 'corrigindo';
  problemas: string[];
}

export interface AiTaskState {
  status: 'idle' | 'running' | 'done' | 'error';
  text: string;
  model: string | null;
  thinking: boolean;
  error: string | null;
  errorKind: AiError['kind'] | null;
  redacted: boolean;
  review: AiReviewState | null;
}

export const IDLE_AI_STATE: AiTaskState = {
  status: 'idle',
  text: '',
  model: null,
  thinking: false,
  error: null,
  errorKind: null,
  redacted: false,
  review: null,
};

export interface AiTaskRequest {
  role: AiRole;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  /** Trava anti-cola: troca bloco de código maior que N linhas (ou com main) por um aviso; 0 = nenhum código. */
  redact?: number;
  /** Se presente e a revisão dupla estiver ligada, outro modelo confere a resposta. */
  review?: {
    pergunta: string;
    material: string;
    /** Pista: confere a pista sem cobrar a solução e sem mostrar ao aluno o que os revisores disseram (entregaria a resposta). */
    pista?: boolean;
  };
}

/** Executa uma tarefa de IA com streaming, cancelamento e revisão opcional. */
export function useAiTask() {
  const [state, setState] = useState<AiTaskState>(IDLE_AI_STATE);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const run = useCallback(async (req: AiTaskRequest): Promise<string | null> => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setState({ ...IDLE_AI_STATE, status: 'running' });
    const guard = (t: string) => (req.redact === undefined ? { text: t, redacted: false } : redactFullSolutions(t, req.redact));

    try {
      const { text, model } = await runAi({
        role: req.role,
        messages: req.messages,
        temperature: req.temperature,
        maxTokens: req.maxTokens,
        signal: ctrl.signal,
        onText: (t) => setState((s) => ({ ...s, text: guard(t).text })),
        onThinking: (thinking) => setState((s) => ({ ...s, thinking })),
        onModel: (m) => setState((s) => ({ ...s, model: m })),
      });
      const final = guard(text);
      const wantsReview = Boolean(req.review) && loadAiConfig().revisaoDupla;
      setState((s) => ({
        ...s,
        status: 'done',
        text: final.text,
        model,
        thinking: false,
        redacted: final.redacted,
        review: wantsReview ? { status: 'running', etapa: 'revisando', problemas: [] } : null,
      }));
      if (wantsReview && req.review) {
        try {
          const review = await reviewAnswer({
            pergunta: req.review.pergunta,
            resposta: final.text,
            material: req.review.material,
            pista: req.review.pista,
            modeloQueRespondeu: model,
            signal: ctrl.signal,
            onEtapa: (etapa) => setState((s) => ({ ...s, review: { status: 'running', etapa, problemas: [] } })),
          });
          const checked = guard(review.texto).text;
          const problemas = req.review.pista ? [] : review.problemas;
          setState((s) => ({ ...s, text: checked, review: { status: review.status, problemas } }));
          return checked;
        } catch (err) {
          if (!isAbort(err)) setState((s) => ({ ...s, review: { status: 'erro', problemas: [] } }));
          else setState((s) => ({ ...s, review: null }));
        }
      }
      return final.text;
    } catch (err) {
      if (isAbort(err) || ctrl.signal.aborted) {
        setState((s) => ({ ...s, status: s.text ? 'done' : 'idle', thinking: false }));
        return null;
      }
      const aiErr = err instanceof AiError ? err : null;
      setState((s) => ({
        ...s,
        status: 'error',
        thinking: false,
        error: err instanceof Error ? err.message : 'Falha na IA.',
        errorKind: aiErr?.kind ?? 'outro',
      }));
      return null;
    }
  }, []);

  const stop = useCallback(() => controller.current?.abort(), []);
  const reset = useCallback(() => {
    controller.current?.abort();
    setState(IDLE_AI_STATE);
  }, []);

  return { state, run, stop, reset };
}
