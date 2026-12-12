import { describe, expect, it } from 'vitest';
import trails from '../trails.json';
import { LAB_C_EXERCISES, resolveLabTest } from './c-exercises.ts';

const lessonIds = new Set(
  (trails as { catalogMeta: { id: string }[] }).catalogMeta.map((m) => m.id),
);

describe('exercícios de C do Laboratório', () => {
  it('têm ids únicos no formato Cnn', () => {
    const ids = LAB_C_EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^C\d{2}$/);
  });

  it('apontam para lições que existem', () => {
    for (const ex of LAB_C_EXERCISES) expect(lessonIds.has(ex.licaoRef), ex.id).toBe(true);
  });

  it('têm de 1 a 12 testes, pelo menos um visível, e saídas terminando em \\n', () => {
    for (const ex of LAB_C_EXERCISES) {
      expect(ex.testes.length, ex.id).toBeGreaterThanOrEqual(1);
      expect(ex.testes.length, ex.id).toBeLessThanOrEqual(12);
      expect(ex.testes.some((t) => !t.borda), ex.id).toBe(true);
      for (const t of ex.testes) {
        expect(resolveLabTest(t).saida.endsWith('\n'), `${ex.id} ${t.nome}`).toBe(true);
      }
    }
  });

  it('geram testes de carga escondidos, sempre iguais e dentro dos limites do servidor', () => {
    const carga = LAB_C_EXERCISES.flatMap((ex) => ex.testes.filter((t) => t.gerar).map((t) => ({ ex, t })));
    expect(carga.length).toBeGreaterThan(5);
    for (const { ex, t } of carga) {
      const a = resolveLabTest(t);
      const b = resolveLabTest(t);
      expect(a.borda, `${ex.id} ${t.nome}`).toBe(true);
      expect(a.entrada === b.entrada && a.saida === b.saida, `${ex.id} ${t.nome}`).toBe(true);
      expect(a.entrada.length, `${ex.id} ${t.nome}`).toBeLessThan(4_000_000);
      expect(a.saida.length, `${ex.id} ${t.nome}`).toBeLessThan(64 * 1024);
    }
  });

  it('cobrem as 12 lições do Arsenal', () => {
    const cobertas = new Set(LAB_C_EXERCISES.map((e) => e.licaoRef).filter((id) => id.startsWith('AR')));
    expect(cobertas.size).toBe(12);
  });

  it('trazem main e return 0 no código inicial e na solução', () => {
    for (const ex of LAB_C_EXERCISES) {
      for (const code of [ex.codigoInicial, ex.solucao]) {
        expect(code, ex.id).toContain('int main(void)');
        expect(code, ex.id).toContain('return 0;');
      }
    }
  });
});
