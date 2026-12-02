import type { Card } from 'ts-fsrs';
import type { TrailId } from '../schemas/lesson.schema.ts';
import type { BackupPayload, BackupPayloadV2 } from '../schemas/backup.schema.ts';

export interface IfThenPlan {
  se: string;
  entao: string;
}

export interface UserSettingsRecord {
  id: 'default';
  planosSeEntao: IfThenPlan[];
  metaSemanalTipo: 'dias' | 'blocos';
  metaSemanalAlvo: number;
  tetoRevisoesDia: number;
  tetoNovosDia: number;
  ultimoBackupEm: string | null;
  lastVisitedRoute: string;
  lastActiveLabel: string;
}

export interface LessonProgressRecord {
  lessonId: string;
  trilha: TrailId;
  status: 'nao_iniciada' | 'em_andamento' | 'concluida';
  passoAtual: 1 | 2 | 3 | 4 | 5 | 6;
  missoesConcluidas: string[];
  checklistDominio: boolean[];
  autoexplicacaoTexto: string;
  iniciadaEm: string;
  concluidaEm: string | null;
}

export interface BeecrowdProgressRecord {
  problemId: number;
  prioridade: 'essencial' | 'reforco';
  status: 'pendente' | 'tentando' | 'resolvido';
  camadaMaximaAberta: 0 | 1 | 2 | 3;
  bordasMarcadas: boolean[];
  armadilhaNota: string;
  resolvidoEm: string | null;
}

export interface FsrsCardRecord {
  id: string;
  trilha: TrailId;
  origem: 'base' | 'hipercorrecao' | 'autoexplicacao' | 'vocabulario';
  microLicaoRef: string;
  frente: string;
  verso: string;
  explicacaoExtra?: string;
  altaPrioridade?: boolean;
  dueAt: string;
  cardState: Card;
}

export interface ReviewLogRecord {
  id?: number;
  cardId: string;
  rating: 1 | 2 | 3 | 4;
  recuperabilidadeAntes: number;
  reviewedAt: string;
}

export interface TrapVaultRecord {
  id: string;
  trilha: TrailId;
  origemRef: string;
  tituloArmadilha: string;
  erroCometido: string;
  fsrsCardId: string;
  status: 'ativa' | 'superada';
  acertosConsecutivosFSRS: number;
  ultimaRevisaoContadaEm?: string | null;
  criadaEm: string;
  superadaEm: string | null;
}

export interface StudySessionRecord {
  id?: number;
  dataDia: string;
  modo: 'arranque_5' | 'foco_25' | 'lab_40';
  iniciadaEm: string;
  duracaoSeg: number;
  concluida: boolean;
  ganchoZeigarnik: string;
}

export interface ChallengeProgressRecord {
  challengeId: string;
  trilha: TrailId;
  microLicao: string;
  tentativas: number;
  concluidoComCerteza: boolean;
  concluidoEm: string;
}

export interface SprintBossRecord {
  sprint: 1 | 2 | 3 | 4;
  tentativas: number;
  melhorNotaPct: number;
  acertos: number;
  totalQuestoes: number;
  diagnosticoPorTrilha: Record<string, { acertos: number; total: number }>;
  seloConquistado: boolean;
  concluidoEm: string;
}

export interface FullAppSnapshot {
  settings: UserSettingsRecord;
  lessonProgress: LessonProgressRecord[];
  beecrowdProgress: BeecrowdProgressRecord[];
  fsrsCards: FsrsCardRecord[];
  reviewLogs: ReviewLogRecord[];
  trapsVault: TrapVaultRecord[];
  studySessions: StudySessionRecord[];
  challengeProgress: ChallengeProgressRecord[];
  sprintBossResults: SprintBossRecord[];
}

export interface NewFsrsCardInput {
  id: string;
  trilha: TrailId;
  origem: FsrsCardRecord['origem'];
  microLicaoRef: string;
  frente: string;
  verso: string;
  explicacaoExtra?: string;
  altaPrioridade?: boolean;
}

export interface RecordMistakeInput {
  card: NewFsrsCardInput;
  trapId: string;
  origemRef: string;
  tituloArmadilha: string;
  erroCometido: string;
}

export interface PersistencePort {
  getSettings(): Promise<UserSettingsRecord>;
  saveSettings(settings: Partial<Omit<UserSettingsRecord, 'id'>>): Promise<UserSettingsRecord>;

  getAllLessonProgress(): Promise<LessonProgressRecord[]>;
  getLessonProgress(lessonId: string): Promise<LessonProgressRecord | undefined>;
  saveLessonProgress(record: LessonProgressRecord): Promise<void>;
  completeLessonAndUnlockCards(
    progress: LessonProgressRecord,
    cardsToUnlock: NewFsrsCardInput[],
  ): Promise<void>;

  getAllBeecrowdProgress(): Promise<BeecrowdProgressRecord[]>;
  getBeecrowdProgress(problemId: number): Promise<BeecrowdProgressRecord | undefined>;
  saveBeecrowdProgress(record: BeecrowdProgressRecord): Promise<void>;

  getAllFsrsCards(): Promise<FsrsCardRecord[]>;
  upsertFsrsCards(cards: NewFsrsCardInput[]): Promise<void>;
  recordChallengeMistake(input: RecordMistakeInput): Promise<void>;
  submitFsrsReview(cardId: string, rating: 1 | 2 | 3 | 4, now?: Date): Promise<void>;

  getAllReviewLogs(): Promise<ReviewLogRecord[]>;
  getAllTraps(): Promise<TrapVaultRecord[]>;
  saveTrap(trap: TrapVaultRecord): Promise<void>;

  getAllStudySessions(): Promise<StudySessionRecord[]>;
  addStudySession(session: Omit<StudySessionRecord, 'id'>): Promise<number>;
  updateStudySession(id: number, patch: Partial<StudySessionRecord>): Promise<void>;

  getAllChallengeProgress(): Promise<ChallengeProgressRecord[]>;
  saveChallengeProgress(record: ChallengeProgressRecord): Promise<void>;

  getAllSprintBossResults(): Promise<SprintBossRecord[]>;
  saveSprintBossResult(record: SprintBossRecord): Promise<void>;

  getFullSnapshot(): Promise<FullAppSnapshot>;
  exportBackup(): Promise<BackupPayloadV2>;
  importBackup(payload: BackupPayload): Promise<void>;
  resetAllData(): Promise<void>;
}
