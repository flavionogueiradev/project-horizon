import {
  BackupPayloadSchema,
  type BackupPayload,
  type BackupPayloadV2,
} from '../schemas/backup.schema.ts';
import type { PersistencePort } from './persistence-port.ts';

export function normalizeBackupToV2(payload: BackupPayload): BackupPayloadV2 {
  const syncedCards = payload.data.fsrsCards.map((c) => {
    const rawDue = c.cardState.due instanceof Date ? c.cardState.due : new Date(c.cardState.due);
    const fallbackDue = new Date(c.dueAt);
    const dueIso = !Number.isNaN(rawDue.getTime())
      ? rawDue.toISOString()
      : !Number.isNaN(fallbackDue.getTime())
        ? fallbackDue.toISOString()
        : payload.exportedAt;

    let lastReview: string | undefined;
    if (c.cardState.last_review !== undefined && c.cardState.last_review !== null) {
      const lrDate =
        c.cardState.last_review instanceof Date
          ? c.cardState.last_review
          : new Date(c.cardState.last_review);
      if (!Number.isNaN(lrDate.getTime())) {
        lastReview = lrDate.toISOString();
      }
    }

    return {
      ...c,
      dueAt: dueIso,
      cardState: {
        ...c.cardState,
        due: dueIso,
        last_review: lastReview,
      },
    };
  });

  if (payload.schemaVersion === 1) {
    return {
      app: payload.app,
      schemaVersion: 2,
      exportedAt: payload.exportedAt,
      data: {
        ...payload.data,
        fsrsCards: syncedCards,
        challengeProgress: [],
        sprintBossResults: [],
      },
    };
  }

  return {
    ...payload,
    data: {
      ...payload.data,
      fsrsCards: syncedCards,
    },
  };
}

export function downloadBackupFile(payload: BackupPayloadV2): void {
  const datePart = new Date().toISOString().slice(0, 10);
  const filename = `project-horizon-backup-${datePart}.json`;
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function exportAndDownloadBackup(port: PersistencePort): Promise<BackupPayloadV2> {
  const payload = await port.exportBackup();
  downloadBackupFile(payload);
  return payload;
}

export async function parseAndImportBackup(
  port: PersistencePort,
  rawJson: string,
): Promise<BackupPayloadV2> {
  const parsedRaw: unknown = JSON.parse(rawJson);
  const validated = BackupPayloadSchema.parse(parsedRaw);
  const normalized = normalizeBackupToV2(validated);
  await port.importBackup(normalized);
  return normalized;
}

export function needsBackupReminder(
  ultimoBackupEm: string | null,
  hasActivity: boolean,
  now: Date = new Date(),
): boolean {
  if (!hasActivity) return false;
  if (!ultimoBackupEm) return true;
  const lastMs = new Date(ultimoBackupEm).getTime();
  if (Number.isNaN(lastMs)) return true;
  const diffDays = (now.getTime() - lastMs) / (1000 * 60 * 60 * 24);
  return diffDays > 7;
}
