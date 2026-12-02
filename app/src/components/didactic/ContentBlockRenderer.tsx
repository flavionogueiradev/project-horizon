import type { ContentBlock } from '../../schemas/lesson.schema.ts';
import { ComparativeCodeCard } from './ComparativeCodeCard.tsx';
import { DoNotConfuseCard } from './DoNotConfuseCard.tsx';
import { MathFormula } from './MathFormula.tsx';
import { QuickRefTable } from './QuickRefTable.tsx';
import { StepDecomposition } from './StepDecomposition.tsx';

export function ContentBlockRenderer({ block }: { block: ContentBlock }) {
  switch (block.tipo) {
    case 'texto':
      return (
        <div className="space-y-2 text-[0.95rem] leading-[1.65] text-[var(--text-secondary)] prose-66ch">
          {block.paragrafos.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      );
    case 'katex':
      return <MathFormula formula={block.formula} legenda={block.legenda} />;
    case 'nao-confunda':
      return (
        <DoNotConfuseCard
          titulo={block.titulo}
          esquerda={block.esquerda}
          direita={block.direita}
        />
      );
    case 'tabela-rapida':
      return (
        <QuickRefTable
          titulo={block.titulo}
          colunas={block.colunas}
          linhas={block.linhas}
        />
      );
    case 'degraus':
      return (
        <StepDecomposition
          titulo={block.titulo}
          passos={block.passos}
          conclusao={block.conclusao}
        />
      );
    case 'codigo-comparativo':
      return (
        <ComparativeCodeCard
          titulo={block.titulo}
          origemLinguagem={block.origemLinguagem}
          codigoOrigem={block.codigoOrigem}
          codigoC={block.codigoC}
          observacao={block.observacao}
        />
      );
  }
}
