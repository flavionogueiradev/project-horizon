import { useState } from 'react';
import { Check, Copy, Mic } from 'lucide-react';
import type { BilingualTerm } from '../../schemas/lesson.schema.ts';

interface PresentationScriptCardProps {
  fala: string;
  termos: BilingualTerm[];
}

/**
 * "Fale como profissional": roteiro curto para apresentar o tema usando os termos
 * técnicos que se usam no Brasil. Ler em voz alta ativa o efeito protégé
 * (aprender explicando para alguém).
 */
export function PresentationScriptCard({ fala, termos }: PresentationScriptCardProps) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(fala);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1800);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] border-l-[3px] border-l-[var(--sem-amber)] bg-[var(--bg-surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="eyebrow inline-flex items-center gap-1.5 text-[var(--sem-amber-text)]">
          <Mic className="h-3.5 w-3.5" />
          Como falar numa apresentação
        </div>
        <button
          type="button"
          onClick={() => void copiar()}
          className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-2 py-1 text-2xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
        >
          {copiado ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copiado ? 'Copiado' : 'Copiar'}
        </button>
      </div>

      <blockquote className="border-l-2 border-[var(--border-strong)] pl-3 text-reading leading-[1.7] text-[var(--text-primary)] prose-66ch">
        {fala}
      </blockquote>

      <div className="flex flex-wrap gap-1.5">
        {termos.map((t) => (
          <span
            key={t.en}
            title={t.definicaoCurta}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-2xs text-[var(--text-secondary)]"
          >
            <strong className="font-semibold text-[var(--text-primary)]">{t.pt}</strong>
            <span className="text-[var(--text-muted)]"> · {t.en}</span>
          </span>
        ))}
      </div>

      <p className="text-2xs text-[var(--text-muted)] prose-66ch">
        Treino de 1 minuto: leia em voz alta 2 vezes; na 3ª, tente falar sem olhar. Explicar
        para alguém (nem que seja para a parede) fixa mais do que reler.
      </p>
    </section>
  );
}
