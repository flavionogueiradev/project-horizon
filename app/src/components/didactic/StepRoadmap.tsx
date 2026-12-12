import { Check } from 'lucide-react';

export type LessonStepNumber = 1 | 2 | 3 | 4 | 5 | 6;

const STEP_LABELS: { num: LessonStepNumber; short: string }[] = [
  { num: 1, short: 'Analogia' },
  { num: 2, short: 'Simular' },
  { num: 3, short: 'Prever' },
  { num: 4, short: 'Guiada' },
  { num: 5, short: 'Prática' },
  { num: 6, short: 'Fechar' },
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
    <nav aria-label="Passos da lição" className="mb-4">
      <ol className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {STEP_LABELS.map((step) => {
          const isCurrent = step.num === currentStep;
          const isDone = completedSteps.includes(step.num);

          return (
            <li key={step.num}>
              <button
                type="button"
                onClick={() => onSelectStep(step.num)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`w-full h-9 flex items-center justify-center sm:justify-start gap-1.5 rounded-[var(--radius-sm)] border px-2 text-xs font-medium transition-colors ${
                  isCurrent
                    ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                    : isDone
                      ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-2xs font-bold ${
                    isCurrent
                      ? 'bg-[var(--sem-blue-solid)] text-white'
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
