import { describe, expect, it } from 'vitest';
import { NAV_ITEMS, NAV_SHORTCUTS, isNavItemActive } from './navigation.ts';

function ativos(pathname: string, search = ''): string[] {
  return NAV_ITEMS.filter((i) => isNavItemActive(i, { pathname, search })).map((i) => i.nome);
}

describe('navegação', () => {
  it('acende um item por vez, separando Lições e Arsenal', () => {
    expect(ativos('/')).toEqual(['Início']);
    expect(ativos('/trilhas')).toEqual(['Lições da grade']);
    expect(ativos('/trilhas', '?trilha=arsenal')).toEqual(['Arsenal']);
    expect(ativos('/trilhas', '?trilha=web-1')).toEqual(['Lições da grade']);
    expect(ativos('/lab', '?aba=web')).toEqual(['Laboratório']);
    expect(ativos('/licao/A2.1')).toEqual([]);
  });

  it('não repete rota e mantém poucos atalhos no topo', () => {
    expect(new Set(NAV_ITEMS.map((i) => i.rota)).size).toBe(NAV_ITEMS.length);
    expect(NAV_SHORTCUTS.length).toBeLessThanOrEqual(5);
  });
});
