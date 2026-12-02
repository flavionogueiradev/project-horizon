import type { BeecrowdProblem } from '../schemas/beecrowd.schema.ts';

export interface SurgicalPromptInput {
  problem: BeecrowdProblem;
  camadaMaximaAberta: 0 | 1 | 2 | 3;
  trechoCodigo: string;
  sintoma: string;
  saidaObtida: string;
}

export interface MultiTrailSurgicalPromptInput {
  trilha: 'c' | 'logica' | 'web' | 'git';
  referencia: string;
  objetivo: string;
  trecho: string;
  duvida: string;
}

export interface SurgicalPromptOutput {
  prompt: string;
  lineCount: number;
  estimatedTokens: number;
}

export function buildSurgicalPrompt(input: SurgicalPromptInput): SurgicalPromptOutput {
  const codeTrimmed = input.trechoCodigo.trim();
  const lines = codeTrimmed ? codeTrimmed.split(/\r?\n/) : [];
  const lineCount = lines.length;
  const saida = input.saidaObtida.trim() || 'não informada';

  const prompt = [
    `Problema: Beecrowd ${input.problem.id} (${input.problem.titulo}) em C.`,
    `Conceito-alvo: ${input.problem.conceitoPrincipal}.`,
    `Dica já vista até camada ${input.camadaMaximaAberta}/3.`,
    `Objetivo: me dê APENAS 1 pista lógica ou aponte qual caso de borda estou errando, sem entregar o código pronto.`,
    `Meu trecho com dúvida (${lineCount} linhas):`,
    '```c',
    codeTrimmed || '// (cole aqui apenas as linhas em que você travou)',
    '```',
    `O que aconteceu no meu teste / Beecrowd: ${input.sintoma} (${saida}).`,
  ].join('\n');

  const estimatedTokens = Math.max(1, Math.ceil(prompt.length / 4));

  return { prompt, lineCount, estimatedTokens };
}

const TRAIL_LABEL: Record<MultiTrailSurgicalPromptInput['trilha'], { name: string; lang: string }> = {
  c: { name: 'Algoritmos I (C)', lang: 'c' },
  logica: { name: 'Lógica Aplicada', lang: 'text' },
  web: { name: 'Web I (HTML/CSS/JS)', lang: 'html' },
  git: { name: 'Git / GitHub', lang: 'bash' },
};

export function buildMultiTrailSurgicalPrompt(
  input: MultiTrailSurgicalPromptInput,
): SurgicalPromptOutput {
  const snippet = input.trecho.trim();
  const lines = snippet ? snippet.split(/\r?\n/) : [];
  const lineCount = lines.length;
  const meta = TRAIL_LABEL[input.trilha];

  const prompt = [
    `Trilha: ${meta.name} • Ref: ${input.referencia}.`,
    `Objetivo: ${input.objetivo}.`,
    `Regra: responda com APENAS 1 pista curta, sem entregar a resposta completa.`,
    `Trecho (${lineCount} linhas):`,
    `\`\`\`${meta.lang}`,
    snippet || '(sem trecho colado)',
    '```',
    `Minha dúvida pontual: ${input.duvida.trim() || 'não sei onde está o erro lógico'}.`,
  ].join('\n');

  const estimatedTokens = Math.max(1, Math.ceil(prompt.length / 4));
  return { prompt, lineCount, estimatedTokens };
}
