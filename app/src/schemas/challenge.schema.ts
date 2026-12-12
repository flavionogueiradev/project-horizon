import { z } from 'zod';
import { TrailIdSchema } from './lesson.schema.ts';

export const PredictCodePayloadSchema = z
  .object({
    linguagem: z.enum(['c', 'logica', 'html', 'css', 'js', 'pt']),
    codigo: z.string().min(1),
    modoResposta: z.enum(['alternativas', 'texto']),
    alternativas: z.array(z.string().min(1)).min(2).optional(),
    respostaEsperada: z.string().min(1),
    linhaDestaque: z.number().int().positive().optional(),
    explicacaoAcerto: z.string().min(1),
  })
  .superRefine((val, ctx) => {
    if (val.modoResposta === 'alternativas') {
      if (!val.alternativas || val.alternativas.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'PredictCode em modo "alternativas" exige ao menos 2 alternativas.',
        });
      } else if (!val.alternativas.includes(val.respostaEsperada)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `respostaEsperada "${val.respostaEsperada}" deve constar em alternativas.`,
        });
      }
    }
  });
export type PredictCodePayload = z.infer<typeof PredictCodePayloadSchema>;

export const BugHuntPayloadSchema = z
  .object({
    linguagem: z.enum(['c', 'html', 'css', 'js', 'pt']),
    codigo: z.string().min(1),
    linhaBug: z.number().int().positive(),
    opcoesCorrecao: z.array(z.string().min(1)).min(2),
    correcaoCorretaIndex: z.number().int().min(0),
    avisoGccTraduzido: z.string().min(1),
    dicaPrimeiroErro: z.string().min(1).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.correcaoCorretaIndex >= val.opcoesCorrecao.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `correcaoCorretaIndex (${val.correcaoCorretaIndex}) fora dos limites de opcoesCorrecao.`,
      });
    }
  });
export type BugHuntPayload = z.infer<typeof BugHuntPayloadSchema>;

export const ParsonsBlockSchema = z.object({
  id: z.string().min(1),
  codigo: z.string().min(1),
  indentacao: z.number().int().min(0).max(4).default(0),
  distrator: z.boolean().optional(),
});
export type ParsonsBlock = z.infer<typeof ParsonsBlockSchema>;

export const ParsonsPayloadSchema = z
  .object({
    linguagem: z.enum(['c', 'logica', 'html', 'css', 'js', 'pt']),
    blocos: z.array(ParsonsBlockSchema).min(2),
    ordemCorretaIds: z.array(z.string().min(1)).min(2),
    dicaOrdem: z.string().min(1),
  })
  .superRefine((val, ctx) => {
    const byId = new Map(val.blocos.map((b) => [b.id, b]));
    for (const id of val.ordemCorretaIds) {
      const blk = byId.get(id);
      if (!blk) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `ordemCorretaIds referencia bloco inexistente "${id}".`,
        });
      } else if (blk.distrator) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `ordemCorretaIds não pode incluir bloco distrator "${id}".`,
        });
      }
    }
  });
export type ParsonsPayload = z.infer<typeof ParsonsPayloadSchema>;

export const ClassifyItemSchema = z.object({
  id: z.string().min(1),
  texto: z.string().min(1),
  categoriaCorreta: z.string().min(1),
  explicacao: z.string().min(1),
});
export type ClassifyItem = z.infer<typeof ClassifyItemSchema>;

export const ClassifyMatchPayloadSchema = z
  .object({
    categorias: z.array(z.string().min(1)).min(2),
    itens: z.array(ClassifyItemSchema).min(2),
  })
  .superRefine((val, ctx) => {
    const cats = new Set(val.categorias);
    for (const item of val.itens) {
      if (!cats.has(item.categoriaCorreta)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Item "${item.id}" usa categoriaCorreta "${item.categoriaCorreta}" ausente em categorias.`,
        });
      }
    }
  });
export type ClassifyMatchPayload = z.infer<typeof ClassifyMatchPayloadSchema>;

export const SelfExplainPayloadSchema = z.object({
  pergunta: z.string().min(1),
  pontosChave: z.array(z.string().min(1)).min(2),
  exemploResposta: z.string().min(1),
});
export type SelfExplainPayload = z.infer<typeof SelfExplainPayloadSchema>;

export const FadedBlankSchema = z.object({
  id: z.string().min(1),
  respostasAceitas: z.array(z.string().min(1)).min(1),
  placeholder: z.string().default('___'),
  dicaCurta: z.string().min(1),
});
export type FadedBlank = z.infer<typeof FadedBlankSchema>;

export const FadedCodePayloadSchema = z
  .object({
    linguagem: z.enum(['c', 'logica', 'html', 'css', 'js', 'git', 'pt']),
    codigoComLacunas: z.string().min(1),
    lacunas: z.array(FadedBlankSchema).min(1).max(3),
    explicacaoCompleta: z.string().min(1),
  })
  .superRefine((val, ctx) => {
    for (const b of val.lacunas) {
      if (!val.codigoComLacunas.includes(`{{${b.id}}}`)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Marcador {{${b.id}}} ausente em codigoComLacunas.`,
        });
      }
    }
  });
export type FadedCodePayload = z.infer<typeof FadedCodePayloadSchema>;

const ChallengeBaseFields = {
  id: z.string().min(1),
  microLicao: z.string().min(1),
  trilha: TrailIdSchema,
  tempoEstimadoMin: z.number().int().positive(),
  titulo: z.string().min(1),
  enunciado: z.string().min(1),
  pedirNivelCerteza: z.boolean(),
  feedbackErroComum: z.string().min(1),
  cardRevisaoGerado: z.object({
    frente: z.string().min(1),
    verso: z.string().min(1),
    tituloArmadilha: z.string().min(1).optional(),
  }),
};

export const OwnChallengeSchema = z.discriminatedUnion('tipo', [
  z.object({
    ...ChallengeBaseFields,
    tipo: z.literal('predict-code'),
    payload: PredictCodePayloadSchema,
  }),
  z.object({
    ...ChallengeBaseFields,
    tipo: z.literal('bug-hunt'),
    payload: BugHuntPayloadSchema,
  }),
  z.object({
    ...ChallengeBaseFields,
    tipo: z.literal('parsons'),
    payload: ParsonsPayloadSchema,
  }),
  z.object({
    ...ChallengeBaseFields,
    tipo: z.literal('classify-match'),
    payload: ClassifyMatchPayloadSchema,
  }),
  z.object({
    ...ChallengeBaseFields,
    tipo: z.literal('self-explain'),
    payload: SelfExplainPayloadSchema,
  }),
  z.object({
    ...ChallengeBaseFields,
    tipo: z.literal('faded-code'),
    payload: FadedCodePayloadSchema,
  }),
]);
export type OwnChallenge = z.infer<typeof OwnChallengeSchema>;

export const ChallengeCollectionSchema = z.object({
  challenges: z.array(OwnChallengeSchema),
});
export type ChallengeCollection = z.infer<typeof ChallengeCollectionSchema>;

/* === Configs de Simuladores (7 motores + 3 widgets) === */
export const TruthTableMissionSchema = z
  .object({
    id: z.string().min(1),
    titulo: z.string().min(1),
    enunciado: z.string().min(1),
    modo: z.enum(['builder', 'compare']),
    expressaoA: z.string().min(1),
    expressaoB: z.string().min(1).optional(),
    esperaEquivalencia: z.boolean().optional(),
    classificacaoEsperada: z.enum(['tautologia', 'contradicao', 'contingencia']).optional(),
    explicacaoConclusao: z.string().min(1).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.modo === 'compare') {
      if (!val.expressaoB || val.expressaoB.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Missão compare "${val.id}" exige expressaoB preenchida.`,
        });
      }
      if (typeof val.esperaEquivalencia !== 'boolean') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Missão compare "${val.id}" exige esperaEquivalencia booleano.`,
        });
      }
    }
  });
export type TruthTableMission = z.infer<typeof TruthTableMissionSchema>;

export const TruthTableConfigSchema = z.object({
  id: z.string().min(1),
  motor: z.literal('truth-table'),
  missoes: z.array(TruthTableMissionSchema).min(1),
});
export type TruthTableConfig = z.infer<typeof TruthTableConfigSchema>;

export const DryRunVariableSchema = z.object({
  tipo: z.enum(['int', 'long long', 'double', 'char', 'int[]', 'char[]', 'int[][]']),
  valor: z.string(),
  alterada: z.boolean().optional(),
});
export type DryRunVariable = z.infer<typeof DryRunVariableSchema>;

export const DryRunStepSchema = z.object({
  linha: z.number().int().positive(),
  explicacao: z.string().min(1),
  explicacaoPreCheckpoint: z.string().min(1).optional(),
  variaveis: z.record(z.string(), DryRunVariableSchema),
  stdoutAdicional: z.string().optional(),
  checkpoint: z
    .object({
      variavelAlvo: z.string().min(1),
      pergunta: z.string().min(1),
      valorEsperado: z.string().min(1),
      dicaErro: z.string().min(1),
    })
    .optional(),
});
export type DryRunStep = z.infer<typeof DryRunStepSchema>;

export const CDryRunMissionSchema = z.object({
  id: z.string().min(1),
  titulo: z.string().min(1),
  enunciado: z.string().min(1),
  codigo: z.string().min(1),
  stdinExemplo: z.string().optional(),
  passos: z.array(DryRunStepSchema).min(1),
});
export type CDryRunMission = z.infer<typeof CDryRunMissionSchema>;

export const CDryRunConfigSchema = z.object({
  id: z.string().min(1),
  motor: z.literal('c-dry-run'),
  missoes: z.array(CDryRunMissionSchema).min(1),
});
export type CDryRunConfig = z.infer<typeof CDryRunConfigSchema>;

// 1. bit-lamps
export const BitLampsMissionSchema = z.object({
  id: z.string().min(1),
  titulo: z.string().min(1),
  enunciado: z.string().min(1),
  alvoDecimal: z.number().int().min(0).max(255),
  exibirAlvoEm: z.enum(['decimal', 'hex', 'bin']),
  dicaPotencias: z.string().min(1),
});
export type BitLampsMission = z.infer<typeof BitLampsMissionSchema>;

export const BitLampsConfigSchema = z.object({
  id: z.string().min(1),
  motor: z.literal('bit-lamps'),
  bitsIniciais: z
    .tuple([
      z.union([z.literal(0), z.literal(1)]),
      z.union([z.literal(0), z.literal(1)]),
      z.union([z.literal(0), z.literal(1)]),
      z.union([z.literal(0), z.literal(1)]),
      z.union([z.literal(0), z.literal(1)]),
      z.union([z.literal(0), z.literal(1)]),
      z.union([z.literal(0), z.literal(1)]),
      z.union([z.literal(0), z.literal(1)]),
    ])
    .optional(),
  missoes: z.array(BitLampsMissionSchema).min(1),
});
export type BitLampsConfig = z.infer<typeof BitLampsConfigSchema>;

// 2. logic-circuit
export const LogicGateTypeSchema = z.enum(['AND', 'OR', 'NOT', 'XOR', 'IMP', 'BICOND']);
export type LogicGateType = z.infer<typeof LogicGateTypeSchema>;

export const LogicCircuitMissionSchema = z.object({
  id: z.string().min(1),
  titulo: z.string().min(1),
  enunciado: z.string().min(1),
  portaFixa: LogicGateTypeSchema.optional(),
  entradaAFixa: z.boolean().optional(),
  entradaBFixa: z.boolean().optional(),
  entradaAInicial: z.boolean().optional(),
  entradaBInicial: z.boolean().optional(),
  portaAlvo: LogicGateTypeSchema.optional(),
  entradaAAlvo: z.boolean().optional(),
  entradaBAlvo: z.boolean().optional(),
  saidaAlvo: z.boolean(),
  explicacaoSucesso: z.string().min(1),
});
export type LogicCircuitMission = z.infer<typeof LogicCircuitMissionSchema>;

export const LogicCircuitConfigSchema = z.object({
  id: z.string().min(1),
  motor: z.literal('logic-circuit'),
  portasPermitidas: z.array(LogicGateTypeSchema).min(1),
  missoes: z.array(LogicCircuitMissionSchema).min(1),
});
export type LogicCircuitConfig = z.infer<typeof LogicCircuitConfigSchema>;

// 3. css-playground
export const CssBoxModelMissionSchema = z.object({
  id: z.string().min(1),
  modo: z.literal('box-model'),
  titulo: z.string().min(1),
  enunciado: z.string().min(1),
  containerWidthPx: z.number().int().min(200).max(600),
  cardsCount: z.union([z.literal(1), z.literal(2)]),
  initial: z.object({
    width: z.number().int().min(80).max(400),
    padding: z.number().int().min(0).max(48),
    border: z.number().int().min(0).max(16),
    margin: z.number().int().min(0).max(32),
    boxSizing: z.enum(['content-box', 'border-box']),
  }),
  criterioSucesso: z.object({
    semEstouroContainer: z.boolean(),
    larguraRenderizadaExataPx: z.number().int().positive().optional(),
    boxSizingExigido: z.enum(['content-box', 'border-box']).optional(),
    paddingMinPx: z.number().int().min(0).optional(),
  }),
});
export type CssBoxModelMission = z.infer<typeof CssBoxModelMissionSchema>;

export const CssFlexboxMissionSchema = z.object({
  id: z.string().min(1),
  modo: z.literal('flexbox'),
  titulo: z.string().min(1),
  enunciado: z.string().min(1),
  itemsLabels: z.array(z.string().min(1)).min(2).max(4),
  initial: z.object({
    flexDirection: z.enum(['row', 'column']),
    justifyContent: z.enum(['flex-start', 'center', 'space-between', 'space-around']),
    alignItems: z.enum(['stretch', 'flex-start', 'center', 'flex-end']),
    flexWrap: z.enum(['nowrap', 'wrap']),
    gapPx: z.number().int().min(0).max(32),
  }),
  alvo: z.object({
    flexDirection: z.enum(['row', 'column']),
    justifyContent: z.enum(['flex-start', 'center', 'space-between', 'space-around']),
    alignItems: z.enum(['stretch', 'flex-start', 'center', 'flex-end']),
    flexWrap: z.enum(['nowrap', 'wrap']).optional(),
    gapMinPx: z.number().int().min(0).optional(),
  }),
});
export type CssFlexboxMission = z.infer<typeof CssFlexboxMissionSchema>;

export const CssPlaygroundConfigSchema = z.object({
  id: z.string().min(1),
  motor: z.literal('css-playground'),
  missoes: z
    .array(z.discriminatedUnion('modo', [CssBoxModelMissionSchema, CssFlexboxMissionSchema]))
    .min(1),
});
export type CssPlaygroundConfig = z.infer<typeof CssPlaygroundConfigSchema>;

// 4. git-simulator
export const GitInitialFileSchema = z.object({
  nome: z.string().min(1),
  estadoInicial: z.enum(['untracked', 'modified', 'committed']),
});
export const GitMissionSchema = z.object({
  id: z.string().min(1),
  titulo: z.string().min(1),
  enunciado: z.string().min(1),
  arquivosIniciais: z.array(GitInitialFileSchema).min(1),
  gitignoreRegras: z.array(z.string()),
  branchesIniciais: z.array(z.string().min(1)).default(['main']),
  branchInicial: z.string().default('main'),
  objetivo: z.object({
    arquivosComitados: z.array(z.string().min(1)),
    arquivosIgnoradosIntactos: z.array(z.string()).default([]),
    exigirPushOrigin: z.boolean().default(false),
    branchAlvo: z.string().optional(),
    branchMescladaEmMain: z.string().optional(),
  }),
});
export type GitMission = z.infer<typeof GitMissionSchema>;

export const GitSimulatorConfigSchema = z.object({
  id: z.string().min(1),
  motor: z.literal('git-simulator'),
  missoes: z.array(GitMissionSchema).min(1),
});
export type GitSimulatorConfig = z.infer<typeof GitSimulatorConfigSchema>;

// 5. Widgets SVG / Interativos
export const VennRegionSchema = z.enum(['so_A', 'intersecao', 'so_B', 'fora']);
export type VennRegion = z.infer<typeof VennRegionSchema>;

export const VennDiagramConfigSchema = z.object({
  id: z.string().min(1),
  motor: z.literal('venn-diagram'),
  rotuloA: z.string().min(1),
  rotuloB: z.string().min(1),
  missoes: z
    .array(
      z.object({
        id: z.string().min(1),
        titulo: z.string().min(1),
        enunciado: z.string().min(1),
        modo: z.enum(['alocar-elementos', 'destacar-operacao']),
        elementos: z
          .array(z.object({ texto: z.string().min(1), regiaoCorreta: VennRegionSchema }))
          .optional(),
        operacaoAlvo: z.array(VennRegionSchema).optional(),
      }),
    )
    .min(1),
});
export type VennDiagramConfig = z.infer<typeof VennDiagramConfigSchema>;

export const ModuloClockConfigSchema = z.object({
  id: z.string().min(1),
  motor: z.literal('modulo-clock'),
  baseRelogio: z.number().int().min(2).max(24).default(12),
  missoes: z
    .array(
      z.object({
        id: z.string().min(1),
        titulo: z.string().min(1),
        enunciado: z.string().min(1),
        valorInicial: z.number().int().min(0),
        deslocamento: z.number().int(),
        base: z.number().int().min(2).max(60),
        quocienteEsperado: z.number().int(),
        restoEsperado: z.number().int(),
      }),
    )
    .min(1),
});
export type ModuloClockConfig = z.infer<typeof ModuloClockConfigSchema>;

export const WebFlowMiniConfigSchema = z.object({
  id: z.string().min(1),
  motor: z.literal('web-flow-mini'),
  variante: z.enum(['http-cycle', 'dom-events', 'js-logica', 'semantic-form', 'vocab-monitoria']),
  missoes: z
    .array(
      z.object({
        id: z.string().min(1),
        titulo: z.string().min(1),
        enunciado: z.string().min(1),
        acaoEsperada: z.string().min(1),
        explicacao: z.string().min(1),
      }),
    )
    .min(1),
});
export type WebFlowMiniConfig = z.infer<typeof WebFlowMiniConfigSchema>;

export const FraseLabMissionSchema = z
  .object({
    id: z.string().min(1),
    titulo: z.string().min(1),
    enunciado: z.string().min(1),
    /** escolher-forma: a frase tem uma lacuna "___"; achar-erro: a frase tem 1 palavra errada. */
    modo: z.enum(['escolher-forma', 'achar-erro']),
    frase: z.string().min(1),
    trechoErrado: z.string().min(1).optional(),
    opcoes: z.array(z.string().min(1)).min(2),
    correta: z.string().min(1),
    explicacao: z.string().min(1),
  })
  .superRefine((val, ctx) => {
    if (!val.opcoes.includes(val.correta)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Missão "${val.id}": correta "${val.correta}" deve constar em opcoes.`,
      });
    }
    if (val.modo === 'achar-erro' && !val.trechoErrado) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Missão "${val.id}" (achar-erro) exige trechoErrado.`,
      });
    }
  });
export type FraseLabMission = z.infer<typeof FraseLabMissionSchema>;

export const FraseLabConfigSchema = z.object({
  id: z.string().min(1),
  motor: z.literal('frase-lab'),
  missoes: z.array(FraseLabMissionSchema).min(1),
});
export type FraseLabConfig = z.infer<typeof FraseLabConfigSchema>;

export const SimulatorConfigSchema = z.discriminatedUnion('motor', [
  TruthTableConfigSchema,
  CDryRunConfigSchema,
  BitLampsConfigSchema,
  LogicCircuitConfigSchema,
  CssPlaygroundConfigSchema,
  GitSimulatorConfigSchema,
  VennDiagramConfigSchema,
  ModuloClockConfigSchema,
  WebFlowMiniConfigSchema,
  FraseLabConfigSchema,
]);
export type SimulatorConfig = z.infer<typeof SimulatorConfigSchema>;

export const SimulatorConfigsFileSchema = z.object({
  configs: z.array(SimulatorConfigSchema).min(1),
});
export type SimulatorConfigsFile = z.infer<typeof SimulatorConfigsFileSchema>;
