/**
 * Confere os exercícios de C do Laboratório com gcc de verdade:
 *  - a solução de referência precisa ser ACEITA em todos os testes;
 *  - o código inicial precisa compilar (o aluno começa de algo que roda).
 * Uso: npm run verify:lab   (sem gcc instalado, avisa e sai sem erro; --strict falha)
 */
import process from 'node:process';
import { compileAndRun, detectGcc } from '../server/c-runner.ts';
import { LAB_C_EXERCISES, resolveLabTest } from '../src/content/lab/c-exercises.ts';
import { judgeOutput } from '../src/engines/judge/engine.ts';

const STRICT = process.argv.includes('--strict');

async function main() {
  const gcc = await detectGcc();
  if (!gcc) {
    console.warn('[verify-lab] gcc não encontrado — conferência pulada.');
    process.exit(STRICT ? 1 : 0);
  }
  console.log(`[verify-lab] ${gcc.version}`);

  const falhas: string[] = [];
  for (const ex of LAB_C_EXERCISES) {
    const testes = ex.testes.map(resolveLabTest);
    const ref = await compileAndRun({
      code: ex.solucao,
      stdins: testes.map((t) => t.entrada),
      timeLimitMs: 2000,
    });
    if ('error' in ref) {
      falhas.push(`${ex.id}: ${ref.error}`);
      continue;
    }
    if (!ref.compile.ok) {
      falhas.push(`${ex.id}: solução não compila\n${ref.compile.stderr}`);
      continue;
    }
    if (/warning:/.test(ref.compile.stderr)) {
      falhas.push(`${ex.id}: solução gera aviso do gcc\n${ref.compile.stderr}`);
    }
    ref.runs.forEach((run, i) => {
      const teste = testes[i];
      const veredito = judgeOutput(run, teste.saida);
      if (veredito.verdict !== 'aceito') {
        falhas.push(
          `${ex.id} / ${teste.nome}: ${veredito.titulo} — ${veredito.explicacao}\n  obtido:   ${JSON.stringify(run.stdout.slice(0, 300))}\n  esperado: ${JSON.stringify(teste.saida.slice(0, 300))}`,
        );
      }
    });

    const inicial = await compileAndRun({ code: ex.codigoInicial, stdins: [''], timeLimitMs: 1000 });
    if ('error' in inicial || !inicial.compile.ok) {
      falhas.push(`${ex.id}: código inicial não compila`);
    }
    const tempos = ref.runs.map((r) => r.ms);
    console.log(`  ${ex.id} ok (${ref.runs.length} testes, maior tempo ${Math.max(...tempos)} ms)`);
  }

  if (falhas.length > 0) {
    console.error(`\n[verify-lab] ${falhas.length} problema(s):\n- ${falhas.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`[verify-lab] ${LAB_C_EXERCISES.length} exercícios conferidos com gcc real.`);
}

void main();
