import { describe, expect, it } from 'vitest';
import type {
  BugHuntPayload,
  FadedCodePayload,
  ParsonsPayload,
  PredictCodePayload,
} from '../../schemas/challenge.schema.ts';
import {
  evaluateBugHunt,
  evaluateFadedCode,
  evaluateParsons,
  evaluatePredictCode,
  shuffledOptionOrder,
  shuffleParsonsBlocksDeterministic,
} from './engine.ts';

const predictPayload: PredictCodePayload = {
  linguagem: 'c',
  codigo: 'int a = 7, b = 2;\nprintf("%.1f\\n", (double)(a / b));',
  modoResposta: 'alternativas',
  alternativas: ['3.5', '3.0', '3', 'Erro de compilação'],
  respostaEsperada: '3.0',
  explicacaoAcerto: '7 / 2 acontece antes como int/int.',
};

const parsonsPayload: ParsonsPayload = {
  linguagem: 'c',
  blocos: [
    { id: 'b1', codigo: 'horas = total / 3600;', indentacao: 0 },
    { id: 'b2', codigo: 'resto = total % 3600;', indentacao: 0 },
    { id: 'b3', codigo: 'minutos = resto / 60;', indentacao: 0 },
    { id: 'b_trap', codigo: 'minutos = total / 60;', indentacao: 0, distrator: true },
  ],
  ordemCorretaIds: ['b1', 'b2', 'b3'],
  dicaOrdem: 'Use o resto dos segundos após extrair as horas.',
};

const bugPayload: BugHuntPayload = {
  linguagem: 'c',
  codigo: 'int x;\nscanf("%d", x);',
  linhaBug: 2,
  opcoesCorrecao: ['scanf("%d", &x);', 'printf("%d", x);'],
  correcaoCorretaIndex: 0,
  avisoGccTraduzido: 'faltou & no scanf',
  dicaPrimeiroErro: 'Verifique a função de entrada.',
};

describe('Motor code-challenge', () => {
  it('aplica Efeito de Hipercorreção apenas quando erra com Certeza', () => {
    const errHigh = evaluatePredictCode(predictPayload, '3.5', 'certeza', 'Erro comum');
    expect(errHigh.correto).toBe(false);
    expect(errHigh.gerarCardFSRS).toBe(true);
    expect(errHigh.altaPrioridade).toBe(true);
    expect(errHigh.registrarArmadilha).toBe(true);

    const errLow = evaluatePredictCode(predictPayload, '3.5', 'chute', 'Erro comum');
    expect(errLow.correto).toBe(false);
    expect(errLow.gerarCardFSRS).toBe(true);
    expect(errLow.altaPrioridade).toBe(false);

    const hit = evaluatePredictCode(predictPayload, ' 3.0 ', 'certeza', 'Erro comum');
    expect(hit.correto).toBe(true);
    expect(hit.gerarCardFSRS).toBe(false);
  });

  it('embaralha blocos de Parsons de forma determinística sem entregar a ordem exata', () => {
    const s1 = shuffleParsonsBlocksDeterministic(
      'D2.4-parsons-tempo',
      parsonsPayload.blocos,
      parsonsPayload.ordemCorretaIds,
    );
    const s2 = shuffleParsonsBlocksDeterministic(
      'D2.4-parsons-tempo',
      parsonsPayload.blocos,
      parsonsPayload.ordemCorretaIds,
    );

    expect(s1.map((b) => b.id)).toEqual(s2.map((b) => b.id));
    const nonTrap = s1.filter((b) => !b.distrator).map((b) => b.id);
    expect(nonTrap).not.toEqual(parsonsPayload.ordemCorretaIds);
  });

  it('rejeita bloco distrator ou ordem incorreta no Parsons e aceita sequência exata', () => {
    const withTrap = evaluateParsons(parsonsPayload, ['b1', 'b2', 'b_trap'], 'Erro', 'certeza');
    expect(withTrap.correto).toBe(false);
    expect(withTrap.altaPrioridade).toBe(true);
    expect(withTrap.feedback).toContain('distrator');

    const wrongOrder = evaluateParsons(parsonsPayload, ['b2', 'b1', 'b3'], 'Erro');
    expect(wrongOrder.correto).toBe(false);

    const ok = evaluateParsons(parsonsPayload, ['b1', 'b2', 'b3'], 'Erro');
    expect(ok.correto).toBe(true);
  });

  it('não entrega a linha exata do bug na primeira tentativa de BugHunt', () => {
    const firstErr = evaluateBugHunt(bugPayload, 1, 0, 'Erro comum', {
      attemptNumber: 1,
      confidence: 'certeza',
    });
    expect(firstErr.correto).toBe(false);
    expect(firstErr.altaPrioridade).toBe(true);
    expect(firstErr.feedback).not.toContain('linha problemática é a 2');

    const secondErr = evaluateBugHunt(bugPayload, 1, 0, 'Erro comum', { attemptNumber: 2 });
    expect(secondErr.feedback).toContain('linha problemática é a 2');

    const ok = evaluateBugHunt(bugPayload, 2, 0, 'Erro comum');
    expect(ok.correto).toBe(true);
    expect(ok.feedback).toContain('Tradução do gcc:');

    const webBugPayload: BugHuntPayload = {
      linguagem: 'js',
      codigo: 'if (x = 5) {}',
      linhaBug: 1,
      opcoesCorrecao: ['if (x === 5) {}', 'if (x == 5) {}'],
      correcaoCorretaIndex: 0,
      avisoGccTraduzido: 'Atribuição no lugar de comparação estrita.',
    };
    const webOk = evaluateBugHunt(webBugPayload, 1, 0, 'Erro');
    expect(webOk.correto).toBe(true);
    expect(webOk.feedback).toContain('Diagnóstico:');
    expect(webOk.feedback).not.toContain('gcc');
  });

  it('normaliza faded-code com case-insensitive em logica/html/css, espaços em operadores e ordem em conjunto', () => {
    const logicSet: FadedCodePayload = {
      linguagem: 'logica',
      codigoComLacunas: 'A - B = {{{diff}}}\nHex = {{hex}}',
      lacunas: [
        { id: 'diff', respostasAceitas: ['1,2'], placeholder: '?,?', dicaCurta: 'Elementos de A' },
        { id: 'hex', respostasAceitas: ['FF'], placeholder: '??', dicaCurta: 'Hex 255' },
      ],
      explicacaoCompleta: 'Conjunto e hex.',
    };

    const hitSet = evaluateFadedCode(logicSet, { diff: ' 2 , 1 ', hex: 'ff' }, 'Erro');
    expect(hitSet.correto).toBe(true);

    const cStrict: FadedCodePayload = {
      linguagem: 'c',
      codigoComLacunas: 'int r = a {{op}} b;',
      lacunas: [{ id: 'op', respostasAceitas: ['printf'], placeholder: 'fn', dicaCurta: 'Função' }],
      explicacaoCompleta: 'Case sensitive em C.',
    };
    expect(evaluateFadedCode(cStrict, { op: 'PRINTF' }, 'Erro').correto).toBe(false);
    expect(evaluateFadedCode(cStrict, { op: 'printf' }, 'Erro').correto).toBe(true);
  });

  it('avalia faded-code com acerto total, erro parcial e hipercorreção com certeza', () => {
    const faded: FadedCodePayload = {
      linguagem: 'c',
      codigoComLacunas: 'int q = a {{b1}} b;\ndouble r = {{b2}}a / b;\nint resto = a {{b3}} b;',
      lacunas: [
        { id: 'b1', respostasAceitas: ['/'], placeholder: 'op', dicaCurta: 'Divisão inteira' },
        { id: 'b2', respostasAceitas: ['(double)'], placeholder: 'cast', dicaCurta: 'Type cast' },
        { id: 'b3', respostasAceitas: ['%'], placeholder: 'mod', dicaCurta: 'Resto' },
      ],
      explicacaoCompleta: 'Divisão inteira usa /, cast usa (double) e resto usa %.',
    };

    const ok = evaluateFadedCode(faded, { b1: ' / ', b2: '(double)', b3: '%' }, 'Erro', 'certeza');
    expect(ok.correto).toBe(true);
    expect(ok.lacunasCorretas).toEqual({ b1: true, b2: true, b3: true });

    const partial = evaluateFadedCode(
      faded,
      { b1: '/', b2: '(int)', b3: '%' },
      'Erro de cast',
      'certeza',
    );
    expect(partial.correto).toBe(false);
    expect(partial.altaPrioridade).toBe(true);
    expect(partial.gerarCardFSRS).toBe(true);
    expect(partial.lacunasCorretas).toEqual({ b1: true, b2: false, b3: true });
    expect(partial.feedback).toContain('Type cast');
  });
});

describe('shuffledOptionOrder', () => {
  it('mantém todas as opções, uma vez cada, e repete a ordem para a mesma semente', () => {
    for (let total = 0; total <= 5; total++) {
      const order = shuffledOptionOrder(total, 42);
      expect([...order].sort()).toEqual(Array.from({ length: total }, (_, i) => i));
      expect(shuffledOptionOrder(total, 42)).toEqual(order);
    }
  });

  it('espalha a primeira opção do conteúdo por todas as posições da tela', () => {
    const posicoes = [0, 0, 0, 0];
    for (let seed = 0; seed < 4000; seed++) posicoes[shuffledOptionOrder(4, seed).indexOf(0)]++;
    for (const n of posicoes) {
      expect(n).toBeGreaterThan(850);
      expect(n).toBeLessThan(1150);
    }
  });
});
