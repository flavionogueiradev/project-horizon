import { useState } from 'react';
import { ChevronDown, ChevronUp, ListChecks } from 'lucide-react';

/**
 * Estratégia explícita de resolução (Polya, "How to Solve It", adaptada para programação).
 * Ensinar a estratégia passo a passo — e não só o conteúdo — é o que separa quem trava de
 * quem resolve.
 */
const PASSOS: { titulo: string; texto: string }[] = [
  {
    titulo: 'Entender',
    texto:
      'Leia o enunciado 2 vezes. Escreva: o que entra (entrada), o que sai (saída) e um exemplo feito à mão.',
  },
  {
    titulo: 'Planejar em português',
    texto:
      'Antes do código, escreva os passos em 3–5 linhas (pseudocódigo). Que papel cada variável vai ter: contador, acumulador, maior, bandeira?',
  },
  {
    titulo: 'Codar em pedaços',
    texto:
      'Primeiro só a leitura e um printf de teste. Compile. Depois o cálculo. Compile de novo. Pedaço pequeno = erro fácil de achar.',
  },
  {
    titulo: 'Testar as bordas',
    texto:
      'Rode o exemplo do enunciado e depois os casos chatos: zero, negativo, o maior valor, um só elemento, tudo igual.',
  },
  {
    titulo: 'Revisar e anotar',
    texto:
      'Passou? Escreva em 1 linha a armadilha que você quase caiu. Isso vira revisão e você não erra de novo.',
  },
];

export function ProblemSolvingMethodCard({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <ListChecks className="h-4 w-4 text-[var(--sem-green-text)]" />
          Método dos 5 passos para qualquer exercício
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
        )}
      </button>
      {open ? (
        <ol className="space-y-2 border-t border-[var(--border-subtle)] px-4 py-3">
          {PASSOS.map((p, i) => (
            <li key={p.titulo} className="flex gap-2.5 text-xs">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] font-mono text-2xs font-bold text-[var(--sem-green-text)]">
                {i + 1}
              </span>
              <span className="text-[var(--text-secondary)] leading-relaxed">
                <strong className="text-[var(--text-primary)]">{p.titulo}:</strong> {p.texto}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
