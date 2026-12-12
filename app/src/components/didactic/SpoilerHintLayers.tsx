import { useState } from 'react';
import { ChevronDown, ChevronRight, Eye } from 'lucide-react';

interface SpoilerHintLayersProps {
  camada1IO: string;
  camada2Armadilha: string;
  camada3RoteiroLogico: string[];
  camadaMaximaAberta: 0 | 1 | 2 | 3;
  onOpenLayer: (layer: 1 | 2 | 3) => void;
}

export function SpoilerHintLayers({
  camada1IO,
  camada2Armadilha,
  camada3RoteiroLogico,
  camadaMaximaAberta,
  onOpenLayer,
}: SpoilerHintLayersProps) {
  // Camadas nascem fechadas ao trocar de problema (via key={problem.id}); usuário abre sob demanda
  const [openLayers, setOpenLayers] = useState<Record<1 | 2 | 3, boolean>>({
    1: false,
    2: false,
    3: false,
  });

  function toggleLayer(layer: 1 | 2 | 3) {
    const nextOpen = !openLayers[layer];
    setOpenLayers((prev) => ({ ...prev, [layer]: nextOpen }));
    if (nextOpen && layer > camadaMaximaAberta) {
      onOpenLayer(layer);
    }
  }

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="eyebrow text-[var(--text-muted)]">
          Dicas, da mais leve à mais forte (abra só se travar)
        </div>
        <div className="text-xs text-[var(--text-secondary)]">
          Abertas:{' '}
          <span className="font-mono text-[var(--text-primary)]">{camadaMaximaAberta}/3</span>
        </div>
      </div>

      {/* Camada 1 */}
      <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <button
          type="button"
          aria-expanded={openLayers[1]}
          onClick={() => toggleLayer(1)}
          className="w-full min-h-[42px] flex items-center justify-between gap-2 px-4 py-2.5 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
        >
          <span className="flex items-center gap-2">
            {openLayers[1] ? (
              <ChevronDown className="h-4 w-4 text-[var(--sem-blue-text)]" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
            )}
            <span>Dica 1: como ler a entrada e mostrar a saída</span>
          </span>
          <span className="text-xs text-[var(--sem-blue-text)] flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" />
            {openLayers[1] ? 'Fechar' : 'Abrir'}
          </span>
        </button>
        {openLayers[1] ? (
          <div className="border-t border-[var(--border-subtle)] px-4 py-3 text-sm text-[var(--text-secondary)] prose-66ch">
            {camada1IO}
          </div>
        ) : null}
      </div>

      {/* Camada 2 */}
      <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <button
          type="button"
          aria-expanded={openLayers[2]}
          onClick={() => toggleLayer(2)}
          className="w-full min-h-[42px] flex items-center justify-between gap-2 px-4 py-2.5 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
        >
          <span className="flex items-center gap-2">
            {openLayers[2] ? (
              <ChevronDown className="h-4 w-4 text-[var(--sem-amber-text)]" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
            )}
            <span>Dica 2: a armadilha deste problema</span>
          </span>
          <span className="text-xs text-[var(--sem-amber-text)] flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" />
            {openLayers[2] ? 'Fechar' : 'Abrir'}
          </span>
        </button>
        {openLayers[2] ? (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--sem-amber-bg)] px-4 py-3 text-sm text-[var(--text-primary)] prose-66ch">
            {camada2Armadilha}
          </div>
        ) : null}
      </div>

      {/* Camada 3 */}
      <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <button
          type="button"
          aria-expanded={openLayers[3]}
          onClick={() => toggleLayer(3)}
          className="w-full min-h-[42px] flex items-center justify-between gap-2 px-4 py-2.5 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
        >
          <span className="flex items-center gap-2">
            {openLayers[3] ? (
              <ChevronDown className="h-4 w-4 text-[var(--sem-coral-text)]" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
            )}
            <span>Dica 3: o passo a passo em português</span>
          </span>
          <span className="text-xs text-[var(--text-secondary)] flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" />
            {openLayers[3] ? 'Fechar' : 'Último recurso'}
          </span>
        </button>
        {openLayers[3] ? (
          <ol className="border-t border-[var(--border-subtle)] list-decimal pl-8 pr-4 py-3 space-y-1.5 text-sm text-[var(--text-secondary)] prose-66ch">
            {camada3RoteiroLogico.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        ) : null}
      </div>
    </section>
  );
}
