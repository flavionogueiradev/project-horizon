import { z } from 'zod';

export const BeecrowdBlockSchema = z.enum(['A', 'B', 'C', 'D', 'E', 'F']);
export type BeecrowdBlock = z.infer<typeof BeecrowdBlockSchema>;

export const BeecrowdProblemSchema = z.object({
  id: z.number().int().positive(),
  titulo: z.string().min(1),
  prioridade: z.enum(['essencial', 'reforco']),
  bloco: BeecrowdBlockSchema,
  microLicaoRef: z.string().min(1),
  urlOficial: z.string().url(),
  conceitoPrincipal: z.string().min(1),
  armadilhaClassica: z.string().min(1),
  resumoEnunciado: z.string().min(1),
  dicas3Camadas: z.object({
    camada1IO: z.string().min(1),
    camada2Armadilha: z.string().min(1),
    camada3RoteiroLogico: z.array(z.string().min(1)).min(2),
  }),
  checklistBordas: z.array(z.string().min(1)).min(1),
});
export type BeecrowdProblem = z.infer<typeof BeecrowdProblemSchema>;

export const BeecrowdCatalogSchema = z.object({
  problems: z.array(BeecrowdProblemSchema).min(1),
});
export type BeecrowdCatalog = z.infer<typeof BeecrowdCatalogSchema>;
