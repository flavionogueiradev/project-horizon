import { describe, expect, it } from 'vitest';
import { explainGccMessage, parseGccOutput } from './gcc-translate.ts';

describe('parseGccOutput', () => {
  it('lê erro e aviso reais do gcc 15 (MSYS2) e ignora o eco do código', () => {
    const stderr = [
      "main.c: In function 'main':",
      "main.c:1:23: error: expected ',' or ';' before 'return'",
      '    1 | int main(){ int x = 1 return 0; }',
      '      |                       ^~~~~~',
      "main.c:1:17: warning: unused variable 'x' [-Wunused-variable]",
    ].join('\n');
    const diags = parseGccOutput(stderr);
    expect(diags).toHaveLength(2);
    expect(diags[0]).toMatchObject({ linha: 1, coluna: 23, tipo: 'erro' });
    expect(diags[0].explicacao).toContain('ponto e vírgula');
    expect(diags[1]).toMatchObject({ tipo: 'aviso' });
    expect(diags[1].explicacao).toContain('"x"');
  });

  it('entende erro de linkagem sem main', () => {
    const stderr =
      "C:/msys64/ucrt64/bin/../lib/gcc/x86_64-w64-mingw32/15.2.0/../../../../x86_64-w64-mingw32/bin/ld.exe: C:/x/crtexewin.o: in function `main':\nC:/x/crtexewin.c:62:(.text.startup+0xb3): undefined reference to `WinMain'\ncollect2.exe: error: ld returned 1 exit status";
    const diags = parseGccOutput(stderr);
    expect(diags.some((d) => d.tipo === 'link' && d.explicacao?.includes('main'))).toBe(true);
  });
});

describe('explainGccMessage', () => {
  it('reconhece scanf sem &', () => {
    expect(
      explainGccMessage("format '%d' expects argument of type 'int *', but argument 2 has type 'int' [-Wformat=]"),
    ).toContain('Faltou o &');
  });

  it('reconhece & sobrando no printf', () => {
    expect(
      explainGccMessage("format '%d' expects argument of type 'int', but argument 2 has type 'int *' [-Wformat=]"),
    ).toContain('No printf não se usa &');
  });

  it('sugere o #include certo', () => {
    expect(explainGccMessage("implicit declaration of function 'sqrt' [-Wimplicit-function-declaration]")).toContain(
      'math.h',
    );
    expect(explainGccMessage("implicit declaration of function 'prinft'")).toContain('nome digitado errado');
  });

  it('reconhece = no lugar de ==', () => {
    expect(explainGccMessage('suggest parentheses around assignment used as truth value [-Wparentheses]')).toContain('==');
  });

  it('explica a precedência de & com ==', () => {
    const texto = explainGccMessage("suggest parentheses around comparison in operand of '&' [-Wparentheses]");
    expect(texto).toContain('ANTES de &');
    expect(texto).toContain('(x & y) == 0');
  });

  it('reconhece recursão sem caso base', () => {
    expect(explainGccMessage('infinite recursion detected [-Winfinite-recursion]')).toContain('caso base');
  });

  it('aceita aspas curvas de terminais UTF-8', () => {
    expect(explainGccMessage('‘soma’ undeclared (first use in this function)')).toContain('"soma"');
  });

  it('devolve null para mensagem desconhecida', () => {
    expect(explainGccMessage('alguma coisa totalmente nova')).toBeNull();
  });
});
