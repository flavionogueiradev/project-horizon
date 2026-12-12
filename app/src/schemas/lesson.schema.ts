import { z } from 'zod';

export const TrailIdSchema = z.enum([
  'base-matematica',
  'logica-aplicada',
  'algoritmos-1',
  'web-1',
  'projetos-comunicacao',
  'portugues',
  'arsenal',
]);
export type TrailId = z.infer<typeof TrailIdSchema>;

export const SemanticColorSchema = z.enum(['blue', 'green', 'amber']);
export type SemanticColor = z.infer<typeof SemanticColorSchema>;

export const TrailSchema = z.object({
  id: TrailIdSchema,
  ordem: z.number().int().min(0).max(9),
  titulo: z.string().min(1),
  tituloCurto: z.string().min(1),
  disciplinaOficial: z.string().min(1),
  cargaHoraria: z.number().int().positive().nullable(),
  corSemantica: SemanticColorSchema,
  totalLicoes: z.number().int().positive(),
  licoesIds: z.array(z.string().min(1)).min(1),
  /** Trilha extra (além da grade): fica fora dos 4 Sprints e dos Chefões. */
  extra: z.boolean().optional(),
});
export type Trail = z.infer<typeof TrailSchema>;

/** Sprint 1..4 das trilhas da grade; null nas trilhas extras (ex.: Arsenal). */
export const LessonSprintSchema = z
  .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
  .nullable();
export type LessonSprint = z.infer<typeof LessonSprintSchema>;

export const MarcoSprintSchema = z.object({
  titulo: z.string().min(1),
  entregavelPratico: z.string().min(1),
  bossId: z.string().min(1),
});
export type MarcoSprint = z.infer<typeof MarcoSprintSchema>;

export const SprintPlanSchema = z.object({
  sprint: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  titulo: z.string().min(1),
  objetivo: z.string().min(1),
  marcoSprint: MarcoSprintSchema,
  licoesOrdenadas: z.array(z.string().min(1)).min(1),
});
export type SprintPlan = z.infer<typeof SprintPlanSchema>;

export const LessonCatalogMetaSchema = z.object({
  id: z.string().min(1),
  trilha: TrailIdSchema,
  sprint: LessonSprintSchema,
  titulo: z.string().min(1),
  tempoEstimadoMin: z.number().int().min(10).max(45),
  objetivoPratico: z.string().min(15).max(180),
  ganchoCuriosidade: z.string().min(15).max(220),
  tags: z.array(z.string().min(1)).min(1),
  /** Lições da grade que convém fazer antes (usado nas trilhas extras, que não seguem os Sprints). */
  depoisDe: z.array(z.string().min(1)).min(1).optional(),
});
export type LessonCatalogMeta = z.infer<typeof LessonCatalogMetaSchema>;

export const TrailsDataSchema = z.object({
  trails: z.array(TrailSchema).min(1),
  sprints: z.array(SprintPlanSchema).length(4),
  catalogMeta: z.array(LessonCatalogMetaSchema).min(1),
});
export type TrailsData = z.infer<typeof TrailsDataSchema>;

export const BilingualTermSchema = z.object({
  pt: z.string().min(1),
  en: z.string().min(1),
  definicaoCurta: z.string().min(1),
});
export type BilingualTerm = z.infer<typeof BilingualTermSchema>;

export const GlossaryTermSchema = BilingualTermSchema.extend({
  id: z.string().min(1),
  trilha: TrailIdSchema,
  microLicao: z.string().optional(),
});
export type GlossaryTerm = z.infer<typeof GlossaryTermSchema>;

export const GlossaryDataSchema = z.object({
  terms: z.array(GlossaryTermSchema).min(1),
});
export type GlossaryData = z.infer<typeof GlossaryDataSchema>;

const NaoConfundaSideSchema = z.object({
  rotulo: z.string().min(1),
  simbolo: z.string().min(1),
  definicao: z.string().min(1),
  exemplo: z.string().min(1),
});

export const ContentBlockSchema = z
  .discriminatedUnion('tipo', [
    z.object({
      tipo: z.literal('texto'),
      paragrafos: z.array(z.string().min(1)).min(1),
    }),
    z.object({
      tipo: z.literal('katex'),
      formula: z.string().min(1),
      legenda: z.string().optional(),
    }),
    z.object({
      tipo: z.literal('nao-confunda'),
      titulo: z.string().min(1),
      esquerda: NaoConfundaSideSchema,
      direita: NaoConfundaSideSchema,
    }),
    z.object({
      tipo: z.literal('tabela-rapida'),
      titulo: z.string().min(1),
      colunas: z.array(z.string().min(1)).min(1),
      linhas: z.array(z.array(z.string())).min(1),
    }),
    z.object({
      tipo: z.literal('degraus'),
      titulo: z.string().min(1),
      passos: z
        .array(
          z.object({
            esquerda: z.string().min(1),
            direitaTag: z.string().min(1),
          }),
        )
        .min(1),
      conclusao: z.string().min(1),
    }),
    z.object({
      tipo: z.literal('codigo-comparativo'),
      titulo: z.string().min(1),
      origemLinguagem: z.enum(['python', 'lua']),
      codigoOrigem: z.string().min(1),
      codigoC: z.string().min(1),
      observacao: z.string().min(1),
    }),
  ])
  .superRefine((val, ctx) => {
    if (val.tipo === 'tabela-rapida') {
      for (let i = 0; i < val.linhas.length; i++) {
        if (val.linhas[i].length !== val.colunas.length) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Linha ${i + 1} da tabela "${val.titulo}" tem ${val.linhas[i].length} colunas, mas esperado ${val.colunas.length}.`,
          });
        }
      }
    }
  });
export type ContentBlock = z.infer<typeof ContentBlockSchema>;

export const SimulatorMotorSchema = z.enum([
  'bit-lamps',
  'logic-circuit',
  'truth-table',
  'c-dry-run',
  'css-playground',
  'git-simulator',
  'venn-diagram',
  'modulo-clock',
  'web-flow-mini',
  'frase-lab',
]);
export type SimulatorMotor = z.infer<typeof SimulatorMotorSchema>;

/**
 * Explicação em 3 níveis (concreto → técnico → avançado).
 * crianca: linguagem de 5 anos; prova: como o professor cobra, com os termos técnicos;
 * pro: o detalhe que poucos sabem (otimização, armadilha sutil, bastidor).
 */
export const NiveisExplicacaoSchema = z.object({
  crianca: z.string().min(40).max(460),
  prova: z.string().min(40).max(560),
  pro: z.string().min(40).max(560),
});
export type NiveisExplicacao = z.infer<typeof NiveisExplicacaoSchema>;

export const MicroLessonSchema = z
  .object({
    id: z.string().min(1),
    trilha: TrailIdSchema,
    sprint: LessonSprintSchema,
    titulo: z.string().min(1),
    tempoEstimadoMin: z.number().int().min(10).max(45),
    objetivoPratico: z.string().min(15).max(180),
    ganchoCuriosidade: z.string().min(15).max(220),
    termosChave: z.array(BilingualTermSchema).min(1),
    niveis: NiveisExplicacaoSchema.optional(),
    /** Roteiro curto para explicar o tema numa apresentação/arguição com os termos técnicos usados no Brasil. */
    falaApresentacao: z.string().min(60).max(640).optional(),
    analogia: z.object({
      titulo: z.string().min(1),
      texto: z.string().min(1),
      blocosExplicativos: z.array(ContentBlockSchema).min(1),
    }),
    simulador: z.object({
      motor: SimulatorMotorSchema,
      configId: z.string().min(1),
      missoesObrigatorias: z.number().int().min(1),
    }),
    predictDesafioId: z.string().min(1),
    praticaGuiada: z.object({
      workedExample: z.object({
        titulo: z.string().min(1),
        linguagem: z.enum(['c', 'html', 'css', 'js', 'logica', 'git', 'pt']),
        codigoOuExpressao: z.string().min(1),
        anotacoesLinha: z.array(
          z.object({
            linha: z.number().int().positive(),
            explicacao: z.string().min(1),
          }),
        ),
      }),
      desafioFadedOuParsonsId: z.string().min(1).optional(),
    }),
    pontePratica: z.object({
      beecrowdEssenciais: z.array(z.number().int().positive()),
      beecrowdReforco: z.array(z.number().int().positive()),
      desafiosProprios: z.array(z.string().min(1)),
    }),
    fechamento: z.object({
      promptAutoexplicacao: z.string().min(1),
      pontosChaveMonitoria: z.array(z.string().min(1)).min(2).max(5),
      checklistDominio: z
        .array(
          z.object({
            id: z.string().min(1),
            titulo: z.string().min(1),
            criterio: z.string().min(1),
          }),
        )
        .min(2),
      cardsBaseFSRS: z
        .array(
          z.object({
            id: z.string().min(1),
            frente: z.string().min(1),
            verso: z.string().min(1),
            explicacaoExtra: z.string().optional(),
            tagTipo: z.enum(['conceito', 'armadilha', 'vocabulario']),
          }),
        )
        .min(2),
    }),
  })
  .superRefine((lesson, ctx) => {
    const repeated = new Set<string>([lesson.predictDesafioId]);
    if (lesson.praticaGuiada.desafioFadedOuParsonsId) {
      repeated.add(lesson.praticaGuiada.desafioFadedOuParsonsId);
    }
    for (const dId of lesson.pontePratica.desafiosProprios) {
      if (repeated.has(dId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `pontePratica.desafiosProprios da lição ${lesson.id} não pode repetir desafio do Passo 3/4 (${dId}).`,
        });
      }
    }
  });
export type MicroLesson = z.infer<typeof MicroLessonSchema>;

export const LessonCatalogItemSchema = LessonCatalogMetaSchema.extend({
  disponivel: z.boolean(),
});
export type LessonCatalogItem = z.infer<typeof LessonCatalogItemSchema>;
