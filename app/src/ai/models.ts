/**
 * Escolha de modelo por papel. O catálogo da NVIDIA muda com o tempo, então a lista de
 * preferência é casada com a lista REAL da sua conta (/v1/models); se nenhum preferido
 * existir, uma heurística escolhe o melhor modelo de texto disponível.
 *
 * A ordem abaixo foi MEDIDA em 11/12/2026 com 14 tarefas do próprio app (negação, função
 * inventada, pedido de cola, erro do gcc, pistas, crase, JSON) e, para o revisor, com 15
 * respostas certas e 15 com erro plantado:
 * - nemotron-3-ultra-550b: 14/14 em ~6 s; como revisor, 30/30.
 * - nemotron-3.5-super-vl-120b: 13/14 em ~6 s (errou crase); como revisor, 30/30 em ~3 s.
 * - minimax-m3.1-flash: 14/14 em ~9 s, mas bate no limite de pedidos com facilidade.
 * - inkling-2-mini: 13/14 em ~3 s; como revisor, 30/30 em ~2 s. Não é da NVIDIA, então erra
 *   diferente dos nemotron: por isso é o segundo revisor, que confirma o erro.
 * - step-5-preview: 14/14 em ~17 s; como revisor, 29/30, mas às vezes pensa por mais de 1 min.
 * - nemotron-3.5-bolt-e4b: 13/14 em ~1 s, com respostas mais secas.
 * Evitados: nemotron-3.5-lightning (deixou passar 10 de 15 erros e entregou a resposta nas
 * pistas) e nemotron-3-nano-omni (aceitou função que não existe e deu o código completo).
 */

export type AiRole = 'rapido' | 'codigo' | 'raciocinio';

export const ROLE_LABEL: Record<AiRole, string> = {
  rapido: 'Rápido (explicações e chat)',
  codigo: 'Código (erros de C e pistas)',
  raciocinio: 'Raciocínio (revisor e avaliação)',
};

const PREFERENCES: Record<AiRole, string[]> = {
  rapido: [
    'nvidia/nemotron-3-ultra-550b-a55b',
    'minimaxai/minimax-m3.1-flash',
    'nvidia/nemotron-3.5-super-vl-120b-a12b',
    'stepfun-ai/step-5-preview',
    'nvidia/nemotron-3.5-bolt-e4b',
    'meta/llama-3.3-70b-instruct',
    'nvidia/llama-3.3-nemotron-super-49b-v1.5',
    'nvidia/llama-3.3-nemotron-super-49b-v1',
    'meta/llama-4-maverick-17b-128e-instruct',
    'mistralai/mistral-medium-3-instruct',
    'meta/llama-3.1-70b-instruct',
    'google/gemma-3-27b-it',
  ],
  codigo: [
    'nvidia/nemotron-3-ultra-550b-a55b',
    'nvidia/nemotron-3.5-super-vl-120b-a12b',
    'minimaxai/minimax-m3.1-flash',
    'stepfun-ai/step-5-preview',
    'nvidia/nemotron-3.5-bolt-e4b',
    'qwen/qwen3-coder-480b-a35b-instruct',
    'deepseek-ai/deepseek-v3.1',
    'qwen/qwen2.5-coder-32b-instruct',
    'meta/llama-3.3-70b-instruct',
  ],
  raciocinio: [
    'nvidia/nemotron-3.5-super-vl-120b-a12b',
    'thinkingmachines/inkling-2-mini',
    'nvidia/nemotron-3-ultra-550b-a55b',
    'stepfun-ai/step-5-preview',
    'minimaxai/minimax-m3.1-flash',
    'deepseek-ai/deepseek-r1-0528',
    'openai/gpt-oss-120b',
    'qwen/qwen3-235b-a22b',
    'deepseek-ai/deepseek-r1',
    'qwen/qwq-32b',
    'nvidia/llama-3.1-nemotron-ultra-253b-v1',
    'meta/llama-3.3-70b-instruct',
  ],
};

/** Reprovados na prova acima: só entram se você escolher à mão nas Configurações. */
const AVOID = /(nemotron-3\.5-lightning|nemotron-3-nano-omni)/i;

/** Modelos que não conversam em texto (embeddings, visão pura, áudio, segurança, imagem…). */
const NOT_CHAT =
  /(embed|rerank|retriev|guard|safety|reward|vision|vlm|clip|starcoder|decider|gliner|translate|parse|ocr|whisper|asr|tts|audio|speech|image|flux|sdxl|diffusion|cosmos|bge|e5-|deplot|neva|fuyu|kosmos|paligemma|vila|riva|canary|parakeet|pii|topic-control|jailbreak|detector|calibration|nemoretriever|streampetr|bevformer|sparsedrive|molmim|esm|diffdock|genmol|alphafold|evo2|msa|proteinmpnn|rfdiffusion)/i;

function sizeScore(id: string): number {
  const m = /(\d+(?:\.\d+)?)([bt])\b/i.exec(id);
  const billions = m ? Number(m[1]) * (m[2].toLowerCase() === 't' ? 1000 : 1) : 8;
  return Math.log2(Math.max(1, billions));
}

export function heuristicScore(role: AiRole, id: string): number {
  let score = sizeScore(id);
  if (/instruct|chat|-it\b/i.test(id)) score += 1.5;
  if (role === 'codigo' && /coder|code/i.test(id)) score += 4;
  if (role === 'raciocinio' && /r1|qwq|reason|think|gpt-oss|nemotron-ultra/i.test(id)) score += 4;
  if (role === 'rapido' && /r1|qwq|think/i.test(id)) score -= 3; // pensar demais deixa o chat lento
  if (/base\b|-base-/i.test(id)) score -= 5;
  return score;
}

/**
 * Candidatos em ordem de tentativa (o orquestrador cai para o próximo se um falhar).
 * `override` é a escolha manual do aluno nas Configurações.
 */
export function resolveCandidates(role: AiRole, available: string[], override?: string | null, max = 4): string[] {
  const set = new Set(available);
  const out: string[] = [];
  const push = (id: string) => {
    if (set.has(id) && !out.includes(id)) out.push(id);
  };
  if (override) push(override);
  for (const id of PREFERENCES[role]) push(id);
  const rest = available
    .filter((id) => !NOT_CHAT.test(id) && !AVOID.test(id) && !out.includes(id))
    .sort((a, b) => heuristicScore(role, b) - heuristicScore(role, a));
  for (const id of rest) {
    if (out.length >= max) break;
    out.push(id);
  }
  return out.slice(0, max);
}

export function isChatModel(id: string): boolean {
  return !NOT_CHAT.test(id);
}
