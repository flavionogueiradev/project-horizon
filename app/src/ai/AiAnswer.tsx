import { useState } from 'react';
import { AlertTriangle, Bot, CheckCircle2, Copy, Loader2, ShieldCheck, Square } from 'lucide-react';
import { InlineMarkdown, MarkdownLite } from './MarkdownLite.tsx';
import { cleanLatex } from './markdown.ts';
import type { AiTaskState } from './useAiTask.ts';

const REVIEW_STEP = {
  revisando: 'Um segundo modelo está conferindo esta resposta…',
  confirmando: 'Ele achou algo suspeito. Um terceiro modelo está confirmando…',
  corrigindo: 'Erro confirmado. Corrigindo a resposta…',
} as const;

export const AI_SETUP_FILE = 'scripts\\ligar-ia.cmd';

/** Aviso curto de como ligar a IA (a chave fica só no Windows, nunca no app). */
export function AiSetupNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className="space-y-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-[var(--text-secondary)]">
      <p>
        <strong className="text-[var(--text-primary)]">IA desligada.</strong> Para ligar, abra a pasta do projeto, dê
        dois cliques em <code className="font-mono text-[var(--text-primary)]">{AI_SETUP_FILE}</code> e cole a chave da
        NVIDIA quando ele pedir.
      </p>
      {!compact ? (
        <p>
          Não precisa editar nenhum arquivo. A chave fica guardada só no seu usuário do Windows, nunca no navegador nem
          no Git.
        </p>
      ) : null}
    </div>
  );
}

export function AiAnswer({
  state,
  onStop,
  title = 'Monitor IA',
}: {
  state: AiTaskState;
  onStop?: () => void;
  title?: string;
}) {
  const [copied, setCopied] = useState(false);
  if (state.status === 'idle') return null;

  if (state.status === 'error') {
    return (
      <div className="space-y-2">
        <div className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] px-3 py-2 text-sm text-[var(--text-primary)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sem-coral-text)]" />
          <p>{state.error}</p>
        </div>
        {state.errorKind === 'nao-configurada' ? <AiSetupNotice compact /> : null}
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--sem-blue-border)] bg-[var(--bg-surface)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[var(--sem-blue-text)]">
          <Bot className="h-3.5 w-3.5 shrink-0" />
          <span>{title}</span>
          {state.model ? (
            <span title={state.model} className="truncate font-mono text-2xs font-normal text-[var(--text-muted)]">
              · {state.model.split('/').pop()}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-1.5">
          {state.status === 'running' && onStop ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-0.5 text-2xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Square className="h-3 w-3" /> Parar
            </button>
          ) : null}
          {state.status === 'done' && state.text ? (
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(state.text).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                });
              }}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-0.5 text-2xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Copy className="h-3 w-3" /> {copied ? 'Copiado' : 'Copiar'}
            </button>
          ) : null}
        </div>
      </div>

      {state.text ? (
        <MarkdownLite text={state.text} />
      ) : (
        <p className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" />
          {state.thinking ? 'Pensando com calma antes de responder…' : 'Escrevendo…'}
        </p>
      )}
      {state.text && state.thinking ? (
        <p className="flex items-center gap-1.5 text-2xs text-[var(--text-muted)]">
          <Loader2 className="h-3 w-3 animate-spin" /> pensando…
        </p>
      ) : null}

      {state.redacted ? (
        <p className="text-2xs text-[var(--sem-amber-text)]">
          A trava anti-cola escondeu código desta resposta: a pista basta para você escrever a sua versão.
        </p>
      ) : null}

      {state.review ? (
        state.review.status === 'running' ? (
          <p className="flex items-center gap-1.5 text-2xs text-[var(--text-muted)]">
            <Loader2 className="h-3 w-3 animate-spin" /> {REVIEW_STEP[state.review.etapa ?? 'revisando']}
          </p>
        ) : state.review.status === 'ok' ? (
          <p className="flex items-center gap-1.5 text-2xs text-[var(--sem-green-text)]">
            <ShieldCheck className="h-3.5 w-3.5" /> Conferida por um segundo modelo: nenhum erro encontrado.
          </p>
        ) : state.review.status === 'duvida' || state.review.status === 'corrigida' ? (
          <div className="space-y-1 rounded-[var(--radius-sm)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] px-2.5 py-2 text-xs text-[var(--text-primary)]">
            <p className="flex items-center gap-1.5 font-semibold text-[var(--sem-amber-text)]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {state.review.status === 'corrigida'
                ? 'A resposta foi corrigida: dois modelos acharam erro na primeira versão.'
                : 'Um revisor desconfiou desta resposta. Confira com a lição antes de confiar.'}
            </p>
            {state.review.problemas.length > 0 ? (
              <ul className="list-disc space-y-0.5 pl-5">
                {state.review.problemas.map((p, i) => (
                  <li key={i}>
                    <InlineMarkdown text={cleanLatex(p)} />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <p className="text-2xs text-[var(--text-muted)]">Revisão automática indisponível agora.</p>
        )
      ) : null}

      {state.status === 'done' && !state.review ? (
        <p className="flex items-center gap-1 text-2xs text-[var(--text-muted)]">
          <CheckCircle2 className="h-3 w-3" /> IA pode errar: confira com a lição e com o compilador.
        </p>
      ) : null}
    </div>
  );
}
