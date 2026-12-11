import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathFormulaProps {
  formula: string;
  displayMode?: boolean;
  legenda?: string;
}

export function MathFormula({ formula, displayMode = true, legenda }: MathFormulaProps) {
  const html = useMemo(
    () =>
      katex.renderToString(formula, {
        displayMode,
        throwOnError: false,
        strict: false,
      }),
    [formula, displayMode],
  );

  if (!displayMode) {
    return <span dangerouslySetInnerHTML={{ __html: html }} />;
  }

  return (
    <div className="my-3">
      <div
        className="katex-display-card"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {legenda ? (
        <p className="mt-1.5 text-xs text-[var(--text-secondary)] prose-66ch">
          {legenda}
        </p>
      ) : null}
    </div>
  );
}
