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
  initialFileStatuses?: Record<string, GitFileStatus>;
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

const BRANCH_NAME_RE = /^[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)*$/;

function isValidBranchName(name: string): boolean {
  if (!BRANCH_NAME_RE.test(name)) return false;
  if (name.includes('..') || name.startsWith('.') || name.endsWith('.')) return false;
  return true;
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
  const initialFileStatuses: Record<string, GitFileStatus> = {};

  for (const f of mission.arquivosIniciais) {
    const resolvedStatus: GitFileStatus =
      f.estadoInicial !== 'committed' && isIgnoredByGitignore(f.nome, mission.gitignoreRegras)
        ? 'ignored'
        : f.estadoInicial;
    files[f.nome] = resolvedStatus;
    initialFileStatuses[f.nome] = resolvedStatus;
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
    initialFileStatuses,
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
    initialFileStatuses: state.initialFileStatuses ? { ...state.initialFileStatuses } : undefined,
    gitignoreRules: [...state.gitignoreRules],
    commitsByBranch: commitsCopy,
    remoteCommitsByBranch: remoteCopy,
    historyLog: [...state.historyLog],
  };
}

function isCommittedInBranch(state: GitSimState, branch: string, fileName: string): boolean {
  const commits = state.commitsByBranch[branch] ?? [];
  return commits.some((c) => c.files.includes(fileName));
}

function getUncommittedBaseStatus(state: GitSimState, fileName: string): GitFileStatus {
  const initial = state.initialFileStatuses?.[fileName];
  if (initial === 'modified' || initial === 'untracked') return initial;
  if (initial === 'ignored') return 'ignored';
  return 'untracked';
}

function syncBranchWorkingTree(state: GitSimState, targetBranch: string): void {
  for (const [name, st] of Object.entries(state.files)) {
    if (st === 'staged' || st === 'ignored') continue;
    const committedHere = isCommittedInBranch(state, targetBranch, name);
    if (committedHere) {
      if (st !== 'modified') {
        state.files[name] = 'committed';
      }
    } else if (st === 'committed') {
      state.files[name] = getUncommittedBaseStatus(state, name);
    }
  }
}

function splitChainedCommands(commandStr: string): string[] {
  const commands: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < commandStr.length; i++) {
    const ch = commandStr[i];
    if (quote) {
      if (ch === '\\' && i + 1 < commandStr.length) {
        current += ch + commandStr[i + 1];
        i++;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      current += ch;
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }

    if (ch === '&' && commandStr[i + 1] === '&') {
      const part = current.trim();
      if (part.length > 0) commands.push(part);
      current = '';
      i++;
      continue;
    }

    current += ch;
  }

  const tail = current.trim();
  if (tail.length > 0) commands.push(tail);
  return commands;
}

function extractCommitMessage(trimmed: string): { matched: boolean; message: string } {
  if (!/^git\s+commit(?:\s|$)/.test(trimmed)) {
    return { matched: false, message: '' };
  }

  const doubleQuoted = /^git\s+commit\s+-m\s+"((?:[^"\\]|\\.)*)"$/.exec(trimmed);
  if (doubleQuoted) {
    return { matched: true, message: doubleQuoted[1].replace(/\\"/g, '"') };
  }

  const singleQuoted = /^git\s+commit\s+-m\s+'((?:[^'\\]|\\.)*)'$/.exec(trimmed);
  if (singleQuoted) {
    return { matched: true, message: singleQuoted[1].replace(/\\'/g, "'") };
  }

  if (/^git\s+commit(?:\s+-m)?$/.test(trimmed)) {
    return { matched: true, message: '' };
  }

  return { matched: false, message: '' };
}

function unstageTargets(
  next: GitSimState,
  originalState: GitSimState,
  targets: string[],
): GitCommandOutcome {
  const resolvedTargets =
    targets.length === 0 || (targets.length === 1 && targets[0] === '.')
      ? Object.entries(next.files)
          .filter(([, st]) => st === 'staged')
          .map(([n]) => n)
      : targets;

  for (const t of resolvedTargets) {
    if (!(t in next.files)) {
      return {
        state: originalState,
        ok: false,
        output: `pathspec '${t}' não encontrado neste diretório.`,
      };
    }
  }

  const unstaged: string[] = [];
  for (const t of resolvedTargets) {
    if (next.files[t] === 'staged') {
      const committedBefore = isCommittedInBranch(next, next.currentBranch, t);
      next.files[t] = committedBefore ? 'modified' : getUncommittedBaseStatus(next, t);
      unstaged.push(t);
    }
  }

  const out =
    unstaged.length > 0
      ? `Removido(s) da Staging Area: ${unstaged.join(', ')}.`
      : 'Nenhum arquivo na Staging Area para remover.';
  next.historyLog.push(`$ unstage -> ${out}`);
  return { state: next, ok: true, output: out };
}

function executeSingleGitCommand(state: GitSimState, commandStr: string): GitCommandOutcome {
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
    const rawTargets = addMatch[1].trim().split(/\s+/).filter(Boolean);
    const isAll =
      rawTargets.length === 1 &&
      (rawTargets[0] === '.' || rawTargets[0] === '-A' || rawTargets[0] === '--all');

    if (isAll) {
      let addedCount = 0;
      let ignoredCount = 0;
      for (const [name, st] of Object.entries(next.files)) {
        if (st === 'ignored') {
          ignoredCount++;
          continue;
        }
        if (st === 'untracked' || st === 'modified') {
          if (isIgnoredByGitignore(name, next.gitignoreRules)) {
            next.files[name] = 'ignored';
            ignoredCount++;
          } else {
            next.files[name] = 'staged';
            addedCount++;
          }
        }
      }
      const ignoreNote =
        next.gitignoreRules.length > 0 && ignoredCount > 0
          ? ' (arquivos do .gitignore foram protegidos)'
          : '';
      const out =
        addedCount > 0
          ? `${addedCount} arquivo(s) movido(s) para Staging${ignoreNote}.`
          : 'Nenhum arquivo novo para adicionar ao Staging.';
      next.historyLog.push(`$ ${trimmed} -> ${out}`);
      return { state: next, ok: true, output: out };
    }

    // Validação atômica de todos os alvos antes de mutar
    for (const target of rawTargets) {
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
    }

    const added: string[] = [];
    const alreadyCommitted: string[] = [];
    for (const target of rawTargets) {
      if (next.files[target] === 'committed') {
        alreadyCommitted.push(target);
      } else {
        next.files[target] = 'staged';
        added.push(target);
      }
    }

    const out =
      added.length > 0
        ? `${added.map((a) => `'${a}'`).join(', ')} adicionado(s) à Staging Area.`
        : `${alreadyCommitted.map((a) => `'${a}'`).join(', ')} já está(ão) comitado(s) sem novas alterações.`;
    next.historyLog.push(`$ ${trimmed}`);
    return { state: next, ok: true, output: out };
  }

  const restoreMatch = /^git\s+restore\s+--staged\s+(.+)$/.exec(trimmed);
  if (restoreMatch) {
    const targets = restoreMatch[1].trim().split(/\s+/).filter(Boolean);
    return unstageTargets(next, state, targets);
  }

  const resetHeadCommitMatch = /^git\s+reset(?:\s+--(soft|mixed))?\s+HEAD~1$/.exec(trimmed);
  if (resetHeadCommitMatch) {
    const mode = resetHeadCommitMatch[1] ?? 'mixed';
    const branchCommits = next.commitsByBranch[next.currentBranch] ?? [];
    if (branchCommits.length <= 1) {
      return {
        state,
        ok: false,
        output: 'Não há commits recentes nesta branch além do commit inicial (c0) para desfazer.',
      };
    }

    const removedCommit = branchCommits[branchCommits.length - 1];
    next.commitsByBranch[next.currentBranch] = branchCommits.slice(0, -1);

    for (const fileName of removedCommit.files) {
      if (!(fileName in next.files)) continue;
      if (mode === 'soft') {
        next.files[fileName] = 'staged';
      } else {
        const stillCommitted = isCommittedInBranch(next, next.currentBranch, fileName);
        next.files[fileName] = stillCommitted
          ? 'modified'
          : getUncommittedBaseStatus(next, fileName);
      }
    }

    const out = `Commit [${removedCommit.id}] desfeito em '${next.currentBranch}' (${
      mode === 'soft' ? 'alterações mantidas na Staging Area' : 'alterações devolvidas ao Working Tree'
    }).`;
    next.historyLog.push(`$ ${trimmed} -> ${out}`);
    return { state: next, ok: true, output: out };
  }

  const resetMatch = /^git\s+reset(?:\s+HEAD)?(?:\s+(.+))?$/.exec(trimmed);
  if (resetMatch) {
    const rawArgs = (resetMatch[1] ?? '').trim();
    const targets = rawArgs ? rawArgs.split(/\s+/).filter(Boolean) : [];
    return unstageTargets(next, state, targets);
  }

  const commitParsed = extractCommitMessage(trimmed);
  if (commitParsed.matched) {
    const msg = commitParsed.message.trim();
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

  const branchCreateMatch = /^git\s+(branch|switch\s+-c|checkout\s+-b)\s+(\S+)$/.exec(trimmed);
  if (branchCreateMatch) {
    const verb = branchCreateMatch[1];
    const brName = branchCreateMatch[2];
    if (!isValidBranchName(brName)) {
      return {
        state,
        ok: false,
        output: `Nome de branch inválido: '${brName}'.`,
      };
    }
    if (!next.branches.includes(brName)) {
      next.branches.push(brName);
      next.commitsByBranch[brName] = [...(next.commitsByBranch[next.currentBranch] ?? [])];
      next.remoteCommitsByBranch[brName] = [];
    }
    const switching = verb.startsWith('switch') || verb.startsWith('checkout');
    if (switching) {
      next.currentBranch = brName;
      syncBranchWorkingTree(next, brName);
    }
    const out = switching
      ? `Branch '${brName}' criada e ativada.`
      : `Branch '${brName}' criada.`;
    next.historyLog.push(`$ ${trimmed}`);
    return { state: next, ok: true, output: out };
  }

  const switchMatch = /^git\s+(?:switch|checkout)\s+(\S+)$/.exec(trimmed);
  if (switchMatch) {
    const targetBr = switchMatch[1];
    if (!isValidBranchName(targetBr)) {
      return {
        state,
        ok: false,
        output: `Nome de branch inválido: '${targetBr}'.`,
      };
    }
    if (!next.branches.includes(targetBr)) {
      return {
        state,
        ok: false,
        output: `Branch '${targetBr}' não existe. Crie com "git switch -c ${targetBr}".`,
      };
    }
    next.currentBranch = targetBr;
    syncBranchWorkingTree(next, targetBr);
    next.historyLog.push(`$ ${trimmed}`);
    return { state: next, ok: true, output: `Trocado para branch '${targetBr}'.` };
  }

  const mergeMatch = /^git\s+merge\s+(\S+)$/.exec(trimmed);
  if (mergeMatch) {
    const srcBranch = mergeMatch[1];
    if (!isValidBranchName(srcBranch)) {
      return {
        state,
        ok: false,
        output: `Nome de branch inválido: '${srcBranch}'.`,
      };
    }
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
      for (const f of c.files) {
        if (f in next.files && next.files[f] !== 'ignored') {
          next.files[f] = 'committed';
        }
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
      syncBranchWorkingTree(next, next.currentBranch);
    }
    const out = `Branch '${next.currentBranch}' sincronizada com origin/${next.currentBranch}.`;
    next.historyLog.push(`$ ${trimmed}`);
    return { state: next, ok: true, output: out };
  }

  return {
    state,
    ok: false,
    output: `Comando "${trimmed}" não suportado neste simulador. Use status, add, restore --staged, reset, commit, branch, switch, merge, push ou pull.`,
  };
}

export function executeGitCommand(state: GitSimState, commandStr: string): GitCommandOutcome {
  const parts = splitChainedCommands(commandStr);
  if (parts.length <= 1) {
    return executeSingleGitCommand(state, commandStr);
  }

  let current = state;
  const outputs: string[] = [];
  for (const part of parts) {
    const res = executeSingleGitCommand(current, part);
    outputs.push(res.output);
    if (!res.ok) {
      return {
        state: res.state,
        ok: false,
        output: outputs.join(' | '),
      };
    }
    current = res.state;
  }

  return {
    state: current,
    ok: true,
    output: outputs.join(' | '),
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
      const allTargetCommittedOnMain = obj.arquivosComitados.every((file) =>
        isCommittedInBranch(state, 'main', file),
      );
      if (allTargetCommittedOnMain && mainCommits.length > 1) {
        return {
          ok: false,
          feedback: `Você comitou direto na 'main'. Rode "git reset HEAD~1" (ou clique no botão de desfazer commit), crie a branch '${obj.branchMescladaEmMain}', comite lá, volte para 'main' e execute "git merge ${obj.branchMescladaEmMain}".`,
        };
      }
      return {
        ok: false,
        feedback: `Volte para 'main' e execute "git merge ${obj.branchMescladaEmMain}" após comitar na branch.`,
      };
    }
  }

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

  const hasIgnoreContext =
    mission.gitignoreRegras.length > 0 || obj.arquivosIgnoradosIntactos.length > 0;

  return {
    ok: true,
    feedback: hasIgnoreContext
      ? 'Missão Git concluída! Fluxo limpo sem subir arquivos ignorados.'
      : 'Missão Git concluída! Fluxo limpo executado com sucesso.',
  };
}
