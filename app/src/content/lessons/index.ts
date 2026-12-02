import trailsJson from '../trails.json';
import type { LessonCatalogItem, LessonCatalogMeta, MicroLesson } from '../../schemas/lesson.schema.ts';

const lessonModules = import.meta.glob('./trilha-*/*.json') as Record<
  string,
  () => Promise<{ default?: MicroLesson } & MicroLesson>
>;

const availableLessonIds = new Set(
  Object.keys(lessonModules).map((modulePath) => {
    const fileName = modulePath.split('/').pop() ?? '';
    return fileName.replace(/\.json$/i, '');
  }),
);

const RAW_META = (trailsJson as { catalogMeta: LessonCatalogMeta[] }).catalogMeta;

export const LESSON_CATALOG: LessonCatalogItem[] = RAW_META.map((item) => ({
  ...item,
  disponivel: availableLessonIds.has(item.id),
}));

export function getLessonCatalogItem(id: string): LessonCatalogItem | undefined {
  return LESSON_CATALOG.find((item) => item.id === id);
}

export async function loadLessonById(id: string): Promise<MicroLesson | null> {
  const entry = Object.entries(lessonModules).find(([path]) =>
    path.endsWith(`/${id}.json`),
  );
  if (!entry) return null;
  const loaded = await entry[1]();
  return loaded.default ?? loaded;
}
