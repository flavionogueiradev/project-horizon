import type { OwnChallenge } from '../schemas/challenge.schema.ts';
import type { TrailId } from '../schemas/lesson.schema.ts';
import type { SprintBoss } from '../schemas/sprint-boss.schema.ts';

export {
  BEECROWD_INDEX,
  CHALLENGE_INDEX,
  LESSON_CATALOG_META,
  SPRINTS,
  TRAILS,
  getBeecrowdIndexById,
  getSprintByNumber,
  getTrailById,
  type BeecrowdIndexItem,
  type ChallengeIndexItem,
} from './catalog-index.ts';
export { loadBeecrowdBlock, loadBeecrowdById } from './beecrowd/index.ts';
export { loadSimulatorConfigById, loadSimulatorsByTrail } from './simulators/index.ts';

type ChallengeFileModule = {
  default?: { challenges: OwnChallenge[] };
  challenges?: OwnChallenge[];
};

const challengeLoaders: Record<TrailId, () => Promise<ChallengeFileModule>> = {
  'base-matematica': () => import('./challenges/base-matematica.json') as Promise<ChallengeFileModule>,
  'logica-aplicada': () => import('./challenges/logica.json') as Promise<ChallengeFileModule>,
  'algoritmos-1': () => import('./challenges/algoritmos-c.json') as Promise<ChallengeFileModule>,
  'web-1': () => import('./challenges/web-1.json') as Promise<ChallengeFileModule>,
  'projetos-comunicacao': () => import('./challenges/projetos-git.json') as Promise<ChallengeFileModule>,
  portugues: () => import('./challenges/portugues.json') as Promise<ChallengeFileModule>,
  arsenal: () => import('./challenges/arsenal.json') as Promise<ChallengeFileModule>,
};

const challengeCache = new Map<TrailId, OwnChallenge[]>();
let sprintBossesCache: SprintBoss[] | null = null;

export async function loadChallengesByTrail(trilha: TrailId): Promise<OwnChallenge[]> {
  const cached = challengeCache.get(trilha);
  if (cached) return cached;

  const mod = await challengeLoaders[trilha]();
  const challenges = (mod.default?.challenges ?? mod.challenges ?? []) as OwnChallenge[];
  challengeCache.set(trilha, challenges);
  return challenges;
}

export async function loadSprintBossBySprint(
  sprint: 1 | 2 | 3 | 4,
): Promise<SprintBoss | undefined> {
  if (!sprintBossesCache) {
    const mod = (await import('./sprint-bosses.json')) as {
      default?: { bosses: SprintBoss[] };
      bosses?: SprintBoss[];
    };
    sprintBossesCache = (mod.default?.bosses ?? mod.bosses ?? []) as SprintBoss[];
  }
  return sprintBossesCache.find((b) => b.sprint === sprint);
}
