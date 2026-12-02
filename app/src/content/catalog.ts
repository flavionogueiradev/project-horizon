import trailsJson from './trails.json';
import glossaryJson from './glossary.json';
import beecrowdJson from './beecrowd/problems.json';
import simulatorConfigsJson from './simulators/configs.json';
import baseMatChallengesJson from './challenges/base-matematica.json';
import logicaChallengesJson from './challenges/logica.json';
import algoritmosChallengesJson from './challenges/algoritmos-c.json';
import webChallengesJson from './challenges/web-1.json';
import gitChallengesJson from './challenges/projetos-git.json';
import sprintBossesJson from './sprint-bosses.json';
import type { BeecrowdProblem } from '../schemas/beecrowd.schema.ts';
import type { OwnChallenge, SimulatorConfig } from '../schemas/challenge.schema.ts';
import type {
  GlossaryTerm,
  LessonCatalogMeta,
  SprintPlan,
  Trail,
  TrailId,
} from '../schemas/lesson.schema.ts';
import type { SprintBoss } from '../schemas/sprint-boss.schema.ts';

export const TRAILS: Trail[] = trailsJson.trails as Trail[];
export const SPRINTS: SprintPlan[] = trailsJson.sprints as SprintPlan[];
export const LESSON_CATALOG_META: LessonCatalogMeta[] =
  trailsJson.catalogMeta as LessonCatalogMeta[];
export const GLOSSARY_TERMS: GlossaryTerm[] = glossaryJson.terms as GlossaryTerm[];
export const BEECROWD_PROBLEMS: BeecrowdProblem[] =
  beecrowdJson.problems as BeecrowdProblem[];
export const SIMULATOR_CONFIGS: SimulatorConfig[] =
  simulatorConfigsJson.configs as SimulatorConfig[];
export const SPRINT_BOSSES: SprintBoss[] =
  sprintBossesJson.bosses as SprintBoss[];

export const OWN_CHALLENGES: OwnChallenge[] = [
  ...(baseMatChallengesJson.challenges as OwnChallenge[]),
  ...(logicaChallengesJson.challenges as OwnChallenge[]),
  ...(algoritmosChallengesJson.challenges as OwnChallenge[]),
  ...(webChallengesJson.challenges as OwnChallenge[]),
  ...(gitChallengesJson.challenges as OwnChallenge[]),
];

export function getTrailById(id: TrailId): Trail | undefined {
  return TRAILS.find((t) => t.id === id);
}

export function getSprintByNumber(sprint: 1 | 2 | 3 | 4): SprintPlan | undefined {
  return SPRINTS.find((s) => s.sprint === sprint);
}

export function getSprintBossBySprint(sprint: 1 | 2 | 3 | 4): SprintBoss | undefined {
  return SPRINT_BOSSES.find((b) => b.sprint === sprint);
}

export function getBeecrowdById(id: number): BeecrowdProblem | undefined {
  return BEECROWD_PROBLEMS.find((p) => p.id === id);
}

export function getSimulatorConfigById(id: string): SimulatorConfig | undefined {
  return SIMULATOR_CONFIGS.find((c) => c.id === id);
}

export function getChallengeById(id: string): OwnChallenge | undefined {
  return OWN_CHALLENGES.find((c) => c.id === id);
}
