import { CodeBlock } from './CodeBlock.tsx';

interface ComparativeCodeCardProps {
  titulo: string;
  origemLinguagem: 'python' | 'lua';
  codigoOrigem: string;
  codigoC: string;
  observacao: string;
}

export function ComparativeCodeCard({
  titulo,
  origemLinguagem,
  codigoOrigem,
  codigoC,
  observacao,
}: ComparativeCodeCardProps) {
  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
        Ponte {origemLinguagem === 'python' ? 'Python' : 'Lua'} → C
      </div>
      <h3 className="mt-1 text-[0.95rem] font-semibold text-[var(--text-primary)]">
        {titulo}
      </h3>

      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <div className="mb-1 text-xs font-medium text-[var(--sem-blue-text)]">
            {origemLinguagem === 'python' ? 'Python' : 'Lua'}
          </div>
          <CodeBlock code={codigoOrigem} language={origemLinguagem} />
        </div>
        <div>
          <div className="mb-1 text-xs font-medium text-[var(--sem-green-text)]">
            Linguagem C
          </div>
          <CodeBlock code={codigoC} language="c" />
        </div>
      </div>

      <p className="mt-3 text-sm text-[var(--sem-amber-text)] prose-66ch">{observacao}</p>
    </section>
  );
}
