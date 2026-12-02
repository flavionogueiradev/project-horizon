import { Check } from 'lucide-react';

export type LessonStepNumber = 1 | 2 | 3 | 4 | 5 | 6;

const STEP_LABELS: { num: LessonStepNumber; short: string }[] = [
  { num: 1, short: 'Analogia' },
  { num: 2, short: 'Simulador' },
  { num: 3, short: 'Predict' },
  { num: 4, short: 'Guiada' },
  { num: 5, short: 'Prática' },
  { num: 6, short: 'Fechamento' },
];

interface StepRoadmapProps {
  currentStep: LessonStepNumber;
  completedSteps: LessonStepNumber[];
  onSelectStep: (step: LessonStepNumber) => void;
}

export function StepRoadmap({
  currentStep,
  completedSteps,
  onSelectStep,
}: StepRoadmapProps) {
  return (
    <nav aria-label="Etapas da micro-lição" className="mb-4 overflow-x-auto">
      <ol className="grid min-w-[540px] grid-cols-6 gap-1.5">
        {STEP_LABELS.map((step) => {
          const isCurrent = step.num === currentStep;
          const isDone = completedSteps.includes(step.num);

          return (
            <li key={step.num}>
              <button
                type="button"
                onClick={() => onSelectStep(step.num)}
                className={`w-full h-9 flex items-center justify-center sm:justify-start gap-1.5 rounded-[var(--radius-sm)] border px-2 text-xs font-medium transition-colors ${
                  isCurrent
                    ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                    : isDone
                      ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    isCurrent
                      ? 'bg-[var(--sem-blue)] text-white'
                      : isDone
                        ? 'bg-[var(--sem-green)] text-black'
                        : 'bg-[var(--bg-inset)] text-[var(--text-muted)]'
                  }`}
                >
                  {isDone && !isCurrent ? <Check className="h-2.5 w-2.5" /> : step.num}
                </span>
                <span className="truncate">{step.short}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
