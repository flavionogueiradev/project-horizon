interface QuickRefTableProps {
  titulo: string;
  colunas: string[];
  linhas: string[][];
}

export function QuickRefTable({ titulo, colunas, linhas }: QuickRefTableProps) {
  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <h3 className="text-reading font-semibold text-[var(--text-primary)]">{titulo}</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm tabular-nums">
          <thead>
            <tr className="border-b border-[var(--border-subtle)]">
              {colunas.map((col, idx) => (
                <th
                  key={idx}
                  className="eyebrow px-3 py-2 text-[var(--text-muted)]"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {linhas.map((linha, rIdx) => (
              <tr key={rIdx} className="hover:bg-[var(--bg-inset)] transition-colors">
                {linha.map((cel, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-3 py-2 ${
                      cIdx === 0
                        ? 'font-mono font-medium text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {cel}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
