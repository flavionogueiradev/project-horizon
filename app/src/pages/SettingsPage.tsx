import { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import { useSessionActions } from '../components/session/SessionContext.tsx';
import { Button, Card, Toast } from '../components/ui/index.ts';
import { AiSettingsCard } from '../features/ai/AiSettingsCard.tsx';
import { exportAndDownloadBackup, parseAndImportBackup } from '../storage/backup.ts';
import { clearLocalProgress } from '../storage/local-data.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';
import type { IfThenPlan } from '../storage/persistence-port.ts';

function toSinglePlan(list: IfThenPlan[]): IfThenPlan {
  return list[0] ? { se: list[0].se, entao: list[0].entao } : { se: '', entao: '' };
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function SettingsPage() {
  const { snapshot, loading, port, refresh } = usePersistence();
  const { resetSessionState } = useSessionActions();

  const [plan, setPlan] = useState<IfThenPlan>(() =>
    toSinglePlan(snapshot.settings.planosSeEntao),
  );
  const [metaTipo, setMetaTipo] = useState<'dias' | 'blocos'>(
    snapshot.settings.metaSemanalTipo,
  );
  const [metaAlvo, setMetaAlvo] = useState(() => String(snapshot.settings.metaSemanalAlvo));
  const [tetoRevisoes, setTetoRevisoes] = useState(() =>
    String(snapshot.settings.tetoRevisoesDia),
  );
  const [tetoNovos, setTetoNovos] = useState(() => String(snapshot.settings.tetoNovosDia));
  const [isDirty, setIsDirty] = useState(false);
  const initializedRef = useRef(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (initializedRef.current && isDirty) return;
    initializedRef.current = true;
    setPlan(toSinglePlan(snapshot.settings.planosSeEntao));
    setMetaTipo(snapshot.settings.metaSemanalTipo);
    setMetaAlvo(String(snapshot.settings.metaSemanalAlvo));
    setTetoRevisoes(String(snapshot.settings.tetoRevisoesDia));
    setTetoNovos(String(snapshot.settings.tetoNovosDia));
  }, [loading, snapshot.settings, isDirty]);

  function handleChangeMetaTipo(nextTipo: 'dias' | 'blocos') {
    setIsDirty(true);
    setMetaTipo(nextTipo);
    const maxAlvo = nextTipo === 'dias' ? 7 : 20;
    const parsed = Number.parseInt(metaAlvo, 10);
    if (Number.isFinite(parsed)) {
      setMetaAlvo(String(clampInt(parsed, 1, maxAlvo, 4)));
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const seTrim = plan.se.trim();
    const entaoTrim = plan.entao.trim();
    if ((seTrim && !entaoTrim) || (!seTrim && entaoTrim)) {
      setFeedback({
        type: 'error',
        message: 'Preencha ambos os campos do plano "Se → Então" ou deixe ambos vazios.',
      });
      return;
    }

    const maxAlvo = metaTipo === 'dias' ? 7 : 20;
    const clampedAlvo = clampInt(
      metaAlvo.trim() === '' ? Number.NaN : Number(metaAlvo),
      1,
      maxAlvo,
      Math.min(4, maxAlvo),
    );
    const clampedRev = clampInt(
      tetoRevisoes.trim() === '' ? Number.NaN : Number(tetoRevisoes),
      5,
      40,
      12,
    );
    const clampedNovos = clampInt(
      tetoNovos.trim() === '' ? Number.NaN : Number(tetoNovos),
      1,
      15,
      5,
    );

    setMetaAlvo(String(clampedAlvo));
    setTetoRevisoes(String(clampedRev));
    setTetoNovos(String(clampedNovos));

    try {
      await port.saveSettings({
        planosSeEntao: seTrim && entaoTrim ? [{ se: seTrim, entao: entaoTrim }] : [],
        metaSemanalTipo: metaTipo,
        metaSemanalAlvo: clampedAlvo,
        tetoRevisoesDia: clampedRev,
        tetoNovosDia: clampedNovos,
      });
      setIsDirty(false);
      await refresh();
      setFeedback({ type: 'success', message: 'Configurações salvas.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: `Erro ao salvar configurações: ${err instanceof Error ? err.message : 'falha no IndexedDB'}.`,
      });
    }
  }

  async function handleExportBackup() {
    try {
      await exportAndDownloadBackup(port);
      await refresh();
      setFeedback({ type: 'success', message: 'Cópia baixada. Guarde o arquivo em um lugar seguro.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: `Não deu para gerar a cópia: ${err instanceof Error ? err.message : 'falha desconhecida'}.`,
      });
    }
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await parseAndImportBackup(port, text);
      setIsDirty(false);
      initializedRef.current = false;
      await refresh();
      setFeedback({ type: 'success', message: 'Progresso restaurado a partir do arquivo.' });
    } catch (err) {
      console.error('Falha ao importar o backup', err);
      setFeedback({
        type: 'error',
        message:
          'Não deu para usar este arquivo: ele não é uma cópia do Project Horizon ou está incompleto. Nada foi alterado.',
      });
    }
    e.target.value = '';
  }

  async function handleResetAll() {
    try {
      await port.resetAllData();
      clearLocalProgress();
      resetSessionState();
      setIsDirty(false);
      initializedRef.current = false;
      await refresh();
      setConfirmReset(false);
      setFeedback({ type: 'success', message: 'Progresso apagado. Você está no começo de novo.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: `Erro ao reiniciar progresso: ${err instanceof Error ? err.message : 'falha no IndexedDB'}.`,
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          Configurações e Backup
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Ajuste seu plano &quot;Se → Então&quot;, o limite diário de revisões, a IA e guarde uma cópia do seu progresso.
        </p>
      </div>

      {feedback ? (
        // Fica colado no topo: os botões de backup estão lá embaixo e o aviso precisa ser visto.
        <div className="sticky top-16 z-30 rounded-[var(--radius-md)] bg-[var(--bg-surface)] shadow-lg">
          <Toast
            type={feedback.type}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        </div>
      ) : null}

      <form
        onSubmit={(e) => void handleSaveSettings(e)}
        className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5"
      >
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Plano &quot;Se → Então&quot; (exibido na Home)
          </h2>
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={plan.se}
              onChange={(e) => {
                setIsDirty(true);
                setPlan((prev) => ({ ...prev, se: e.target.value }));
              }}
              placeholder='Gatilho "Se..." (ex.: Se eu abrir o VS Code)'
              className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={plan.entao}
              onChange={(e) => {
                setIsDirty(true);
                setPlan((prev) => ({ ...prev, entao: e.target.value }));
              }}
              placeholder='Ação "Então..." (ex.: Inicio 25 min no 2º monitor)'
              className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Como contar a meta da semana
            </label>
            <select
              value={metaTipo}
              onChange={(e) => handleChangeMetaTipo(e.target.value as 'dias' | 'blocos')}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="dias">Dias ativos na semana</option>
              <option value="blocos">Blocos concluídos na semana</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Meta da semana ({metaTipo === 'dias' ? '1 a 7 dias' : '1 a 20 blocos'})
            </label>
            <input
              type="number"
              min={1}
              max={metaTipo === 'dias' ? 7 : 20}
              value={metaAlvo}
              onChange={(e) => {
                setIsDirty(true);
                setMetaAlvo(e.target.value);
              }}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Máximo de revisões por dia (5 a 40, padrão 12)
            </label>
            <input
              type="number"
              min={5}
              max={40}
              value={tetoRevisoes}
              onChange={(e) => {
                setIsDirty(true);
                setTetoRevisoes(e.target.value);
              }}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Máximo de cards novos por dia (1 a 15, padrão 5)
            </label>
            <input
              type="number"
              min={1}
              max={15}
              value={tetoNovos}
              onChange={(e) => {
                setIsDirty(true);
                setTetoNovos(e.target.value);
              }}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>
        </div>

        <Button variant="primary" size="sm" type="submit" leftIcon={<Save className="h-3.5 w-3.5" />}>
          Salvar configurações
        </Button>
      </form>

      <AiSettingsCard />

      {/* Backup Portátil */}
      <Card padding="lg" className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Backup do seu progresso
        </h2>
        <p className="prose-66ch text-xs text-[var(--text-secondary)]">
          Tudo fica só neste navegador. O arquivo JSON leva lições, revisões, Beecrowd e os seus
          códigos do Laboratório para outro computador. A chave da IA nunca entra no arquivo.
        </p>
        <p className="text-xs text-[var(--text-secondary)]">
          Último backup:{' '}
          <span className="font-mono text-[var(--text-primary)]">
            {snapshot.settings.ultimoBackupEm
              ? new Date(snapshot.settings.ultimoBackupEm).toLocaleString('pt-BR')
              : 'Nunca exportado'}
          </span>
        </p>

        <div className="flex flex-wrap gap-3">
          <Button
            variant="success"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => void handleExportBackup()}
          >
            Baixar cópia do progresso
          </Button>

          <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--sem-blue)] transition-colors">
            <Upload className="h-3.5 w-3.5" />
            <span>Restaurar de um arquivo</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
            />
          </label>
        </div>

        <div className="border-t border-[var(--border-subtle)] pt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--sem-coral-text)] hover:underline transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reiniciar progresso local
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[var(--sem-coral-text)]">
                Tem certeza? Isso apaga lições, Beecrowd, revisões e exercícios resolvidos neste
                navegador. Os códigos que você escreveu no Laboratório ficam.
              </span>
              <Button variant="danger" size="sm" onClick={() => void handleResetAll()}>
                Sim, apagar meu progresso
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                Cancelar
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
