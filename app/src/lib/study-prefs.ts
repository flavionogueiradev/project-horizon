import { toLocalDayKey } from '../engines/fsrs/engine.ts';

/** Preferências de estudo que ficam só neste navegador (entram no backup pelo prefixo horizon:estudo:). */
const INICIO_AULAS_KEY = 'horizon:estudo:inicio-aulas';
const ULTIMA_PRATICA_KEY = 'horizon:estudo:ultima-pratica';

/** Palpite inicial: o aluno só sabe que começa em fevereiro. Vale até ele informar a data certa. */
export const INICIO_AULAS_ESTIMADO = '2027-02-01';

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // armazenamento bloqueado: a preferência só não persiste
  }
}

export function loadInicioAulas(): { data: string; estimada: boolean } {
  const salva = read(INICIO_AULAS_KEY);
  return salva && /^\d{4}-\d{2}-\d{2}$/.test(salva)
    ? { data: salva, estimada: false }
    : { data: INICIO_AULAS_ESTIMADO, estimada: true };
}

export function saveInicioAulas(data: string): void {
  write(INICIO_AULAS_KEY, data);
}

/** Marca que hoje já teve prática fora da lição (treino misto ou exercício aceito no Lab). */
export function markPracticeToday(now = new Date()): void {
  write(ULTIMA_PRATICA_KEY, toLocalDayKey(now));
}

export function loadUltimaPratica(): string | null {
  return read(ULTIMA_PRATICA_KEY);
}
