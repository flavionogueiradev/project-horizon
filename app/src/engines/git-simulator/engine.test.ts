import { describe, expect, it } from 'vitest';
import type { GitMission } from '../../schemas/challenge.schema.ts';
import {
  createInitialGitState,
  evaluateGitMission,
  executeGitCommand,
} from './engine.ts';

const baseMission: GitMission = {
  id: 'm-git-1',
  titulo: 'Ciclo diário sem .exe',
  enunciado: 'Adicione main.c, ignore app.exe, comite e dê push.',
  arquivosIniciais: [
    { nome: 'main.c', estadoInicial: 'modified' },
    { nome: 'app.exe', estadoInicial: 'untracked' },
  ],
  gitignoreRegras: ['*.exe'],
  branchesIniciais: ['main'],
  branchInicial: 'main',
  objetivo: {
    arquivosComitados: ['main.c'],
    arquivosIgnoradosIntactos: ['app.exe'],
    exigirPushOrigin: true,
  },
};

describe('Motor git-simulator', () => {
  it('falha commit se staging vazio ou mensagem vazia e bloqueia arquivo de .gitignore', () => {
    let state = createInitialGitState(baseMission);

    const emptyCommit = executeGitCommand(state, 'git commit -m "teste"');
    expect(emptyCommit.ok).toBe(false);

    const blockedAdd = executeGitCommand(state, 'git add app.exe');
    expect(blockedAdd.ok).toBe(false);
    expect(blockedAdd.output).toContain('.gitignore');

    state = executeGitCommand(state, 'git add .').state;
    expect(state.files['main.c']).toBe('staged');
    expect(state.files['app.exe']).toBe('ignored');

    const noMsg = executeGitCommand(state, 'git commit -m ""');
    expect(noMsg.ok).toBe(false);

    state = executeGitCommand(state, 'git commit -m "feat: solucao 1001"').state;
    expect(state.files['main.c']).toBe('committed');
    expect(evaluateGitMission(state, baseMission).ok).toBe(false); // falta push

    state = executeGitCommand(state, 'git push').state;
    expect(evaluateGitMission(state, baseMission).ok).toBe(true);
  });

  it('suporta criar branch, comitar, voltar para main e fazer merge', () => {
    const mergeMission: GitMission = {
      ...baseMission,
      objetivo: {
        arquivosComitados: ['main.c'],
        arquivosIgnoradosIntactos: ['app.exe'],
        exigirPushOrigin: false,
        branchAlvo: 'main',
        branchMescladaEmMain: 'feature-c',
      },
    };

    let state = createInitialGitState(mergeMission);
    state = executeGitCommand(state, 'git switch -c feature-c').state;
    expect(state.currentBranch).toBe('feature-c');

    state = executeGitCommand(state, 'git add main.c').state;
    state = executeGitCommand(state, 'git commit -m "feat: ajusta main.c"').state;
    state = executeGitCommand(state, 'git switch main').state;
    state = executeGitCommand(state, 'git merge feature-c').state;

    expect(evaluateGitMission(state, mergeMission).ok).toBe(true);
  });
});
