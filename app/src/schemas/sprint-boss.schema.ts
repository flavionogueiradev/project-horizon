import { z } from 'zod';
import { OwnChallengeSchema } from './challenge.schema.ts';

export const SprintBossSchema = z
  .object({
    id: z.string().min(1),
    sprint: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    titulo: z.string().min(1),
    subtitulo: z.string().min(1),
    tempoSugeridoMin: z.number().int().min(10).max(25),
    notaCorteSeloPct: z.number().int().default(75),
    questoes: z.array(OwnChallengeSchema).min(6).max(8),
  })
  .superRefine((boss, ctx) => {
    const distinctTrails = new Set(boss.questoes.map((q) => q.trilha));
    if (distinctTrails.size < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Chefão ${boss.id} deve intercalar ao menos 3 trilhas distintas (encontradas ${distinctTrails.size}).`,
      });
    }
  });
export type SprintBoss = z.infer<typeof SprintBossSchema>;

export const SprintBossCollectionSchema = z.object({
  bosses: z.array(SprintBossSchema),
});
export type SprintBossCollection = z.infer<typeof SprintBossCollectionSchema>;
