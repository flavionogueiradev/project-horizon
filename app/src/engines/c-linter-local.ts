export interface CLintAlert {
  ruleId:
    | 'scanf-missing-ampersand'
    | 'scanf-char-buffer-newline'
    | 'assignment-in-condition'
    | 'float-precision-risk'
    | 'cast-after-int-division'
    | 'printf-missing-newline'
    | 'odd-check-negative-mod'
    | 'string-equality-operator'
    | 'switch-missing-break'
    | 'bhaskara-precedence-or-sqrt';
  severity: 'high' | 'medium';
  line: number;
  title: string;
  explanation: string;
  suggestion: string;
}

/**
 * Remove comentários de linha (//...) e bloco (/*...*\/) preservando exatamente as quebras de linha (\n)
 * para manter a contagem fiel de linhas e evitar falsos positivos em comentários.
 */
export function stripCommentsAndPreserveLines(code: string): string {
  let out = '';
  let i = 0;
  let inString = false;
  let inChar = false;

  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1] ?? '';

    if (inString) {
      out += ch;
      if (ch === '\\' && i + 1 < code.length) {
        out += code[i + 1];
        i += 2;
        continue;
      }
      if (ch === '"') inString = false;
      i++;
      continue;
    }

    if (inChar) {
      out += ch;
      if (ch === '\\' && i + 1 < code.length) {
        out += code[i + 1];
        i += 2;
        continue;
      }
      if (ch === "'") inChar = false;
      i++;
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
      i++;
      continue;
    }

    if (ch === "'") {
      inChar = true;
      out += ch;
      i++;
      continue;
    }

    // Comentário //
    if (ch === '/' && next === '/') {
      while (i < code.length && code[i] !== '\n') {
        i++;
      }
      continue;
    }

    // Comentário /* ... */
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] === '\n') out += '\n';
        i++;
      }
      i += 2;
      continue;
    }

    out += ch;
    i++;
  }

  return out;
}

function stripStringLiterals(line: string): string {
  return line.replace(/"(?:\\.|[^"\\])*"/g, '""');
}

function stripCharLiterals(line: string): string {
  return line.replace(/'(?:\\.|[^'\\])*'/g, "''");
}

function extractBalancedParensAfter(
  line: string,
  openParenIdx: number,
): { content: string; endIdx: number } | null {
  if (line[openParenIdx] !== '(') return null;
  let depth = 0;
  for (let i = openParenIdx; i < line.length; i++) {
    const ch = line[i];
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) {
        return {
          content: line.slice(openParenIdx + 1, i),
          endIdx: i,
        };
      }
    }
  }
  return null;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasSqrtNonNegativeGuard(cleanedCode: string, argExpr: string): boolean {
  const arg = argExpr.trim();
  if (!arg) return false;
  if (/^\d+(?:\.\d+)?$/.test(arg)) return true;

  const escaped = escapeRegExp(arg);
  const directGuard = new RegExp(
    `(?:${escaped}\\s*(?:>=|>|<|<=)\\s*0(?:\\.0)?|0(?:\\.0)?\\s*(?:<=|<|>|>=)\\s*${escaped})`,
  );
  if (directGuard.test(cleanedCode)) return true;

  const ifRegex = /\bif\s*\(/g;
  let m: RegExpExecArray | null;
  while ((m = ifRegex.exec(cleanedCode)) !== null) {
    const openIdx = m.index + m[0].length - 1;
    const paren = extractBalancedParensAfter(cleanedCode, openIdx);
    if (!paren) continue;
    const cond = paren.content;
    if (cond.includes(arg) && /(?:[<>]=?\s*0\b|\b0\s*[<>]=?)/.test(cond)) {
      return true;
    }
  }
  return false;
}

function splitTopLevelArgs(argsStr: string): string[] {
  const args: string[] = [];
  let cur = '';
  let depth = 0;
  let inStr = false;

  for (let i = 0; i < argsStr.length; i++) {
    const ch = argsStr[i];
    if (ch === '"' && argsStr[i - 1] !== '\\') {
      inStr = !inStr;
      cur += ch;
      continue;
    }
    if (!inStr) {
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        args.push(cur.trim());
        cur = '';
        continue;
      }
    }
    cur += ch;
  }
  if (cur.trim()) args.push(cur.trim());
  return args;
}

function extractScanfSpecifiers(formatStr: string): string[] {
  const specs: string[] = [];
  let i = 0;
  while (i < formatStr.length) {
    if (formatStr[i] !== '%') {
      i++;
      continue;
    }
    if (formatStr[i + 1] === '%') {
      i += 2;
      continue;
    }
    let j = i + 1;
    // Supressão de atribuição (%*d)
    if (formatStr[j] === '*') {
      while (j < formatStr.length && !/[a-zA-Z\[]/.test(formatStr[j])) j++;
      if (formatStr[j] === '[') {
        while (j < formatStr.length && formatStr[j] !== ']') j++;
      }
      i = j + 1;
      continue;
    }
    // Largura numérica
    while (j < formatStr.length && /[0-9]/.test(formatStr[j])) j++;

    if (formatStr[j] === '[') {
      const endBracket = formatStr.indexOf(']', j + 1);
      const endPos = endBracket === -1 ? j + 1 : endBracket + 1;
      specs.push(formatStr.slice(i, endPos));
      i = endPos;
      continue;
    }

    const specMatch = /^(hh|h|ll|l|L)?([diuoxXfFeEgGaAcspn])/.exec(formatStr.slice(j));
    if (specMatch) {
      specs.push(`%${specMatch[0]}`);
      i = j + specMatch[0].length;
    } else {
      i++;
    }
  }
  return specs;
}

export function analyzeCommonCBugs(code: string): CLintAlert[] {
  if (!code.trim()) return [];
  const cleaned = stripCommentsAndPreserveLines(code);
  const cleanedNoLiterals = stripCharLiterals(stripStringLiterals(cleaned));
  const lines = cleaned.split(/\r?\n/);
  const alerts: CLintAlert[] = [];

  let lastOutputLine: { line: number; hasNewline: boolean } | null = null;
  const floatLines: number[] = [];

  interface SwitchState {
    switchBraceDepth: number;
    opened: boolean;
    activeCase: { startLine: number; hasStatement: boolean; hasBreakOrReturn: boolean } | null;
  }
  const switchStack: SwitchState[] = [];
  let braceDepth = 0;

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNum = idx + 1;
    const rawLine = lines[idx];
    const codeWithoutStrings = stripStringLiterals(rawLine);
    const codeClean = stripCharLiterals(codeWithoutStrings);

    // 1. scanf-missing-ampersand & 2. scanf-char-buffer-newline
    const scanfRegex = /\bscanf\s*\(\s*"((?:\\.|[^"\\])*)"\s*(?:,\s*([^;]+?))?\s*\)/g;
    let scanfMatch: RegExpExecArray | null;
    while ((scanfMatch = scanfRegex.exec(rawLine)) !== null) {
      const fmt = scanfMatch[1];
      const restArgsStr = scanfMatch[2] ?? '';
      const specs = extractScanfSpecifiers(fmt);
      const args = restArgsStr ? splitTopLevelArgs(restArgsStr) : [];

      // Regra 2: %c sem espaço antes
      if (/(^|[^ \t\n\\])%c/.test(fmt)) {
        alerts.push({
          ruleId: 'scanf-char-buffer-newline',
          severity: 'medium',
          line: lineNum,
          title: 'scanf("%c") sem espaço antes de %c',
          explanation:
            'Sem espaço antes de %c, o scanf pode ler o Enter (\\n) deixado no buffer pelo número anterior.',
          suggestion: 'Troque "%c" por " %c" com um espaço antes do %.',
        });
      }

      // Regra 1: falta de & para escalares (ignora %s e %[...])
      for (let sIdx = 0; sIdx < specs.length; sIdx++) {
        const spec = specs[sIdx];
        if (spec.endsWith('s') || spec.startsWith('%[')) continue;
        const arg = args[sIdx];
        if (!arg) continue;
        const trimmedArg = arg.trim();
        // Ponteiro explícito (*p, ptr) ou endereço (&x, &v[i]) -> não alerta se já tem &
        if (!trimmedArg.startsWith('&')) {
          alerts.push({
            ruleId: 'scanf-missing-ampersand',
            severity: 'high',
            line: lineNum,
            title: `Possível falta de & em scanf ("${trimmedArg}")`,
            explanation: `Para ler o especificador ${spec}, o scanf precisa do endereço de memória (&${trimmedArg}), e não do valor.`,
            suggestion: `Use &${trimmedArg} no argumento de scanf (strings %s não usam &).`,
          });
        }
      }
    }

    // 3. assignment-in-condition: = simples dentro de if/while (parser de parênteses balanceados)
    const condKeywordRegex = /\b(?:if|while)\s*\(/g;
    let condKwMatch: RegExpExecArray | null;
    while ((condKwMatch = condKeywordRegex.exec(codeClean)) !== null) {
      const openIdx = condKwMatch.index + condKwMatch[0].length - 1;
      const paren = extractBalancedParensAfter(codeClean, openIdx);
      if (!paren) continue;
      if (/(?<![=!<>])=(?!=)/.test(paren.content)) {
        alerts.push({
          ruleId: 'assignment-in-condition',
          severity: 'high',
          line: lineNum,
          title: 'Atribuição (=) dentro de condição if/while',
          explanation:
            'Em C, "=" atribui valor em vez de comparar! Isso altera a variável e avalia o valor atribuído.',
          suggestion: 'Use "==" para comparar igualdade (ex.: if (x == 0)).',
        });
        break;
      }
    }

    // 4. float-precision-risk (agrupado por arquivo)
    if (/\bfloat\b/.test(codeClean)) {
      floatLines.push(lineNum);
    }

    // 5. cast-after-int-division
    if (/\(\s*(?:double|float)\s*\)\s*\([^)]*\/[^)]*\)/.test(codeClean)) {
      alerts.push({
        ruleId: 'cast-after-int-division',
        severity: 'high',
        line: lineNum,
        title: 'Cast (double) aplicado DEPOIS da divisão inteira',
        explanation:
          'Os parênteses em (double)(a / b) executam a / b como int / int primeiro, descartando a fração.',
        suggestion: 'Coloque o cast antes de um operando: (double)a / b.',
      });
    }

    // 6. Rastreia último comando de saída (printf, puts, putchar) na ordem de ocorrência
    const outRegex =
      /\bprintf\s*\(\s*"((?:\\.|[^"\\])*)"|\bputs\s*\(|\bputchar\s*\(\s*('\\n'|10)\s*\)/g;
    let oMatch: RegExpExecArray | null;
    while ((oMatch = outRegex.exec(rawLine)) !== null) {
      if (oMatch[1] !== undefined) {
        lastOutputLine = { line: lineNum, hasNewline: oMatch[1].includes('\\n') };
      } else {
        lastOutputLine = { line: lineNum, hasNewline: true };
      }
    }

    // 7. odd-check-negative-mod
    if (/%\s*2\s*==\s*1\b/.test(codeClean)) {
      alerts.push({
        ruleId: 'odd-check-negative-mod',
        severity: 'high',
        line: lineNum,
        title: 'Teste de ímpar com "% 2 == 1" falha para negativos',
        explanation:
          'Em C, resto de número negativo é negativo (ex.: -5 % 2 == -1), então % 2 == 1 dá falso para ímpares negativos.',
        suggestion: 'Use "x % 2 != 0" para funcionar tanto com positivos quanto com negativos.',
      });
    }

    // 8. string-equality-operator
    if (/(?:==|!=)\s*"[^"]*"|"[^"]*"\s*(?:==|!=)/.test(rawLine)) {
      alerts.push({
        ruleId: 'string-equality-operator',
        severity: 'high',
        line: lineNum,
        title: 'Comparação de strings em C usando == ou !=',
        explanation:
          'Em C, "==" compara endereços de memória, não o conteúdo do texto.',
        suggestion: 'Inclua <string.h> e use strcmp(texto, "alvo") == 0.',
      });
    }

    // 9. switch-missing-break com profundidade real de chaves e suporte a case inline
    if (/\bswitch\s*\(/.test(codeClean)) {
      switchStack.push({
        switchBraceDepth: braceDepth + 1,
        opened: false,
        activeCase: null,
      });
    }

    const topSwitch = switchStack[switchStack.length - 1];
    if (topSwitch && topSwitch.opened && braceDepth === topSwitch.switchBraceDepth) {
      const casePrefixRegex = /^\s*(?:case\b[^:]*:|default\s*:)/;
      if (casePrefixRegex.test(codeClean)) {
        if (
          topSwitch.activeCase &&
          topSwitch.activeCase.hasStatement &&
          !topSwitch.activeCase.hasBreakOrReturn
        ) {
          alerts.push({
            ruleId: 'switch-missing-break',
            severity: 'high',
            line: topSwitch.activeCase.startLine,
            title: 'Bloco case no switch sem break (fall-through)',
            explanation:
              'Sem break; ou return; ao fim de um case com instruções, C continua executando o próximo case automaticamente.',
            suggestion: 'Adicione break; ao final do bloco case antes do próximo case/default.',
          });
        }
        topSwitch.activeCase = { startLine: lineNum, hasStatement: false, hasBreakOrReturn: false };

        let afterLabel = codeClean;
        while (casePrefixRegex.test(afterLabel)) {
          afterLabel = afterLabel.replace(casePrefixRegex, '');
        }
        if (/\b(?:break|return)\b/.test(afterLabel)) {
          topSwitch.activeCase.hasBreakOrReturn = true;
        }
        if (/;/.test(afterLabel) && !/^\s*(?:break|return)\s*;/.test(afterLabel)) {
          topSwitch.activeCase.hasStatement = true;
        }
      } else if (topSwitch.activeCase) {
        if (/\b(?:break|return)\b/.test(codeClean)) {
          topSwitch.activeCase.hasBreakOrReturn = true;
        }
        if (/;/.test(codeClean) && !/^\s*break\s*;/.test(codeClean)) {
          topSwitch.activeCase.hasStatement = true;
        }
      }
    }

    for (const ch of codeClean) {
      if (ch === '{') {
        braceDepth++;
        const curTop = switchStack[switchStack.length - 1];
        if (curTop && !curTop.opened && braceDepth === curTop.switchBraceDepth) {
          curTop.opened = true;
        }
      } else if (ch === '}') {
        braceDepth = Math.max(0, braceDepth - 1);
        while (switchStack.length > 0) {
          const curTop = switchStack[switchStack.length - 1];
          if (curTop.opened && braceDepth < curTop.switchBraceDepth) {
            switchStack.pop();
          } else {
            break;
          }
        }
      }
    }

    // 10. bhaskara-precedence-or-sqrt
    if (/\/\s*2(?:\.0)?\s*\*\s*[a-zA-Z_]/.test(codeClean)) {
      alerts.push({
        ruleId: 'bhaskara-precedence-or-sqrt',
        severity: 'high',
        line: lineNum,
        title: 'Precedência perigosa em "/ 2 * a" (faltam parênteses)',
        explanation:
          'Sem parênteses, / 2 * a divide por 2 e depois multiplica o resultado inteiro por a.',
        suggestion: 'Envolva o denominador em parênteses: / (2 * a).',
      });
    } else {
      const sqrtRegex = /\bsqrt\s*\(/g;
      let sMatch: RegExpExecArray | null;
      while ((sMatch = sqrtRegex.exec(codeClean)) !== null) {
        const openIdx = sMatch.index + sMatch[0].length - 1;
        const paren = extractBalancedParensAfter(codeClean, openIdx);
        if (!paren) continue;
        if (!hasSqrtNonNegativeGuard(cleanedNoLiterals, paren.content)) {
          alerts.push({
            ruleId: 'bhaskara-precedence-or-sqrt',
            severity: 'medium',
            line: lineNum,
            title: 'Chamada a sqrt() sem verificação aparente de valor negativo',
            explanation:
              'Calcular sqrt(x) para valor negativo gera NaN (raiz imaginária). Valide >= 0 (ou trate < 0) antes de chamar sqrt().',
            suggestion: `Valide se ${paren.content.trim() || 'o argumento'} >= 0 antes de chamar sqrt().`,
          });
          break;
        }
      }
    }
  }

  if (floatLines.length > 0) {
    alerts.push({
      ruleId: 'float-precision-risk',
      severity: 'medium',
      line: floatLines[0],
      title:
        floatLines.length === 1
          ? 'Uso de float (baixa precisão no Beecrowd)'
          : `Uso de float em ${floatLines.length} linhas (linhas ${floatLines.join(', ')})`,
      explanation:
        'float tem apenas ~6-7 dígitos de precisão e costuma gerar Wrong Answer em problemas como 1002 e 1036.',
      suggestion: 'Prefira double com %lf no scanf e %.2lf/%.4lf no printf.',
    });
  }

  // Regra 6: último comando de saída sem \n
  if (lastOutputLine && !lastOutputLine.hasNewline) {
    alerts.push({
      ruleId: 'printf-missing-newline',
      severity: 'medium',
      line: lastOutputLine.line,
      title: 'Último printf sem quebra de linha (\\n)',
      explanation:
        'O Beecrowd exige \\n no final da saída na grande maioria dos problemas; sem ele ocorre Presentation Error.',
      suggestion: 'Adicione \\n ao final da string do printf final.',
    });
  }

  return alerts;
}
