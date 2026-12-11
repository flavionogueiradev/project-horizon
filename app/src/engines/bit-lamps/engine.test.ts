import { describe, expect, it } from 'vitest';
import {
  bitsToDecimal,
  buildPowersSumExpression,
  checkBitLampsMission,
  createEmptyBits,
  decimalToBits,
  formatBinaryByte,
  formatHexByte,
  toggleBitAt,
  type BitTuple8,
} from './engine.ts';

describe('Motor bit-lamps', () => {
  it('converte bytes clássicos entre binário, decimal e hexadecimal', () => {
    const b0: BitTuple8 = [0, 0, 0, 0, 0, 0, 0, 0];
    expect(bitsToDecimal(b0)).toBe(0);
    expect(formatHexByte(0)).toBe('00');
    expect(buildPowersSumExpression(b0)).toBe('0');

    const b255: BitTuple8 = [1, 1, 1, 1, 1, 1, 1, 1];
    expect(bitsToDecimal(b255)).toBe(255);
    expect(formatHexByte(255)).toBe('FF');

    const b13: BitTuple8 = [0, 0, 0, 0, 1, 1, 0, 1];
    expect(bitsToDecimal(b13)).toBe(13);
    expect(formatHexByte(13)).toBe('0D');
    expect(buildPowersSumExpression(b13)).toBe('8 + 4 + 1 = 13');

    const b166: BitTuple8 = [1, 0, 1, 0, 0, 1, 1, 0];
    expect(bitsToDecimal(b166)).toBe(166);
    expect(formatHexByte(166)).toBe('A6');
    expect(buildPowersSumExpression(b166)).toBe('128 + 32 + 4 + 2 = 166');
  });

  it('alterna bit individual de forma imutável e valida missão', () => {
    const initial = createEmptyBits();
    const step1 = toggleBitAt(initial, 4); // +8
    const step2 = toggleBitAt(step1, 5); // +4
    const step3 = toggleBitAt(step2, 7); // +1 = 13

    expect(initial).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(formatBinaryByte(step3)).toBe('00001101');
    expect(decimalToBits(13)).toEqual(step3);

    const mission = {
      id: 'm1',
      titulo: 'Forme 13',
      enunciado: 'Acenda 13',
      alvoDecimal: 13,
      exibirAlvoEm: 'decimal' as const,
      dicaPotencias: 'Use 8 + 4 + 1.',
    };

    const wrongFirst = checkBitLampsMission(step2, mission);
    expect(wrongFirst.ok).toBe(false);
    expect(wrongFirst.feedback).not.toContain('Use 8 + 4 + 1.');

    const wrongRevealed = checkBitLampsMission(step2, mission, { revealHint: true });
    expect(wrongRevealed.ok).toBe(false);
    expect(wrongRevealed.feedback).toContain('Use 8 + 4 + 1.');

    expect(checkBitLampsMission(step3, mission).ok).toBe(true);
  });
});
