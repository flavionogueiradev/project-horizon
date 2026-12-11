import type { BeecrowdProblem } from '../schemas/beecrowd.schema.ts';

export interface SurgicalPromptInput {
  problem: BeecrowdProblem;
  camadaMaximaAberta: 0 | 1 | 2 | 3;
  trechoCodigo: string;
  sintoma: string;
  saidaObtida: string;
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
