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

  it('suporta git add múltiplo, -A/--all, unstage, branch com / e mensagens com aspas/&&', () => {
    const richMission: GitMission = {
      id: 'm-git-rich',
      titulo: 'Recursos avançados',
      enunciado: 'Teste múltiplo add, restore e branch com barra',
      arquivosIniciais: [
        { nome: 'index.html', estadoInicial: 'untracked' },
        { nome: 'style.css', estadoInicial: 'untracked' },
      ],
      gitignoreRegras: [],
      branchesIniciais: ['main'],
      branchInicial: 'main',
      objetivo: {
        arquivosComitados: ['index.html', 'style.css'],
        arquivosIgnoradosIntactos: [],
        exigirPushOrigin: false,
        branchAlvo: 'main',
        branchMescladaEmMain: 'feat/ui',
      },
    };

    let state = createInitialGitState(richMission);
    const addMulti = executeGitCommand(state, 'git add index.html style.css');
    expect(addMulti.ok).toBe(true);
    expect(addMulti.state.files['index.html']).toBe('staged');
    expect(addMulti.state.files['style.css']).toBe('staged');

    const unstageOne = executeGitCommand(addMulti.state, 'git restore --staged style.css');
    expect(unstageOne.ok).toBe(true);
    expect(unstageOne.state.files['style.css']).toBe('untracked');
    expect(unstageOne.state.files['index.html']).toBe('staged');

    const resetAll = executeGitCommand(unstageOne.state, 'git reset');
    expect(resetAll.ok).toBe(true);
    expect(resetAll.state.files['index.html']).toBe('untracked');

    // Encadeamento com && e mensagem com apóstrofo e && literal
    const chained = executeGitCommand(
      resetAll.state,
      'git switch -c feat/ui && git add -A && git commit -m "feat: it\'s HTML && CSS"',
    );
    expect(chained.ok).toBe(true);
    expect(chained.state.currentBranch).toBe('feat/ui');
    expect(chained.state.files['index.html']).toBe('committed');

    // Volta para main: arquivos não devem aparecer comitados na main ainda
    const onMain = executeGitCommand(chained.state, 'git switch main');
    expect(onMain.state.files['index.html']).toBe('untracked');

    const merged = executeGitCommand(onMain.state, 'git merge feat/ui');
    expect(merged.ok).toBe(true);
    const evalRes = evaluateGitMission(merged.state, richMission);
    expect(evalRes.ok).toBe(true);
    expect(evalRes.feedback).not.toContain('ignorados');
  });

  it('permite desfazer commit acidental na main com git reset HEAD~1 sem travar missão de branch', () => {
    const branchMission: GitMission = {
      id: 'm-p42-branch-merge',
      titulo: 'Branch e merge',
      enunciado: 'Comite style.css na feat-painel e faça merge na main',
      arquivosIniciais: [
        { nome: 'index.html', estadoInicial: 'committed' },
        { nome: 'style.css', estadoInicial: 'untracked' },
      ],
      gitignoreRegras: [],
      branchesIniciais: ['main'],
      branchInicial: 'main',
      objetivo: {
        arquivosComitados: ['index.html', 'style.css'],
        arquivosIgnoradosIntactos: [],
        exigirPushOrigin: false,
        branchAlvo: 'main',
        branchMescladaEmMain: 'feat-painel',
      },
    };

    let state = createInitialGitState(branchMission);
    state = executeGitCommand(state, 'git add style.css').state;
    state = executeGitCommand(state, 'git commit -m "ops: na main"').state;

    const stuckEval = evaluateGitMission(state, branchMission);
    expect(stuckEval.ok).toBe(false);
    expect(stuckEval.feedback).toContain('git reset HEAD~1');

    state = executeGitCommand(state, 'git reset HEAD~1').state;
    expect(state.files['style.css']).toBe('untracked');

    state = executeGitCommand(
      state,
      'git switch -c feat-painel && git add --all && git commit -m "feat: css" && git switch main && git merge feat-painel',
    ).state;
    expect(evaluateGitMission(state, branchMission).ok).toBe(true);
  });
});
