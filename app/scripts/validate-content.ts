import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import katex from 'katex';
import { parseLogicExpression } from '../src/engines/truth-table/parser.ts';
import { BeecrowdCatalogSchema } from '../src/schemas/beecrowd.schema.ts';
import {
  ChallengeCollectionSchema,
  SimulatorConfigsFileSchema,
} from '../src/schemas/challenge.schema.ts';
import {
  GlossaryDataSchema,
  MicroLessonSchema,
  TrailsDataSchema,
} from '../src/schemas/lesson.schema.ts';
import { SprintBossCollectionSchema } from '../src/schemas/sprint-boss.schema.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTENT_DIR = path.resolve(__dirname, '../src/content');
const STRICT_FULL = process.argv.includes('--strict-full');
const MAX_PARAGRAPH_CHARS = 320;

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
  for (const trail of trailsParsed.data.trails) {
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

  if (allLessonIdsInTrails.size !== 29) {
    errors.push(`Esperadas 29 micro-lições no plano; encontradas ${allLessonIdsInTrails.size}.`);
  }

  const allLessonIdsInSprints = new Set<string>();
  const sprintByLessonId = new Map<string, number>();
  for (const sp of trailsParsed.data.sprints) {
    for (const id of sp.licoesOrdenadas) {
      if (!allLessonIdsInTrails.has(id)) {
        errors.push(`Sprint ${sp.sprint} referencia lição inexistente: ${id}`);
      }
      if (allLessonIdsInSprints.has(id)) {
        errors.push(`Lição ${id} duplicada nos Sprints.`);
      }
      allLessonIdsInSprints.add(id);
      sprintByLessonId.set(id, sp.sprint);
    }
  }
  if (allLessonIdsInSprints.size !== 29) {
    errors.push(
      `Os 4 sprints devem cobrir todas as 29 lições; cobriram ${allLessonIdsInSprints.size}.`,
    );
  }

  const catalogMetaById = new Map(
    trailsParsed.data.catalogMeta.map((m) => [m.id, m]),
  );
  if (catalogMetaById.size !== 29) {
    errors.push(`catalogMeta deve ter 29 IDs únicos; encontrados ${catalogMetaById.size}.`);
  }
  for (const meta of trailsParsed.data.catalogMeta) {
    if (trailByLessonId.get(meta.id) !== meta.trilha) {
      errors.push(`catalogMeta ${meta.id}: trilha "${meta.trilha}" diverge de trails.`);
    }
    if (sprintByLessonId.get(meta.id) !== meta.sprint) {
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
    if (coveredTrails.size < 5) {
      errors.push(`Modo --strict-full exige termos nas 5 trilhas; cobertas ${coveredTrails.size}.`);
    }
  }

  // 3. Validar beecrowd/problems.json
  const beeRaw = readJson(path.join(CONTENT_DIR, 'beecrowd/problems.json'));
  const beeParsed = BeecrowdCatalogSchema.safeParse(beeRaw);
  const beeById = new Map<number, (typeof beeParsed)['data'] extends infer D
    ? D extends { problems: (infer P)[] }
      ? P
      : never
    : never>();
  if (!beeParsed.success) {
    errors.push(`beecrowd/problems.json inválido: ${beeParsed.error.message}`);
  } else {
    for (const prob of beeParsed.data.problems) {
      if (beeById.has(prob.id)) {
        errors.push(`Beecrowd duplicado: ${prob.id}`);
      }
      beeById.set(prob.id, prob);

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

    if (STRICT_FULL) {
      const essCount = beeParsed.data.problems.filter((p) => p.prioridade === 'essencial').length;
      const refCount = beeParsed.data.problems.filter((p) => p.prioridade === 'reforco').length;
      if (essCount !== 20 || refCount !== 24) {
        errors.push(
          `Modo --strict-full exige 20 essenciais + 24 reforço; encontrados ${essCount} + ${refCount}.`,
        );
      }
    }
  }

  // 4. Validar simulators/configs.json + expressões lógicas + bounds DryRun
  const simRaw = readJson(path.join(CONTENT_DIR, 'simulators/configs.json'));
  const simParsed = SimulatorConfigsFileSchema.safeParse(simRaw);
  const simConfigById = new Map<
    string,
    NonNullable<(typeof simParsed)['data']>['configs'][number]
  >();
  if (!simParsed.success) {
    errors.push(`simulators/configs.json inválido: ${simParsed.error.message}`);
  } else {
    for (const cfg of simParsed.data.configs) {
      if (simConfigById.has(cfg.id)) {
        errors.push(`Config de simulador duplicada: ${cfg.id}`);
      }
      simConfigById.set(cfg.id, cfg);

      if (cfg.motor === 'truth-table') {
        for (const m of cfg.missoes) {
          try {
            parseLogicExpression(m.expressaoA);
            if (m.expressaoB) parseLogicExpression(m.expressaoB);
          } catch (err) {
            errors.push(
              `Simulador ${cfg.id} missão "${m.id}": expressão lógica inválida (${err instanceof Error ? err.message : String(err)})`,
            );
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
          }
        }
      }
    }
  }

  // 5. Validar challenges/*.json + bounds de linha
  const challengeFiles = collectJsonFilesRecursive(path.join(CONTENT_DIR, 'challenges'));
  const challengeIds = new Set<string>();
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
      if (!allLessonIdsInTrails.has(ch.microLicao)) {
        errors.push(`Desafio ${ch.id} referencia microLicao inexistente: ${ch.microLicao}`);
      }
      if (ch.tipo === 'bug-hunt') {
        const total = countLines(ch.payload.codigo);
        if (ch.payload.linhaBug < 1 || ch.payload.linhaBug > total) {
          errors.push(
            `Desafio ${ch.id}: linhaBug (${ch.payload.linhaBug}) fora de 1..${total}.`,
          );
        }
      }
      if (ch.tipo === 'predict-code' && ch.payload.linhaDestaque !== undefined) {
        const total = countLines(ch.payload.codigo);
        if (ch.payload.linhaDestaque < 1 || ch.payload.linhaDestaque > total) {
          errors.push(
            `Desafio ${ch.id}: linhaDestaque (${ch.payload.linhaDestaque}) fora de 1..${total}.`,
          );
        }
      }
    }
  }

  // 6. Validar sprint-bosses.json
  const bossPath = path.join(CONTENT_DIR, 'sprint-bosses.json');
  let bossCount = 0;
  if (fs.existsSync(bossPath)) {
    const bossParsed = SprintBossCollectionSchema.safeParse(readJson(bossPath));
    if (!bossParsed.success) {
      errors.push(`sprint-bosses.json inválido: ${bossParsed.error.message}`);
    } else {
      bossCount = bossParsed.data.bosses.length;
      const seenSprints = new Set<number>();
      for (const boss of bossParsed.data.bosses) {
        if (seenSprints.has(boss.sprint)) {
          errors.push(`sprint-bosses.json: sprint ${boss.sprint} duplicado.`);
        }
        seenSprints.add(boss.sprint);
        for (const q of boss.questoes) {
          if (q.tipo === 'bug-hunt') {
            const total = countLines(q.payload.codigo);
            if (q.payload.linhaBug < 1 || q.payload.linhaBug > total) {
              errors.push(`Boss ${boss.id} questão ${q.id}: linhaBug fora de 1..${total}.`);
            }
          }
        }
      }
      if (STRICT_FULL && bossCount !== 4) {
        errors.push(`Modo --strict-full exige 4 Sprint Bosses; encontrados ${bossCount}.`);
      }
    }
  } else if (STRICT_FULL) {
    errors.push('Modo --strict-full exige app/src/content/sprint-bosses.json.');
  }

  // 7. Validar lições JSON em lessons/trilha-*/*.json
  const lessonFiles = collectJsonFilesRecursive(path.join(CONTENT_DIR, 'lessons'));
  const loadedLessonIds = new Set<string>();
  const seenFsrsCardIds = new Set<string>();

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
        `${rel}: simulador.configId "${lesson.simulador.configId}" não encontrado em simulators/configs.json`,
      );
    } else if (simConfig.motor !== lesson.simulador.motor) {
      errors.push(
        `${rel}: simulador.motor "${lesson.simulador.motor}" != config.motor "${simConfig.motor}"`,
      );
    }

    if (!challengeIds.has(lesson.predictDesafioId)) {
      errors.push(
        `${rel}: predictDesafioId "${lesson.predictDesafioId}" não encontrado em challenges/*.json`,
      );
    }

    if (
      lesson.praticaGuiada.desafioFadedOuParsonsId &&
      !challengeIds.has(lesson.praticaGuiada.desafioFadedOuParsonsId)
    ) {
      errors.push(
        `${rel}: desafioFadedOuParsonsId "${lesson.praticaGuiada.desafioFadedOuParsonsId}" não encontrado`,
      );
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
      } else if (p.prioridade !== 'essencial') {
        errors.push(`${rel}: Beecrowd ${beeId} está em beecrowdEssenciais mas tem prioridade "${p.prioridade}".`);
      }
    }
    for (const beeId of lesson.pontePratica.beecrowdReforco) {
      const p = beeById.get(beeId);
      if (!p) {
        errors.push(`${rel}: Beecrowd reforço ${beeId} não encontrado.`);
      } else if (p.prioridade !== 'reforco') {
        errors.push(`${rel}: Beecrowd ${beeId} está em beecrowdReforco mas tem prioridade "${p.prioridade}".`);
      }
    }

    for (const chId of lesson.pontePratica.desafiosProprios) {
      if (!challengeIds.has(chId)) {
        errors.push(`${rel}: desafio próprio "${chId}" não encontrado`);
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

  if (STRICT_FULL && loadedLessonIds.size !== 29) {
    errors.push(
      `Modo --strict-full exige 29 lições completas; encontradas ${loadedLessonIds.size}.`,
    );
  }

  console.log(
    `[validate:content] Trilhas: 5 | Sprints: 4 | Lições completas: ${loadedLessonIds.size}/29 | Beecrowd: ${beeById.size}/44 | Desafios: ${challengeIds.size} | Bosses: ${bossCount}/4 | Configs Simulador: ${simConfigById.size}`,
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
