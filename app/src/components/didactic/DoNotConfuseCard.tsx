interface SideInfo {
  rotulo: string;
  simbolo: string;
  definicao: string;
  exemplo: string;
}

interface DoNotConfuseCardProps {
  titulo: string;
  esquerda: SideInfo;
  direita: SideInfo;
}

export function DoNotConfuseCard({ titulo, esquerda, direita }: DoNotConfuseCardProps) {
  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-amber-text)]">
        Não confunda
      </div>
      <h3 className="mt-1 text-[0.95rem] font-semibold text-[var(--text-primary)]">
        {titulo}
      </h3>

      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-[var(--radius-md)] border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] p-3.5">
          <div className="text-xs font-semibold text-[var(--sem-blue-text)]">
            {esquerda.rotulo}
          </div>
          <div className="mt-1.5 font-mono text-lg font-bold text-[var(--text-primary)]">
            {esquerda.simbolo}
          </div>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{esquerda.definicao}</p>
          <div className="mt-2 rounded bg-[var(--bg-inset)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]">
            {esquerda.exemplo}
          </div>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] p-3.5">
          <div className="text-xs font-semibold text-[var(--sem-green-text)]">
            {direita.rotulo}
          </div>
          <div className="mt-1.5 font-mono text-lg font-bold text-[var(--text-primary)]">
            {direita.simbolo}
          </div>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{direita.definicao}</p>
          <div className="mt-2 rounded bg-[var(--bg-inset)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]">
            {direita.exemplo}
          </div>
        </div>
      </div>
    </section>
  );
}
