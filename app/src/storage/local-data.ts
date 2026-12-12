/**
 * Dados que ficam no localStorage (fora do banco): códigos e exercícios do Laboratório, chutes de
 * antes da lição e preferências de estudo. Este módulo leva tudo isso para o backup JSON.
 * Só chaves destes prefixos entram ou saem: um arquivo alterado não mexe em outras configurações.
 */
const BACKUP_PREFIXES = ['horizon:lab:', 'horizon:pretest:', 'horizon:estudo:'];

/** O que "reiniciar progresso" apaga. Os códigos do Laboratório e a data das aulas ficam. */
const PROGRESS_PREFIXES = [
  'horizon:lab:c:resolvidos',
  'horizon:pretest:',
  'horizon:estudo:ultima-pratica',
];

/** Aviso temporário do Lab ("prévia em execução"): não é dado do aluno. */
const TEMPORARY_KEYS = new Set(['horizon:lab:web:executando']);

type KeyValueStorage = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>;

function browserStorage(): KeyValueStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function keysWith(storage: KeyValueStorage, prefixes: readonly string[]): string[] {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key !== null && prefixes.some((p) => key.startsWith(p))) keys.push(key);
  }
  return keys;
}

export function collectLocalData(storage = browserStorage()): Record<string, string> {
  if (!storage) return {};
  const data: Record<string, string> = {};
  for (const key of keysWith(storage, BACKUP_PREFIXES).sort()) {
    const value = storage.getItem(key);
    if (value !== null && !TEMPORARY_KEYS.has(key)) data[key] = value;
  }
  return data;
}

/** Troca os dados locais pelos do backup. Backup antigo, sem esse campo, não apaga nada. */
export function restoreLocalData(
  data: Record<string, string> | undefined,
  storage = browserStorage(),
): void {
  if (!storage || !data) return;
  for (const key of keysWith(storage, BACKUP_PREFIXES)) storage.removeItem(key);
  for (const [key, value] of Object.entries(data)) {
    if (BACKUP_PREFIXES.some((p) => key.startsWith(p))) storage.setItem(key, value);
  }
}

export function clearLocalProgress(storage = browserStorage()): void {
  if (!storage) return;
  for (const key of keysWith(storage, PROGRESS_PREFIXES)) storage.removeItem(key);
}
