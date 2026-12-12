import { z } from 'zod';
import { TrailIdSchema } from './lesson.schema.ts';

export const IfThenPlanSchema = z.object({
  se: z.string().min(1),
  entao: z.string().min(1),
});

export const UserSettingsRecordSchema = z
  .object({
    id: z.literal('default'),
    planosSeEntao: z.array(IfThenPlanSchema).max(2),
    metaSemanalTipo: z.enum(['dias', 'blocos']),
    metaSemanalAlvo: z.number().int().min(1).max(20),
    tetoRevisoesDia: z.number().int().min(5).max(40),
    tetoNovosDia: z.number().int().min(1).max(15),
    ultimoBackupEm: z.string().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.metaSemanalTipo === 'dias' && data.metaSemanalAlvo > 7) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['metaSemanalAlvo'],
        message: 'Meta semanal em dias deve estar entre 1 e 7.',
      });
    }
  });

export const LessonProgressRecordSchema = z.object({
  lessonId: z.string().min(1),
  trilha: TrailIdSchema,
  status: z.enum(['nao_iniciada', 'em_andamento', 'concluida']),
  passoAtual: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
  ]),
  missoesConcluidas: z.array(z.string()),
  checklistDominio: z.array(z.boolean()),
  autoexplicacaoTexto: z.string(),
  iniciadaEm: z.string(),
  concluidaEm: z.string().nullable(),
  atualizadaEm: z.string().optional(),
});

export const BeecrowdProgressRecordSchema = z.object({
  problemId: z.number().int().positive(),
  prioridade: z.enum(['essencial', 'reforco']),
  status: z.enum(['pendente', 'tentando', 'resolvido']),
  camadaMaximaAberta: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  bordasMarcadas: z.array(z.boolean()),
  armadilhaNota: z.string(),
  resolvidoEm: z.string().nullable(),
});

export const FsrsCardStateSchema = z.object({
  due: z.union([z.string(), z.date()]),
  stability: z.number(),
  difficulty: z.number(),
  elapsed_days: z.number(),
  scheduled_days: z.number(),
  reps: z.number().int(),
  lapses: z.number().int(),
  state: z.number().int(),
  last_review: z.union([z.string(), z.date()]).optional(),
  learning_steps: z.number().int().optional(),
});

export const FsrsCardRecordSchema = z.object({
  id: z.string().min(1),
  trilha: TrailIdSchema,
  origem: z.enum(['base', 'hipercorrecao', 'autoexplicacao', 'vocabulario']),
  microLicaoRef: z.string().min(1),
  frente: z.string().min(1),
  verso: z.string().min(1),
  explicacaoExtra: z.string().optional(),
  altaPrioridade: z.boolean().optional(),
  dueAt: z.string(),
  cardState: FsrsCardStateSchema,
});

export const ReviewLogRecordSchema = z.object({
  id: z.number().int().optional(),
  cardId: z.string().min(1),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  recuperabilidadeAntes: z.number(),
  reviewedAt: z.string(),
});

export const TrapVaultRecordSchema = z.object({
  id: z.string().min(1),
  trilha: TrailIdSchema,
  origemRef: z.string().min(1),
  tituloArmadilha: z.string().min(1),
  erroCometido: z.string().min(1),
  fsrsCardId: z.string().min(1),
  status: z.enum(['ativa', 'superada']),
  acertosConsecutivosFSRS: z.number().int().min(0),
  ultimaRevisaoContadaEm: z.string().nullable().optional(),
  criadaEm: z.string(),
  superadaEm: z.string().nullable(),
});

export const StudySessionRecordSchema = z.object({
  id: z.number().int().optional(),
  dataDia: z.string().min(1),
  modo: z.enum(['arranque_5', 'foco_25', 'lab_40']),
  iniciadaEm: z.string(),
  duracaoSeg: z.number().int().min(0),
  concluida: z.boolean(),
  ganchoZeigarnik: z.string(),
});

export const ChallengeProgressRecordSchema = z.object({
  challengeId: z.string().min(1),
  trilha: TrailIdSchema,
  microLicao: z.string().min(1),
  tentativas: z.number().int().min(1),
  concluidoComCerteza: z.boolean(),
  concluidoEm: z.string().min(1),
});

export const SprintBossRecordSchema = z.object({
  sprint: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  tentativas: z.number().int().min(1),
  melhorNotaPct: z.number().min(0).max(100),
  acertos: z.number().int().min(0),
  totalQuestoes: z.number().int().positive(),
  diagnosticoPorTrilha: z.record(
    z.string(),
    z.object({
      acertos: z.number().int().min(0),
      total: z.number().int().min(0),
    }),
  ),
  seloConquistado: z.boolean(),
  concluidoEm: z.string().min(1),
});

const BaseBackupDataFields = {
  userSettings: z.array(UserSettingsRecordSchema),
  lessonProgress: z.array(LessonProgressRecordSchema),
  beecrowdProgress: z.array(BeecrowdProgressRecordSchema),
  fsrsCards: z.array(FsrsCardRecordSchema),
  reviewLogs: z.array(ReviewLogRecordSchema),
  trapsVault: z.array(TrapVaultRecordSchema),
  studySessions: z.array(StudySessionRecordSchema),
};

export const BackupPayloadV1Schema = z.object({
  app: z.literal('project-horizon-si-1p'),
  schemaVersion: z.literal(1),
  exportedAt: z.string().min(1),
  data: z.object(BaseBackupDataFields),
});

export const BackupPayloadV2Schema = z.object({
  app: z.literal('project-horizon-si-1p'),
  schemaVersion: z.literal(2),
  exportedAt: z.string().min(1),
  data: z.object({
    ...BaseBackupDataFields,
    challengeProgress: z.array(ChallengeProgressRecordSchema),
    sprintBossResults: z.array(SprintBossRecordSchema),
  }),
  /** Códigos do Laboratório, chutes de antes da lição e preferências (localStorage). */
  dadosLocais: z.record(z.string(), z.string()).optional(),
});

export const BackupPayloadSchema = z.discriminatedUnion('schemaVersion', [
  BackupPayloadV1Schema,
  BackupPayloadV2Schema,
]);

export type BackupPayloadV1 = z.infer<typeof BackupPayloadV1Schema>;
export type BackupPayloadV2 = z.infer<typeof BackupPayloadV2Schema>;
export type BackupPayload = z.infer<typeof BackupPayloadSchema>;
