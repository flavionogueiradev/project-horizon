import { useEffect, useMemo, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { useSessionActions } from '../components/session/SessionContext.tsx';
import { Button, ButtonLink, EmptyState, LoadingState } from '../components/ui/index.ts';
import { SPRINTS, TRAILS } from '../content/catalog-index.ts';
import { loadChallengesByTrail } from '../content/catalog.ts';
import {
  getStudiedLessonIds,
  pickMixedTraining,
  summarizeTraining,
  type TrainingOutcome,
} from '../engines/training/mix.ts';
import { TrainingResult } from '../features/training/TrainingResult.tsx';
import { TrainingRun } from '../features/training/TrainingRun.tsx';
import { TrainingSetup, type TrainingScope } from '../features/training/TrainingSetup.tsx';
import { markPracticeToday } from '../lib/study-prefs.ts';
import type { OwnChallenge } from '../schemas/challenge.schema.ts';
import type { TrailId } from '../schemas/lesson.schema.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';

export function TrainingPage() {
  const { snapshot, loading } = usePersistence();
  const { running, startMode } = useSessionActions();

  const [banco, setBanco] = useState<OwnChallenge[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [quantidade, setQuantidade] = useState(10);
  const [escopo, setEscopo] = useState<TrainingScope>('estudado');
  const [desligadas, setDesligadas] = useState<ReadonlySet<TrailId>>(new Set());
  const [quiz, setQuiz] = useState<OwnChallenge[]>([]);
  const [indice, setIndice] = useState(0);
  const [outcomes, setOutcomes] = useState<TrainingOutcome[]>([]);
  const [fase, setFase] = useState<'montar' | 'treinar' | 'resultado'>('montar');

  useEffect(() => {
    let cancelled = false;
    void Promise.all(TRAILS.map((t) => loadChallengesByTrail(t.id)))
      .then((lotes) => {
        // "Explique com suas palavras" depende de autoavaliação: fica só na lição.
        if (!cancelled) setBanco(lotes.flat().filter((c) => c.tipo !== 'self-explain'));
      })
      .catch(() => {
        if (!cancelled) setFalhou(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const estudadas = useMemo(
    () => getStudiedLessonIds(snapshot.lessonProgress),
    [snapshot.lessonProgress],
  );

  const noEscopo = useMemo(
    () => (banco ?? []).filter((c) => escopo === 'tudo' || estudadas.has(c.microLicao)),
    [banco, escopo, estudadas],
  );
  const porTrilha = useMemo(() => {
    const contagem = new Map<TrailId, number>();
    for (const c of noEscopo) contagem.set(c.trilha, (contagem.get(c.trilha) ?? 0) + 1);
    return contagem;
  }, [noEscopo]);
  const candidatas = noEscopo.filter((c) => !desligadas.has(c.trilha));

  function comecar() {
    setQuiz(
      pickMixedTraining({
        items: candidatas,
        quantidade,
        challengeProgress: snapshot.challengeProgress,
        trapsVault: snapshot.trapsVault,
        seed: Date.now(),
      }),
    );
    setIndice(0);
    setOutcomes([]);
    setFase('treinar');
    if (!running) void startMode('foco_25');
  }

  function irPara(novaFase: 'montar' | 'resultado') {
    setFase(novaFase);
    window.scrollTo({ top: 0 });
  }

  function encerrar() {
    if (outcomes.length === 0) return irPara('montar');
    markPracticeToday();
    irPara('resultado');
  }

  function proxima() {
    if (indice >= quiz.length - 1) return encerrar();
    setIndice(indice + 1);
    window.scrollTo({ top: 0 });
  }

  if (falhou) {
    return (
      <EmptyState
        icon={<Shuffle className="h-5 w-5" />}
        title="Não consegui carregar as questões"
        description="Recarregue a página. Se continuar, confira se o servidor do guia está aberto."
        action={
          <Button variant="primary" onClick={() => window.location.reload()}>
            Recarregar
          </Button>
        }
      />
    );
  }

  if (loading || banco === null) return <LoadingState label="Separando as questões..." />;

  if (fase === 'treinar') {
    return (
      <TrainingRun
        quiz={quiz}
        indice={indice}
        outcomes={outcomes}
        onOutcome={(o) => setOutcomes((prev) => [...prev, o])}
        onProxima={proxima}
        onEncerrar={encerrar}
      />
    );
  }

  if (fase === 'resultado') {
    return <TrainingResult summary={summarizeTraining(outcomes)} onDeNovo={() => irPara('montar')} />;
  }

  if (estudadas.size === 0 && escopo === 'estudado') {
    const primeira =
      snapshot.lessonProgress.find((lp) => lp.status === 'em_andamento')?.lessonId ??
      SPRINTS[0].licoesOrdenadas[0];
    return (
      <EmptyState
        icon={<Shuffle className="h-5 w-5" />}
        title="O treino misto usa o que você já estudou"
        description="Faça a primeira lição até a prática guiada (passo 4) e volte aqui. Se já sabe programar, dá para se testar com tudo agora."
        action={
          <>
            <ButtonLink to={`/licao/${primeira}`} variant="primary">
              Ir para a lição {primeira}
            </ButtonLink>
            <Button variant="secondary" onClick={() => setEscopo('tudo')}>
              Me testar com tudo
            </Button>
          </>
        }
      />
    );
  }

  return (
    <TrainingSetup
      quantidade={quantidade}
      onQuantidade={setQuantidade}
      escopo={escopo}
      onEscopo={setEscopo}
      porTrilha={porTrilha}
      desligadas={desligadas}
      onAlternarTrilha={(id) =>
        setDesligadas((prev) => {
          const next = new Set(prev);
          if (!next.delete(id)) next.add(id);
          return next;
        })
      }
      disponiveis={candidatas.length}
      licoesEstudadas={estudadas.size}
      onComecar={comecar}
    />
  );
}
