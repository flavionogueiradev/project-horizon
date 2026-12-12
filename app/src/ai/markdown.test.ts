import { describe, expect, it } from 'vitest';
import { cleanLatex, parseMarkdown } from './markdown.ts';

describe('parseMarkdown', () => {
  it('lê tabela-verdade e ignora a linha separadora', () => {
    expect(parseMarkdown('Veja:\n| p | q | p → q |\n|---|:-:|---|\n| V | F | **F** |\n| F | F | V |\n\nFim.')).toEqual([
      { kind: 'paragraph', lines: ['Veja:'] },
      { kind: 'table', head: ['p', 'q', 'p → q'], rows: [['V', 'F', '**F**'], ['F', 'F', 'V']] },
      { kind: 'paragraph', lines: ['Fim.'] },
    ]);
  });

  it('separa a frase de cima da lista e guarda subitens e continuação', () => {
    const [p, list] = parseMarkdown('Erros comuns:\n- esquecer o &\n  na leitura\n  - só em int e double\n- trocar = por ==');
    expect(p).toEqual({ kind: 'paragraph', lines: ['Erros comuns:'] });
    expect(list).toEqual({
      kind: 'list',
      ordered: false,
      start: 1,
      items: [
        { text: 'esquecer o & na leitura', sub: ['só em int e double'] },
        { text: 'trocar = por ==', sub: [] },
      ],
    });
  });

  it('continua a numeração depois de um bloco de código recuado', () => {
    const blocks = parseMarkdown('1. Leia:\n   ```c\n   scanf("%d", &n);\n   ```\n2. Some.');
    expect(blocks[1]).toEqual({ kind: 'code', lang: 'c', code: 'scanf("%d", &n);' });
    expect(blocks[2]).toMatchObject({ kind: 'list', ordered: true, start: 2 });
  });

  it('aguenta texto pela metade (bloco de código e tabela chegando)', () => {
    expect(parseMarkdown('```c\nint x')).toEqual([{ kind: 'code', lang: 'c', code: 'int x' }]);
    expect(parseMarkdown('| p | q |')).toEqual([{ kind: 'table', head: ['p', 'q'], rows: [] }]);
    expect(parseMarkdown('')).toEqual([]);
  });

  it('não confunde || do C com tabela', () => {
    expect(parseMarkdown('Use x < 0 || x > 10 no if.')).toEqual([{ kind: 'paragraph', lines: ['Use x < 0 || x > 10 no if.'] }]);
  });
});

describe('cleanLatex', () => {
  it('troca comandos por símbolos', () => {
    expect(cleanLatex('A negação de $p \\land q$ é $\\neg p \\lor \\neg q$.')).toBe('A negação de p ∧ q é ¬p ∨ ¬q.');
    expect(cleanLatex('\\(\\frac{n(n+1)}{2}\\) e $O(n^2)$')).toBe('n(n+1)/2 e O(n²)');
    expect(cleanLatex('$\\frac{a + b}{2}$ e $\\sqrt{x}$')).toBe('(a + b)/2 e √x');
    expect(cleanLatex('Como p \\rightarrow q')).toBe('Como p → q');
  });

  it('não mexe em dinheiro nem em código', () => {
    expect(cleanLatex('Custa R$ 100,00 e R$ 50,00.')).toBe('Custa R$ 100,00 e R$ 50,00.');
    expect(cleanLatex('Use `"\\n"` e:\n```c\nprintf("%d\\n", x);\n```')).toBe('Use `"\\n"` e:\n```c\nprintf("%d\\n", x);\n```');
  });
});
