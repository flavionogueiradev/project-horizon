import { FlaskConical } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Tabs } from '../components/ui/index.ts';
import { CLab } from '../features/lab/CLab.tsx';
import { LogicLab } from '../features/lab/LogicLab.tsx';
import { WebLab } from '../features/lab/WebLab.tsx';
import { useLocalHealth } from '../lib/useLocalHealth.ts';

type LabTab = 'c' | 'web' | 'logica';

const TABS: { id: LabTab; label: string }[] = [
  { id: 'c', label: 'C · Algoritmos' },
  { id: 'web', label: 'Web · HTML, CSS e JS' },
  { id: 'logica', label: 'Lógica · Tabela-verdade' },
];

export function LabPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('aba');
  const aba: LabTab = raw === 'web' || raw === 'logica' ? raw : 'c';
  const { health, loading, refresh } = useLocalHealth();

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
          <FlaskConical className="h-5 w-5 text-[var(--sem-blue-text)]" /> Laboratório
        </h1>
        <p className="prose-66ch text-sm text-[var(--text-secondary)]">
          Aprender fazendo: C compilado de verdade com juiz automático, páginas web com prévia ao vivo e tabelas-verdade
          conferidas na hora.
        </p>
      </header>

      <Tabs
        tabs={TABS}
        activeId={aba}
        ariaLabel="Áreas do laboratório"
        onChange={(id) =>
          setParams(
            (prev) => {
              const next = new URLSearchParams(prev);
              next.set('aba', id);
              return next;
            },
            { replace: true },
          )
        }
      />

      {aba === 'c' ? <CLab health={health} healthLoading={loading} onRetryHealth={() => void refresh()} /> : null}
      {aba === 'web' ? <WebLab /> : null}
      {aba === 'logica' ? <LogicLab /> : null}
    </div>
  );
}
