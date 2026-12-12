import { CheckCircle2, FlaskConical } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonClasses, Card } from '../../components/ui/index.ts';
import { getLabExercisesForLesson } from '../../content/lab/c-exercises.ts';
import { WEB_TEMPLATES } from '../../content/lab/web-templates.ts';
import type { TrailId } from '../../schemas/lesson.schema.ts';
import { loadSolvedExercises } from './lab-storage.ts';

const LOGIC_LAB_LESSONS = new Set(['M0.4', 'L1.2', 'L1.3', 'L1.4', 'L1.5', 'L1.7']);

/** Atalho do passo 5 da lição para a prática "mão na massa" correspondente no Laboratório. */
export function LabPracticeCard({ lessonId, trilha }: { lessonId: string; trilha: TrailId }) {
  const exercises = getLabExercisesForLesson(lessonId);
  const templates = WEB_TEMPLATES.filter((t) => t.licaoRef === lessonId);
  const isCode = trilha === 'algoritmos-1' || trilha === 'arsenal';
  const isLogic = LOGIC_LAB_LESSONS.has(lessonId);
  if (!isCode && templates.length === 0 && !isLogic) return null;
  const solved = loadSolvedExercises();

  return (
    <Card variant="highlight" padding="md" className="space-y-3">
      <div className="eyebrow flex items-center gap-1.5 text-[var(--sem-green-text)]">
        <FlaskConical className="h-3.5 w-3.5" /> Pratique no Laboratório
      </div>

      {isCode ? (
        <>
          <p className="prose-66ch text-sm text-[var(--text-secondary)]">
            {exercises.length > 0
              ? 'Escreva o código, compile com gcc de verdade e deixe o juiz conferir — inclusive casos de borda escondidos, como na prova e no Beecrowd.'
              : 'Copie os exemplos desta lição para o modo livre do Lab, mude um detalhe por vez e preveja a saída antes de rodar.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {exercises.map((e) => (
              <Link
                key={e.id}
                to={`/lab?aba=c&ex=${e.id}`}
                className={buttonClasses({ variant: solved.has(e.id) ? 'ghost' : 'secondary', size: 'sm' })}
              >
                {solved.has(e.id) ? <CheckCircle2 className="h-3.5 w-3.5 text-[var(--sem-green-text)]" /> : null}
                {e.id} · {e.titulo}
              </Link>
            ))}
            {exercises.length === 0 ? (
              <Link to="/lab?aba=c&modo=livre" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
                Abrir o modo livre de C
              </Link>
            ) : null}
          </div>
        </>
      ) : null}

      {templates.length > 0 ? (
        <>
          <p className="prose-66ch text-sm text-[var(--text-secondary)]">
            Abra o modelo, mude o código e veja a prévia ao vivo — erros de JavaScript aparecem traduzidos no console.
          </p>
          <div className="flex flex-wrap gap-2">
            {templates.map((t) => (
              <Link
                key={t.id}
                to={`/lab?aba=web&modelo=${t.id}`}
                className={buttonClasses({ variant: 'secondary', size: 'sm' })}
              >
                {t.titulo}
              </Link>
            ))}
          </div>
        </>
      ) : null}

      {isLogic ? (
        <>
          <p className="prose-66ch text-sm text-[var(--text-secondary)]">
            Monte qualquer tabela-verdade, treine preenchendo você mesmo e teste equivalências (De Morgan,
            contrapositiva…) na calculadora.
          </p>
          <Link to="/lab?aba=logica" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
            Abrir a calculadora de Lógica
          </Link>
        </>
      ) : null}
    </Card>
  );
}
