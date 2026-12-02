import { useState } from 'react';
import { Coffee } from 'lucide-react';
import { Button, Modal } from '../ui/index.ts';
import { SESSION_MODES, useSessionActions } from './SessionContext.tsx';

export function PauseZeigarnikModal() {
  const { mode, pauseModalOpen, closePauseModal, completePauseWithHook } = useSessionActions();
  const [hookText, setHookText] = useState('');

  const breakMin = SESSION_MODES[mode].breakMinutes;

  return (
    <Modal
      open={pauseModalOpen}
      onClose={closePauseModal}
      title="Pausa saudável & Gancho de Retomada"
      maxWidth="sm"
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-[var(--sem-green-text)]">
          <Coffee className="h-4 w-4 shrink-0" />
          <span>
            Levante da cadeira, beba água e descanse os olhos por {breakMin} minutos.
          </span>
        </div>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void completePauseWithHook(hookText);
            setHookText('');
          }}
        >
          <div>
            <label
              htmlFor="zeigarnik-hook-input"
              className="block text-xs font-medium text-[var(--text-primary)]"
            >
              Gancho Zeigarnik — Qual é o próximo micro-passo quando você voltar?
            </label>
            <input
              id="zeigarnik-hook-input"
              type="text"
              value={hookText}
              onChange={(e) => setHookText(e.target.value)}
              placeholder="Ex.: Testar divisão inteira no Beecrowd 1018"
              className="mt-1.5 w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              autoFocus
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={closePauseModal}>
              Cancelar
            </Button>
            <Button variant="success" size="sm" type="submit">
              Salvar Gancho & Iniciar Pausa ({breakMin} min)
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
