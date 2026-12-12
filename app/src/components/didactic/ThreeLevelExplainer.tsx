import { useState } from 'react';
import { Baby, GraduationCap, Rocket } from 'lucide-react';
import type { NiveisExplicacao } from '../../schemas/lesson.schema.ts';

type Nivel = keyof NiveisExplicacao;

const NIVEIS: {
  id: Nivel;
  rotulo: string;
  legenda: string;
  Icon: typeof Baby;
  cor: string;
}[] = [
  {
    id: 'crianca',
    rotulo: '5 anos',
    legenda: 'A ideia sem nenhum termo difícil.',
    Icon: Baby,
    cor: 'var(--sem-green-text)',
  },
  {
    id: 'prova',
    rotulo: 'Prova',
    legenda: 'Do jeito que o professor cobra, com os termos técnicos.',
    Icon: GraduationCap,
    cor: 'var(--sem-blue-text)',
  },
  {
    id: 'pro',
    rotulo: 'Pro',
    legenda: 'O detalhe que pouca gente sabe.',
    Icon: Rocket,
    cor: 'var(--sem-amber-text)',
  },
];

interface ThreeLevelExplainerProps {
  niveis: NiveisExplicacao;
}

/**
 * Explicação em 3 camadas (concreteness fading): começa concreta e vai ficando técnica.
 * Abre sempre no nível "5 anos" para a ideia entrar antes dos termos.
 */
export function ThreeLevelExplainer({ niveis }: ThreeLevelExplainerProps) {
  const [ativo, setAtivo] = useState<Nivel>('crianca');
  const [vistos, setVistos] = useState<Set<Nivel>>(() => new Set(['crianca']));
  const atual = NIVEIS.find((n) => n.id === ativo) ?? NIVEIS[0];

  function abrir(id: Nivel) {
    setAtivo(id);
    setVistos((prev) => new Set(prev).add(id));
  }

  const proximo = NIVEIS[NIVEIS.findIndex((n) => n.id === ativo) + 1];

  return (
    <section
      className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
      aria-label="Explicação em 3 níveis"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="eyebrow text-[var(--text-muted)]">Explicação em 3 níveis</div>
        <span className="text-2xs text-[var(--text-muted)] tabular-nums">
          {vistos.size}/3 lidos
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Nível da explicação"
        className="mt-2 grid grid-cols-3 gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1"
      >
        {NIVEIS.map(({ id, rotulo, Icon, cor }) => {
          const ativoAqui = id === ativo;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={ativoAqui}
              onClick={() => abrir(id)}
              className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded px-2 py-1.5 text-xs font-semibold transition-colors ${
                ativoAqui
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-[inset_0_0_0_1px_var(--border-strong)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: cor }} />
              <span>{rotulo}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="mt-3">
        <p className="text-2xs font-medium" style={{ color: atual.cor }}>
          {atual.legenda}
        </p>
        <p className="mt-1.5 text-reading leading-[1.7] text-[var(--text-primary)] prose-66ch whitespace-pre-line">
          {niveis[ativo]}
        </p>
      </div>

      {proximo ? (
        <button
          type="button"
          onClick={() => abrir(proximo.id)}
          className="mt-3 text-xs font-medium text-[var(--sem-blue-text)] hover:underline"
        >
          Entendi — subir para o nível {proximo.rotulo} →
        </button>
      ) : null}
    </section>
  );
}
