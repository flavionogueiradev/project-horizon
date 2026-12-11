import type { BeecrowdBlock, BeecrowdProblem } from '../../schemas/beecrowd.schema.ts';
import { getBeecrowdIndexById } from '../catalog-index.ts';

type BeecrowdBlockModule = {
  default?: { problems: BeecrowdProblem[] };
  problems?: BeecrowdProblem[];
};

const blockLoaders: Record<BeecrowdBlock, () => Promise<BeecrowdBlockModule>> = {
  A: () => import('./bloco-A.json') as Promise<BeecrowdBlockModule>,
  B: () => import('./bloco-B.json') as Promise<BeecrowdBlockModule>,
  C: () => import('./bloco-C.json') as Promise<BeecrowdBlockModule>,
  D: () => import('./bloco-D.json') as Promise<BeecrowdBlockModule>,
  E: () => import('./bloco-E.json') as Promise<BeecrowdBlockModule>,
  F: () => import('./bloco-F.json') as Promise<BeecrowdBlockModule>,
};

const blockCache = new Map<BeecrowdBlock, BeecrowdProblem[]>();

export async function loadBeecrowdBlock(block: BeecrowdBlock): Promise<BeecrowdProblem[]> {
  const cached = blockCache.get(block);
  if (cached) return cached;

  const mod = await blockLoaders[block]();
  const problems = (mod.default?.problems ?? mod.problems ?? []) as BeecrowdProblem[];
  blockCache.set(block, problems);
  return problems;
}

export async function loadBeecrowdById(id: number): Promise<BeecrowdProblem | undefined> {
  const meta = getBeecrowdIndexById(id);
  if (!meta) return undefined;

  const list = await loadBeecrowdBlock(meta.bloco);
  return list.find((p) => p.id === id);
}
