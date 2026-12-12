import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import katex from 'katex';
import { BEECROWD_INDEX, CHALLENGE_INDEX } from '../src/content/catalog-index.ts';
import {
  evaluateBoxModelMission,
  evaluateFlexboxMission,
} from '../src/engines/css-playground/engine.ts';
import { evaluateLogicCircuitMission } from '../src/engines/logic-circuit/engine.ts';
import { buildTruthTable, compareExpressions } from '../src/engines/truth-table/evaluator.ts';
import { parseLogicExpression } from '../src/engines/truth-table/parser.ts';
import {
  contarLacunas,
  missaoJaResolvida,
  tokenizarFrase,
  normalizarPalavra,
} from '../src/engines/frase-lab/engine.ts';
import { computeClockStep } from '../src/engines/widgets/engine.ts';
import {
  BeecrowdCatalogSchema,
  type BeecrowdBlock,
  type BeecrowdProblem,
} from '../src/schemas/beecrowd.schema.ts';
import {
  ChallengeCollectionSchema,
  SimulatorConfigsFileSchema,
  type OwnChallenge,
  type SimulatorConfig,
} from '../src/schemas/challenge.schema.ts';
import {
  GlossaryDataSchema,
  MicroLessonSchema,
  TrailsDataSchema,
  type TrailId,
} from '../src/schemas/lesson.schema.ts';
import { SprintBossCollectionSchema } from '../src/schemas/sprint-boss.schema.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTENT_DIR = path.resolve(__dirname, '../src/content');
const STRICT_FULL = process.argv.includes('--strict-full');
const MAX_PARAGRAPH_CHARS = 320;

const BEECROWD_BLOCKS: readonly BeecrowdBlock[] = ['A', 'B', 'C', 'D', 'E', 'F'];
const SIMULATOR_TRAIL_FILES: readonly { file: string; trilha: TrailId; suffix: string }[] = [
  { file: 'trilha-0.json', trilha: 'base-matematica', suffix: '-M0.' },
  { file: 'trilha-1.json', trilha: 'logica-aplicada', suffix: '-L1.' },
  { file: 'trilha-2.json', trilha: 'algoritmos-1', suffix: '-A2.' },
  { file: 'trilha-3.json', trilha: 'web-1', suffix: '-W3.' },
  { file: 'trilha-4.json', trilha: 'projetos-comunicacao', suffix: '-P4.' },
  { file: 'trilha-5.json', trilha: 'portugues', suffix: '-LC5.' },
  { file: 'trilha-6.json', trilha: 'arsenal', suffix: '-AR6.' },
];

// RT-08: padrões sintáticos inequívocos de C (sem falso positivo em ";" de português)
const C_CODE_FORBIDDEN_PATTERNS = [
  /#include\s*</i,
  /\bint\s+main\s*\(/i,
  /\b(?:printf|scanf)\s*\(\s*"/i,
  /\bfor\s*\([^)]*;[^)]*;/,
  /\breturn\s+0\s*;/,
  /\b(?:int|double|float|char)\s+[a-zA-Z_]\w*\s*[=;]/,
];

function readJson(filePath: string): unknown {
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
}

function collectJsonFilesRecursive(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsonFilesRecursive(full));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      results.push(full);
    }
  }
  return results;
}

function countLines(code: string): number {
  return code.split(/\r?\n/).length;
}

/** A dica de erro já traz o valor esperado como número solto? ("2.500.000" conta como 2500000; "-2" não conta como 2) */
function dicaEntregaResposta(dica: string, valorEsperado: string): boolean {
  const texto = dica
    .toLowerCase()
    .replace(/−/g, '-')
    .replace(/(\d)\.(?=(?:\d{3})+(?!\d))/g, '$1');
  const alvo = valorEsperado.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\w.,-])${alvo}(?!\\w|[.,]\\d)`).test(texto);
}

function validateChallengeIntegrity(
  ch: OwnChallenge,
  contextLabel: string,
  allLessonIdsInTrails: Set<string>,
  trailByLessonId: Map<string, string>,
  errors: string[],
): void {
  if (!allLessonIdsInTrails.has(ch.microLicao)) {
    errors.push(`${contextLabel}: microLicao inexistente "${ch.microLicao}".`);
  } else {
    const expectedTrail = trailByLessonId.get(ch.microLicao);
    if (expectedTrail && ch.trilha !== expectedTrail) {
      errors.push(
        `${contextLabel}: trilha "${ch.trilha}" diverge da trilha "${expectedTrail}" da lição "${ch.microLicao}".`,
      );
    }
  }

  switch (ch.tipo) {
    case 'bug-hunt': {
      const total = countLines(ch.payload.codigo);
      if (ch.payload.linhaBug < 1 || ch.payload.linhaBug > total) {
        errors.push(`${contextLabel}: linhaBug (${ch.payload.linhaBug}) fora de 1..${total}.`);
      }
      if (
        ch.payload.correcaoCorretaIndex < 0 ||
        ch.payload.correcaoCorretaIndex >= ch.payload.opcoesCorrecao.length
      ) {
        errors.push(
          `${contextLabel}: correcaoCorretaIndex (${ch.payload.correcaoCorretaIndex}) fora de opcoesCorrecao.`,
        );
      }
      const normOpts = ch.payload.opcoesCorrecao.map((o) => o.trim());
      if (new Set(normOpts).size !== normOpts.length) {
        errors.push(`${contextLabel}: opcoesCorrecao contém alternativas duplicadas.`);
      }
      break;
    }

    case 'predict-code': {
      if (ch.payload.linhaDestaque !== undefined) {
        const total = countLines(ch.payload.codigo);
        if (ch.payload.linhaDestaque < 1 || ch.payload.linhaDestaque > total) {
          errors.push(
            `${contextLabel}: linhaDestaque (${ch.payload.linhaDestaque}) fora de 1..${total}.`,
          );
        }
      }
      if (ch.payload.modoResposta === 'alternativas') {
        const alts = ch.payload.alternativas ?? [];
        if (!alts.includes(ch.payload.respostaEsperada)) {
          errors.push(
            `${contextLabel}: respostaEsperada "${ch.payload.respostaEsperada}" ausente em alternativas.`,
          );
        }
        const normAlts = alts.map((a) => a.trim());
        if (new Set(normAlts).size !== normAlts.length) {
          errors.push(`${contextLabel}: alternativas contém opções duplicadas.`);
        }
      }
      break;
    }

    case 'faded-code': {
      const code = ch.payload.codigoComLacunas;
      if (code.includes('{{{') || code.includes('}}}')) {
        errors.push(`${contextLabel}: codigoComLacunas contém chaves triplas proibidas "{{{" ou "}}}".`);
      }
      const placeholders = Array.from(code.matchAll(/\{\{([^{}]+)\}\}/g), (m) => m[1]);
      const placeholderSet = new Set(placeholders);
      const declaredIds = ch.payload.lacunas.map((l) => l.id);
      const declaredSet = new Set(declaredIds);

      if (declaredSet.size !== declaredIds.length) {
        errors.push(`${contextLabel}: lacunas possui IDs duplicados.`);
      }
      for (const id of placeholderSet) {
        if (!declaredSet.has(id)) {
          errors.push(`${contextLabel}: marcador "{{${id}}}" no código não possui entrada em lacunas.`);
        }
      }
      for (const l of ch.payload.lacunas) {
        if (!placeholderSet.has(l.id)) {
          errors.push(`${contextLabel}: lacuna "${l.id}" não aparece como "{{${l.id}}}" em codigoComLacunas.`);
        }
        if (l.respostasAceitas.some((ans) => ans.trim().length === 0)) {
          errors.push(`${contextLabel}: lacuna "${l.id}" contém resposta aceita vazia/espaços.`);
        }
      }
      break;
    }

    case 'parsons': {
      const blockIds = ch.payload.blocos.map((b) => b.id);
      if (new Set(blockIds).size !== blockIds.length) {
        errors.push(`${contextLabel}: blocos contém IDs duplicados.`);
      }
      const blockCodes = ch.payload.blocos.map((b) => b.codigo.trim());
      if (new Set(blockCodes).size !== blockCodes.length) {
        errors.push(`${contextLabel}: blocos contém códigos duplicados.`);
      }
      const orderIds = ch.payload.ordemCorretaIds;
      if (new Set(orderIds).size !== orderIds.length) {
        errors.push(`${contextLabel}: ordemCorretaIds contém IDs duplicados.`);
      }
      const blockById = new Map(ch.payload.blocos.map((b) => [b.id, b]));
      for (const id of orderIds) {
        const blk = blockById.get(id);
        if (!blk) {
          errors.push(`${contextLabel}: ordemCorretaIds referencia bloco inexistente "${id}".`);
        } else if (blk.distrator) {
          errors.push(`${contextLabel}: ordemCorretaIds inclui distrator "${id}".`);
        }
      }
      const nonDistractorIds = ch.payload.blocos.filter((b) => !b.distrator).map((b) => b.id);
      const orderSet = new Set(orderIds);
      if (
        nonDistractorIds.length !== orderIds.length ||
        nonDistractorIds.some((id) => !orderSet.has(id))
      ) {
        errors.push(
          `${contextLabel}: ordemCorretaIds deve conter exatamente todos os blocos não-distratores.`,
        );
      }
      break;
    }

    case 'classify-match': {
      const cats = ch.payload.categorias;
      if (new Set(cats).size !== cats.length) {
        errors.push(`${contextLabel}: categorias contém valores duplicados.`);
      }
      const catSet = new Set(cats);
      const itemIds = new Set<string>();
      for (const item of ch.payload.itens) {
        if (itemIds.has(item.id)) {
          errors.push(`${contextLabel}: item com id duplicado "${item.id}".`);
        }
        itemIds.add(item.id);
        if (!catSet.has(item.categoriaCorreta)) {
          errors.push(
            `${contextLabel}: item "${item.id}" referencia categoriaCorreta inexistente "${item.categoriaCorreta}".`,
          );
        }
      }
      break;
    }

    case 'self-explain':
      break;
  }
}

function main(): void {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Validar trails.json
  const trailsRaw = readJson(path.join(CONTENT_DIR, 'trails.json'));
  const trailsParsed = TrailsDataSchema.safeParse(trailsRaw);
  if (!trailsParsed.success) {
    errors.push(`trails.json inválido: ${trailsParsed.error.message}`);
    reportAndExit(errors, warnings);
    return;
  }

  const allLessonIdsInTrails = new Set<string>();
  const trailByLessonId = new Map<string, string>();
  const extraTrailIds = new Set(
    trailsParsed.data.trails.filter((t) => t.extra === true).map((t) => t.id as string),
  );
  const extraLessonIds = new Set<string>();
  for (const trail of trailsParsed.data.trails) {
    if (trail.extra === true) {
      for (const id of trail.licoesIds) extraLessonIds.add(id);
    }
    if (trail.licoesIds.length !== trail.totalLicoes) {
      errors.push(
        `Trilha "${trail.id}": totalLicoes (${trail.totalLicoes}) != licoesIds.length (${trail.licoesIds.length})`,
      );
    }
    for (const id of trail.licoesIds) {
      if (allLessonIdsInTrails.has(id)) {
        errors.push(`ID de lição duplicado nas trilhas: ${id}`);
      }
      allLessonIdsInTrails.add(id);
      trailByLessonId.set(id, trail.id);
    }
  }

  const totalLicoesPlano = trailsParsed.data.trails.reduce((acc, t) => acc + t.totalLicoes, 0);
  const totalTrilhas = trailsParsed.data.trails.length;
  if (allLessonIdsInTrails.size !== totalLicoesPlano) {
    errors.push(
      `Esperadas ${totalLicoesPlano} micro-lições no plano; encontradas ${allLessonIdsInTrails.size}.`,
    );
  }

  const allLessonIdsInSprints = new Set<string>();
  const sprintByLessonId = new Map<string, number>();
  for (const sp of trailsParsed.data.sprints) {
    for (const id of sp.licoesOrdenadas) {
      if (!allLessonIdsInTrails.has(id)) {
        errors.push(`Sprint ${sp.sprint} referencia lição inexistente: ${id}`);
      }
      if (extraLessonIds.has(id)) {
        errors.push(`Sprint ${sp.sprint} não pode conter lição de trilha extra: ${id}`);
      }
      if (allLessonIdsInSprints.has(id)) {
        errors.push(`Lição ${id} duplicada nos Sprints.`);
      }
      allLessonIdsInSprints.add(id);
      sprintByLessonId.set(id, sp.sprint);
    }
  }
  const totalLicoesGrade = totalLicoesPlano - extraLessonIds.size;
  if (allLessonIdsInSprints.size !== totalLicoesGrade) {
    errors.push(
      `Os 4 sprints devem cobrir todas as ${totalLicoesGrade} lições da grade; cobriram ${allLessonIdsInSprints.size}.`,
    );
  }

  const catalogMetaById = new Map(
    trailsParsed.data.catalogMeta.map((m) => [m.id, m]),
  );
  if (catalogMetaById.size !== totalLicoesPlano) {
    errors.push(
      `catalogMeta deve ter ${totalLicoesPlano} IDs únicos; encontrados ${catalogMetaById.size}.`,
    );
  }
  for (const meta of trailsParsed.data.catalogMeta) {
    if (trailByLessonId.get(meta.id) !== meta.trilha) {
      errors.push(`catalogMeta ${meta.id}: trilha "${meta.trilha}" diverge de trails.`);
    }
    if (extraTrailIds.has(meta.trilha)) {
      if (meta.sprint !== null) {
        errors.push(`catalogMeta ${meta.id}: lição de trilha extra deve ter sprint null.`);
      }
      if (!meta.depoisDe) {
        errors.push(`catalogMeta ${meta.id}: lição de trilha extra deve dizer depois de quais lições vem (depoisDe).`);
      }
      for (const antes of meta.depoisDe ?? []) {
        if (!sprintByLessonId.has(antes)) {
          errors.push(`catalogMeta ${meta.id}: depoisDe aponta para lição fora da grade "${antes}".`);
        }
      }
    } else if (sprintByLessonId.get(meta.id) !== meta.sprint) {
      errors.push(`catalogMeta ${meta.id}: sprint ${meta.sprint} diverge de sprints.`);
    }
  }

  // 2. Validar glossary.json
  const glossaryRaw = readJson(path.join(CONTENT_DIR, 'glossary.json'));
  const glossaryParsed = GlossaryDataSchema.safeParse(glossaryRaw);
  if (!glossaryParsed.success) {
    errors.push(`glossary.json inválido: ${glossaryParsed.error.message}`);
  } else if (STRICT_FULL) {
    const terms = glossaryParsed.data.terms;
    if (terms.length < 60) {
      errors.push(`Modo --strict-full exige >= 60 termos no glossário; encontrados ${terms.length}.`);
    }
    const coveredTrails = new Set(terms.map((t) => t.trilha));
    if (coveredTrails.size < totalTrilhas) {
      errors.push(
        `Modo --strict-full exige termos nas ${totalTrilhas} trilhas; cobertas ${coveredTrails.size}.`,
      );
    }
  }

  // 3. Validar beecrowd/bloco-A..F.json + ordenação por bloco + sincronia com BEECROWD_INDEX
  const legacyBeePath = path.join(CONTENT_DIR, 'beecrowd/problems.json');
  if (fs.existsSync(legacyBeePath)) {
    errors.push('Arquivo monolítico obsoleto beecrowd/problems.json ainda existe; use beecrowd/bloco-A..F.json.');
  }

  const beeById = new Map<number, BeecrowdProblem>();
  const orderedBeeProblems: BeecrowdProblem[] = [];

  for (const expectedBlock of BEECROWD_BLOCKS) {
    const filePath = path.join(CONTENT_DIR, 'beecrowd', `bloco-${expectedBlock}.json`);
    if (!fs.existsSync(filePath)) {
      errors.push(`Arquivo obrigatório ausente: beecrowd/bloco-${expectedBlock}.json`);
      continue;
    }

    const beeParsed = BeecrowdCatalogSchema.safeParse(readJson(filePath));
    if (!beeParsed.success) {
      errors.push(`beecrowd/bloco-${expectedBlock}.json inválido: ${beeParsed.error.message}`);
      continue;
    }

    let seenReforcoInBlock = false;
    let prevEssencialId = -1;
    let prevReforcoId = -1;

    for (const prob of beeParsed.data.problems) {
      if (beeById.has(prob.id)) {
        errors.push(`Beecrowd duplicado: ${prob.id}`);
      }
      beeById.set(prob.id, prob);
      orderedBeeProblems.push(prob);

      if (prob.bloco !== expectedBlock) {
        errors.push(
          `beecrowd/bloco-${expectedBlock}.json contém problema ${prob.id} com bloco "${prob.bloco}".`,
        );
      }

      if (prob.prioridade === 'essencial') {
        if (seenReforcoInBlock) {
          errors.push(
            `beecrowd/bloco-${expectedBlock}.json: essencial ${prob.id} aparece após problema de reforço.`,
          );
        }
        if (prob.id <= prevEssencialId) {
          errors.push(
            `beecrowd/bloco-${expectedBlock}.json: essenciais fora de ordem crescente (${prob.id} após ${prevEssencialId}).`,
          );
        }
        prevEssencialId = prob.id;
      } else {
        seenReforcoInBlock = true;
        if (prob.id <= prevReforcoId) {
          errors.push(
            `beecrowd/bloco-${expectedBlock}.json: reforço fora de ordem crescente (${prob.id} após ${prevReforcoId}).`,
          );
        }
        prevReforcoId = prob.id;
      }

      if (!allLessonIdsInTrails.has(prob.microLicaoRef)) {
        errors.push(`Beecrowd ${prob.id} referencia lição inexistente: ${prob.microLicaoRef}`);
      }

      for (const step of prob.dicas3Camadas.camada3RoteiroLogico) {
        if (C_CODE_FORBIDDEN_PATTERNS.some((re) => re.test(step))) {
          errors.push(
            `Beecrowd ${prob.id} Camada 3 contém padrão sintático de código C proibido: "${step}"`,
          );
        }
      }
    }
  }

  if (STRICT_FULL) {
    const essCount = orderedBeeProblems.filter((p) => p.prioridade === 'essencial').length;
    const refCount = orderedBeeProblems.filter((p) => p.prioridade === 'reforco').length;
    if (essCount !== 20 || refCount !== 24) {
      errors.push(
        `Modo --strict-full exige 20 essenciais + 24 reforço; encontrados ${essCount} + ${refCount}.`,
      );
    }
  }

  if (BEECROWD_INDEX.length !== orderedBeeProblems.length) {
    errors.push(
      `BEECROWD_INDEX em catalog-index.ts (${BEECROWD_INDEX.length}) diverge de beecrowd/bloco-*.json (${orderedBeeProblems.length}).`,
    );
  } else {
    for (let i = 0; i < orderedBeeProblems.length; i++) {
      const p = orderedBeeProblems[i];
      const idx = BEECROWD_INDEX[i];
      if (
        idx.id !== p.id ||
        idx.titulo !== p.titulo ||
        idx.prioridade !== p.prioridade ||
        idx.bloco !== p.bloco ||
        idx.microLicaoRef !== p.microLicaoRef ||
        idx.urlOficial !== p.urlOficial ||
        idx.conceitoPrincipal !== p.conceitoPrincipal
      ) {
        errors.push(`BEECROWD_INDEX[${i}] (id=${idx.id}) está dessincronizado com beecrowd/bloco-${p.bloco}.json (id=${p.id}).`);
      }
    }
  }

  // 4. Validar simulators/trilha-0..4.json + validação matemática + detecção de pré-resolvidas
  const legacySimPath = path.join(CONTENT_DIR, 'simulators/configs.json');
  if (fs.existsSync(legacySimPath)) {
    errors.push('Arquivo monolítico obsoleto simulators/configs.json ainda existe; use simulators/trilha-0..4.json.');
  }

  const simConfigById = new Map<string, SimulatorConfig>();

  for (const entry of SIMULATOR_TRAIL_FILES) {
    const filePath = path.join(CONTENT_DIR, 'simulators', entry.file);
    if (!fs.existsSync(filePath)) {
      errors.push(`Arquivo obrigatório ausente: simulators/${entry.file}`);
      continue;
    }

    const simParsed = SimulatorConfigsFileSchema.safeParse(readJson(filePath));
    if (!simParsed.success) {
      errors.push(`simulators/${entry.file} inválido: ${simParsed.error.message}`);
      continue;
    }

    for (const cfg of simParsed.data.configs) {
      if (!cfg.id.includes(entry.suffix)) {
        errors.push(
          `simulators/${entry.file}: config "${cfg.id}" não corresponde à trilha ${entry.trilha} (sufixo esperado "${entry.suffix}").`,
        );
      }
      if (simConfigById.has(cfg.id)) {
        errors.push(`Config de simulador duplicada: ${cfg.id}`);
      }
      simConfigById.set(cfg.id, cfg);

      const seenMissionIds = new Set<string>();
      for (const m of cfg.missoes) {
        if (seenMissionIds.has(m.id)) {
          errors.push(`Simulador ${cfg.id}: ID de missão duplicado "${m.id}".`);
        }
        seenMissionIds.add(m.id);
      }

      if (cfg.motor === 'truth-table') {
        for (const m of cfg.missoes) {
          try {
            parseLogicExpression(m.expressaoA);
            if (m.expressaoB) parseLogicExpression(m.expressaoB);
          } catch (err) {
            errors.push(
              `Simulador ${cfg.id} missão "${m.id}": expressão lógica inválida (${err instanceof Error ? err.message : String(err)})`,
            );
            continue;
          }

          const tableA = buildTruthTable(m.expressaoA);
          if (m.classificacaoEsperada && tableA.classification !== m.classificacaoEsperada) {
            errors.push(
              `Simulador ${cfg.id} missão "${m.id}": classificacaoEsperada="${m.classificacaoEsperada}", mas tabela dá "${tableA.classification}".`,
            );
          }
          if (m.modo === 'compare') {
            const cmp = compareExpressions(m.expressaoA, m.expressaoB ?? '');
            if (cmp.equivalentes !== m.esperaEquivalencia) {
              errors.push(
                `Simulador ${cfg.id} missão "${m.id}": esperaEquivalencia=${m.esperaEquivalencia}, mas comparação dá ${cmp.equivalentes}.`,
              );
            }
          }
        }
      }

      if (cfg.motor === 'modulo-clock') {
        for (const m of cfg.missoes) {
          const step = computeClockStep(m.valorInicial, m.deslocamento, m.base);
          if (step.quociente !== m.quocienteEsperado || step.resto !== m.restoEsperado) {
            errors.push(
              `Simulador ${cfg.id} missão "${m.id}": esperado q=${step.quociente}, r=${step.resto}, mas config tem q=${m.quocienteEsperado}, r=${m.restoEsperado}.`,
            );
          }
        }
      }

      if (cfg.motor === 'logic-circuit') {
        for (const m of cfg.missoes) {
          if (m.portaFixa && !cfg.portasPermitidas.includes(m.portaFixa)) {
            errors.push(
              `Simulador ${cfg.id} missão "${m.id}": portaFixa "${m.portaFixa}" não está em portasPermitidas.`,
            );
          }
          if (m.portaAlvo && !cfg.portasPermitidas.includes(m.portaAlvo)) {
            errors.push(
              `Simulador ${cfg.id} missão "${m.id}": portaAlvo "${m.portaAlvo}" não está em portasPermitidas.`,
            );
          }
          if (m.portaFixa && m.portaAlvo && m.portaFixa !== m.portaAlvo) {
            errors.push(
              `Simulador ${cfg.id} missão "${m.id}": portaFixa "${m.portaFixa}" conflita com portaAlvo "${m.portaAlvo}".`,
            );
          }

          // Estado inicial exatamente como LogicCircuitSimulator inicializa
          const initGate = m.portaFixa ?? cfg.portasPermitidas[0];
          const initA =
            m.entradaAFixa ??
            m.entradaAInicial ??
            (m.entradaAAlvo !== undefined ? !m.entradaAAlvo : false);
          const initB =
            m.entradaBFixa ??
            m.entradaBInicial ??
            (m.entradaBAlvo !== undefined ? !m.entradaBAlvo : false);

          const initialEval = evaluateLogicCircuitMission(m, initGate, initA, initB);
          if (initialEval.ok) {
            errors.push(
              `Simulador ${cfg.id} missão "${m.id}": missão já nasce pré-resolvida no estado inicial!`,
            );
          }

          // Provar matematicamente que existe ao menos 1 solução alcançável
          const candidateGates = m.portaFixa ? [m.portaFixa] : cfg.portasPermitidas;
          const candidateA = m.entradaAFixa !== undefined ? [m.entradaAFixa] : [false, true];
          const candidateB = m.entradaBFixa !== undefined ? [m.entradaBFixa] : [false, true];
          let hasSolution = false;
          for (const g of candidateGates) {
            for (const a of candidateA) {
              for (const b of candidateB) {
                if (evaluateLogicCircuitMission(m, g, a, b).ok) {
                  hasSolution = true;
                  break;
                }
              }
              if (hasSolution) break;
            }
            if (hasSolution) break;
          }
          if (!hasSolution) {
            errors.push(
              `Simulador ${cfg.id} missão "${m.id}": nenhuma combinação de porta/entradas satisfaz a missão!`,
            );
          }
        }
      }

      if (cfg.motor === 'css-playground') {
        for (const m of cfg.missoes) {
          if (m.modo === 'box-model') {
            if (evaluateBoxModelMission(m.initial, m).ok) {
              errors.push(
                `Simulador ${cfg.id} missão "${m.id}": box-model já nasce pré-resolvido no estado inicial!`,
              );
            }
          } else {
            if (evaluateFlexboxMission(m.initial, m.alvo).ok) {
              errors.push(
                `Simulador ${cfg.id} missão "${m.id}": flexbox já nasce pré-resolvido no estado inicial!`,
              );
            }
          }
        }
      }

      if (cfg.motor === 'frase-lab') {
        for (const m of cfg.missoes) {
          const ctxLabel = `Simulador ${cfg.id} missão "${m.id}"`;
          if (new Set(m.opcoes).size !== m.opcoes.length) {
            errors.push(`${ctxLabel}: opcoes contém valores duplicados.`);
          }
          if (m.modo === 'escolher-forma' && contarLacunas(m.frase) !== 1) {
            errors.push(`${ctxLabel}: frase deve ter exatamente 1 lacuna "___".`);
          }
          if (m.modo === 'achar-erro') {
            const alvo = normalizarPalavra(m.trechoErrado ?? '');
            const hits = tokenizarFrase(m.frase).filter((t) => t.palavra === alvo).length;
            if (hits !== 1) {
              errors.push(
                `${ctxLabel}: trechoErrado "${m.trechoErrado}" deve aparecer exatamente 1 vez como palavra da frase (achou ${hits}).`,
              );
            }
            if (missaoJaResolvida(m)) {
              errors.push(`${ctxLabel}: missão já nasce pré-resolvida (trechoErrado == correta).`);
            }
          }
        }
      }

      if (cfg.motor === 'c-dry-run') {
        for (const m of cfg.missoes) {
          const totalLines = countLines(m.codigo);
          for (const st of m.passos) {
            if (st.linha < 1 || st.linha > totalLines) {
              errors.push(
                `Simulador ${cfg.id} missão "${m.id}": passo aponta linha ${st.linha} fora de 1..${totalLines}.`,
              );
            }
            const cp = st.checkpoint;
            if (cp && dicaEntregaResposta(cp.dicaErro, cp.valorEsperado)) {
              errors.push(
                `Simulador ${cfg.id} missão "${m.id}": a dica de erro de "${cp.variavelAlvo}" entrega a resposta (${cp.valorEsperado}). Mostre o caminho, não o resultado.`,
              );
            }
          }
        }
      }
    }
  }

  // 5. Validar challenges/*.json + integridade de payloads + sincronia com CHALLENGE_INDEX
  const challengeFiles = collectJsonFilesRecursive(path.join(CONTENT_DIR, 'challenges'));
  const challengeIds = new Set<string>();
  const challengeById = new Map<string, OwnChallenge>();

  for (const file of challengeFiles) {
    const rel = path.relative(CONTENT_DIR, file);
    const parsed = ChallengeCollectionSchema.safeParse(readJson(file));
    if (!parsed.success) {
      errors.push(`${rel} inválido: ${parsed.error.message}`);
      continue;
    }
    for (const ch of parsed.data.challenges) {
      if (challengeIds.has(ch.id)) {
        errors.push(`ID de desafio duplicado: ${ch.id}`);
      }
      challengeIds.add(ch.id);
      challengeById.set(ch.id, ch);

      validateChallengeIntegrity(
        ch,
        `Desafio ${ch.id} (${rel})`,
        allLessonIdsInTrails,
        trailByLessonId,
        errors,
      );
    }
  }

  if (CHALLENGE_INDEX.length !== challengeById.size) {
    errors.push(
      `CHALLENGE_INDEX em catalog-index.ts (${CHALLENGE_INDEX.length}) diverge de challenges/*.json (${challengeById.size}).`,
    );
  } else {
    const seenIndexIds = new Set<string>();
    for (const idx of CHALLENGE_INDEX) {
      if (seenIndexIds.has(idx.id)) {
        errors.push(`CHALLENGE_INDEX possui ID duplicado: ${idx.id}`);
      }
      seenIndexIds.add(idx.id);
      const ch = challengeById.get(idx.id);
      if (!ch) {
        errors.push(`CHALLENGE_INDEX referencia desafio inexistente: ${idx.id}`);
      } else if (ch.trilha !== idx.trilha || ch.microLicao !== idx.microLicao) {
        errors.push(
          `CHALLENGE_INDEX["${idx.id}"] (${idx.trilha}/${idx.microLicao}) diverge de challenges/*.json (${ch.trilha}/${ch.microLicao}).`,
        );
      }
    }
  }

  // 6. Validar sprint-bosses.json (bossId, IDs únicos, integridade completa das questões)
  const bossPath = path.join(CONTENT_DIR, 'sprint-bosses.json');
  let bossCount = 0;
  if (fs.existsSync(bossPath)) {
    const bossParsed = SprintBossCollectionSchema.safeParse(readJson(bossPath));
    if (!bossParsed.success) {
      errors.push(`sprint-bosses.json inválido: ${bossParsed.error.message}`);
    } else {
      bossCount = bossParsed.data.bosses.length;
      const seenSprints = new Set<number>();
      const seenBossIds = new Set<string>();
      const seenQuestionIds = new Set<string>();

      for (const boss of bossParsed.data.bosses) {
        if (seenBossIds.has(boss.id)) {
          errors.push(`sprint-bosses.json: boss.id duplicado "${boss.id}".`);
        }
        seenBossIds.add(boss.id);

        const expectedBossId = `boss-sprint-${boss.sprint}`;
        if (boss.id !== expectedBossId) {
          errors.push(
            `sprint-bosses.json: boss.id "${boss.id}" deveria ser "${expectedBossId}".`,
          );
        }

        if (seenSprints.has(boss.sprint)) {
          errors.push(`sprint-bosses.json: sprint ${boss.sprint} duplicado.`);
        }
        seenSprints.add(boss.sprint);

        for (const q of boss.questoes) {
          if (seenQuestionIds.has(q.id)) {
            errors.push(`Boss ${boss.id}: ID de questão duplicado "${q.id}".`);
          }
          seenQuestionIds.add(q.id);

          if (challengeIds.has(q.id)) {
            errors.push(`Boss ${boss.id}: questão "${q.id}" colide com ID em challenges/*.json.`);
          }

          validateChallengeIntegrity(
            q,
            `Boss ${boss.id} questão ${q.id}`,
            allLessonIdsInTrails,
            trailByLessonId,
            errors,
          );
        }
      }
      if (STRICT_FULL && bossCount !== 4) {
        errors.push(`Modo --strict-full exige 4 Sprint Bosses; encontrados ${bossCount}.`);
      }
    }
  } else if (STRICT_FULL) {
    errors.push('Modo --strict-full exige app/src/content/sprint-bosses.json.');
  }

  // 7. Validar lições JSON em lessons/trilha-*/*.json + rastrear referências
  const lessonFiles = collectJsonFilesRecursive(path.join(CONTENT_DIR, 'lessons'));
  const loadedLessonIds = new Set<string>();
  const seenFsrsCardIds = new Set<string>();
  const referencedSimConfigs = new Set<string>();
  const referencedChallenges = new Set<string>();
  const referencedBeecrowdIds = new Set<number>();

  for (const file of lessonFiles) {
    const rel = path.relative(CONTENT_DIR, file);
    const parsed = MicroLessonSchema.safeParse(readJson(file));
    if (!parsed.success) {
      errors.push(`${rel} inválido: ${parsed.error.message}`);
      continue;
    }

    const lesson = parsed.data;
    loadedLessonIds.add(lesson.id);

    const meta = catalogMetaById.get(lesson.id);
    if (!meta) {
      errors.push(`${rel}: id "${lesson.id}" não consta em trails.json -> catalogMeta`);
    } else {
      if (lesson.trilha !== meta.trilha) {
        errors.push(`${rel}: trilha "${lesson.trilha}" != catalogMeta "${meta.trilha}"`);
      }
      if (lesson.sprint !== meta.sprint) {
        errors.push(`${rel}: sprint ${lesson.sprint} != catalogMeta ${meta.sprint}`);
      }
      if (lesson.titulo !== meta.titulo) {
        errors.push(`${rel}: titulo diverge de trails.json -> catalogMeta`);
      }
      if (lesson.tempoEstimadoMin !== meta.tempoEstimadoMin) {
        errors.push(`${rel}: tempoEstimadoMin diverge de trails.json -> catalogMeta`);
      }
      if (lesson.objetivoPratico !== meta.objetivoPratico) {
        errors.push(`${rel}: objetivoPratico diverge de trails.json -> catalogMeta`);
      }
      if (lesson.ganchoCuriosidade !== meta.ganchoCuriosidade) {
        errors.push(`${rel}: ganchoCuriosidade diverge de trails.json -> catalogMeta`);
      }
    }

    const simConfig = simConfigById.get(lesson.simulador.configId);
    if (!simConfig) {
      errors.push(
        `${rel}: simulador.configId "${lesson.simulador.configId}" não encontrado em simulators/trilha-*.json`,
      );
    } else {
      referencedSimConfigs.add(simConfig.id);
      if (simConfig.motor !== lesson.simulador.motor) {
        errors.push(
          `${rel}: simulador.motor "${lesson.simulador.motor}" != config.motor "${simConfig.motor}"`,
        );
      }
      if (
        lesson.simulador.missoesObrigatorias < 1 ||
        lesson.simulador.missoesObrigatorias > simConfig.missoes.length
      ) {
        errors.push(
          `${rel}: simulador.missoesObrigatorias (${lesson.simulador.missoesObrigatorias}) fora de 1..${simConfig.missoes.length} (${simConfig.id}).`,
        );
      }
    }

    if (!challengeIds.has(lesson.predictDesafioId)) {
      errors.push(
        `${rel}: predictDesafioId "${lesson.predictDesafioId}" não encontrado em challenges/*.json`,
      );
    } else {
      referencedChallenges.add(lesson.predictDesafioId);
    }

    if (lesson.praticaGuiada.desafioFadedOuParsonsId) {
      if (!challengeIds.has(lesson.praticaGuiada.desafioFadedOuParsonsId)) {
        errors.push(
          `${rel}: desafioFadedOuParsonsId "${lesson.praticaGuiada.desafioFadedOuParsonsId}" não encontrado`,
        );
      } else {
        referencedChallenges.add(lesson.praticaGuiada.desafioFadedOuParsonsId);
      }
    }

    // Bounds de anotacoesLinha no workedExample
    const weTotalLines = countLines(lesson.praticaGuiada.workedExample.codigoOuExpressao);
    for (const ann of lesson.praticaGuiada.workedExample.anotacoesLinha) {
      if (ann.linha < 1 || ann.linha > weTotalLines) {
        errors.push(
          `${rel}: workedExample.anotacoesLinha aponta linha ${ann.linha} fora de 1..${weTotalLines}.`,
        );
      }
    }

    // Beecrowd essenciais vs reforço
    for (const beeId of lesson.pontePratica.beecrowdEssenciais) {
      const p = beeById.get(beeId);
      if (!p) {
        errors.push(`${rel}: Beecrowd essencial ${beeId} não encontrado.`);
      } else {
        referencedBeecrowdIds.add(beeId);
        if (p.prioridade !== 'essencial') {
          errors.push(`${rel}: Beecrowd ${beeId} está em beecrowdEssenciais mas tem prioridade "${p.prioridade}".`);
        }
      }
    }
    for (const beeId of lesson.pontePratica.beecrowdReforco) {
      const p = beeById.get(beeId);
      if (!p) {
        errors.push(`${rel}: Beecrowd reforço ${beeId} não encontrado.`);
      } else {
        referencedBeecrowdIds.add(beeId);
        if (p.prioridade !== 'reforco') {
          errors.push(`${rel}: Beecrowd ${beeId} está em beecrowdReforco mas tem prioridade "${p.prioridade}".`);
        }
      }
    }

    for (const chId of lesson.pontePratica.desafiosProprios) {
      if (!challengeIds.has(chId)) {
        errors.push(`${rel}: desafio próprio "${chId}" não encontrado`);
      } else {
        referencedChallenges.add(chId);
      }
    }

    // Profundidade em camadas + fala de apresentação (obrigatórias no modo estrito)
    if (STRICT_FULL) {
      if (!lesson.niveis) {
        errors.push(`${rel}: modo --strict-full exige niveis { crianca, prova, pro }.`);
      }
      if (!lesson.falaApresentacao) {
        errors.push(`${rel}: modo --strict-full exige falaApresentacao.`);
      }
    }

    // IDs globais únicos de cardsBaseFSRS
    for (const card of lesson.fechamento.cardsBaseFSRS) {
      if (seenFsrsCardIds.has(card.id)) {
        errors.push(`${rel}: ID FSRS duplicado globalmente "${card.id}"`);
      }
      seenFsrsCardIds.add(card.id);
    }

    // Limites editoriais (<= 320 chars) + KaTeX válido
    if (lesson.analogia.texto.length > MAX_PARAGRAPH_CHARS) {
      errors.push(
        `${rel}: analogia.texto excede ${MAX_PARAGRAPH_CHARS} chars (${lesson.analogia.texto.length}).`,
      );
    }
    for (const block of lesson.analogia.blocosExplicativos) {
      if (block.tipo === 'texto') {
        for (const p of block.paragrafos) {
          if (p.length > MAX_PARAGRAPH_CHARS) {
            errors.push(
              `${rel}: parágrafo excede ${MAX_PARAGRAPH_CHARS} chars (${p.length} chars).`,
            );
          }
        }
      }
      if (block.tipo === 'katex') {
        try {
          katex.renderToString(block.formula, { throwOnError: true, strict: false });
        } catch (err) {
          errors.push(
            `${rel}: fórmula KaTeX inválida ("${block.formula}") -> ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }
    }
  }

  if (STRICT_FULL && loadedLessonIds.size !== totalLicoesPlano) {
    errors.push(
      `Modo --strict-full exige ${totalLicoesPlano} lições completas; encontradas ${loadedLessonIds.size}.`,
    );
  }

  // 8. Verificar itens órfãos (simuladores, desafios e problemas Beecrowd não referenciados por nenhuma lição)
  if (STRICT_FULL || loadedLessonIds.size === totalLicoesPlano) {
    for (const simId of simConfigById.keys()) {
      if (!referencedSimConfigs.has(simId)) {
        errors.push(`Config de simulador órfã (não usada por nenhuma lição): "${simId}".`);
      }
    }
    for (const chId of challengeIds) {
      if (!referencedChallenges.has(chId)) {
        errors.push(`Desafio órfão (não referenciado por nenhuma lição): "${chId}".`);
      }
    }
    for (const beeId of beeById.keys()) {
      if (!referencedBeecrowdIds.has(beeId)) {
        errors.push(`Problema Beecrowd órfão (não referenciado por nenhuma lição): ${beeId}.`);
      }
    }
  }

  console.log(
    `[validate:content] Trilhas: ${totalTrilhas} (extras: ${extraTrailIds.size}) | Sprints: 4 | Lições completas: ${loadedLessonIds.size}/${totalLicoesPlano} | Beecrowd: ${beeById.size}/44 | Desafios: ${challengeIds.size} | Bosses: ${bossCount}/4 | Configs Simulador: ${simConfigById.size}`,
  );

  reportAndExit(errors, warnings);
}

function reportAndExit(errors: string[], warnings: string[]): void {
  for (const w of warnings) {
    console.warn(`[AVISO] ${w}`);
  }
  if (errors.length > 0) {
    for (const err of errors) {
      console.error(`[ERRO] ${err}`);
    }
    process.exit(1);
  }
  console.log('[OK] Todo o conteúdo Static-First passou na validação Zod e integridade referencial.');
}

main();
