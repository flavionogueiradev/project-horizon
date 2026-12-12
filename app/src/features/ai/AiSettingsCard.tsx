import { useEffect, useState } from 'react';
import { Bot, CheckCircle2, Loader2, PlugZap, XCircle } from 'lucide-react';
import { AiSetupNotice, AI_SETUP_FILE } from '../../ai/AiAnswer.tsx';
import { fetchModels } from '../../ai/client.ts';
import { useAiConfig } from '../../ai/config.ts';
import { isChatModel, resolveCandidates, ROLE_LABEL, type AiRole } from '../../ai/models.ts';
import { AiError, runAi } from '../../ai/orchestrator.ts';
import { Button, Card } from '../../components/ui/index.ts';
import { useLocalHealth } from '../../lib/useLocalHealth.ts';

const ORIGEM_LABEL = {
  ambiente: 'variável de ambiente do processo',
  arquivo: 'arquivo app/.env.local',
  registro: 'variável de usuário do Windows',
} as const;

const ROLES: AiRole[] = ['rapido', 'codigo', 'raciocinio'];

type TestState =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'ok'; modelos: number; modelo: string; ms: number }
  | { status: 'erro'; message: string };

/** Cartão das Configurações: status da IA, teste de conexão, modelo por papel e revisão dupla. */
export function AiSettingsCard() {
  const { health, loading, refresh } = useLocalHealth();
  const [config, updateConfig] = useAiConfig();
  const [models, setModels] = useState<string[]>([]);
  const [test, setTest] = useState<TestState>({ status: 'idle' });
  const ready = Boolean(health?.ia.configurada);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    fetchModels()
      .then((ids) => {
        if (alive) setModels(ids.filter(isChatModel));
      })
      .catch(() => {
        // o teste de conexão mostra o erro com detalhe
      });
    return () => {
      alive = false;
    };
  }, [ready]);

  async function testConnection() {
    setTest({ status: 'running' });
    await refresh();
    const started = performance.now();
    try {
      const ids = await fetchModels(true);
      setModels(ids.filter(isChatModel));
      const { model } = await runAi({
        role: 'rapido',
        maxTokens: 20,
        temperature: 0,
        exigirPortugues: false,
        messages: [{ role: 'user', content: 'Responda apenas com a palavra: ok' }],
      });
      setTest({ status: 'ok', modelos: ids.length, modelo: model, ms: Math.round(performance.now() - started) });
    } catch (err) {
      setTest({ status: 'erro', message: err instanceof AiError || err instanceof Error ? err.message : 'Falha no teste.' });
    }
  }

  return (
    <Card padding="lg" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <Bot className="h-4 w-4 text-[var(--sem-blue-text)]" /> Monitor IA (NVIDIA)
        </h2>
        {loading ? (
          <span className="text-xs text-[var(--text-muted)]">verificando…</span>
        ) : health === null ? (
          <span className="text-xs text-[var(--sem-amber-text)]">servidor local desligado</span>
        ) : ready ? (
          <span className="flex items-center gap-1 text-xs text-[var(--sem-green-text)]">
            <CheckCircle2 className="h-3.5 w-3.5" /> chave encontrada ({ORIGEM_LABEL[health.ia.origem ?? 'registro']})
          </span>
        ) : (
          <span className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
            <XCircle className="h-3.5 w-3.5" /> sem chave
          </span>
        )}
      </div>

      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        A IA explica erros do gcc, dá pistas sem entregar a resposta, tira dúvidas da lição e corrige sua explicação
        (Feynman). A chave fica só no seu usuário do Windows e é usada pelo servidor local; ela nunca vai para o
        navegador nem para o Git.
      </p>

      {health === null && !loading ? (
        <p className="text-xs text-[var(--sem-amber-text)]">
          Abra o app pelo <code className="font-mono">scripts\start-guide.ps1</code> (ou <code className="font-mono">npm run dev</code>) para
          usar a IA e o compilador.
        </p>
      ) : null}
      {health !== null && !ready ? <AiSetupNotice /> : null}
      {ready && health?.ia.formatoValido === false ? (
        <p className="text-xs text-[var(--sem-amber-text)]">
          A chave salva não tem o formato esperado (nvapi-…). Se o teste falhar, rode o script de novo.
        </p>
      ) : null}

      {ready ? (
        <>
          <div className="space-y-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={test.status === 'running'}
              leftIcon={test.status === 'running' ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />}
              onClick={() => void testConnection()}
            >
              {test.status === 'running' ? 'Testando…' : 'Testar conexão'}
            </Button>
            {test.status === 'ok' ? (
              <p className="text-xs text-[var(--sem-green-text)]">
                Funcionando: {test.modelo} respondeu em {(test.ms / 1000).toFixed(1).replace('.', ',')} s. Sua conta
                lista {test.modelos} modelos.
              </p>
            ) : null}
            {test.status === 'erro' ? <p className="text-xs text-[var(--sem-coral-text)]">{test.message}</p> : null}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {ROLES.map((role) => {
              const auto = resolveCandidates(role, models)[0];
              return (
                <label key={role} className="space-y-1 text-xs">
                  <span className="block text-[var(--text-secondary)]">{ROLE_LABEL[role]}</span>
                  <select
                    value={config.modelos[role] ?? ''}
                    onChange={(e) =>
                      updateConfig({ modelos: { ...config.modelos, [role]: e.target.value || undefined } })
                    }
                    className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-2 py-1.5 font-mono text-2xs text-[var(--text-primary)]"
                  >
                    <option value="">Automático{auto ? ` (${auto})` : ''}</option>
                    {models.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
              );
            })}
          </div>

          <label className="flex items-start gap-2 text-xs text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={config.revisaoDupla}
              onChange={(e) => updateConfig({ revisaoDupla: e.target.checked })}
              className="mt-0.5"
            />
            <span>
              <strong>Conferir cada resposta</strong>: um segundo modelo procura erro no que o Monitor disse. Se achar, um
              terceiro confirma e a resposta é corrigida sozinha. Leva alguns segundos a mais e erra bem menos.
            </span>
          </label>

          <details className="text-xs text-[var(--text-secondary)]">
            <summary className="cursor-pointer">Trocar ou remover a chave</summary>
            <div className="mt-2 space-y-1.5">
              <p>
                Trocar: dê dois cliques de novo em <code className="font-mono">{AI_SETUP_FILE}</code> e cole a chave nova.
              </p>
              <p>
                Remover: no terminal, rode <code className="font-mono">{AI_SETUP_FILE} -Remover</code>.
              </p>
            </div>
          </details>
        </>
      ) : null}
    </Card>
  );
}
