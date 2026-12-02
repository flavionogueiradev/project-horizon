import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Shield,
  Sparkles,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AnalogyCard } from '../components/didactic/AnalogyCard.tsx';
import { CodeBlock } from '../components/didactic/CodeBlock.tsx';
import { ContentBlockRenderer } from '../components/didactic/ContentBlockRenderer.tsx';
import { LessonHeader } from '../components/didactic/LessonHeader.tsx';
import { MasteryChecklist } from '../components/didactic/MasteryChecklist.tsx';
import { StepRoadmap, type LessonStepNumber } from '../components/didactic/StepRoadmap.tsx';
import { Button, Card } from '../components/ui/index.ts';
import {
  getBeecrowdById,
  getChallengeById,
  getSimulatorConfigById,
  getSprintByNumber,
  getTrailById,
} from '../content/catalog.ts';
import { getLessonCatalogItem, loadLessonById } from '../content/lessons/index.ts';
import { CodeChallengeRunner } from '../features/simulators/CodeChallengeRunner.tsx';
import { SimulatorDispatcher } from '../features/simulators/SimulatorDispatcher.tsx';
import type { MicroLesson } from '../schemas/lesson.schema.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';
import type { LessonProgressRecord, NewFsrsCardInput } from '../storage/persistence-port.ts';

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function LessonPage() {
  const { id = '' } = useParams();
  const catalogMeta = getLessonCatalogItem(id);
  const { port, snapshot, refresh } = usePersistence();

  const [lesson, setLesson] = useState<MicroLesson | null>(null);
  const [loadingLesson, setLoadingLesson] = useState(true);
  const [step, setStep] = useState<LessonStepNumber>(1);
  const [missoesConcluidas, setMissoesConcluidas] = useState<string[]>([]);
  const [checklist, setChecklist] = useState<boolean[]>([]);
  const [autoexplicacao, setAutoexplicacao] = useState('');
  const [showMonitoriaPoints, setShowMonitoriaPoints] = useState(false);
  const [zeigarnikHook, setZeigarnikHook] = useState('');
  const [completedNotice, setCompletedNotice] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingLesson(true);
    setCompletedNotice(false);
    setShowMonitoriaPoints(false);
    setZeigarnikHook('');

    void loadLessonById(id).then(async (loaded) => {
      if (cancelled) return;
      setLesson(loaded);
      setLoadingLesson(false);

      if (!loaded) return;

      const existing = await port.getLessonProgress(loaded.id);
      if (cancelled) return;

      if (existing) {
        setStep(existing.passoAtual);
        setMissoesConcluidas(existing.missoesConcluidas);
        setChecklist(
          loaded.fechamento.checklistDominio.map((_, idx) =>
            Boolean(existing.checklistDominio[idx]),
          ),
        );
        setAutoexplicacao(existing.autoexplicacaoTexto);
        setCompletedNotice(existing.status === 'concluida');
      } else {
        setStep(1);
        setMissoesConcluidas([]);
        setChecklist(loaded.fechamento.checklistDominio.map(() => false));
        setAutoexplicacao('');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [id, port]);

  async function persistProgress(patch: Partial<LessonProgressRecord>) {
    if (!lesson) return;
    const existing = await port.getLessonProgress(lesson.id);
    const next: LessonProgressRecord = {
      lessonId: lesson.id,
      trilha: lesson.trilha,
      status: existing?.status ?? 'em_andamento',
      passoAtual: patch.passoAtual ?? step,
      missoesConcluidas: patch.missoesConcluidas ?? missoesConcluidas,
      checklistDominio: patch.checklistDominio ?? checklist,
      autoexplicacaoTexto: patch.autoexplicacaoTexto ?? autoexplicacao,
      iniciadaEm: existing?.iniciadaEm ?? new Date().toISOString(),
      concluidaEm: existing?.concluidaEm ?? null,
      ...patch,
    };
    await port.saveLessonProgress(next);
    await refresh();
  }

  function goToStep(nextStep: LessonStepNumber) {
    setStep(nextStep);
    void persistProgress({ passoAtual: nextStep });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleCompleteMission(missionId: string) {
    if (missoesConcluidas.includes(missionId)) return;
    const updated = [...missoesConcluidas, missionId];
    setMissoesConcluidas(updated);
    await persistProgress({ missoesConcluidas: updated });
  }

  if (loadingLesson) {
    return (
      <div className="py-12 text-center text-sm text-[var(--text-secondary)]">
        Carregando micro-lição {id}...
      </div>
    );
  }

  if (!lesson) {
    const fallbackLesson = getLessonCatalogItem('M0.1');
    return (
      <Card padding="lg" className="space-y-4">
        <div className="text-xs font-mono text-[var(--sem-amber-text)]">
          Micro-lição não encontrada
        </div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          {catalogMeta
            ? `${catalogMeta.id} — ${catalogMeta.titulo}`
            : `Micro-lição ${id}`}
        </h1>
        {catalogMeta ? (
          <p className="text-sm text-[var(--text-secondary)] prose-66ch">
            <strong>Objetivo previsto:</strong> {catalogMeta.objetivoPratico}
          </p>
        ) : null}
        <p className="text-xs text-[var(--text-muted)] prose-66ch">
          Verifique o identificador ou acesse uma lição pelo Mapa de Sprints.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-2">
          {fallbackLesson ? (
            <Link to={`/licao/${fallbackLesson.id}`}>
              <Button variant="primary">Ir para lição disponível ({fallbackLesson.id})</Button>
            </Link>
          ) : null}
          <Link to="/trilhas">
            <Button variant="secondary">Voltar ao Mapa de Sprints</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const trail = getTrailById(lesson.trilha);
  const simConfig = getSimulatorConfigById(lesson.simulador.configId);
  const predictChallenge = getChallengeById(lesson.predictDesafioId);
  const guidedChallenge = lesson.praticaGuiada.desafioFadedOuParsonsId
    ? getChallengeById(lesson.praticaGuiada.desafioFadedOuParsonsId)
    : undefined;

  const solvedChallengeIds = new Set(snapshot.challengeProgress.map((cp) => cp.challengeId));
  const step2Done = missoesConcluidas.length >= lesson.simulador.missoesObrigatorias;
  const step3Done = solvedChallengeIds.has(lesson.predictDesafioId);
  const step4Done = lesson.praticaGuiada.desafioFadedOuParsonsId
    ? solvedChallengeIds.has(lesson.praticaGuiada.desafioFadedOuParsonsId)
    : true;
  const existingRecord = snapshot.lessonProgress.find((lp) => lp.lessonId === lesson.id);
  const alreadyCompleted = existingRecord?.status === 'concluida';

  const completedSteps: LessonStepNumber[] = [];
  if (step > 1 || alreadyCompleted) completedSteps.push(1);
  if (step2Done || alreadyCompleted) completedSteps.push(2);
  if (step3Done || alreadyCompleted) completedSteps.push(3);
  if (step4Done || alreadyCompleted) completedSteps.push(4);
  if (step > 5 || alreadyCompleted) completedSteps.push(5);
  if (alreadyCompleted) completedSteps.push(6);

  const missingRequirements: { stepNum: LessonStepNumber; label: string }[] = [];
  if (!step2Done) {
    missingRequirements.push({
      stepNum: 2,
      label: `Concluir ${lesson.simulador.missoesObrigatorias} missão(ões) no Simulador (${missoesConcluidas.length}/${lesson.simulador.missoesObrigatorias})`,
    });
  }
  if (!step3Done) {
    missingRequirements.push({
      stepNum: 3,
      label: 'Resolver o desafio Predict (Passo 3)',
    });
  }
  if (!step4Done) {
    missingRequirements.push({
      stepNum: 4,
      label: 'Concluir o desafio da Prática Guiada (Passo 4)',
    });
  }

  async function handleCompleteLesson() {
    if (!lesson || isCompleting || (missingRequirements.length > 0 && !alreadyCompleted)) return;
    setIsCompleting(true);
    try {
      const now = new Date();
      const nowIso = now.toISOString();
      const wasAlreadyDone = existingRecord?.status === 'concluida';

      const record: LessonProgressRecord = {
        lessonId: lesson.id,
        trilha: lesson.trilha,
        status: 'concluida',
        passoAtual: 6,
        missoesConcluidas,
        checklistDominio: checklist,
        autoexplicacaoTexto: autoexplicacao,
        iniciadaEm: existingRecord?.iniciadaEm ?? nowIso,
        concluidaEm: existingRecord?.concluidaEm ?? nowIso,
      };

      const cardsToUnlock: NewFsrsCardInput[] = lesson.fechamento.cardsBaseFSRS.map((c) => ({
        id: c.id,
        trilha: lesson.trilha,
        origem: c.tagTipo === 'vocabulario' ? 'vocabulario' : 'base',
        microLicaoRef: lesson.id,
        frente: c.frente,
        verso: c.verso,
        explicacaoExtra: c.explicacaoExtra,
      }));

      if (autoexplicacao.trim().length >= 10) {
        cardsToUnlock.push({
          id: `${lesson.id}-autoexplicacao`,
          trilha: lesson.trilha,
          origem: 'autoexplicacao',
          microLicaoRef: lesson.id,
          frente: lesson.fechamento.promptAutoexplicacao,
          verso: autoexplicacao.trim(),
          explicacaoExtra: lesson.fechamento.pontosChaveMonitoria.join(' • '),
        });
      }

      await port.completeLessonAndUnlockCards(record, cardsToUnlock);

      // Só registra gancho Zeigarnik novo se preenchido e ainda não salvo na conclusão
      if (!wasAlreadyDone && zeigarnikHook.trim()) {
        await port.addStudySession({
          dataDia: toLocalDayKey(now),
          modo: 'foco_25',
          iniciadaEm: nowIso,
          duracaoSeg: 0,
          concluida: false,
          ganchoZeigarnik: zeigarnikHook.trim(),
        });
      }

      setCompletedNotice(true);
      await refresh();
    } finally {
      setIsCompleting(false);
    }
  }

  // Determinar Próximo Episódio na Jornada
  const sprintPlan = getSprintByNumber(lesson.sprint);
  const idxInSprint = sprintPlan?.licoesOrdenadas.indexOf(lesson.id) ?? -1;
  const nextLessonId =
    sprintPlan && idxInSprint >= 0 && idxInSprint < sprintPlan.licoesOrdenadas.length - 1
      ? sprintPlan.licoesOrdenadas[idxInSprint + 1]
      : null;
  const nextLessonMeta = nextLessonId ? getLessonCatalogItem(nextLessonId) : undefined;

  const hasBeecrowd =
    lesson.pontePratica.beecrowdEssenciais.length + lesson.pontePratica.beecrowdReforco.length >
    0;

  return (
    <div>
      <LessonHeader
        key={lesson.id}
        lessonId={lesson.id}
        titulo={lesson.titulo}
        sprint={lesson.sprint}
        tempoEstimadoMin={lesson.tempoEstimadoMin}
        objetivoPratico={lesson.objetivoPratico}
        trail={trail}
        termosChave={lesson.termosChave}
      />

      <StepRoadmap
        currentStep={step}
        completedSteps={completedSteps}
        onSelectStep={goToStep}
      />

      {/* Passo 1: Analogia + Conceitos */}
      {step === 1 ? (
        <div className="space-y-4">
          <div className="rounded-[var(--radius-md)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-4 py-2.5 text-xs text-[var(--text-primary)] prose-66ch">
            <strong className="text-[var(--sem-green-text)]">Por que isso importa: </strong>
            {lesson.ganchoCuriosidade}
          </div>

          <AnalogyCard titulo={lesson.analogia.titulo} texto={lesson.analogia.texto} />
          {lesson.analogia.blocosExplicativos.map((block, idx) => (
            <ContentBlockRenderer key={idx} block={block} />
          ))}
        </div>
      ) : null}

      {/* Passo 2: Simulador Guiado */}
      {step === 2 ? (
        <div className="space-y-4">
          {simConfig ? (
            <SimulatorDispatcher
              key={`${lesson.id}-${simConfig.id}`}
              config={simConfig}
              completedMissionIds={missoesConcluidas}
              onCompleteMission={(mId) => void handleCompleteMission(mId)}
            />
          ) : null}
        </div>
      ) : null}

      {/* Passo 3: Predict + Hipercorreção */}
      {step === 3 ? (
        <div className="space-y-4">
          {predictChallenge ? (
            <CodeChallengeRunner key={predictChallenge.id} challenge={predictChallenge} />
          ) : null}
        </div>
      ) : null}

      {/* Passo 4: Worked Example + Faded/Parsons/Classify */}
      {step === 4 ? (
        <div className="space-y-5">
          <Card padding="md">
            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-green-text)]">
              Worked Example
            </div>
            <h2 className="mt-1 mb-3 text-base font-semibold text-[var(--text-primary)]">
              {lesson.praticaGuiada.workedExample.titulo}
            </h2>
            <CodeBlock
              code={lesson.praticaGuiada.workedExample.codigoOuExpressao}
              language={lesson.praticaGuiada.workedExample.linguagem}
              annotations={lesson.praticaGuiada.workedExample.anotacoesLinha}
            />
          </Card>

          {guidedChallenge ? (
            <CodeChallengeRunner key={guidedChallenge.id} challenge={guidedChallenge} />
          ) : null}
        </div>
      ) : null}

      {/* Passo 5: Ponte Prática dinâmica por trilha */}
      {step === 5 ? (
        <div className="space-y-5">
          {lesson.trilha === 'algoritmos-1' && hasBeecrowd ? (
            <section className="space-y-3">
              <p className="text-sm text-[var(--text-secondary)] prose-66ch">
                Abra o VS Code no 1º monitor e resolva os problemas abaixo. Use este app no 2º
                monitor apenas para consultar as Dicas em 3 Camadas se travar.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  ...lesson.pontePratica.beecrowdEssenciais,
                  ...lesson.pontePratica.beecrowdReforco,
                ].map((beeId) => {
                  const prob = getBeecrowdById(beeId);
                  if (!prob) return null;
                  const beeProg = snapshot.beecrowdProgress.find((b) => b.problemId === beeId);

                  return (
                    <Card key={beeId} padding="md" className="flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[var(--sem-blue-text)]">
                            Beecrowd {prob.id} • {prob.prioridade.toUpperCase()}
                          </span>
                          {beeProg?.status === 'resolvido' ? (
                            <span className="text-xs font-semibold text-[var(--sem-green-text)]">
                              ✓ Resolvido
                            </span>
                          ) : null}
                        </div>
                        <h3 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                          {prob.titulo}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          {prob.conceitoPrincipal}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/beecrowd/${prob.id}`}>
                          <Button variant="primary" size="sm">
                            Abrir Dicas 3 Camadas
                          </Button>
                        </Link>
                        <a
                          href={prob.urlOficial}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          Beecrowd <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>
          ) : null}

          {lesson.trilha === 'web-1' || lesson.trilha === 'projetos-comunicacao' ? (
            <Card variant="highlight" padding="md" className="space-y-2">
              <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-blue-text)]">
                Projeto Contínuo no 1º Monitor — Painel Pessoal de Estudos SI
              </div>
              <p className="text-sm text-[var(--text-secondary)] prose-66ch">
                Execute esta etapa no VS Code e confira o resultado ao vivo no navegador (ou no
                terminal Git) antes de finalizar os desafios integradores abaixo.
              </p>
            </Card>
          ) : null}

          {lesson.trilha !== 'algoritmos-1' && !hasBeecrowd ? (
            <p className="text-sm text-[var(--text-secondary)] prose-66ch">
              {lesson.trilha === 'base-matematica'
                ? 'Consolide o raciocínio matemático resolvendo o desafio integrador inédito abaixo:'
                : lesson.trilha === 'logica-aplicada'
                  ? 'Aplique o conceito lógico em cenários novos no desafio integrador abaixo:'
                  : 'Valide a prática desta etapa com os desafios integradores abaixo:'}
            </p>
          ) : null}

          {lesson.pontePratica.desafiosProprios.map((chId) => {
            const ch = getChallengeById(chId);
            return ch ? <CodeChallengeRunner key={ch.id} challenge={ch} /> : null;
          })}
        </div>
      ) : null}

      {/* Passo 6: Autoexplicação + Checklist + Fechamento */}
      {step === 6 ? (
        <div className="space-y-5">
          <Card padding="md" className="space-y-3">
            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-blue-text)]">
              Autoexplicação em 1 frase (Modo Monitoria)
            </div>
            <p className="text-sm text-[var(--text-primary)] prose-66ch">
              {lesson.fechamento.promptAutoexplicacao}
            </p>
            <textarea
              rows={3}
              value={autoexplicacao}
              onChange={(e) => setAutoexplicacao(e.target.value)}
              onBlur={() => void persistProgress({ autoexplicacaoTexto: autoexplicacao })}
              placeholder="Escreva com suas palavras antes de comparar com os pontos-chave..."
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] p-3 text-sm text-[var(--text-primary)]"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowMonitoriaPoints((v) => !v)}
            >
              {showMonitoriaPoints
                ? 'Ocultar Pontos-Chave'
                : 'Comparar com Pontos-Chave de Monitoria'}
            </Button>

            {showMonitoriaPoints ? (
              <ul className="list-disc pl-5 pt-1 space-y-1 text-xs text-[var(--sem-green-text)]">
                {lesson.fechamento.pontosChaveMonitoria.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            ) : null}
          </Card>

          <MasteryChecklist
            items={lesson.fechamento.checklistDominio}
            checked={checklist}
            onToggle={(idx) => {
              const next = [...checklist];
              next[idx] = !next[idx];
              setChecklist(next);
              void persistProgress({ checklistDominio: next });
            }}
            onReset={() => {
              const cleared = lesson.fechamento.checklistDominio.map(() => false);
              setChecklist(cleared);
              void persistProgress({ checklistDominio: cleared });
            }}
          />

          <Card padding="md" className="space-y-3">
            {missingRequirements.length > 0 && !alreadyCompleted ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] p-3.5 text-xs space-y-2">
                <div className="flex items-center gap-2 font-semibold text-[var(--sem-amber-text)]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Complete os passos práticos obrigatórios antes de concluir:</span>
                </div>
                <ul className="space-y-1.5 pl-6 list-disc text-[var(--text-primary)]">
                  {missingRequirements.map((req) => (
                    <li key={req.stepNum} className="flex items-center justify-between gap-2">
                      <span>{req.label}</span>
                      <button
                        type="button"
                        onClick={() => goToStep(req.stepNum)}
                        className="shrink-0 font-semibold text-[var(--sem-blue-text)] underline"
                      >
                        Ir ao Passo {req.stepNum} →
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <label
              htmlFor="lesson-zeigarnik"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Gancho Zeigarnik opcional para a próxima sessão:
            </label>
            <input
              id="lesson-zeigarnik"
              type="text"
              value={zeigarnikHook}
              onChange={(e) => setZeigarnikHook(e.target.value)}
              placeholder="Ex.: Resolver Beecrowd 1021 convertendo para centavos inteiros"
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />

            <Button
              variant="success"
              size="md"
              disabled={isCompleting || (missingRequirements.length > 0 && !alreadyCompleted)}
              onClick={() => void handleCompleteLesson()}
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              {alreadyCompleted
                ? 'Atualizar Autoexplicação & Revisar Cards'
                : `Concluir Lição & Destravar ${lesson.fechamento.cardsBaseFSRS.length} Cards FSRS`}
            </Button>

            {completedNotice ? (
              <Card variant="highlight" padding="md" className="mt-2 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sem-green-text)]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    Lição concluída! Cards base e autoexplicação salvos no FSRS.
                  </span>
                  <Link to="/revisao" className="underline font-semibold">
                    Ir para Revisão FSRS →
                  </Link>
                </div>

                {nextLessonMeta ? (
                  <div className="border-t border-[var(--border-subtle)] pt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--sem-blue-text)]">
                        Próximo Episódio no Sprint {lesson.sprint}
                      </div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        {nextLessonMeta.id} — {nextLessonMeta.titulo}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {nextLessonMeta.ganchoCuriosidade}
                      </p>
                    </div>
                    <Link to={`/licao/${nextLessonMeta.id}`}>
                      <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                        Avançar para {nextLessonMeta.id}
                      </Button>
                    </Link>
                  </div>
                ) : sprintPlan ? (
                  <div className="border-t border-[var(--border-subtle)] pt-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--sem-amber-text)]">
                        Você chegou ao fim do Sprint {sprintPlan.sprint}!
                      </div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        Chefão: {sprintPlan.marcoSprint.titulo}
                      </div>
                    </div>
                    <Link to={`/sprint/${sprintPlan.sprint}/boss`}>
                      <Button variant="primary" size="sm" leftIcon={<Shield className="h-3.5 w-3.5" />}>
                        Ir para Chefão do Sprint {sprintPlan.sprint}
                      </Button>
                    </Link>
                  </div>
                ) : null}
              </Card>
            ) : null}
          </Card>
        </div>
      ) : null}

      {/* Rodapé de navegação entre passos */}
      <div className="mt-8 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
        <Button
          variant="ghost"
          size="sm"
          disabled={step === 1}
          onClick={() => goToStep((step - 1) as LessonStepNumber)}
          leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
        >
          Passo anterior
        </Button>

        {step < 6 ? (
          <Button
            variant="primary"
            size="sm"
            onClick={() => goToStep((step + 1) as LessonStepNumber)}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          >
            Avançar para Passo {step + 1}
          </Button>
        ) : (
          <Link to="/dominio">
            <Button variant="secondary" size="sm">
              Ver Painel de Domínio →
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}
