import { Highlight, themes, type PrismTheme } from 'prism-react-renderer';

export const ACCESSIBLE_DARK_THEME: PrismTheme = {
  ...themes.vsDark,
  plain: {
    ...themes.vsDark.plain,
    color: '#E5E7EB',
    backgroundColor: 'transparent',
  },
  styles: [
    ...themes.vsDark.styles,
    { types: ['prolog'], style: { color: '#93C5FD' } },
    { types: ['constant'], style: { color: '#7DD3FC' } },
  ],
};

type SupportedInputLang =
  | 'c'
  | 'python'
  | 'lua'
  | 'html'
  | 'css'
  | 'js'
  | 'logica'
  | 'git'
  | 'pt';

function mapPrismLanguage(lang: SupportedInputLang): string | null {
  switch (lang) {
    case 'c':
      return 'c';
    case 'python':
      return 'python';
    case 'html':
      return 'markup';
    case 'css':
      return 'css';
    case 'js':
      return 'javascript';
    case 'lua':
    case 'logica':
    case 'git':
    case 'pt':
      return null; // Renderização monoespaçada limpa sem tokenização C-like
  }
}

interface CodeBlockProps {
  code: string;
  language: SupportedInputLang;
  highlightedLine?: number;
  clickableLines?: boolean;
  selectedLine?: number | null;
  onSelectLine?: (lineNumber: number) => void;
  annotations?: { linha: number; explicacao: string }[];
}

export function CodeBlock({
  code,
  language,
  highlightedLine,
  clickableLines = false,
  selectedLine = null,
  onSelectLine,
  annotations,
}: CodeBlockProps) {
  const prismLang = mapPrismLanguage(language);
  const annotationMap = new Map(annotations?.map((a) => [a.linha, a.explicacao]));
  const rawLines = code.trimEnd().split(/\r?\n/);
  // Texto em português: fonte de leitura e quebra de linha natural (não é código)
  const isProse = language === 'pt';
  // Fora de código, o número da linha só ajuda quando dá para clicar nela ou quando há notas.
  const hideLineNumbers =
    (isProse || language === 'logica') && !clickableLines && !annotations?.length;

  const renderLines = (
    renderContent: (lineIndex: number) => React.ReactNode,
    getRowProps?: (lineIndex: number) => Record<string, unknown>,
  ) => (
    <pre
      className={`m-0 overflow-x-auto py-3 text-sm leading-[1.55] tabular-nums ${
        isProse ? 'font-sans' : ''
      }`}
    >
      {rawLines.map((_, i) => {
        const lineNum = i + 1;
        const isHighlighted = highlightedLine === lineNum;
        const isSelected = selectedLine === lineNum;
        const extraProps = getRowProps ? getRowProps(i) : {};
        const note = annotationMap.get(lineNum);
        const canSelect = clickableLines && Boolean(onSelectLine);

        return (
          <div key={lineNum}>
            <div
              {...extraProps}
              role={canSelect ? 'button' : undefined}
              tabIndex={canSelect ? 0 : undefined}
              aria-pressed={canSelect ? isSelected : undefined}
              aria-label={canSelect ? `Selecionar linha ${lineNum}` : undefined}
              onClick={canSelect ? () => onSelectLine?.(lineNum) : undefined}
              onKeyDown={
                canSelect
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectLine?.(lineNum);
                      }
                    }
                  : undefined
              }
              className={[
                typeof extraProps.className === 'string' ? extraProps.className : '',
                isProse ? 'flex w-full items-start' : 'flex min-w-full w-max items-start',
                'border-l-2 border-transparent px-3 transition-colors duration-150',
                canSelect && !isSelected
                  ? 'cursor-pointer hover:border-[var(--sem-blue)] hover:bg-[var(--sem-blue-bg)] focus-visible:outline-2 focus-visible:outline-[var(--sem-blue)]'
                  : canSelect
                    ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--sem-blue)]'
                    : '',
                isHighlighted
                  ? 'bg-[var(--sem-blue-bg)] !border-[var(--sem-blue)]'
                  : '',
                isSelected
                  ? 'bg-[var(--sem-coral-bg)] !border-[var(--sem-coral)]'
                  : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {hideLineNumbers ? null : (
                <span
                  className={`w-8 shrink-0 select-none text-right pr-3 text-xs ${
                    isSelected
                      ? 'font-bold text-[var(--sem-coral-text)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {lineNum}
                </span>
              )}
              <span className={`flex-1 ${isProse ? 'whitespace-pre-wrap py-0.5' : 'whitespace-pre'}`}>
                {renderContent(i)}
              </span>
            </div>
            {note ? (
              <div className="ml-11 mr-3 mb-1.5 mt-0.5 whitespace-normal font-sans leading-relaxed rounded-[var(--radius-sm)] border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-2.5 py-1 text-xs text-[var(--sem-blue-text)]">
                Linha {lineNum}: {note}
              </div>
            ) : null}
          </div>
        );
      })}
    </pre>
  );

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] overflow-hidden">
      {prismLang ? (
        <Highlight theme={ACCESSIBLE_DARK_THEME} code={code.trimEnd()} language={prismLang}>
          {({ tokens, getLineProps, getTokenProps }) =>
            renderLines(
              (idx) =>
                (tokens[idx] ?? []).map((token, key) => (
                  <span key={key} {...getTokenProps({ token })} />
                )),
              (idx) => (tokens[idx] ? getLineProps({ line: tokens[idx] }) : {}),
            )
          }
        </Highlight>
      ) : (
        renderLines((idx) => (
          <span className="text-[var(--text-primary)]">{rawLines[idx] ?? ''}</span>
        ))
      )}
    </div>
  );
}
