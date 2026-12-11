import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LessonStepNumber } from '../components/didactic/StepRoadmap.tsx';
import { loadChallengesByTrail, loadSimulatorConfigById } from '../content/catalog.ts';
import { loadLessonById } from '../content/lessons/index.ts';
import type { OwnChallenge, SimulatorConfig } from '../schemas/challenge.schema.ts';
import type { MicroLesson } from '../schemas/lesson.schema.ts';
import { usePersistence } from '../storage/PersistenceContext.tsx';
import type { LessonProgressRecord, NewFsrsCardInput } from '../storage/persistence-port.ts';

function filterValidMissions(ids: readonly string[], validIds: Set<string>): string[] {
  const filtered = validIds.size > 0 ? ids.filter((mId) => validIds.has(mId)) : [...ids];
  return Array.from(new Set(filtered));
}

export function useLessonProgress(id: string) {
  const { port, snapshot, refresh } = usePersistence();

  const [lesson, setLesson] = useState<MicroLesson | null>(null);
  const [simConfig, setSimConfig] = useState<SimulatorConfig | undefined>(undefined);
  const [trailChallenges, setTrailChallenges] = useState<OwnChallenge[]>([]);
  const [loadingLesson, setLoadingLesson] = useState(true);
  const [step, setStepState] = useState<LessonStepNumber>(1);
  const [missoesConcluidas, setMissoesConcluidas] = useState<string[]>([]);
  const [checklist, setChecklistState] = useState<boolean[]>([]);
  const [autoexplicacao, setAutoexplicacaoState] = useState('');
  const [completedNotice, setCompletedNotice] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  const lessonRef = useRef<MicroLesson | null>(null);
  const simConfigRef = useRef<SimulatorConfig | undefined>(undefined);
  const stepRef = useRef<LessonStepNumber>(1);
  const missoesRef = useRef<string[]>([]);
  const checklistRef = useRef<boolean[]>([]);
  const autoexplicacaoRef = useRef<string>('');
  const persistQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    setLoadingLesson(true);
    setCompletedNotice(false);

    void loadLessonById(id).then(async (loaded) => {
      if (cancelled) return;

      if (!loaded) {
        lessonRef.current = null;
        simConfigRef.current = undefined;
        stepRef.current = 1;
        missoesRef.current = [];
        checklistRef.current = [];
        autoexplicacaoRef.current = '';
        setLesson(null);
        setSimConfig(undefined);
        setTrailChallenges([]);
        setStepState(1);
        setMissoesConcluidas([]);
        setChecklistState([]);
        setAutoexplicacaoState('');
        setLoadingLesson(false);
        return;
      }

      const [existing, loadedSimConfig, loadedChallenges] = await Promise.all([
        port.getLessonProgress(loaded.id),
        loadSimulatorConfigById(loaded.simulador.configId, loaded.trilha),
        loadChallengesByTrail(loaded.trilha),
      ]);
      if (cancelled) return;

      const validMissionIds = new Set(loadedSimConfig?.missoes.map((m) => m.id) ?? []);

      const nextStep: LessonStepNumber = existing ? existing.passoAtual : 1;
      const nextMissions = existing
        ? filterValidMissions(existing.missoesConcluidas, validMissionIds)
        : [];
      const nextChecklist = existing
        ? loaded.fechamento.checklistDominio.map((_, idx) => Boolean(existing.checklistDominio[idx]))
        : loaded.fechamento.checklistDominio.map(() => false);
      const nextAutoexplicacao = existing ? existing.autoexplicacaoTexto : '';

      lessonRef.current = loaded;
      simConfigRef.current = loadedSimConfig;
      stepRef.current = nextStep;
      missoesRef.current = nextMissions;
      checklistRef.current = nextChecklist;
      autoexplicacaoRef.current = nextAutoexplicacao;

      setLesson(loaded);
      setSimConfig(loadedSimConfig);
      setTrailChallenges(loadedChallenges);
      setStepState(nextStep);
      setMissoesConcluidas(nextMissions);
      setChecklistState(nextChecklist);
      setAutoexplicacaoState(nextAutoexplicacao);
      setCompletedNotice(existing?.status === 'concluida');
      setLoadingLesson(false);
    });

    return () => {
      cancelled = true;
    };
  }, [id, port]);

  const persistProgress = useCallback(
    (patch: Partial<LessonProgressRecord>): Promise<void> => {
      const targetLesson = lessonRef.current;
      if (!targetLesson) return Promise.resolve();

      const targetSimConfig = simConfigRef.current;
      const validMissionIds = new Set(targetSimConfig?.missoes.map((m) => m.id) ?? []);

      const run = persistQueueRef.current
        .catch(() => {})
        .then(async () => {
          const existing = await port.getLessonProgress(targetLesson.id);
          const isSameLesson = lessonRef.current?.id === targetLesson.id;

          const mergedMissions = filterValidMissions(
            [
              ...(existing?.missoesConcluidas ?? []),
              ...(isSameLesson ? missoesRef.current : []),
              ...(patch.missoesConcluidas ?? []),
            ],
            validMissionIds,
          );

          if (isSameLesson) {
            const prevMissions = missoesRef.current;
            missoesRef.current = mergedMissions;
            if (
              mergedMissions.length !== prevMissions.length ||
              mergedMissions.some((mId, idx) => prevMissions[idx] !== mId)
            ) {
              setMissoesConcluidas(mergedMissions);
            }
          }

          const nowIso = new Date().toISOString();
          const next: LessonProgressRecord = {
            lessonId: targetLesson.id,
            trilha: targetLesson.trilha,
            status: existing?.status ?? 'em_andamento',
            passoAtual: patch.passoAtual ?? (isSameLesson ? stepRef.current : existing?.passoAtual ?? 1),
            checklistDominio:
              patch.checklistDominio ??
              (isSameLesson ? checklistRef.current : existing?.checklistDominio ?? []),
            autoexplicacaoTexto:
              patch.autoexplicacaoTexto ??
              (isSameLesson ? autoexplicacaoRef.current : existing?.autoexplicacaoTexto ?? ''),
            iniciadaEm: existing?.iniciadaEm ?? nowIso,
            concluidaEm: existing?.concluidaEm ?? null,
            ...patch,
            missoesConcluidas: mergedMissions,
            atualizadaEm: nowIso,
          };

          await port.saveLessonProgress(next);
          await refresh();
        });

      persistQueueRef.current = run.catch(() => {});
      return run;
    },
    [port, refresh],
  );

  const goToStep = useCallback(
    (nextStep: LessonStepNumber) => {
      stepRef.current = nextStep;
      setStepState(nextStep);
      void persistProgress({ passoAtual: nextStep });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [persistProgress],
  );

  const setAutoexplicacao = useCallback((value: string) => {
    autoexplicacaoRef.current = value;
    setAutoexplicacaoState(value);
  }, []);

  const toggleChecklistItem = useCallback(
    (idx: number) => {
      const next = [...checklistRef.current];
      next[idx] = !next[idx];
      checklistRef.current = next;
      setChecklistState(next);
      void persistProgress({ checklistDominio: next });
    },
    [persistProgress],
  );

  const resetChecklist = useCallback(() => {
    const currentLesson = lessonRef.current;
    if (!currentLesson) return;
    const cleared = currentLesson.fechamento.checklistDominio.map(() => false);
    checklistRef.current = cleared;
    setChecklistState(cleared);
    void persistProgress({ checklistDominio: cleared });
  }, [persistProgress]);

  const handleCompleteMission = useCallback(
    async (missionId: string) => {
      const targetSimConfig = simConfigRef.current;
      const validMissionIds = new Set(targetSimConfig?.missoes.map((m) => m.id) ?? []);
      const next = filterValidMissions([...missoesRef.current, missionId], validMissionIds);
      missoesRef.current = next;
      setMissoesConcluidas(next);
      await persistProgress({ missoesConcluidas: next });
    },
    [persistProgress],
  );

  const validMissionIds = useMemo(
    () => new Set(simConfig?.missoes.map((m) => m.id) ?? []),
    [simConfig],
  );

  const existingRecord = useMemo(
    () => (lesson ? snapshot.lessonProgress.find((lp) => lp.lessonId === lesson.id) : undefined),
    [lesson, snapshot.lessonProgress],
  );

  const effectiveCompletedMissions = useMemo(
    () =>
      filterValidMissions(
        [...(existingRecord?.missoesConcluidas ?? []), ...missoesConcluidas],
        validMissionIds,
      ),
    [existingRecord?.missoesConcluidas, missoesConcluidas, validMissionIds],
  );

  const handleCompleteLesson = useCallback(
    async (missingRequirementsCount: number) => {
      const currentLesson = lessonRef.current;
      const alreadyCompleted = existingRecord?.status === 'concluida';
      if (!currentLesson || isCompleting || (missingRequirementsCount > 0 && !alreadyCompleted)) {
        return;
      }

      setIsCompleting(true);
      try {
        const now = new Date();
        const nowIso = now.toISOString();

        const mergedMissions = filterValidMissions(
          [
            ...(existingRecord?.missoesConcluidas ?? []),
            ...effectiveCompletedMissions,
            ...missoesRef.current,
          ],
          validMissionIds,
        );

        const currentAutoexplicacao = autoexplicacaoRef.current;
        const record: LessonProgressRecord = {
          lessonId: currentLesson.id,
          trilha: currentLesson.trilha,
          status: 'concluida',
          passoAtual: 6,
          missoesConcluidas: mergedMissions,
          checklistDominio: checklistRef.current,
          autoexplicacaoTexto: currentAutoexplicacao,
          iniciadaEm: existingRecord?.iniciadaEm ?? nowIso,
          concluidaEm: existingRecord?.concluidaEm ?? nowIso,
          atualizadaEm: nowIso,
        };

        const cardsToUnlock: NewFsrsCardInput[] = currentLesson.fechamento.cardsBaseFSRS.map((c) => ({
          id: c.id,
          trilha: currentLesson.trilha,
          origem: c.tagTipo === 'vocabulario' ? 'vocabulario' : 'base',
          microLicaoRef: currentLesson.id,
          frente: c.frente,
          verso: c.verso,
          explicacaoExtra: c.explicacaoExtra,
        }));

        if (currentAutoexplicacao.trim().length >= 10) {
          cardsToUnlock.push({
            id: `${currentLesson.id}-autoexplicacao`,
            trilha: currentLesson.trilha,
            origem: 'autoexplicacao',
            microLicaoRef: currentLesson.id,
            frente: currentLesson.fechamento.promptAutoexplicacao,
            verso: currentAutoexplicacao.trim(),
            explicacaoExtra: currentLesson.fechamento.pontosChaveMonitoria.join(' • '),
          });
        }

        await port.completeLessonAndUnlockCards(record, cardsToUnlock);

        stepRef.current = 6;
        setStepState(6);
        setCompletedNotice(true);
        await refresh();
      } finally {
        setIsCompleting(false);
      }
    },
    [effectiveCompletedMissions, existingRecord, isCompleting, port, refresh, validMissionIds],
  );

  return {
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
  };
}
