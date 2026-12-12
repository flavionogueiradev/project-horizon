import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_USER_SETTINGS } from './dexie-db.ts';
import { parseAndImportBackup } from './backup.ts';
import { clearLocalProgress, collectLocalData, restoreLocalData } from './local-data.ts';
import type { PersistencePort } from './persistence-port.ts';

function fakeStorage(initial: Record<string, string>) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

describe('dados locais no backup', () => {
  it('leva Lab, pré-testes e preferências, e deixa de fora o que não é de estudo', () => {
    const storage = fakeStorage({
      'horizon:lab:c:C1': 'int main(void) {}',
      'horizon:pretest:A2.1': '{"status":"feito"}',
      'horizon:estudo:inicio-aulas': '2027-02-01',
      'horizon:lab:web:executando': '1797038833581',
      'horizon:ia:config': '{"modelos":{}}',
      outra: 'x',
    });
    expect(Object.keys(collectLocalData(storage))).toEqual([
      'horizon:estudo:inicio-aulas',
      'horizon:lab:c:C1',
      'horizon:pretest:A2.1',
    ]);
  });

  it('restaura só chaves permitidas e não apaga nada quando o backup é antigo', () => {
    const storage = fakeStorage({ 'horizon:lab:c:C1': 'velho', 'horizon:ia:config': 'minha' });
    restoreLocalData(undefined, storage);
    expect(storage.map.get('horizon:lab:c:C1')).toBe('velho');

    restoreLocalData(
      { 'horizon:lab:c:C2': 'novo', 'horizon:ia:config': 'invasor', qualquer: '1' },
      storage,
    );
    expect(Object.fromEntries(storage.map)).toEqual({
      'horizon:ia:config': 'minha',
      'horizon:lab:c:C2': 'novo',
    });
  });

  it('reiniciar progresso mantém os códigos do Laboratório e a data das aulas', () => {
    const storage = fakeStorage({
      'horizon:lab:c:C1': 'int main(void) {}',
      'horizon:lab:c:resolvidos': '["C1"]',
      'horizon:pretest:A2.1': '{}',
      'horizon:estudo:ultima-pratica': '2026-12-11',
      'horizon:estudo:inicio-aulas': '2027-02-08',
    });
    clearLocalProgress(storage);
    expect([...storage.map.keys()]).toEqual(['horizon:lab:c:C1', 'horizon:estudo:inicio-aulas']);
  });

  it('aceita o campo novo na validação do arquivo e o repassa inteiro', async () => {
    const port = { importBackup: vi.fn().mockResolvedValue(undefined) } as unknown as PersistencePort;
    const arquivo = {
      app: 'project-horizon-si-1p',
      schemaVersion: 2,
      exportedAt: '2026-12-11T12:00:00.000Z',
      data: {
        userSettings: [DEFAULT_USER_SETTINGS],
        lessonProgress: [],
        beecrowdProgress: [],
        fsrsCards: [],
        reviewLogs: [],
        trapsVault: [],
        studySessions: [],
        challengeProgress: [],
        sprintBossResults: [],
      },
      dadosLocais: { 'horizon:lab:c:C1': 'int main(void) {}' },
    };
    const res = await parseAndImportBackup(port, JSON.stringify(arquivo));
    expect(res.dadosLocais).toEqual(arquivo.dadosLocais);
  });
});
