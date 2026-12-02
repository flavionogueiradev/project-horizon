import { describe, expect, it } from 'vitest';
import { analyzeCommonCBugs, stripCommentsAndPreserveLines } from './c-linter-local.ts';

describe('c-linter-local (10 regras determinísticas 0-tokens)', () => {
  it('preserva números de linha ao remover comentários // e /* */', () => {
    const code = '// float x = 1;\n/* multi\nfloat y = 2;\n*/\nint a = 0;\nprintf("%d\\n", a);';
    const stripped = stripCommentsAndPreserveLines(code);
    expect(stripped.split('\n')).toHaveLength(code.split('\n').length);
    expect(analyzeCommonCBugs(code)).toHaveLength(0);
  });

  it('detecta todas as 10 armadilhas clássicas em C', () => {
    const r1 = analyzeCommonCBugs('int x;\nscanf("%d", x);\nprintf("%d\\n", x);');
    expect(r1.some((a) => a.ruleId === 'scanf-missing-ampersand' && a.line === 2)).toBe(true);

    const r2 = analyzeCommonCBugs('char c;\nscanf("%c", &c);\nprintf("%c\\n", c);');
    expect(r2.some((a) => a.ruleId === 'scanf-char-buffer-newline')).toBe(true);

    const r3 = analyzeCommonCBugs('if (x = 0) {\n  printf("zero\\n");\n}');
    expect(r3.some((a) => a.ruleId === 'assignment-in-condition')).toBe(true);

    const r4 = analyzeCommonCBugs('float raio;\nprintf("%f\\n", raio);');
    expect(r4.some((a) => a.ruleId === 'float-precision-risk')).toBe(true);

    const r5 = analyzeCommonCBugs('double m = (double)(a / b);\nprintf("%.1lf\\n", m);');
    expect(r5.some((a) => a.ruleId === 'cast-after-int-division')).toBe(true);

    const r6 = analyzeCommonCBugs('printf("X = %d", x);');
    expect(r6.some((a) => a.ruleId === 'printf-missing-newline')).toBe(true);

    const r7 = analyzeCommonCBugs('if (i % 2 == 1) printf("impar\\n");');
    expect(r7.some((a) => a.ruleId === 'odd-check-negative-mod')).toBe(true);

    const r8 = analyzeCommonCBugs('if (nome == "Maria") printf("ok\\n");');
    expect(r8.some((a) => a.ruleId === 'string-equality-operator')).toBe(true);

    const r9 = analyzeCommonCBugs('switch (op) {\n  case 1:\n    x = 10;\n  case 2:\n    x = 20;\n    break;\n}');
    expect(r9.some((a) => a.ruleId === 'switch-missing-break' && a.line === 2)).toBe(true);

    const r10 = analyzeCommonCBugs('double r1 = (-b + sqrt(delta)) / 2 * a;\nprintf("%.5lf\\n", r1);');
    expect(r10.some((a) => a.ruleId === 'bhaskara-precedence-or-sqrt')).toBe(true);
  });

  it('evita falsos positivos clássicos (RT-07): %s sem &, >=, cases agrupados, último printf com \\n', () => {
    const cleanCode = [
      '#include <stdio.h>',
      '// float comentado nao dispara',
      'int main(void) {',
      '  char nome[30];',
      '  int a = 5, b = 10;',
      '  scanf("%s %d", nome, &a);',
      '  if (a >= 0 && b != 0 && a == 5) {',
      '    printf("parte 1 ");',
      '    printf("fim\\n");',
      '  }',
      '  switch (a) {',
      '    case 1:',
      '    case 2:',
      '      b = 20;',
      '      break;',
      '  }',
      '  return 0;',
      '}',
    ].join('\n');

    expect(analyzeCommonCBugs(cleanCode)).toEqual([]);
  });
});
