import Dexie, { type Table } from 'dexie';
import {
  applyTrapVaultReview,
  createFsrsCardRecord,
  hydrateCardDates,
  reviewFsrsCard,
  upsertSingleHypercorrectionCard,
  type FsrsRatingNumber,
} from '../engines/fsrs/engine.ts';
import type { BackupPayload, BackupPayloadV2 } from '../schemas/backup.schema.ts';
import { normalizeBackupToV2 } from './backup.ts';
import type {
  BeecrowdProgressRecord,
  ChallengeProgressRecord,
  FsrsCardRecord,
  FullAppSnapshot,
  LessonProgressRecord,
  NewFsrsCardInput,
  PersistencePort,
  RecordMistakeInput,
  ReviewLogRecord,
  SprintBossRecord,
  StudySessionRecord,
  TrapVaultRecord,
  UserSettingsRecord,
} from './persistence-port.ts';

export const DEFAULT_USER_SETTINGS: UserSettingsRecord = {
  id: 'default',
  planosSeEntao: [
    {
      se: 'Se eu abrir o VS Code para estudar C',
      entao: 'Abro o Project Horizon no 2º monitor com timer de 25 min',
    },
    {
      se: 'Se eu estiver cansado após a aula',
      entao: 'Faço apenas um Arranque Rápido de 5 min na fila FSRS',
    },
  ],
  metaSemanalTipo: 'dias',
  metaSemanalAlvo: 4,
  tetoRevisoesDia: 12,
  tetoNovosDia: 5,
  ultimoBackupEm: null,
  lastVisitedRoute: '/licao/M0.1',
  lastActiveLabel: 'M0.1 — Conjuntos sem trauma (∪, ∩, −, ∈, ⊆ e Venn)',
};

class HorizonDexieDB extends Dexie {
  userSettings!: Table<UserSettingsRecord, 'default'>;
  lessonProgress!: Table<LessonProgressRecord, string>;
  beecrowdProgress!: Table<BeecrowdProgressRecord, number>;
  fsrsCards!: Table<FsrsCardRecord, string>;
  reviewLogs!: Table<ReviewLogRecord, number>;
  trapsVault!: Table<TrapVaultRecord, string>;
  studySessions!: Table<StudySessionRecord, number>;
  challengeProgress!: Table<ChallengeProgressRecord, string>;
  sprintBossResults!: Table<SprintBossRecord, 1 | 2 | 3 | 4>;

  constructor() {
    super('project_horizon_si_1p');

    // v1 mantida intacta para migração segura de bancos existentes no navegador
    this.version(1).stores({
      userSettings: 'id',
      lessonProgress: 'lessonId, trilha, status',
      beecrowdProgress: 'problemId, prioridade, status',
      fsrsCards: 'id, trilha, origem, dueAt',
      reviewLogs: '++id, cardId, reviewedAt',
      trapsVault: 'id, trilha, status',
      studySessions: '++id, dataDia, modo',
    });

    this.version(2).stores({
      userSettings: 'id',
      lessonProgress: 'lessonId, trilha, status',
      beecrowdProgress: 'problemId, prioridade, status',
      fsrsCards: 'id, trilha, origem, dueAt',
      reviewLogs: '++id, cardId, reviewedAt',
      trapsVault: 'id, trilha, status, fsrsCardId',
      studySessions: '++id, dataDia, modo',
      challengeProgress: 'challengeId, trilha, microLicao, concluidoEm',
      sprintBossResults: 'sprint, seloConquistado, concluidoEm',
    });
  }
}

export const db = new HorizonDexieDB();

export class DexiePersistenceAdapter implements PersistencePort {
  async getSettings(): Promise<UserSettingsRecord> {
    const existing = await db.userSettings.get('default');
    if (existing) return existing;
    await db.userSettings.put(DEFAULT_USER_SETTINGS);
    return DEFAULT_USER_SETTINGS;
  }

  async saveSettings(
    patch: Partial<Omit<UserSettingsRecord, 'id'>>,
  ): Promise<UserSettingsRecord> {
    const current = await this.getSettings();
    const updated: UserSettingsRecord = {
      ...current,
      ...patch,
      id: 'default',
    };
    await db.userSettings.put(updated);
    return updated;
  }

  async getAllLessonProgress(): Promise<LessonProgressRecord[]> {
    return db.lessonProgress.toArray();
  }

  async getLessonProgress(lessonId: string): Promise<LessonProgressRecord | undefined> {
    return db.lessonProgress.get(lessonId);
  }

  async saveLessonProgress(record: LessonProgressRecord): Promise<void> {
    await db.lessonProgress.put(record);
  }

  async completeLessonAndUnlockCards(
    progress: LessonProgressRecord,
    cardsToUnlock: NewFsrsCardInput[],
  ): Promise<void> {
    await db.transaction('rw', db.lessonProgress, db.fsrsCards, async () => {
      await db.lessonProgress.put(progress);
      const now = new Date();
      for (const cardInput of cardsToUnlock) {
        const existing = await db.fsrsCards.get(cardInput.id);
        if (!existing) {
          await db.fsrsCards.put(createFsrsCardRecord(cardInput, now));
        } else if (cardInput.origem === 'autoexplicacao') {
          await db.fsrsCards.put({
            ...existing,
            frente: cardInput.frente,
            verso: cardInput.verso,
            explicacaoExtra: cardInput.explicacaoExtra ?? existing.explicacaoExtra,
          });
        }
      }
    });
  }

  async getAllBeecrowdProgress(): Promise<BeecrowdProgressRecord[]> {
    return db.beecrowdProgress.toArray();
  }

  async getBeecrowdProgress(
    problemId: number,
  ): Promise<BeecrowdProgressRecord | undefined> {
    return db.beecrowdProgress.get(problemId);
  }

  async saveBeecrowdProgress(record: BeecrowdProgressRecord): Promise<void> {
    await db.beecrowdProgress.put(record);
  }

  async getAllFsrsCards(): Promise<FsrsCardRecord[]> {
    const cards = await db.fsrsCards.toArray();
    return cards.map((c) => ({
      ...c,
      cardState: hydrateCardDates(c.cardState),
    }));
  }

  async upsertFsrsCards(cards: NewFsrsCardInput[]): Promise<void> {
    if (cards.length === 0) return;
    const now = new Date();
    await db.transaction('rw', db.fsrsCards, async () => {
      for (const item of cards) {
        const existing = await db.fsrsCards.get(item.id);
        const updated = upsertSingleHypercorrectionCard(existing, item, now);
        await db.fsrsCards.put(updated);
      }
    });
  }

  async recordChallengeMistake(input: RecordMistakeInput): Promise<void> {
    const now = new Date();
    await db.transaction('rw', db.fsrsCards, db.trapsVault, async () => {
      const existingCard = await db.fsrsCards.get(input.card.id);
      const nextCard = upsertSingleHypercorrectionCard(existingCard, input.card, now);
      await db.fsrsCards.put(nextCard);

      const existingTrap = await db.trapsVault.get(input.trapId);
      if (!existingTrap) {
        await db.trapsVault.put({
          id: input.trapId,
          trilha: input.card.trilha,
          origemRef: input.origemRef,
          tituloArmadilha: input.tituloArmadilha,
          erroCometido: input.erroCometido,
          fsrsCardId: input.card.id,
          status: 'ativa',
          acertosConsecutivosFSRS: 0,
          ultimaRevisaoContadaEm: null,
          criadaEm: now.toISOString(),
          superadaEm: null,
        });
      } else {
        await db.trapsVault.put({
          ...existingTrap,
          erroCometido: input.erroCometido,
          status: 'ativa',
          acertosConsecutivosFSRS: 0,
          ultimaRevisaoContadaEm: null,
          superadaEm: null,
        });
      }
    });
  }

  async submitFsrsReview(
    cardId: string,
    rating: FsrsRatingNumber,
    now: Date = new Date(),
  ): Promise<void> {
    await db.transaction(
      'rw',
      db.fsrsCards,
      db.reviewLogs,
      db.trapsVault,
      async () => {
        const card = await db.fsrsCards.get(cardId);
        if (!card) return;

        const { updatedCard, recuperabilidadeAntes } = reviewFsrsCard(
          card,
          rating,
          now,
        );
        await db.fsrsCards.put(updatedCard);
        await db.reviewLogs.add({
          cardId,
          rating,
          recuperabilidadeAntes,
          reviewedAt: now.toISOString(),
        });

        const linkedTraps = await db.trapsVault
          .where('fsrsCardId')
          .equals(cardId)
          .toArray();
        for (const trap of linkedTraps) {
          const nextTrap = applyTrapVaultReview(trap, rating, now);
          await db.trapsVault.put(nextTrap);
        }
      },
    );
  }

  async getAllReviewLogs(): Promise<ReviewLogRecord[]> {
    return db.reviewLogs.toArray();
  }

  async getAllTraps(): Promise<TrapVaultRecord[]> {
    return db.trapsVault.toArray();
  }

  async saveTrap(trap: TrapVaultRecord): Promise<void> {
    await db.trapsVault.put(trap);
  }

  async getAllStudySessions(): Promise<StudySessionRecord[]> {
    return db.studySessions.toArray();
  }

  async addStudySession(session: Omit<StudySessionRecord, 'id'>): Promise<number> {
    return db.studySessions.add(session);
  }

  async updateStudySession(
    id: number,
    patch: Partial<StudySessionRecord>,
  ): Promise<void> {
    await db.studySessions.update(id, patch);
  }

  async getAllChallengeProgress(): Promise<ChallengeProgressRecord[]> {
    return db.challengeProgress.toArray();
  }

  async saveChallengeProgress(record: ChallengeProgressRecord): Promise<void> {
    await db.challengeProgress.put(record);
  }

  async getAllSprintBossResults(): Promise<SprintBossRecord[]> {
    return db.sprintBossResults.toArray();
  }

  async saveSprintBossResult(record: SprintBossRecord): Promise<void> {
    await db.sprintBossResults.put(record);
  }

  async getFullSnapshot(): Promise<FullAppSnapshot> {
    const [
      settings,
      lessonProgress,
      beecrowdProgress,
      fsrsCards,
      reviewLogs,
      trapsVault,
      studySessions,
      challengeProgress,
      sprintBossResults,
    ] = await Promise.all([
      this.getSettings(),
      this.getAllLessonProgress(),
      this.getAllBeecrowdProgress(),
      this.getAllFsrsCards(),
      this.getAllReviewLogs(),
      this.getAllTraps(),
      this.getAllStudySessions(),
      this.getAllChallengeProgress(),
      this.getAllSprintBossResults(),
    ]);

    return {
      settings,
      lessonProgress,
      beecrowdProgress,
      fsrsCards,
      reviewLogs,
      trapsVault,
      studySessions,
      challengeProgress,
      sprintBossResults,
    };
  }

  async exportBackup(): Promise<BackupPayloadV2> {
    const nowIso = new Date().toISOString();
    const updatedSettings = await this.saveSettings({ ultimoBackupEm: nowIso });
    const snapshot = await this.getFullSnapshot();

    return {
      app: 'project-horizon-si-1p',
      schemaVersion: 2,
      exportedAt: nowIso,
      data: {
        userSettings: [updatedSettings],
        lessonProgress: snapshot.lessonProgress,
        beecrowdProgress: snapshot.beecrowdProgress,
        fsrsCards: snapshot.fsrsCards.map((c) => {
          const dueIso =
            c.cardState.due instanceof Date
              ? c.cardState.due.toISOString()
              : c.cardState.due;
          return {
            ...c,
            dueAt: dueIso,
            cardState: {
              ...c.cardState,
              due: dueIso,
              last_review:
                c.cardState.last_review instanceof Date
                  ? c.cardState.last_review.toISOString()
                  : c.cardState.last_review,
            },
          };
        }),
        reviewLogs: snapshot.reviewLogs,
        trapsVault: snapshot.trapsVault,
        studySessions: snapshot.studySessions,
        challengeProgress: snapshot.challengeProgress,
        sprintBossResults: snapshot.sprintBossResults,
      },
    };
  }

  async importBackup(payload: BackupPayload): Promise<void> {
    const normalized = normalizeBackupToV2(payload);

    await db.transaction(
      'rw',
      [
        db.userSettings,
        db.lessonProgress,
        db.beecrowdProgress,
        db.fsrsCards,
        db.reviewLogs,
        db.trapsVault,
        db.studySessions,
        db.challengeProgress,
        db.sprintBossResults,
      ],
      async () => {
        await Promise.all([
          db.userSettings.clear(),
          db.lessonProgress.clear(),
          db.beecrowdProgress.clear(),
          db.fsrsCards.clear(),
          db.reviewLogs.clear(),
          db.trapsVault.clear(),
          db.studySessions.clear(),
          db.challengeProgress.clear(),
          db.sprintBossResults.clear(),
        ]);

        const settings = normalized.data.userSettings[0] ?? DEFAULT_USER_SETTINGS;
        await db.userSettings.put(settings);

        if (normalized.data.lessonProgress.length > 0) {
          await db.lessonProgress.bulkPut(normalized.data.lessonProgress);
        }
        if (normalized.data.beecrowdProgress.length > 0) {
          await db.beecrowdProgress.bulkPut(normalized.data.beecrowdProgress);
        }
        if (normalized.data.fsrsCards.length > 0) {
          const hydratedCards: FsrsCardRecord[] = normalized.data.fsrsCards.map((c) => {
            const hydratedState = hydrateCardDates(c.cardState as FsrsCardRecord['cardState']);
            return {
              ...c,
              dueAt: hydratedState.due.toISOString(),
              cardState: hydratedState,
            };
          });
          await db.fsrsCards.bulkPut(hydratedCards);
        }
        if (normalized.data.reviewLogs.length > 0) {
          await db.reviewLogs.bulkPut(normalized.data.reviewLogs);
        }
        if (normalized.data.trapsVault.length > 0) {
          await db.trapsVault.bulkPut(normalized.data.trapsVault);
        }
        if (normalized.data.studySessions.length > 0) {
          await db.studySessions.bulkPut(normalized.data.studySessions);
        }
        if (normalized.data.challengeProgress.length > 0) {
          await db.challengeProgress.bulkPut(normalized.data.challengeProgress);
        }
        if (normalized.data.sprintBossResults.length > 0) {
          await db.sprintBossResults.bulkPut(normalized.data.sprintBossResults);
        }
      },
    );
  }

  async resetAllData(): Promise<void> {
    await db.transaction(
      'rw',
      [
        db.userSettings,
        db.lessonProgress,
        db.beecrowdProgress,
        db.fsrsCards,
        db.reviewLogs,
        db.trapsVault,
        db.studySessions,
        db.challengeProgress,
        db.sprintBossResults,
      ],
      async () => {
        await Promise.all([
          db.userSettings.clear(),
          db.lessonProgress.clear(),
          db.beecrowdProgress.clear(),
          db.fsrsCards.clear(),
          db.reviewLogs.clear(),
          db.trapsVault.clear(),
          db.studySessions.clear(),
          db.challengeProgress.clear(),
          db.sprintBossResults.clear(),
        ]);
        await db.userSettings.put(DEFAULT_USER_SETTINGS);
      },
    );
  }
}

export const persistence: PersistencePort = new DexiePersistenceAdapter();
