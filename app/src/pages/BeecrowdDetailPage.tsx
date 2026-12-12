import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ClipboardCopy, Cpu, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { SpoilerHintLayers } from '../components/didactic/SpoilerHintLayers.tsx';
import { StatusBadge } from '../components/didactic/StatusBadge.tsx';
import { Button, ButtonLink, buttonClasses, Card, Modal, Toast } from '../components/ui/index.ts';
import { loadBeecrowdById } from '../content/catalog.ts';
import type { BeecrowdProblem } from '../schemas/beecrowd.schema.ts';
import { analyzeCommonCBugs } from '../engines/c-linter-local.ts';
import { BeecrowdAiHint } from '../features/ai/AiButtons.tsx';
import { buildSurgicalPrompt } from '../engines/surgical-prompt.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';
import type { BeecrowdProgressRecord } from '../storage/persistence-port.ts';
import { LoadingState } from '../components/ui/LoadingState.tsx';

const SYMPTOM_OPTIONS = [
  'Resposta errada (Wrong Answer)',
  'Formatação errada (Presentation Error)',
  'Não compila ou dá aviso (Compilation Error)',
  'Passou do tempo (Time Limit Exceeded)',
  'Quebrou ao rodar (Runtime Error)',
];

export function BeecrowdDetailPage() {
  const { id = '' } = useParams();
  const problemId = Number(id);
  const [problem, setProblem] = useState<BeecrowdProblem | null>(null);
  const [loadingProblem, setLoadingProblem] = useState(true);
  const { port, snapshot, loading, refresh } = usePersistence();

  const existing = useMemo(
    () => snapshot.beecrowdProgress.find((b) => b.problemId === problemId),
    [snapshot.beecrowdProgress, problemId],
  );

  const [status, setStatus] = useState<'pendente' | 'tentando' | 'resolvido'>('pendente');
  const [camadaMax, setCamadaMax] = useState<0 | 1 | 2 | 3>(0);
  const [bordas, setBordas] = useState<boolean[]>([]);
  const [armadilhaNota, setArmadilhaNota] = useState('');
  const [showTrapCapture, setShowTrapCapture] = useState(false);
  const [trapSavedToast, setTrapSavedToast] = useState(false);

  const statusRef = useRef<'pendente' | 'tentando' | 'resolvido'>('pendente');
  const camadaMaxRef = useRef<0 | 1 | 2 | 3>(0);
  const bordasRef = useRef<boolean[]>([]);
  const armadilhaNotaRef = useRef<string>('');
  const resolvidoEmRef = useRef<string | null>(null);
  const loadedProblemIdRef = useRef<number | null>(null);
  const persistQueueRef = useRef<Promise<void>>(Promise.resolve());

  // Modal "Achar o erro no meu código"
  const [promptOpen, setPromptOpen] = useState(false);
  const [sintoma, setSintoma] = useState(SYMPTOM_OPTIONS[0]);
  const [saidaObtida, setSaidaObtida] = useState('');
  const [trechoCodigo, setTrechoCodigo] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copyFallbackHint, setCopyFallbackHint] = useState<string | null>(null);
  const promptPreRef = useRef<HTMLPreElement>(null);

  // Carregar problema sob demanda + resetar estado transitório ao trocar de problema
  useEffect(() => {
    let cancelled = false;
    loadedProblemIdRef.current = null;
    setProblem(null);
    setLoadingProblem(true);
    setShowTrapCapture(false);
    setTrapSavedToast(false);
    setPromptOpen(false);
    setSintoma(SYMPTOM_OPTIONS[0]);
    setSaidaObtida('');
    setTrechoCodigo('');
    setCopiedPrompt(false);
    setCopyFallbackHint(null);

    if (!Number.isFinite(problemId)) {
      setLoadingProblem(false);
      return;
    }

    void loadBeecrowdById(problemId)
      .then((loaded) => {
        if (cancelled) return;
        setProblem(loaded ?? null);
        setLoadingProblem(false);
      })
      .catch(() => {
        if (cancelled) return;
        setProblem(null);
        setLoadingProblem(false);
      });

    return () => {
      cancelled = true;
    };
  }, [problemId]);

  useEffect(() => {
    if (!problem || loading) return;
    if (loadedProblemIdRef.current === problem.id) return;
    loadedProblemIdRef.current = problem.id;

    if (existing) {
      const nextBordas = problem.checklistBordas.map((_, idx) =>
        Boolean(existing.bordasMarcadas[idx]),
      );
      statusRef.current = existing.status;
      camadaMaxRef.current = existing.camadaMaximaAberta;
      bordasRef.current = nextBordas;
      armadilhaNotaRef.current = existing.armadilhaNota;
      resolvidoEmRef.current = existing.resolvidoEm;
      setStatus(existing.status);
      setCamadaMax(existing.camadaMaximaAberta);
      setBordas(nextBordas);
      setArmadilhaNota(existing.armadilhaNota);
    } else {
      const emptyBordas = problem.checklistBordas.map(() => false);
      statusRef.current = 'pendente';
      camadaMaxRef.current = 0;
      bordasRef.current = emptyBordas;
      armadilhaNotaRef.current = '';
      resolvidoEmRef.current = null;
      setStatus('pendente');
      setCamadaMax(0);
      setBordas(emptyBordas);
      setArmadilhaNota('');
    }
  }, [problem, existing, loading]);

  const localLintAlerts = useMemo(
    () => analyzeCommonCBugs(trechoCodigo),
    [trechoCodigo],
  );

  if (loadingProblem) {
    return (
      <LoadingState label={`Carregando problema Beecrowd ${id}...`} />
    );
  }

  if (!problem) {
    return (
      <Card padding="lg" className="space-y-3">
        <h1 className="text-lg font-bold text-[var(--text-primary)]">
          Problema Beecrowd {id} não encontrado
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Ele não está entre os problemas escolhidos para o 1º período. Volte à lista para ver todos.
        </p>
        <ButtonLink
          to="/beecrowd"
          variant="primary"
          size="sm"
          leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
        >
          Voltar à lista
        </ButtonLink>
      </Card>
    );
  }

  function saveProgress(patch: Partial<BeecrowdProgressRecord>): Promise<void> {
    if (!problem) return Promise.resolve();
    const targetProblem = problem;
    const nextStatus = patch.status ?? statusRef.current;
    const nextCamada = patch.camadaMaximaAberta ?? camadaMaxRef.current;
    const nextBordas = patch.bordasMarcadas ?? bordasRef.current;
    const nextNota = patch.armadilhaNota ?? armadilhaNotaRef.current;
    const nextResolvidoEm =
      nextStatus === 'resolvido'
        ? resolvidoEmRef.current ?? new Date().toISOString()
        : null;

    statusRef.current = nextStatus;
    camadaMaxRef.current = nextCamada;
    bordasRef.current = nextBordas;
    armadilhaNotaRef.current = nextNota;
    resolvidoEmRef.current = nextResolvidoEm;

    const nextRecord: BeecrowdProgressRecord = {
      problemId: targetProblem.id,
      prioridade: targetProblem.prioridade,
      status: nextStatus,
      camadaMaximaAberta: nextCamada,
      bordasMarcadas: nextBordas,
      armadilhaNota: nextNota,
      resolvidoEm: nextResolvidoEm,
    };

    const run = persistQueueRef.current
      .catch(() => {})
      .then(async () => {
        await port.saveBeecrowdProgress(nextRecord);
        await refresh();
      });
    persistQueueRef.current = run.catch(() => {});
    return run;
  }

  function handleChangeStatus(next: 'pendente' | 'tentando' | 'resolvido') {
    statusRef.current = next;
    setStatus(next);
    setTrapSavedToast(false);
    void saveProgress({ status: next });
    setShowTrapCapture(next === 'resolvido');
  }

  async function handleSaveSolvedTrap() {
    if (!problem) return;
    const note = armadilhaNotaRef.current.trim() || problem.armadilhaClassica;
    armadilhaNotaRef.current = note;
    setArmadilhaNota(note);
    await saveProgress({ armadilhaNota: note });
    await port.recordChallengeMistake({
      card: {
        id: `bee-trap-${problem.id}`,
        trilha: 'algoritmos-1',
        origem: 'hipercorrecao',
        microLicaoRef: problem.microLicaoRef,
        frente: `No Beecrowd ${problem.id} (${problem.titulo}), qual é a armadilha clássica em C?`,
        verso: note,
        explicacaoExtra: problem.conceitoPrincipal,
      },
      trapId: `trap-bee-${problem.id}`,
      origemRef: `Beecrowd ${problem.id}`,
      tituloArmadilha: `${problem.id} — ${problem.titulo}`,
      erroCometido: note,
    });
    setShowTrapCapture(false);
    setTrapSavedToast(true);
    await refresh();
  }

  const surgical = buildSurgicalPrompt({
    problem,
    camadaMaximaAberta: camadaMax,
    trechoCodigo,
    sintoma,
    saidaObtida,
  });

  async function handleCopyPrompt() {
    setCopyFallbackHint(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(surgical.prompt);
        setCopiedPrompt(true);
        window.setTimeout(() => setCopiedPrompt(false), 2000);
        return;
      }
      throw new Error('Clipboard API indisponível');
    } catch {
      if (promptPreRef.current) {
        const range = document.createRange();
        range.selectNodeContents(promptPreRef.current);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      setCopyFallbackHint('Texto selecionado na prévia — pressione Ctrl+C para copiar.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/beecrowd"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar à lista
        </Link>

        <Link
          to={`/licao/${problem.microLicaoRef}`}
          className="text-xs text-[var(--sem-blue-text)] hover:underline transition-colors"
        >
          Rever a lição {problem.microLicaoRef} →
        </Link>
      </div>

      {/* O problema e o atalho para resolver */}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              variant={problem.prioridade === 'essencial' ? 'essencial' : 'reforco'}
            />
            <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
              Lição {problem.microLicaoRef}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={problem.urlOficial}
              target="_blank"
              rel="noreferrer"
              className={buttonClasses({ variant: 'primary', size: 'sm' })}
            >
              Abrir no site do Beecrowd
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <ButtonLink to={`/lab?aba=c&beecrowd=${problem.id}`} variant="secondary" size="sm">
              Testar meu código no Lab
            </ButtonLink>
          </div>
        </div>

        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            {problem.id} — {problem.titulo}
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{problem.conceitoPrincipal}</p>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
          <div className="eyebrow text-[var(--text-muted)]">
            O que o problema pede
          </div>
          <p className="mt-1 text-sm leading-relaxed text-[var(--text-primary)] prose-66ch">
            {problem.resumoEnunciado}
          </p>
        </div>

        {/* Status + Autonomia */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--text-muted)] mr-1">Como está:</span>
            {(['pendente', 'tentando', 'resolvido'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => handleChangeStatus(st)}
                className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  status === st
                    ? st === 'resolvido'
                      ? 'border-[var(--sem-green)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                      : 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="text-xs text-[var(--text-secondary)]">
            <span
              className={`font-semibold ${
                camadaMax <= 2 ? 'text-[var(--sem-green-text)]' : 'text-[var(--sem-amber-text)]'
              }`}
            >
              {camadaMax <= 2 ? 'Por conta própria até aqui' : 'Você abriu a última dica'}
            </span>
          </div>
        </div>
      </Card>

      {showTrapCapture ? (
        <Card padding="md" className="border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--sem-green-text)]">
            <Sparkles className="h-4 w-4" />
            <span>Boa! Alguma armadilha deste problema merece ir para a Revisão?</span>
          </div>
          <input
            type="text"
            value={armadilhaNota}
            onChange={(e) => {
              armadilhaNotaRef.current = e.target.value;
              setArmadilhaNota(e.target.value);
            }}
            placeholder={`Ex.: ${problem.armadilhaClassica}`}
            className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="success" size="sm" onClick={() => void handleSaveSolvedTrap()}>
              Salvar no Cofre e na Revisão
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowTrapCapture(false)}>
              Pular por agora
            </Button>
          </div>
        </Card>
      ) : null}

      {trapSavedToast ? (
        <Toast
          type="success"
          message="Armadilha guardada no Cofre e agendada na Revisão."
          onDismiss={() => setTrapSavedToast(false)}
        />
      ) : null}

      {/* Checklist antes de submeter */}
      <Card padding="md">
        <div className="eyebrow text-[var(--text-muted)]">
          Confira antes de enviar
        </div>
        <ul className="mt-2.5 space-y-2">
          {problem.checklistBordas.map((item, idx) => (
            <li key={idx}>
              <label className="flex items-start gap-2.5 text-sm text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(bordas[idx])}
                  onChange={() => {
                    const next = [...bordasRef.current];
                    next[idx] = !next[idx];
                    bordasRef.current = next;
                    setBordas(next);
                    void saveProgress({ bordasMarcadas: next });
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--sem-green)]"
                />
                <span>{item}</span>
              </label>
            </li>
          ))}
        </ul>
      </Card>

      {/* Ajuda em camadas, só se travar */}
      <div className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
        <SpoilerHintLayers
          key={problem.id}
          camada1IO={problem.dicas3Camadas.camada1IO}
          camada2Armadilha={problem.dicas3Camadas.camada2Armadilha}
          camada3RoteiroLogico={problem.dicas3Camadas.camada3RoteiroLogico}
          camadaMaximaAberta={camadaMax}
          onOpenLayer={(layer) => {
            const nextMax = Math.max(camadaMaxRef.current, layer) as 0 | 1 | 2 | 3;
            camadaMaxRef.current = nextMax;
            setCamadaMax(nextMax);
            void saveProgress({ camadaMaximaAberta: nextMax });
          }}
        />

        <div>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Cpu className="h-4 w-4 text-[var(--sem-amber-text)]" />}
            onClick={() => setPromptOpen(true)}
          >
            Achar o erro no meu código
          </Button>
        </div>
      </div>

      {/* Conferência local do trecho + pista da IA */}
      <Modal
        open={promptOpen}
        onClose={() => setPromptOpen(false)}
        title={`Achar o erro no meu código (${problem.id})`}
        maxWidth="lg"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                O que aconteceu?
              </label>
              <select
                value={sintoma}
                onChange={(e) => setSintoma(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                {SYMPTOM_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                O que o programa mostrou (opcional)
              </label>
              <input
                type="text"
                value={saidaObtida}
                onChange={(e) => setSaidaObtida(e.target.value)}
                placeholder="Ex.: imprimiu 0:556:16"
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Cole o trecho em C que deu problema. O app confere na hora, sem internet:
            </label>
            <textarea
              rows={4}
              value={trechoCodigo}
              onChange={(e) => setTrechoCodigo(e.target.value)}
              placeholder='Ex.: scanf("%d", x);'
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] p-2.5 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>

          {trechoCodigo.trim() ? (
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--sem-blue-text)]">
                  O que o app encontrou
                </span>
                <span className="font-mono text-2xs text-[var(--text-muted)]">
                  {localLintAlerts.length === 1 ? '1 aviso' : `${localLintAlerts.length} avisos`}
                </span>
              </div>
              {localLintAlerts.length === 0 ? (
                <p className="text-xs text-[var(--sem-green-text)]">
                  Nenhuma das 10 armadilhas mais comuns apareceu neste trecho. Se ainda falhar, peça uma
                  pista à IA aqui embaixo.
                </p>
              ) : (
                <ul className="space-y-2">
                  {localLintAlerts.map((al, idx) => (
                    <li
                      key={`${al.ruleId}-${al.line}-${idx}`}
                      className={`rounded-[var(--radius-sm)] border p-2.5 text-xs ${
                        al.severity === 'high'
                          ? 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)]'
                          : 'border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)]'
                      }`}
                    >
                      <div className="font-semibold text-[var(--text-primary)]">
                        Linha {al.line}: {al.title}
                      </div>
                      <p className="mt-0.5 text-[var(--text-secondary)]">{al.explanation}</p>
                      <p className="mt-1 font-mono text-2xs text-[var(--sem-green-text)]">
                        Sugestão: {al.suggestion}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          <BeecrowdAiHint promptCirurgico={surgical.prompt} />

          <details className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 py-2">
            <summary className="cursor-pointer text-xs text-[var(--text-secondary)]">
              Prefere perguntar em outra IA? A pergunta já está pronta
            </summary>
            <pre
              ref={promptPreRef}
              className="mt-2 max-h-40 overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 font-mono text-xs text-[var(--text-secondary)] whitespace-pre-wrap"
            >
              {surgical.prompt}
            </pre>
            {copyFallbackHint ? (
              <p className="mt-1.5 text-xs text-[var(--sem-amber-text)]">{copyFallbackHint}</p>
            ) : null}
            <Button
              variant="secondary"
              size="sm"
              className="mt-2"
              leftIcon={
                copiedPrompt ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <ClipboardCopy className="h-3.5 w-3.5" />
                )
              }
              onClick={() => void handleCopyPrompt()}
            >
              {copiedPrompt ? 'Copiada!' : 'Copiar a pergunta'}
            </Button>
          </details>

          <div className="flex justify-end pt-1">
            <Button variant="ghost" size="sm" onClick={() => setPromptOpen(false)}>
              Fechar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
