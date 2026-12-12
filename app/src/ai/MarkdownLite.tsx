import React, { useMemo } from 'react';
import { cleanLatex, parseMarkdown, type MdBlock } from './markdown.ts';

/** **negrito**, *itálico* e `código` dentro de uma linha. */
export function InlineMarkdown({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*\n]+\*\*|`[^`\n]+`|(?<![\w*])\*(?!\s)[^*\n]+?(?<!\s)\*(?![\w*]))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const token = m[0];
    const key = m.index;
    if (token.startsWith('**')) {
      out.push(
        <strong key={key} className="font-semibold text-[var(--text-primary)]">
          <InlineMarkdown text={token.slice(2, -2)} />
        </strong>,
      );
    } else if (token.startsWith('`')) {
      out.push(
        <code key={key} className="rounded bg-[var(--bg-inset)] px-1 py-0.5 font-mono text-[0.85em]">
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      out.push(<em key={key}>{token.slice(1, -1)}</em>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

/** V e F coloridos como no resto do app, para a tabela-verdade ser lida de relance. */
function cellTone(cell: string): string {
  const value = cell.replace(/\*/g, '').trim();
  if (value === 'V') return 'text-[var(--sem-green-text)]';
  if (value === 'F') return 'text-[var(--sem-coral-text)]';
  return '';
}

function Lines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((line, i) => (
        <React.Fragment key={i}>
          {i > 0 ? <br /> : null}
          <InlineMarkdown text={line} />
        </React.Fragment>
      ))}
    </>
  );
}

function BlockView({ block }: { block: MdBlock }) {
  switch (block.kind) {
    case 'code':
      return (
        <pre className="mt-0 overflow-x-auto rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 font-mono text-xs leading-5">
          {block.code}
        </pre>
      );
    case 'heading':
      return (
        <p className="font-semibold text-[var(--text-primary)]">
          <InlineMarkdown text={block.text} />
        </p>
      );
    case 'quote':
      return (
        <p className="border-l-2 border-[var(--border-strong)] pl-3 text-[var(--text-secondary)]">
          <Lines lines={block.lines} />
        </p>
      );
    case 'table':
      return (
        <div className="overflow-x-auto">
          <table className="border-collapse text-center text-xs">
            <thead>
              <tr>
                {block.head.map((cell, i) => (
                  <th key={i} className="border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-1.5 font-semibold">
                    <InlineMarkdown text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, ri) => (
                <tr key={ri}>
                  {block.head.map((_, ci) => (
                    <td key={ci} className={`border border-[var(--border-subtle)] px-3 py-1 ${cellTone(row[ci] ?? '')}`}>
                      <InlineMarkdown text={row[ci] ?? ''} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag
          start={block.ordered ? block.start : undefined}
          className={`${block.ordered ? 'list-decimal' : 'list-disc'} space-y-1 pl-5`}
        >
          {block.items.map((item, i) => (
            <li key={i}>
              <InlineMarkdown text={item.text} />
              {item.sub.length > 0 ? (
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                  {item.sub.map((s, si) => (
                    <li key={si}>
                      <InlineMarkdown text={s} />
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </Tag>
      );
    }
    case 'paragraph':
      return (
        <p>
          <Lines lines={block.lines} />
        </p>
      );
  }
}

export function MarkdownLite({ text }: { text: string }) {
  const blocks = useMemo(() => parseMarkdown(cleanLatex(text)), [text]);
  return (
    <div className="space-y-2 text-sm leading-relaxed text-[var(--text-primary)]">
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
    </div>
  );
}
