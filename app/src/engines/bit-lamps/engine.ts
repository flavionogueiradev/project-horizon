import type { BitLampsMission } from '../../schemas/challenge.schema.ts';

export type BitValue = 0 | 1;
export type BitTuple8 = [
  BitValue,
  BitValue,
  BitValue,
  BitValue,
  BitValue,
  BitValue,
  BitValue,
  BitValue,
];

export const BIT_WEIGHTS: readonly number[] = [128, 64, 32, 16, 8, 4, 2, 1];

export function createEmptyBits(): BitTuple8 {
  return [0, 0, 0, 0, 0, 0, 0, 0];
}

export function bitsToDecimal(bits: readonly BitValue[]): number {
  let total = 0;
  for (let i = 0; i < 8; i++) {
    if (bits[i] === 1) {
      total += BIT_WEIGHTS[i];
    }
  }
  return total;
}

export function decimalToBits(n: number): BitTuple8 {
  const clamped = Math.max(0, Math.min(255, Math.floor(n)));
  const bits = BIT_WEIGHTS.map((w) => ((clamped & w) !== 0 ? 1 : 0)) as BitTuple8;
  return bits;
}

export function formatHexByte(n: number): string {
  const clamped = Math.max(0, Math.min(255, Math.floor(n)));
  return clamped.toString(16).toUpperCase().padStart(2, '0');
}

export function formatBinaryByte(bits: readonly BitValue[]): string {
  return bits.slice(0, 8).join('');
}

export function toggleBitAt(bits: BitTuple8, index: number): BitTuple8 {
  if (index < 0 || index >= 8) return bits;
  const copy = [...bits] as BitTuple8;
  copy[index] = copy[index] === 1 ? 0 : 1;
  return copy;
}

export function buildPowersSumExpression(bits: readonly BitValue[]): string {
  const active = BIT_WEIGHTS.filter((_, i) => bits[i] === 1);
  if (active.length === 0) return '0';
  const sum = active.reduce((acc, w) => acc + w, 0);
  return `${active.join(' + ')} = ${sum}`;
}

export function checkBitLampsMission(
  bits: readonly BitValue[],
  mission: BitLampsMission,
  options?: { revealHint?: boolean },
): {
  ok: boolean;
  currentDecimal: number;
  feedback: string;
} {
  const currentDecimal = bitsToDecimal(bits);
  if (currentDecimal === mission.alvoDecimal) {
    return {
      ok: true,
      currentDecimal,
      feedback: `Exato! ${formatBinaryByte(bits)}₂ = ${currentDecimal}₁₀ = 0x${formatHexByte(currentDecimal)}.`,
    };
  }

  const diff = mission.alvoDecimal - currentDecimal;
  const revealHint = options?.revealHint ?? false;
  const hint =
    diff > 0
      ? revealHint
        ? `Faltam ${diff} unidade(s). ${mission.dicaPotencias}`
        : `Faltam ${diff} unidade(s). Ligue lâmpadas maiores à esquerda ou some potências de 2.`
      : revealHint
        ? `Passou ${Math.abs(diff)} unidade(s). ${mission.dicaPotencias}`
        : `Passou ${Math.abs(diff)} unidade(s). Desligue alguma lâmpada maior e ajuste os bits.`;

  return {
    ok: false,
    currentDecimal,
    feedback: hint,
  };
}
