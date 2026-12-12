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
import { useParams } from 'react-router-dom';
import { AnalogyCard } from '../components/didactic/AnalogyCard.tsx';
import { CodeBlock } from '../components/didactic/CodeBlock.tsx';
import { ContentBlockRenderer } from '../components/didactic/ContentBlockRenderer.tsx';
import { LessonHeader } from '../components/didactic/LessonHeader.tsx';
import { MasteryChecklist } from '../components/didactic/MasteryChecklist.tsx';
import { PresentationScriptCard } from '../components/didactic/PresentationScriptCard.tsx';
import { PretestCard, PretestReveal, usePretest } from '../components/didactic/PretestCard.tsx';
import { ProblemSolvingMethodCard } from '../components/didactic/ProblemSolvingMethodCard.tsx';
import { ThreeLevelExplainer } from '../components/didactic/ThreeLevelExplainer.tsx';
import { StepRoadmap, type LessonStepNumber } from '../components/didactic/StepRoadmap.tsx';
import { Button, ButtonLink, Card } from '../components/ui/index.ts';
import {
  getBeecrowdIndexById,
  getSprintByNumber,
  getTrailById,
} from '../content/catalog-index.ts';
import { getLessonCatalogItem } from '../content/lessons/index.ts';
import { CodeChallengeRunner } from '../features/challenges/CodeChallengeRunner.tsx';
import { FeynmanCheck } from '../features/ai/FeynmanCheck.tsx';
import { MonitorLauncher } from '../features/ai/MonitorPanel.tsx';
import { LabPracticeCard } from '../features/lab/LabPracticeCard.tsx';
import { SimulatorDispatcher } from '../features/simulators/SimulatorDispatcher.tsx';
import { useLessonProgress } from './useLessonProgress.ts';
import { LoadingState } from '../components/ui/LoadingState.tsx';

export function LessonPage() {
  const { id = '' } = useParams();
  const catalogMeta = getLessonCatalogItem(id);

  const {
    lesson,
    loadingLesson,
    step,
    checklist,
    autoexplicacao,
    completedNotice,
    isCompleting,
    simConfig,
    trailChallenges,
    existingRecord,
    effectiveCompletedMissions,
    snapshot,
    persistProgress,
    goToStep,
    setAutoexplicacao,
    toggleChecklistItem,
    resetChecklist,
    handleCompleteMission,
    handleCompleteLesson,
  } = useLessonProgress(id);

  const [showMonitoriaPoints, setShowMonitoriaPoints] = useState(false);
  const pretest = usePretest(id);

  useEffect(() => {
    setShowMonitoriaPoints(false);
  }, [id]);

  if (loadingLesson) {
    return (
      <LoadingState label={`Carregando a lição ${id}…`} />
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
            <ButtonLink to={`/licao/${fallbackLesson.id}`} variant="primary">
              Ir para lição disponível ({fallbackLesson.id})
            </ButtonLink>
          ) : null}
          <ButtonLink to="/trilhas" variant="secondary">
            Voltar ao Mapa de Sprints
          </ButtonLink>
        </div>
      </Card>
    );
  }

  const trail = getTrailById(lesson.trilha);
  const challengeById = new Map(trailChallenges.map((c) => [c.id, c]));
  const predictChallenge = challengeById.get(lesson.predictDesafioId);
  const guidedChallenge = lesson.praticaGuiada.desafioFadedOuParsonsId
    ? challengeById.get(lesson.praticaGuiada.desafioFadedOuParsonsId)
    : undefined;

  const alreadyCompleted = existingRecord?.status === 'concluida';

  const solvedChallengeIds = new Set(snapshot.challengeProgress.map((cp) => cp.challengeId));
  const step2Done = effectiveCompletedMissions.length >= lesson.simulador.missoesObrigatorias;
  const step3Done = solvedChallengeIds.has(lesson.predictDesafioId);
  const step4Done = lesson.praticaGuiada.desafioFadedOuParsonsId
    ? solvedChallengeIds.has(lesson.praticaGuiada.desafioFadedOuParsonsId)
    : true;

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
      label: `Concluir ${lesson.simulador.missoesObrigatorias} missão(ões) no Simulador (${effectiveCompletedMissions.length}/${lesson.simulador.missoesObrigatorias})`,
    });
  }
  if (!step3Done) {
    missingRequirements.push({
      stepNum: 3,
      label: 'Resolver o desafio de prever (Passo 3)',
    });
  }
  if (!step4Done) {
    missingRequirements.push({
      stepNum: 4,
      label: 'Concluir o desafio da Prática Guiada (Passo 4)',
    });
  }

  // Determinar Próximo Episódio na Jornada (Sprint da grade ou ordem da trilha extra)
  const isExtraTrail = trail?.extra === true || lesson.sprint === null;
  const sprintPlan = lesson.sprint !== null ? getSprintByNumber(lesson.sprint) : undefined;
  const orderedIds = isExtraTrail ? (trail?.licoesIds ?? []) : (sprintPlan?.licoesOrdenadas ?? []);
  const idxInOrder = orderedIds.indexOf(lesson.id);
  const nextLessonId =
    idxInOrder >= 0 && idxInOrder < orderedIds.length - 1 ? orderedIds[idxInOrder + 1] : null;
  const nextLessonMeta = nextLessonId ? getLessonCatalogItem(nextLessonId) : undefined;

  const pretestCard = lesson.fechamento.cardsBaseFSRS[0];
  const isCodeTrail = lesson.trilha === 'algoritmos-1' || lesson.trilha === 'arsenal';

  const hasBeecrowd =
    lesson.pontePratica.beecrowdEssenciais.length + lesson.pontePratica.beecrowdReforco.length >
    0;

  return (
    // Espaço no fim para o botão flutuante do Monitor não cobrir o "Avançar".
    <div className="pb-16">
      <LessonHeader
        key={lesson.id}
        lessonId={lesson.id}
        titulo={lesson.titulo}
        sprint={lesson.sprint}
        tempoEstimadoMin={lesson.tempoEstimadoMin}
        objetivoPratico={lesson.objetivoPratico}
        trail={trail}
        termosChave={lesson.termosChave}
        depoisDe={getLessonCatalogItem(lesson.id)?.depoisDe}
      />

      <StepRoadmap
        currentStep={step}
        completedSteps={completedSteps}
        onSelectStep={goToStep}
      />

      {/* Passo 1: Analogia + Conceitos */}
      {step === 1 ? (
        <div className="space-y-4">
          {pretestCard ? (
            <PretestCard pergunta={pretestCard.frente} state={pretest.state} onSave={pretest.save} />
          ) : null}

          <div className="rounded-[var(--radius-md)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-4 py-2.5 text-xs text-[var(--text-primary)] prose-66ch">
            <strong className="text-[var(--sem-green-text)]">Por que isso importa: </strong>
            {lesson.ganchoCuriosidade}
          </div>

          {lesson.niveis ? <ThreeLevelExplainer key={lesson.id} niveis={lesson.niveis} /> : null}

          <AnalogyCard titulo={lesson.analogia.titulo} texto={lesson.analogia.texto} />
          {lesson.analogia.blocosExplicativos.map((block, idx) => (
            <ContentBlockRenderer key={idx} block={block} />
          ))}

          {pretestCard ? (
            <PretestReveal
              resposta={pretestCard.verso}
              state={pretest.state}
              onReset={() => pretest.save({ status: 'pendente' })}
            />
          ) : null}
        </div>
      ) : null}

      {/* Passo 2: Simulador Guiado */}
      {step === 2 ? (
        <div className="space-y-4">
          {simConfig ? (
            <SimulatorDispatcher
              key={`${lesson.id}-${simConfig.id}`}
              config={simConfig}
              completedMissionIds={effectiveCompletedMissions}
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
            <div className="eyebrow text-[var(--sem-green-text)]">
              Exemplo resolvido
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
          {isCodeTrail ? <ProblemSolvingMethodCard /> : null}

          <LabPracticeCard lessonId={lesson.id} trilha={lesson.trilha} />

          {lesson.trilha === 'algoritmos-1' && hasBeecrowd ? (
            <section className="space-y-3">
              <p className="text-sm text-[var(--text-secondary)] prose-66ch">
                Resolva os problemas abaixo no VS Code ou no Laboratório. Tente uns 10 minutos
                sozinho antes de abrir uma dica, e abra uma camada por vez.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  ...lesson.pontePratica.beecrowdEssenciais,
                  ...lesson.pontePratica.beecrowdReforco,
                ].map((beeId) => {
                  const prob = getBeecrowdIndexById(beeId);
                  if (!prob) return null;
                  const beeProg = snapshot.beecrowdProgress.find((b) => b.problemId === beeId);

                  return (
                    <Card key={beeId} padding="md" className="flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[var(--sem-blue-text)]">
                            Beecrowd {prob.id} •{' '}
                            {prob.prioridade === 'essencial' ? 'essencial' : 'reforço'}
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
                        <ButtonLink to={`/beecrowd/${prob.id}`} variant="primary" size="sm">
                          Ver dicas
                        </ButtonLink>
                        <ButtonLink to={`/lab?aba=c&beecrowd=${prob.id}`} variant="secondary" size="sm">
                          Testar no Lab
                        </ButtonLink>
                        <a
                          href={prob.urlOficial}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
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
              <div className="eyebrow text-[var(--sem-blue-text)]">
                Seu projeto do curso: painel pessoal de estudos
              </div>
              <p className="text-sm text-[var(--text-secondary)] prose-66ch">
                Faça esta etapa no VS Code e veja o resultado no navegador (ou no terminal, se for
                Git) antes dos desafios abaixo.
              </p>
            </Card>
          ) : null}

          {lesson.trilha !== 'algoritmos-1' && !hasBeecrowd ? (
            <p className="text-sm text-[var(--text-secondary)] prose-66ch">
              {lesson.trilha === 'base-matematica'
                ? 'Agora sem ajuda: um desafio novo para conferir se a ideia ficou.'
                : lesson.trilha === 'logica-aplicada'
                  ? 'Agora sem ajuda: use a mesma ideia numa situação nova.'
                  : lesson.trilha === 'portugues'
                    ? 'Agora sem ajuda: frases novas, e você explica a regra com suas palavras.'
                    : 'Agora sem ajuda: os desafios abaixo juntam tudo da lição.'}
            </p>
          ) : null}

          {lesson.pontePratica.desafiosProprios.map((chId) => {
            const ch = challengeById.get(chId);
            return ch ? <CodeChallengeRunner key={ch.id} challenge={ch} /> : null;
          })}
        </div>
      ) : null}

      {/* Passo 6: Autoexplicação + Checklist + Fechamento */}
      {step === 6 ? (
        <div className="space-y-5">
          <Card padding="md" className="space-y-3">
            <div className="eyebrow text-[var(--sem-blue-text)]">
              Explique como se ensinasse um colega
            </div>
            <p className="text-sm text-[var(--text-primary)] prose-66ch">
              {lesson.fechamento.promptAutoexplicacao}
            </p>
            <textarea
              rows={3}
              value={autoexplicacao}
              onChange={(e) => setAutoexplicacao(e.target.value)}
              onBlur={() => void persistProgress({ autoexplicacaoTexto: autoexplicacao })}
              aria-label="Sua explicação com suas palavras"
              placeholder="Escreva com suas palavras antes de comparar com os pontos-chave..."
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] p-3 text-sm text-[var(--text-primary)]"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowMonitoriaPoints((v) => !v)}
            >
              {showMonitoriaPoints
                ? 'Esconder pontos-chave'
                : 'Comparar com os pontos-chave'}
            </Button>

            {showMonitoriaPoints ? (
              <ul className="list-disc pl-5 pt-1 space-y-1 text-xs text-[var(--sem-green-text)]">
                {lesson.fechamento.pontosChaveMonitoria.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            ) : null}
            <FeynmanCheck lesson={lesson} explicacao={autoexplicacao} />
          </Card>

          {lesson.falaApresentacao ? (
            <PresentationScriptCard fala={lesson.falaApresentacao} termos={lesson.termosChave} />
          ) : null}

          <MasteryChecklist
            items={lesson.fechamento.checklistDominio}
            checked={checklist}
            onToggle={toggleChecklistItem}
            onReset={resetChecklist}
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

            <Button
              variant="success"
              size="md"
              disabled={isCompleting || (missingRequirements.length > 0 && !alreadyCompleted)}
              onClick={() => void handleCompleteLesson(missingRequirements.length)}
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              {alreadyCompleted
                ? 'Atualizar minha explicação'
                : `Concluir lição e mandar ${lesson.fechamento.cardsBaseFSRS.length} cards para a Revisão`}
            </Button>

            {completedNotice ? (
              <Card variant="highlight" padding="md" className="mt-2 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sem-green-text)]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    Lição concluída! Os cards dela entram na sua Revisão amanhã, na hora certa de
                    lembrar.
                  </span>
                </div>

                {nextLessonMeta ? (
                  <div className="border-t border-[var(--border-subtle)] pt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="eyebrow text-[var(--sem-blue-text)]">
                        {isExtraTrail
                          ? `Próxima lição do ${trail?.tituloCurto ?? 'Arsenal'}`
                          : `Próxima lição do Sprint ${lesson.sprint}`}
                      </div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        {nextLessonMeta.id} — {nextLessonMeta.titulo}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {nextLessonMeta.ganchoCuriosidade}
                      </p>
                    </div>
                    <ButtonLink
                      to={`/licao/${nextLessonMeta.id}`}
                      variant="primary"
                      size="sm"
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      Avançar para {nextLessonMeta.id}
                    </ButtonLink>
                  </div>
                ) : sprintPlan && !isExtraTrail ? (
                  <div className="border-t border-[var(--border-subtle)] pt-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="eyebrow text-[var(--sem-amber-text)]">
                        Você chegou ao fim do Sprint {sprintPlan.sprint}!
                      </div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        Chefão: {sprintPlan.marcoSprint.titulo}
                      </div>
                    </div>
                    <ButtonLink
                      to={`/sprint/${sprintPlan.sprint}/boss`}
                      variant="primary"
                      size="sm"
                      leftIcon={<Shield className="h-3.5 w-3.5" />}
                    >
                      Ir para o Chefão do Sprint {sprintPlan.sprint}
                    </ButtonLink>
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
          <ButtonLink
            to="/"
            variant="secondary"
            size="sm"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          >
            Voltar ao roteiro de hoje
          </ButtonLink>
        )}
      </div>
      <MonitorLauncher lesson={lesson} />
    </div>
  );
}
