import type { GitMission } from '../../schemas/challenge.schema.ts';

export type GitFileStatus = 'untracked' | 'modified' | 'staged' | 'committed' | 'ignored';

export interface GitCommitNode {
  id: string;
  message: string;
  branch: string;
  files: string[];
}

export interface GitSimState {
  currentBranch: string;
  branches: string[];
  files: Record<string, GitFileStatus>;
  gitignoreRules: string[];
  commitsByBranch: Record<string, GitCommitNode[]>;
  remoteCommitsByBranch: Record<string, GitCommitNode[]>;
  historyLog: string[];
}

export interface GitCommandOutcome {
  state: GitSimState;
  ok: boolean;
  output: string;
}

export function isIgnoredByGitignore(fileName: string, rules: string[]): boolean {
  for (const raw of rules) {
    const rule = raw.trim();
    if (!rule) continue;
    if (rule.startsWith('*.')) {
      const ext = rule.slice(1); // ".exe"
      if (fileName.endsWith(ext)) return true;
    } else if (rule.endsWith('/')) {
      if (fileName.startsWith(rule)) return true;
    } else if (fileName === rule) {
      return true;
    }
  }
  return false;
}

export function createInitialGitState(mission: GitMission): GitSimState {
  const files: Record<string, GitFileStatus> = {};
  for (const f of mission.arquivosIniciais) {
    if (f.estadoInicial !== 'committed' && isIgnoredByGitignore(f.nome, mission.gitignoreRegras)) {
      files[f.nome] = 'ignored';
    } else {
      files[f.nome] = f.estadoInicial;
    }
  }

  const branches = mission.branchesIniciais.length > 0 ? [...mission.branchesIniciais] : ['main'];
  const currentBranch = branches.includes(mission.branchInicial)
    ? mission.branchInicial
    : branches[0];

  const baseCommit: GitCommitNode = {
    id: 'c0',
    message: 'init: repositório inicial',
    branch: 'main',
    files: Object.entries(files)
      .filter(([, st]) => st === 'committed')
      .map(([name]) => name),
  };

  const commitsByBranch: Record<string, GitCommitNode[]> = {};
  const remoteCommitsByBranch: Record<string, GitCommitNode[]> = {};
  for (const br of branches) {
    commitsByBranch[br] = [baseCommit];
    remoteCommitsByBranch[br] = br === 'main' ? [baseCommit] : [];
  }

  return {
    currentBranch,
    branches,
    files,
    gitignoreRules: [...mission.gitignoreRegras],
    commitsByBranch,
    remoteCommitsByBranch,
    historyLog: [`Repositório iniciado na branch ${currentBranch}.`],
  };
}

function cloneState(state: GitSimState): GitSimState {
  const commitsCopy: Record<string, GitCommitNode[]> = {};
  const remoteCopy: Record<string, GitCommitNode[]> = {};
  for (const k of Object.keys(state.commitsByBranch)) {
    commitsCopy[k] = [...state.commitsByBranch[k]];
  }
  for (const k of Object.keys(state.remoteCommitsByBranch)) {
    remoteCopy[k] = [...state.remoteCommitsByBranch[k]];
  }
  return {
    currentBranch: state.currentBranch,
    branches: [...state.branches],
    files: { ...state.files },
    gitignoreRules: [...state.gitignoreRules],
    commitsByBranch: commitsCopy,
    remoteCommitsByBranch: remoteCopy,
    historyLog: [...state.historyLog],
  };
}

export function executeGitCommand(state: GitSimState, commandStr: string): GitCommandOutcome {
  const trimmed = commandStr.trim();
  if (!trimmed) {
    return { state, ok: false, output: 'Digite um comando Git válido (ex.: git status).' };
  }

  const next = cloneState(state);

  if (trimmed === 'git status') {
    const staged = Object.entries(next.files)
      .filter(([, s]) => s === 'staged')
      .map(([n]) => n);
    const pending = Object.entries(next.files)
      .filter(([, s]) => s === 'untracked' || s === 'modified')
      .map(([n]) => n);
    const out = `On branch ${next.currentBranch} | Staged: [${staged.join(', ') || 'nenhum'}] | Pendentes: [${pending.join(', ') || 'nenhum'}]`;
    next.historyLog.push(`$ git status -> ${out}`);
    return { state: next, ok: true, output: out };
  }

  const addMatch = /^git\s+add\s+(.+)$/.exec(trimmed);
  if (addMatch) {
    const target = addMatch[1].trim();
    if (target === '.') {
      let addedCount = 0;
      for (const [name, st] of Object.entries(next.files)) {
        if (st === 'untracked' || st === 'modified') {
          if (isIgnoredByGitignore(name, next.gitignoreRules)) {
            next.files[name] = 'ignored';
          } else {
            next.files[name] = 'staged';
            addedCount++;
          }
        }
      }
      const out =
        addedCount > 0
          ? `${addedCount} arquivo(s) movido(s) para Staging (arquivos do .gitignore foram protegidos).`
          : 'Nenhum arquivo novo para adicionar ao Staging.';
      next.historyLog.push(`$ git add . -> ${out}`);
      return { state: next, ok: true, output: out };
    }

    if (!(target in next.files)) {
      return { state, ok: false, output: `pathspec '${target}' não encontrado neste diretório.` };
    }

    if (isIgnoredByGitignore(target, next.gitignoreRules)) {
      return {
        state,
        ok: false,
        output: `O arquivo '${target}' é ignorado pelo .gitignore (evite subir binários/lixo!).`,
      };
    }

    if (next.files[target] === 'committed') {
      return { state, ok: true, output: `'${target}' já está comitado sem novas alterações.` };
    }

    next.files[target] = 'staged';
    const out = `'${target}' adicionado à Staging Area.`;
    next.historyLog.push(`$ git add ${target}`);
    return { state: next, ok: true, output: out };
  }

  const commitMatch = /^git\s+commit(?:\s+-m\s+["']([^"']*)["'])?$/.exec(trimmed);
  if (commitMatch) {
    const msg = (commitMatch[1] ?? '').trim();
    const stagedFiles = Object.entries(next.files)
      .filter(([, s]) => s === 'staged')
      .map(([n]) => n);

    if (stagedFiles.length === 0) {
      return {
        state,
        ok: false,
        output: 'Nada na Staging Area para comitar. Use "git add <arquivo>" primeiro.',
      };
    }
    if (!msg) {
      return {
        state,
        ok: false,
        output: 'Informe uma mensagem clara com -m "sua mensagem".',
      };
    }

    for (const f of stagedFiles) {
      next.files[f] = 'committed';
    }
    const branchCommits = next.commitsByBranch[next.currentBranch] ?? [];
    const node: GitCommitNode = {
      id: `c${branchCommits.length}`,
      message: msg,
      branch: next.currentBranch,
      files: stagedFiles,
    };
    next.commitsByBranch[next.currentBranch] = [...branchCommits, node];
    const out = `[${next.currentBranch} ${node.id}] ${msg} (${stagedFiles.join(', ')})`;
    next.historyLog.push(`$ ${trimmed} -> ${out}`);
    return { state: next, ok: true, output: out };
  }

  const branchCreateMatch = /^git\s+(?:branch|switch\s+-c|checkout\s+-b)\s+([a-zA-Z0-9._-]+)$/.exec(
    trimmed,
  );
  if (branchCreateMatch) {
    const brName = branchCreateMatch[1];
    if (!next.branches.includes(brName)) {
      next.branches.push(brName);
      next.commitsByBranch[brName] = [...(next.commitsByBranch[next.currentBranch] ?? [])];
      next.remoteCommitsByBranch[brName] = [];
    }
    if (trimmed.includes('switch -c') || trimmed.includes('checkout -b')) {
      next.currentBranch = brName;
    }
    const out = trimmed.includes('branch ')
      ? `Branch '${brName}' criada.`
      : `Branch '${brName}' criada e ativada.`;
    next.historyLog.push(`$ ${trimmed}`);
    return { state: next, ok: true, output: out };
  }

  const switchMatch = /^git\s+(?:switch|checkout)\s+([a-zA-Z0-9._-]+)$/.exec(trimmed);
  if (switchMatch) {
    const targetBr = switchMatch[1];
    if (!next.branches.includes(targetBr)) {
      return {
        state,
        ok: false,
        output: `Branch '${targetBr}' não existe. Crie com "git switch -c ${targetBr}".`,
      };
    }
    next.currentBranch = targetBr;
    next.historyLog.push(`$ ${trimmed}`);
    return { state: next, ok: true, output: `Trocado para branch '${targetBr}'.` };
  }

  const mergeMatch = /^git\s+merge\s+([a-zA-Z0-9._-]+)$/.exec(trimmed);
  if (mergeMatch) {
    const srcBranch = mergeMatch[1];
    if (!next.branches.includes(srcBranch)) {
      return { state, ok: false, output: `Branch '${srcBranch}' não encontrada.` };
    }
    if (srcBranch === next.currentBranch) {
      return { state, ok: false, output: 'Não é possível fazer merge da branch nela mesma.' };
    }
    const targetCommits = next.commitsByBranch[next.currentBranch] ?? [];
    const sourceCommits = next.commitsByBranch[srcBranch] ?? [];
    const seenIds = new Set(targetCommits.map((c) => c.id + c.branch));
    const merged = [...targetCommits];
    for (const c of sourceCommits) {
      const key = c.id + c.branch;
      if (!seenIds.has(key)) {
        merged.push(c);
        seenIds.add(key);
      }
    }
    next.commitsByBranch[next.currentBranch] = merged;
    const out = `Merge de '${srcBranch}' concluído em '${next.currentBranch}'.`;
    next.historyLog.push(`$ ${trimmed} -> ${out}`);
    return { state: next, ok: true, output: out };
  }

  if (trimmed === 'git push' || trimmed.startsWith('git push ')) {
    next.remoteCommitsByBranch[next.currentBranch] = [
      ...(next.commitsByBranch[next.currentBranch] ?? []),
    ];
    const out = `Commits de '${next.currentBranch}' enviados para origin/${next.currentBranch} (GitHub).`;
    next.historyLog.push(`$ ${trimmed} -> ${out}`);
    return { state: next, ok: true, output: out };
  }

  if (trimmed === 'git pull' || trimmed.startsWith('git pull ')) {
    const remote = next.remoteCommitsByBranch[next.currentBranch] ?? [];
    if (remote.length > (next.commitsByBranch[next.currentBranch]?.length ?? 0)) {
      next.commitsByBranch[next.currentBranch] = [...remote];
    }
    const out = `Branch '${next.currentBranch}' sincronizada com origin/${next.currentBranch}.`;
    next.historyLog.push(`$ ${trimmed}`);
    return { state: next, ok: true, output: out };
  }

  return {
    state,
    ok: false,
    output: `Comando "${trimmed}" não suportado neste simulador. Use status, add, commit, branch, switch, merge, push ou pull.`,
  };
}

export function evaluateGitMission(
  state: GitSimState,
  mission: GitMission,
): {
  ok: boolean;
  feedback: string;
} {
  const obj = mission.objetivo;

  for (const file of obj.arquivosComitados) {
    if (state.files[file] !== 'committed') {
      return {
        ok: false,
        feedback: `O arquivo '${file}' ainda não foi comitado (estado atual: ${state.files[file] ?? 'ausente'}).`,
      };
    }
  }

  for (const ignoredFile of obj.arquivosIgnoradosIntactos) {
    if (state.files[ignoredFile] === 'staged' || state.files[ignoredFile] === 'committed') {
      return {
        ok: false,
        feedback: `O arquivo '${ignoredFile}' deveria permanecer fora do repositório (.gitignore).`,
      };
    }
  }

  if (obj.branchAlvo && state.currentBranch !== obj.branchAlvo) {
    return {
      ok: false,
      feedback: `Esta missão espera que você esteja na branch '${obj.branchAlvo}'.`,
    };
  }

  if (obj.branchMescladaEmMain) {
    const mainCommits = state.commitsByBranch['main'] ?? [];
    const hasMerged = mainCommits.some((c) => c.branch === obj.branchMescladaEmMain);
    if (!hasMerged) {
      return {
        ok: false,
        feedback: `Volte para 'main' e execute "git merge ${obj.branchMescladaEmMain}" após comitar na branch.`,
      };
    }
  }

  if (obj.exigirPushOrigin) {
    const localCount = (state.commitsByBranch[state.currentBranch] ?? []).length;
    const remoteCount = (state.remoteCommitsByBranch[state.currentBranch] ?? []).length;
    if (localCount <= 1 || remoteCount < localCount) {
      return {
        ok: false,
        feedback: `Envie seus commits locais para a nuvem com "git push".`,
      };
    }
  }

  return {
    ok: true,
    feedback: 'Missão Git concluída! Fluxo limpo sem subir arquivos ignorados.',
  };
}
