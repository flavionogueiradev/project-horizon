/**
 * Audita o que `npm run validate:content` não enxerga: se o C ensinado compila e faz o que
 * o gabarito diz, e se as alternativas entregam a resposta pelo formato.
 *
 * Só lê o conteúdo; não altera nada. Rode de dentro de app/:
 *   npx tsx ../.claude/skills/horizon-auditoria-conteudo/scripts/auditar-conteudo.mts
 *   ... A2.4              → só uma lição (vale para desafios, missões e questões de chefão dela)
 *   ... --pistas          → só o viés das alternativas (não usa gcc)
 *   ... --detalhes        → mostra também as conferências manuais
 *
 * ERRO     = o gcc contradiz o conteúdo. Corrija ou justifique.
 * CONFERIR = o script não consegue decidir sozinho (trecho incompleto, resposta em prosa).
 * Saída 1 se houver ERRO.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { compileAndRun, detectGcc, type CRunResult } from '../../../../app/server/c-runner.ts';

const CONTEUDO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../app/src/content',
);
const args = process.argv.slice(2);
const SO_PISTAS = args.includes('--pistas');
const DETALHES = args.includes('--detalhes');
const LICAO = args.find((a) => !a.startsWith('--'));

// O conteúdo já passou pelo Zod em validate:content; aqui basta ler os campos.
type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const erros: string[] = [];
const conferir: string[] = [];
let verificados = 0;

const ler = (arquivo: string): Json => JSON.parse(fs.readFileSync(arquivo, 'utf8'));
const listar = (pasta: string): string[] =>
  fs
    .readdirSync(path.join(CONTEUDO, pasta), { recursive: true })
    .map(String)
    .filter((f) => f.endsWith('.json'))
    .map((f) => path.join(CONTEUDO, pasta, f));
const daLicao = (id: string) => !LICAO || id === LICAO;
const limpar = (t: string) => t.replace(/\r/g, '').trim();
const primeiraLinhaDeErro = (stderr: string) =>
  stderr.split('\n').find((l) => /error:/.test(l))?.replace(/^main\.c:/, '') ?? stderr.slice(0, 160);

const CABECALHOS = ['stdio.h', 'time.h', 'stdlib.h', 'string.h', 'math.h', 'ctype.h', 'stdbool.h', 'limits.h'];

/**
 * Trechos didáticos não têm main: embrulha, mantendo os #include no topo. Se há main mas
 * nenhum #include, o trecho os omitiu por brevidade; se há algum, o programa tem de se bastar.
 */
function montar(codigo: string, declaracoes: string[] = []): string {
  if (/\bmain\s*\(/.test(codigo)) {
    if (/^\s*#\s*include/m.test(codigo)) return codigo;
    return `${CABECALHOS.map((h) => `#include <${h}>`).join('\n')}\n${codigo}`;
  }
  const linhas = codigo.split('\n');
  const includes = linhas.filter((l) => /^\s*#/.test(l));
  const corpo = linhas.filter((l) => !/^\s*#/.test(l));
  return [
    ...CABECALHOS.map((h) => `#include <${h}>`),
    ...includes,
    'int main(void) {',
    ...declaracoes,
    ...corpo,
    'return 0;',
    '}',
    '',
  ].join('\n');
}

interface Execucao {
  res: CRunResult;
  /** Variáveis que o trecho usa sem declarar: o resultado deixa de ser confiável. */
  supostas: string[];
  estavel: boolean;
}

async function executar(codigo: string, stdin = ''): Promise<Execucao> {
  const supostas = new Map<string, string>();
  for (let tentativa = 0; ; tentativa++) {
    const res = await compileAndRun({
      code: montar(codigo, [...supostas.values()]),
      // Duas vezes: saída que muda entre execuções denuncia variável não inicializada.
      stdins: [stdin, stdin],
      timeLimitMs: 2000,
    });
    if ('error' in res) throw new Error(res.error);
    const faltam = [...res.compile.stderr.matchAll(/['‘](\w+)['’] undeclared/g)].map((m) => m[1]);
    const novas = faltam.filter((v) => !supostas.has(v));
    if (res.compile.ok || novas.length === 0 || tentativa >= 5 || /\bmain\s*\(/.test(codigo)) {
      const estavel = res.runs[0]?.stdout === res.runs[1]?.stdout;
      return { res, supostas: [...supostas.keys()], estavel };
    }
    for (const v of novas) {
      const matriz = new RegExp(`\\b${v}\\s*\\[[^\\]]*\\]\\s*\\[`).test(codigo);
      const vetor = new RegExp(`\\b${v}\\s*\\[`).test(codigo);
      supostas.set(v, `int ${v}${matriz ? '[100][100]' : vetor ? '[1000]' : ''} = {0};`);
    }
  }
}

/** Devolve a execução se compilou; senão registra e devolve null. */
async function exigirCompilar(onde: string, codigo: string, stdin = ''): Promise<Execucao | null> {
  verificados++;
  const exec = await executar(codigo, stdin);
  if (exec.res.compile.ok) return exec;
  const msg = `${onde}: não compila → ${primeiraLinhaDeErro(exec.res.compile.stderr)}`;
  const completo = /\bmain\s*\(/.test(codigo);
  const abreviado = /\.\.\.|…/.test(codigo);
  // Variável suposta pode ter o tipo errado, mas sintaxe quebrada não depende do recorte.
  const sintaxe = /error: (expected|stray|'else' without)/.test(exec.res.compile.stderr);
  if (completo || (!abreviado && (exec.supostas.length === 0 || sintaxe))) erros.push(msg);
  else conferir.push(`${msg} (trecho incompleto)`);
  return null;
}

async function auditarPredict(onde: string, p: Json): Promise<void> {
  const { res, supostas, estavel } = await executar(p.codigo);
  verificados++;
  const esperada = limpar(p.respostaEsperada);
  if (!res.compile.ok) {
    if (!/erro|compil/i.test(esperada)) {
      conferir.push(`${onde}: não compila, mas a resposta é "${esperada}" → ${primeiraLinhaDeErro(res.compile.stderr)}`);
    }
    return;
  }
  const run = res.runs[0];
  const saida = limpar(run.stdout);
  if (saida === esperada && supostas.length === 0) return;
  const outra = (p.alternativas ?? []).find((a: string) => limpar(a) === saida);
  const confiavel = supostas.length === 0 && estavel && !/\bscanf|fgets|getchar/.test(p.codigo) && !run.timedOut;
  if (outra && confiavel) {
    erros.push(`${onde}: gabarito diz "${esperada}", mas o programa imprime "${saida}" (que também é alternativa).`);
  } else {
    const motivo = run.timedOut ? 'não terminou em 2 s' : `imprime ${JSON.stringify(saida.slice(0, 80))}`;
    conferir.push(`${onde}: gabarito "${esperada}"; o programa ${motivo}${supostas.length ? ` (supus ${supostas.join(', ')})` : ''}.`);
  }
}

async function auditarDesafio(onde: string, d: Json): Promise<void> {
  const p = d.payload;
  if (p.linguagem !== 'c') return;
  if (d.tipo === 'predict-code') return auditarPredict(onde, p);
  if (d.tipo === 'parsons') {
    const porId = new Map<string, string>(p.blocos.map((b: Json) => [b.id, b.codigo]));
    await exigirCompilar(onde, p.ordemCorretaIds.map((id: string) => porId.get(id)).join('\n'));
    return;
  }
  if (d.tipo === 'faded-code') {
    const preencher = (troca?: { id: string; valor: string }) =>
      p.codigoComLacunas.replace(/\{\{([^{}]+)\}\}/g, (_: string, id: string) =>
        troca?.id === id
          ? troca.valor
          : p.lacunas.find((l: Json) => l.id === id).respostasAceitas[0],
      );
    const base = await exigirCompilar(onde, preencher());
    if (!base) return;
    // Toda resposta aceita precisa valer o mesmo que a principal.
    for (const l of p.lacunas) {
      for (const valor of l.respostasAceitas.slice(1)) {
        const alt = await exigirCompilar(`${onde} lacuna ${l.id}="${valor}"`, preencher({ id: l.id, valor }));
        if (alt && base.estavel && alt.estavel && alt.res.runs[0].stdout !== base.res.runs[0].stdout) {
          conferir.push(`${onde}: lacuna ${l.id}="${valor}" muda a saída em relação à resposta principal.`);
        }
      }
    }
    return;
  }
  if (d.tipo === 'bug-hunt') {
    const linhas: string[] = p.codigo.split('\n');
    const trocar = (correcao: string) =>
      linhas.map((l, i) => (i === p.linhaBug - 1 ? correcao : l)).join('\n');
    const certa = p.opcoesCorrecao[p.correcaoCorretaIndex];
    const { res } = await executar(trocar(certa));
    verificados++;
    // A correção pode vir descrita em prosa ou mexer em mais de uma linha: vira conferência.
    if (!res.compile.ok) {
      conferir.push(`${onde}: com a correção "${certa}" na linha ${p.linhaBug} não compila → ${primeiraLinhaDeErro(res.compile.stderr)}`);
    }
    if (/\berror:/.test(p.avisoGccTraduzido)) {
      const original = await executar(p.codigo);
      if (original.res.compile.ok) {
        erros.push(`${onde}: avisoGccTraduzido promete "error:", mas o código com bug compila.`);
      }
    }
  }
}

async function auditarTesteDeMesa(onde: string, m: Json): Promise<void> {
  const stdin = m.stdinExemplo && !m.stdinExemplo.startsWith('(') ? m.stdinExemplo : '';
  const exec = await exigirCompilar(onde, m.codigo, stdin);
  if (!exec) return;
  const real = limpar(exec.res.runs[0].stdout);
  const passos = limpar(m.passos.map((p: Json) => p.stdoutAdicional ?? '').join(''));
  if (real === passos) return;
  const linha = `${onde}: passos imprimem ${JSON.stringify(passos.slice(0, 100))}, o programa imprime ${JSON.stringify(real.slice(0, 100))}`;
  // Espaço/quebra de linha pode ser só o jeito de escrever o JSON; valor diferente é gabarito errado.
  const igualSemEspacos = real.replace(/\s/g, '') === passos.replace(/\s/g, '');
  const incerto = exec.supostas.length > 0 || !exec.estavel || (/\bscanf|fgets|getchar/.test(m.codigo) && !stdin);
  (igualSemEspacos || incerto ? conferir : erros).push(linha);
}

/** As telas sorteiam a ordem das opções (shuffledOptionOrder); o tamanho ainda entrega a certa. */
function auditarPistas(desafios: { onde: string; d: Json }[]): void {
  const grupos: Record<string, { maisLonga: string[]; total: number }> = {};
  for (const { onde, d } of desafios) {
    const p = d.payload;
    const ehPredict = d.tipo === 'predict-code' && p.alternativas;
    if (!ehPredict && d.tipo !== 'bug-hunt') continue;
    const opcoes: string[] = ehPredict ? p.alternativas : p.opcoesCorrecao;
    const certa = ehPredict ? opcoes.indexOf(p.respostaEsperada) : p.correcaoCorretaIndex;
    const g = (grupos[d.tipo] ??= { maisLonga: [], total: 0 });
    g.total++;
    const maiorErrada = Math.max(...opcoes.filter((_, i) => i !== certa).map((o) => o.length));
    if (opcoes[certa].length >= maiorErrada * 1.4 && opcoes[certa].length - maiorErrada >= 8) {
      g.maisLonga.push(onde);
    }
  }
  console.log('\n== Pistas nas alternativas ==');
  for (const [tipo, g] of Object.entries(grupos)) {
    const lista = g.maisLonga.length > 0 ? `: ${g.maisLonga.join(', ')}` : '';
    console.log(`${tipo}: certa bem mais longa que as erradas em ${g.maisLonga.length} de ${g.total}${lista}`);
  }
}

async function main(): Promise<void> {
  const desafios: { onde: string; d: Json }[] = [];
  for (const f of listar('challenges')) {
    for (const d of ler(f).challenges) if (daLicao(d.microLicao)) desafios.push({ onde: d.id, d });
  }
  for (const b of ler(path.join(CONTEUDO, 'sprint-bosses.json')).bosses) {
    for (const d of b.questoes) if (daLicao(d.microLicao)) desafios.push({ onde: `${b.id}/${d.id}`, d });
  }
  const licoes = listar('lessons').map(ler).filter((l) => daLicao(l.id));
  if (LICAO && licoes.length === 0) {
    console.error(`Lição "${LICAO}" não existe.`);
    process.exit(2);
  }

  if (!SO_PISTAS) {
    const gcc = await detectGcc();
    if (!gcc) {
      console.error('gcc não encontrado: só dá para rodar com --pistas. Nada de C foi conferido.');
      process.exit(2);
    }
    console.log(gcc.version);

    for (const l of licoes) {
      const we = l.praticaGuiada.workedExample;
      if (we.linguagem === 'c') await exigirCompilar(`${l.id} exemplo resolvido`, we.codigoOuExpressao);
      for (const [i, b] of l.analogia.blocosExplicativos.entries()) {
        if (b.tipo === 'codigo-comparativo') await exigirCompilar(`${l.id} bloco ${i + 1} (comparativo)`, b.codigoC);
      }
    }
    const configs = new Set(licoes.map((l) => l.simulador.configId));
    for (const f of listar('simulators')) {
      for (const c of ler(f).configs) {
        if (c.motor !== 'c-dry-run' || !configs.has(c.id)) continue;
        for (const m of c.missoes) await auditarTesteDeMesa(`${c.id}/${m.id}`, m);
      }
    }
    for (const { onde, d } of desafios) await auditarDesafio(onde, d);

    console.log(`\n== C conferido com gcc: ${verificados} trechos ==`);
    console.log(`ERRO: ${erros.length}`);
    for (const e of erros) console.log(`- ${e}`);
    console.log(`CONFERIR: ${conferir.length}${DETALHES || conferir.length === 0 ? '' : ' (use --detalhes para listar)'}`);
    if (DETALHES) for (const c of conferir) console.log(`- ${c}`);
  }
  auditarPistas(desafios);
  process.exit(erros.length > 0 ? 1 : 0);
}

await main();
