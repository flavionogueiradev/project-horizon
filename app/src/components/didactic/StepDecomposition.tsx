interface StepDecompositionProps {
  titulo: string;
  passos: { esquerda: string; direitaTag: string }[];
  conclusao: string;
}

export function StepDecomposition({ titulo, passos, conclusao }: StepDecompositionProps) {
  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
        Decomposição em degraus
      </div>
      <h3 className="mt-1 text-[0.95rem] font-semibold text-[var(--text-primary)]">
        {titulo}
      </h3>

      <ul className="mt-3 divide-y divide-[var(--border-subtle)] rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
        {passos.map((passo, idx) => (
          <li key={idx} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="font-mono text-[var(--text-primary)] tabular-nums">
              {passo.esquerda}
            </span>
            <span className="shrink-0 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
              {passo.direitaTag}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-3 rounded-[var(--radius-sm)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-3 py-2 text-sm font-medium text-[var(--sem-green-text)]">
        <span className="mr-2 text-[0.72rem] font-semibold uppercase tracking-[0.08em]">
          Conclusão:
        </span>
        <span className="font-mono">{conclusao}</span>
      </div>
    </section>
  );
}
