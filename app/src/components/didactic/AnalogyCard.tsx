interface AnalogyCardProps {
  titulo: string;
  texto: string;
}

export function AnalogyCard({ titulo, texto }: AnalogyCardProps) {
  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] border-l-[3px] border-l-[var(--sem-blue)] bg-[var(--bg-surface)] p-4">
      <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-blue-text)]">
        Analogia concreta
      </div>
      <h3 className="mt-1 text-[0.95rem] font-semibold text-[var(--text-primary)]">
        {titulo}
      </h3>
      <p className="mt-1.5 text-[0.95rem] leading-[1.65] text-[var(--text-secondary)] prose-66ch">
        {texto}
      </p>
    </section>
  );
}
