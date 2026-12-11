import { describe, expect, it } from 'vitest';
import type { FraseLabMission } from '../../schemas/challenge.schema.ts';
import {
  avaliarEscolha,
  avaliarPalavraClicada,
  contarLacunas,
  missaoJaResolvida,
  montarFraseCorrigida,
  tokenizarFrase,
} from './engine.ts';

const acharErro: FraseLabMission = {
  id: 'm1',
  titulo: 'Fazer impessoal',
  enunciado: 'Ache o erro.',
  modo: 'achar-erro',
  frase: 'Fazem dois anos que estudo C.',
  trechoErrado: 'Fazem',
  opcoes: ['Faz', 'Fazem'],
  correta: 'Faz',
  explicacao: 'Fazer indicando tempo é impessoal.',
};

const escolher: FraseLabMission = {
  id: 'm2',
  titulo: 'Crase',
  enunciado: 'Complete.',
  modo: 'escolher-forma',
  frase: 'Vou ___ biblioteca amanhã.',
  opcoes: ['a', 'à', 'há'],
  correta: 'à',
  explicacao: 'Ir a + a biblioteca = à.',
};

describe('frase-lab engine', () => {
  it('tokeniza sem pontuação nas bordas', () => {
    const tokens = tokenizarFrase('Olá, mundo!');
    expect(tokens.map((t) => t.palavra)).toEqual(['olá', 'mundo']);
    expect(tokens[0].texto).toBe('Olá,');
  });

  it('identifica a palavra errada pelo índice', () => {
    expect(avaliarPalavraClicada(acharErro, 0).ok).toBe(true);
    expect(avaliarPalavraClicada(acharErro, 1).ok).toBe(false);
  });

  it('avalia a forma escolhida sem ignorar acento', () => {
    expect(avaliarEscolha(escolher, 'à').ok).toBe(true);
    expect(avaliarEscolha(escolher, 'a').ok).toBe(false);
  });

  it('monta a frase corrigida preservando maiúscula e pontuação', () => {
    expect(montarFraseCorrigida(acharErro, 'faz')).toBe('Faz dois anos que estudo C.');
    expect(montarFraseCorrigida(escolher, 'à')).toBe('Vou à biblioteca amanhã.');
  });

  it('conta lacunas e detecta missão pré-resolvida', () => {
    expect(contarLacunas(escolher.frase)).toBe(1);
    expect(missaoJaResolvida(acharErro)).toBe(false);
    expect(missaoJaResolvida({ ...acharErro, correta: 'Fazem' })).toBe(true);
  });
});
