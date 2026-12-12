import { describe, expect, it, vi } from 'vitest';
import type { BackupPayloadV1, BackupPayloadV2 } from '../schemas/backup.schema.ts';
import { needsBackupReminder, normalizeBackupToV2, parseAndImportBackup } from './backup.ts';
import { DEFAULT_USER_SETTINGS } from './dexie-db.ts';
import type { PersistencePort } from './persistence-port.ts';

function makeV1Backup(): BackupPayloadV1 {
  return {
    app: 'project-horizon-si-1p',
    schemaVersion: 1,
    exportedAt: '2026-03-10T12:00:00.000Z',
    data: {
      userSettings: [DEFAULT_USER_SETTINGS],
      lessonProgress: [],
      beecrowdProgress: [],
      fsrsCards: [
        {
          id: 'card-1',
          trilha: 'logica-aplicada',
          origem: 'base',
          microLicaoRef: 'L1.3',
          frente: 'Frente',
          verso: 'Verso',
          dueAt: '2020-01-01T00:00:00.000Z',
          cardState: {
            due: '2026-03-12T10:00:00.000Z',
            stability: 1,
            difficulty: 5,
            elapsed_days: 0,
            scheduled_days: 2,
            reps: 1,
            lapses: 0,
            state: 2,
          },
        },
      ],
      reviewLogs: [],
      trapsVault: [],
      studySessions: [],
    },
  };
}

describe('Backup v1/v2 e lembrete', () => {
  it('normaliza backup v1 para v2 preenchendo novas tabelas e ressincronizando dueAt', () => {
    const v1 = makeV1Backup();
    const v2 = normalizeBackupToV2(v1);

    expect(v2.schemaVersion).toBe(2);
    expect(v2.data.challengeProgress).toEqual([]);
    expect(v2.data.sprintBossResults).toEqual([]);
    expect(v2.data.fsrsCards[0].dueAt).toBe('2026-03-12T10:00:00.000Z');
  });

  it('valida e importa backup v1 e v2 chamando port.importBackup e rejeita payload inválido', async () => {
    const importBackup = vi.fn().mockResolvedValue(undefined);
    const mockPort = { importBackup } as unknown as PersistencePort;

    const v1Res = await parseAndImportBackup(mockPort, JSON.stringify(makeV1Backup()));
    expect(v1Res.schemaVersion).toBe(2);
    expect(importBackup).toHaveBeenCalledTimes(1);

    const v2Payload: BackupPayloadV2 = {
      ...normalizeBackupToV2(makeV1Backup()),
      data: {
        ...normalizeBackupToV2(makeV1Backup()).data,
        challengeProgress: [
          {
            challengeId: 'D1.3-predict-precedencia',
            trilha: 'logica-aplicada',
            microLicao: 'L1.3',
            tentativas: 1,
            concluidoComCerteza: true,
            concluidoEm: '2026-03-10T12:00:00.000Z',
          },
        ],
      },
    };
    const v2Res = await parseAndImportBackup(mockPort, JSON.stringify(v2Payload));
    expect(v2Res.data.challengeProgress).toHaveLength(1);
    expect(importBackup).toHaveBeenCalledTimes(2);

    await expect(
      parseAndImportBackup(mockPort, JSON.stringify({ app: 'outro', schemaVersion: 99 })),
    ).rejects.toThrow();
  });

  it('lembra do backup só depois de 7 dias do último, ou da primeira conclusão se nunca houve', () => {
    const now = new Date('2026-03-20T12:00:00.000Z');
    const antiga = '2026-03-01T12:00:00.000Z';
    expect(needsBackupReminder(null, null, now)).toBe(false);
    expect(needsBackupReminder(null, '2026-03-20T11:00:00.000Z', now)).toBe(false);
    expect(needsBackupReminder(null, antiga, now)).toBe(true);
    expect(needsBackupReminder('2026-03-18T12:00:00.000Z', antiga, now)).toBe(false);
    expect(needsBackupReminder('2026-03-10T12:00:00.000Z', antiga, now)).toBe(true);
  });

  it('descarta last_review inválido, aceita backup legado com lastVisitedRoute e rejeita dias > 7', async () => {
    const importBackup = vi.fn().mockResolvedValue(undefined);
    const mockPort = { importBackup } as unknown as PersistencePort;

    const legacyV1 = makeV1Backup() as unknown as Record<string, unknown>;
    const dataObj = legacyV1.data as Record<string, unknown>;
    dataObj.userSettings = [
      {
        ...DEFAULT_USER_SETTINGS,
        lastVisitedRoute: '/licao/L1.3',
        lastActiveLabel: 'L1.3',
      },
    ];
    const cardsArr = dataObj.fsrsCards as Array<Record<string, unknown>>;
    cardsArr[0] = {
      ...cardsArr[0],
      cardState: {
        ...(cardsArr[0].cardState as Record<string, unknown>),
        last_review: 'data-invalida',
      },
    };

    const res = await parseAndImportBackup(mockPort, JSON.stringify(legacyV1));
    expect(res.data.fsrsCards[0].cardState.last_review).toBeUndefined();
    expect(
      'lastVisitedRoute' in (res.data.userSettings[0] as unknown as Record<string, unknown>),
    ).toBe(false);

    const invalidDays = makeV1Backup();
    invalidDays.data.userSettings[0] = {
      ...DEFAULT_USER_SETTINGS,
      metaSemanalTipo: 'dias',
      metaSemanalAlvo: 10,
    };
    await expect(
      parseAndImportBackup(mockPort, JSON.stringify(invalidDays)),
    ).rejects.toThrow(/1 e 7/);
  });
});
