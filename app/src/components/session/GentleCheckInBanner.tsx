import { Info } from 'lucide-react';
import { Link } from 'react-router-dom';

interface GentleCheckInBannerProps {
  diasAusente: number;
  onStartWarmup: () => void;
}

export function GentleCheckInBanner({
  diasAusente,
  onStartWarmup,
}: GentleCheckInBannerProps) {
  return (
    <section
      aria-label="Check-in gentil"
      className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-4 py-3"
    >
      <div className="flex items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sem-blue-text)]" />
        <p className="text-sm text-[var(--text-primary)] prose-66ch">
          Faz {diasAusente} dias desde sua última sessão. Tudo certo — nada foi zerado. Quer um
          aquecimento leve de 5 min com os conceitos que estão esfriando?
        </p>
      </div>
      <Link
        to="/revisao"
        onClick={onStartWarmup}
        className="shrink-0 inline-flex items-center justify-center rounded-[var(--radius-sm)] border border-[var(--sem-blue)] bg-[var(--sem-blue)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
      >
        Fazer Aquecimento 5 min
      </Link>
    </section>
  );
}
