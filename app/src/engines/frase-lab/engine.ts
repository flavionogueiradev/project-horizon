import type { FraseLabMission } from '../../schemas/challenge.schema.ts';

export const LACUNA = '___';

export interface FraseToken {
  /** Texto exibido (com pontuação). */
  texto: string;
  /** Palavra sem pontuação nas bordas, usada para comparar. */
  palavra: string;
}

const EDGE_PUNCT = /^[\s"'“”‘’«»([{]+|[\s"'“”‘’«»)\]}.,;:!?…]+$/g;

export function normalizarPalavra(raw: string): string {
  return raw.replace(EDGE_PUNCT, '').trim().toLowerCase();
}

/** Quebra a frase em palavras clicáveis, preservando a pontuação para exibição. */
export function tokenizarFrase(frase: string): FraseToken[] {
  return frase
    .split(/\s+/)
    .filter(Boolean)
    .map((texto) => ({ texto, palavra: normalizarPalavra(texto) }));
}

export function contarLacunas(frase: string): number {
  return frase.split(LACUNA).length - 1;
}

/** Monta a frase final com a forma escolhida (na lacuna ou no lugar da palavra errada). */
export function montarFraseCorrigida(mission: FraseLabMission, escolha: string): string {
  if (mission.modo === 'escolher-forma') {
    return mission.frase.replace(LACUNA, escolha);
  }
  const alvo = normalizarPalavra(mission.trechoErrado ?? '');
  let trocou = false;
  return tokenizarFrase(mission.frase)
    .map((t) => {
      if (trocou || t.palavra !== alvo) return t.texto;
      trocou = true;
      const inicio = t.texto.match(/^[^\p{L}\p{N}]*/u)?.[0] ?? '';
      const fim = t.texto.match(/[^\p{L}\p{N}]*$/u)?.[0] ?? '';
      const primeiraMaiuscula = /^\p{Lu}/u.test(t.texto.slice(inicio.length));
      const corpo = primeiraMaiuscula
        ? escolha.charAt(0).toLocaleUpperCase('pt-BR') + escolha.slice(1)
        : escolha;
      return `${inicio}${corpo}${fim}`;
    })
    .join(' ');
}

export interface FraseLabStepResult {
  ok: boolean;
  feedback: string;
}

/** Passo 1 do modo achar-erro: a palavra clicada é a errada? */
export function avaliarPalavraClicada(
  mission: FraseLabMission,
  tokenIndex: number,
): FraseLabStepResult {
  const tokens = tokenizarFrase(mission.frase);
  const token = tokens[tokenIndex];
  if (!token) return { ok: false, feedback: 'Escolha uma palavra da frase.' };
  const ok = token.palavra === normalizarPalavra(mission.trechoErrado ?? '');
  return ok
    ? { ok: true, feedback: 'Isso! Essa é a palavra com problema. Agora escolha a forma correta.' }
    : {
        ok: false,
        feedback: `"${token.palavra}" está certa aqui. Releia a frase inteira e procure outra palavra.`,
      };
}

/** Passo final: a forma escolhida é a correta? */
export function avaliarEscolha(mission: FraseLabMission, escolha: string): FraseLabStepResult {
  if (escolha === mission.correta) {
    return { ok: true, feedback: mission.explicacao };
  }
  return {
    ok: false,
    feedback: `Com "${escolha}" a frase continua errada. Pense na regra antes de tentar de novo.`,
  };
}

/** Uma missão é pré-resolvida se a frase original já estiver correta. */
export function missaoJaResolvida(mission: FraseLabMission): boolean {
  if (mission.modo === 'escolher-forma') return false;
  return normalizarPalavra(mission.trechoErrado ?? '') === normalizarPalavra(mission.correta);
}
