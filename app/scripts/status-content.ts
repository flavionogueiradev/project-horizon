import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTENT_DIR = path.resolve(__dirname, '../src/content');

function readJson<T>(relPath: string): T {
  return JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, relPath), 'utf-8')) as T;
}

function collectLessonIds(): Set<string> {
  const lessonsDir = path.join(CONTENT_DIR, 'lessons');
  const ids = new Set<string>();
  for (const entry of fs.readdirSync(lessonsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const sub = path.join(lessonsDir, entry.name);
    for (const file of fs.readdirSync(sub)) {
      if (file.endsWith('.json')) ids.add(file.replace(/\.json$/i, ''));
    }
  }
  return ids;
}

function main(): void {
  const trails = readJson<{
    sprints: { sprint: number; licoesOrdenadas: string[] }[];
  }>('trails.json');
  const beecrowd = readJson<{
    problems: { id: number; bloco: string; prioridade: string }[];
  }>('beecrowd/problems.json');
  const bossesPath = path.join(CONTENT_DIR, 'sprint-bosses.json');
  const bosses = fs.existsSync(bossesPath)
    ? (JSON.parse(fs.readFileSync(bossesPath, 'utf-8')) as { bosses: { sprint: number }[] })
    : { bosses: [] };
  const glossary = readJson<{ terms: unknown[] }>('glossary.json');

  const existingLessons = collectLessonIds();

  for (const sp of trails.sprints) {
    const missing = sp.licoesOrdenadas.filter((id) => !existingLessons.has(id));
    const done = sp.licoesOrdenadas.length - missing.length;
    console.log(
      `Sprint ${sp.sprint}: ${done}/${sp.licoesOrdenadas.length}${
        missing.length > 0 ? ` [faltam: ${missing.join(', ')}]` : ' [COMPLETO]'
      }`,
    );
  }

  const expectedByBlock: Record<string, number> = { A: 8, B: 4, C: 11, D: 9, E: 7, F: 5 };
  const blockSummary = Object.keys(expectedByBlock)
    .map((b) => {
      const count = beecrowd.problems.filter((p) => p.bloco === b).length;
      return `${b}:${count}/${expectedByBlock[b]}`;
    })
    .join(' ');
  const ess = beecrowd.problems.filter((p) => p.prioridade === 'essencial').length;
  const ref = beecrowd.problems.filter((p) => p.prioridade === 'reforco').length;

  console.log(`Beecrowd: ${beecrowd.problems.length}/44 (${ess}E+${ref}R) [${blockSummary}]`);
  console.log(`Bosses: ${bosses.bosses.length}/4 | Glossário: ${glossary.terms.length} termos`);
}

main();
