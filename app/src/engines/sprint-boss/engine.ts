import type { SprintBoss } from '../../schemas/sprint-boss.schema.ts';
import type { RecordMistakeInput } from '../../storage/persistence-port.ts';

export interface BossQuestionOutcome {
  questionId: string;
  correct: boolean;
  confidence?: 'chute' | 'acho' | 'certeza';
}

export interface BossEvaluationSummary {
  sprint: 1 | 2 | 3 | 4;
  acertos: number;
  totalQuestoes: number;
  notaPct: number;
  seloConquistado: boolean;
  diagnosticoPorTrilha: Record<string, { acertos: number; total: number }>;
  mistakesToPersist: RecordMistakeInput[];
}

export function evaluateSprintBossSubmission(
  boss: SprintBoss,
  resultsByQuestionId: Record<string, BossQuestionOutcome>,
): BossEvaluationSummary {
  const diagnosticoPorTrilha: Record<string, { acertos: number; total: number }> = {};
  const mistakesToPersist: RecordMistakeInput[] = [];
  const seenCardIds = new Set<string>();
  let acertos = 0;

  for (const q of boss.questoes) {
    const outcome = resultsByQuestionId[q.id];
    const correct = Boolean(outcome?.correct);
    if (correct) acertos++;

    if (!diagnosticoPorTrilha[q.trilha]) {
      diagnosticoPorTrilha[q.trilha] = { acertos: 0, total: 0 };
    }
    diagnosticoPorTrilha[q.trilha].total++;
    if (correct) {
      diagnosticoPorTrilha[q.trilha].acertos++;
    } else {
      const cardId = `boss-${boss.sprint}-${q.id}`;
      if (!seenCardIds.has(cardId)) {
        seenCardIds.add(cardId);
        mistakesToPersist.push({
          card: {
            id: cardId,
            trilha: q.trilha,
            origem: 'hipercorrecao',
            microLicaoRef: q.microLicao,
            frente: q.cardRevisaoGerado.frente,
            verso: q.cardRevisaoGerado.verso,
            explicacaoExtra: q.feedbackErroComum,
            altaPrioridade: outcome?.confidence === 'certeza',
          },
          trapId: `trap-boss-${boss.sprint}-${q.id}`,
          origemRef: `Chefão Sprint ${boss.sprint} (${q.microLicao})`,
          tituloArmadilha: q.cardRevisaoGerado.tituloArmadilha ?? q.titulo,
          erroCometido: `Errou no Chefão do Sprint ${boss.sprint}: ${q.titulo}`,
        });
      }
    }
  }

  const totalQuestoes = boss.questoes.length;
  const notaPct = totalQuestoes > 0 ? Math.round((acertos / totalQuestoes) * 100) : 0;
  const seloConquistado = notaPct >= boss.notaCorteSeloPct;

  return {
    sprint: boss.sprint,
    acertos,
    totalQuestoes,
    notaPct,
    seloConquistado,
    diagnosticoPorTrilha,
    mistakesToPersist,
  };
}
