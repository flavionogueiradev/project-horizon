import { useEffect, useState } from 'react';
import { markPracticeToday } from '../../lib/study-prefs.ts';

/** Rascunhos do Laboratório ficam no navegador (localStorage), separados por espaço de trabalho. */
const PREFIX = 'horizon:lab:';

export function loadText(key: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function saveText(key: string, value: string): void {
  try {
    window.localStorage.setItem(PREFIX + key, value);
  } catch {
    // armazenamento cheio ou bloqueado: o rascunho só não persiste
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // ignorado
  }
}

export function loadJson<T>(key: string, fallback: T): T {
  const raw = loadText(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown): void {
  saveText(key, JSON.stringify(value));
}

/** Salva com atraso (debounce) para não gravar a cada tecla. */
export function useDebouncedSave(key: string, value: string, delayMs = 400): void {
  useEffect(() => {
    const timer = window.setTimeout(() => saveText(key, value), delayMs);
    return () => window.clearTimeout(timer);
  }, [key, value, delayMs]);
}

const SOLVED_KEY = 'c:resolvidos';

export function loadSolvedExercises(): Set<string> {
  return new Set(loadJson<string[]>(SOLVED_KEY, []));
}

export function markExerciseSolved(id: string): Set<string> {
  const solved = loadSolvedExercises();
  solved.add(id);
  saveJson(SOLVED_KEY, [...solved]);
  return solved;
}

export function useSolvedExercises(): [Set<string>, (id: string) => void] {
  const [solved, setSolved] = useState<Set<string>>(() => loadSolvedExercises());
  return [
    solved,
    (id: string) => {
      setSolved(markExerciseSolved(id));
      markPracticeToday();
    },
  ];
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
