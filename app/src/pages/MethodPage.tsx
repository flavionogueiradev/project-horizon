import { ArrowRight, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ButtonLink, Card } from '../components/ui/index.ts';
import {
  DAILY_ROUTINE,
  EVIDENCE_LABEL,
  MOTIVATION_TRIGGERS,
  STUDY_TECHNIQUES,
  WEAK_HABITS,
  WEAK_HABITS_SOURCE,
  type EvidenceLevel,
} from '../content/method.ts';

const EVIDENCE_CLASS: Record<EvidenceLevel, string> = {
  forte: 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]',
  moderada: 'border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]',
  inicial: 'border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] text-[var(--sem-amber-text)]',
  em_debate:
    'border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] text-[var(--sem-amber-text)]',
  pratica: 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]',
};

function EvidenceTag({ nivel }: { nivel: EvidenceLevel }) {
  return (
    <span
      className={`shrink-0 rounded-full border px-2 py-0.5 text-2xs font-medium ${EVIDENCE_CLASS[nivel]}`}
    >
      {EVIDENCE_LABEL[nivel]}
    </span>
  );
}

export function MethodPage() {
  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Como estudar aqui</h1>
        <p className="prose-66ch mt-1 text-sm text-[var(--text-secondary)]">
          Siga a rotina abaixo e esqueça o resto: o app já aplica as técnicas por você. Se quiser
          saber por que cada coisa existe, está tudo explicado, com a força da prova científica.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          A rotina de um dia (50 minutos)
        </h2>
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {DAILY_ROUTINE.map((passo, idx) => (
            <li key={passo.nome}>
              <Card padding="md" className="flex h-full flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {idx + 1}. {passo.nome}
                  </span>
                  <span className="font-mono text-xs text-[var(--text-muted)]">{passo.tempo}</span>
                </div>
                <p className="text-sm text-[var(--text-secondary)]">{passo.texto}</p>
                <div className="mt-auto pt-1">
                  <ButtonLink
                    to={passo.rota}
                    variant="secondary"
                    size="sm"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    {passo.botao}
                  </ButtonLink>
                </div>
              </Card>
            </li>
          ))}
        </ol>
        <p className="prose-66ch text-sm text-[var(--text-secondary)]">
          Tem mais horas? Faça uma pausa curta e repita com outra matéria. Dois ciclos com matérias
          diferentes costumam render mais do que dois seguidos na mesma.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          As técnicas por trás e de onde vieram
        </h2>
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {STUDY_TECHNIQUES.map((t) => (
            <li key={t.id}>
              <Card padding="md" className="flex h-full flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t.nome}</h3>
                    <div className="text-2xs text-[var(--text-muted)]">{t.origem}</div>
                  </div>
                  <EvidenceTag nivel={t.evidencia} />
                </div>
                <p className="text-sm text-[var(--text-secondary)]">{t.ideia}</p>
                <Link
                  to={t.onde.rota}
                  className="inline-flex items-center gap-1 self-start text-xs text-[var(--sem-blue-text)] hover:underline"
                >
                  {t.onde.texto}
                  <ArrowRight className="h-3 w-3" />
                </Link>
                <details className="group mt-auto border-t border-[var(--border-subtle)] pt-2 text-xs text-[var(--text-secondary)]">
                  <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                    <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
                    O que a pesquisa mostrou
                  </summary>
                  <p className="mt-1.5 leading-relaxed">{t.detalhe}</p>
                  <p className="mt-1.5 text-2xs text-[var(--text-muted)]">{t.fonte}</p>
                </details>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Gatilhos para começar e continuar
        </h2>
        <ul className="space-y-3">
          {MOTIVATION_TRIGGERS.map((g) => (
            <li key={g.nome} className="border-b border-[var(--border-subtle)] pb-3 last:border-b-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{g.nome}</h3>
                <EvidenceTag nivel={g.evidencia} />
              </div>
              <p className="prose-66ch mt-1 text-sm text-[var(--text-secondary)]">{g.texto}</p>
              {g.fonte ? (
                <p className="mt-1 text-2xs text-[var(--text-muted)]">{g.fonte}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          O que quase todo mundo faz e rende pouco
        </h2>
        <ul className="prose-66ch list-disc space-y-1.5 pl-5 text-sm text-[var(--text-secondary)]">
          {WEAK_HABITS.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
        <p className="text-2xs text-[var(--text-muted)]">{WEAK_HABITS_SOURCE}</p>
      </section>
    </div>
  );
}
