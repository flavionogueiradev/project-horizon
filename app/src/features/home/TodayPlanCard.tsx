import type React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { ButtonLink, Card } from '../../components/ui/index.ts';

export interface PlanStep {
  id: 'aquecer' | 'aprender' | 'praticar';
  nome: string;
  tempo: string;
  titulo: string;
  detalhe?: string;
  rota: string;
  acao: string;
  feito: boolean;
  /** Não há nada para fazer neste passo hoje (ex.: nenhum card vencendo). */
  vazio?: boolean;
  onAbrir?: () => void;
}

interface TodayPlanCardProps {
  steps: PlanStep[];
  /** Ex.: "Sprint 1, 2 de 8 lições". */
  contexto: string;
  gancho: string | null;
  rodape?: React.ReactNode;
}

/** O coração da Home: três passos na ordem, com um único botão em destaque (o passo da vez). */
export function TodayPlanCard({ steps, contexto, gancho, rodape }: TodayPlanCardProps) {
  const atual = steps.find((s) => !s.feito && !s.vazio);

  return (
    <Card variant="highlight" padding="lg" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          {atual ? 'Roteiro de hoje' : 'Roteiro de hoje concluído'}
        </h1>
        <span className="text-xs tabular-nums text-[var(--text-muted)]">{contexto}</span>
      </div>

      {gancho ? (
        <p className="prose-66ch text-sm text-[var(--text-secondary)]">
          Você parou aqui: <span className="text-[var(--text-primary)]">{gancho}</span>
        </p>
      ) : null}

      <ol className="divide-y divide-[var(--border-subtle)]">
        {steps.map((step, idx) => {
          const ehAtual = step === atual;
          const quieto = step.feito || step.vazio;
          return (
            <li
              key={step.id}
              aria-current={ehAtual ? 'step' : undefined}
              className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 py-3.5 first:pt-0 last:pb-0"
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold ${
                  step.feito
                    ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                    : ehAtual
                      ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                      : 'border-[var(--border-strong)] text-[var(--text-muted)]'
                }`}
              >
                {step.feito ? <Check className="h-3.5 w-3.5" aria-label="Feito" /> : idx + 1}
              </span>
              <div className="min-w-0 flex-1 basis-52">
                <div className="text-xs text-[var(--text-muted)]">
                  {step.nome} · {step.tempo}
                </div>
                <div
                  className={`text-sm font-semibold ${
                    quieto ? 'text-[var(--text-secondary)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {step.titulo}
                </div>
                {step.detalhe ? (
                  <p className="prose-66ch mt-0.5 text-xs text-[var(--text-secondary)]">
                    {step.detalhe}
                  </p>
                ) : null}
              </div>
              <ButtonLink
                to={step.rota}
                onClick={step.onAbrir}
                variant={ehAtual ? 'primary' : 'ghost'}
                size={ehAtual ? 'md' : 'sm'}
                rightIcon={ehAtual ? <ArrowRight className="h-4 w-4" /> : undefined}
              >
                {step.acao}
              </ButtonLink>
            </li>
          );
        })}
      </ol>

      {!atual ? (
        <p className="prose-66ch text-sm text-[var(--text-secondary)]">
          Se ainda tiver fôlego, faça uma pausa e repita o ciclo com uma matéria diferente.
        </p>
      ) : null}

      {rodape ? (
        <div className="border-t border-[var(--border-subtle)] pt-3">{rodape}</div>
      ) : null}
    </Card>
  );
}
