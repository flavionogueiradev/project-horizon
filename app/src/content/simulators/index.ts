import type { SimulatorConfig } from '../../schemas/challenge.schema.ts';
import type { TrailId } from '../../schemas/lesson.schema.ts';

type SimulatorFileModule = {
  default?: { configs: SimulatorConfig[] };
  configs?: SimulatorConfig[];
};

const simulatorLoaders: Record<TrailId, () => Promise<SimulatorFileModule>> = {
  'base-matematica': () => import('./trilha-0.json') as Promise<SimulatorFileModule>,
  'logica-aplicada': () => import('./trilha-1.json') as Promise<SimulatorFileModule>,
  'algoritmos-1': () => import('./trilha-2.json') as Promise<SimulatorFileModule>,
  'web-1': () => import('./trilha-3.json') as Promise<SimulatorFileModule>,
  'projetos-comunicacao': () => import('./trilha-4.json') as Promise<SimulatorFileModule>,
  portugues: () => import('./trilha-5.json') as Promise<SimulatorFileModule>,
  arsenal: () => import('./trilha-6.json') as Promise<SimulatorFileModule>,
};

const simulatorCache = new Map<TrailId, SimulatorConfig[]>();

function inferTrailFromConfigId(configId: string): TrailId | undefined {
  if (configId.includes('-M0.')) return 'base-matematica';
  if (configId.includes('-L1.')) return 'logica-aplicada';
  if (configId.includes('-A2.')) return 'algoritmos-1';
  if (configId.includes('-W3.')) return 'web-1';
  if (configId.includes('-P4.')) return 'projetos-comunicacao';
  if (configId.includes('-LC5.')) return 'portugues';
  if (configId.includes('-AR6.')) return 'arsenal';
  return undefined;
}

export async function loadSimulatorsByTrail(trilha: TrailId): Promise<SimulatorConfig[]> {
  const cached = simulatorCache.get(trilha);
  if (cached) return cached;

  const mod = await simulatorLoaders[trilha]();
  const configs = (mod.default?.configs ?? mod.configs ?? []) as SimulatorConfig[];
  simulatorCache.set(trilha, configs);
  return configs;
}

export async function loadSimulatorConfigById(
  configId: string,
  trilha?: TrailId,
): Promise<SimulatorConfig | undefined> {
  const targetTrail = trilha ?? inferTrailFromConfigId(configId);
  if (targetTrail) {
    const configs = await loadSimulatorsByTrail(targetTrail);
    const found = configs.find((c) => c.id === configId);
    if (found) return found;
  }

  for (const t of Object.keys(simulatorLoaders) as TrailId[]) {
    if (t === targetTrail) continue;
    const configs = await loadSimulatorsByTrail(t);
    const found = configs.find((c) => c.id === configId);
    if (found) return found;
  }

  return undefined;
}
