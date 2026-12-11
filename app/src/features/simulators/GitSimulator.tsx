import { useState } from 'react';
import { CheckCircle2, GitBranch, RotateCcw, Terminal } from 'lucide-react';
import {
  createInitialGitState,
  evaluateGitMission,
  executeGitCommand,
} from '../../engines/git-simulator/engine.ts';
import type { GitMission, GitSimulatorConfig } from '../../schemas/challenge.schema.ts';
import { SimulatorMissionShell } from './SimulatorMissionShell.tsx';

interface GitSimulatorProps {
  config: GitSimulatorConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

export function GitSimulator({
  config,
  completedMissionIds,
  onCompleteMission,
}: GitSimulatorProps) {
  return (
    <SimulatorMissionShell
      missions={config.missoes}
      completedMissionIds={completedMissionIds}
      onCompleteMission={onCompleteMission}
    >
      {({ mission, alreadyCompleted, onSuccess }) => (
        <GitMissionView
          key={mission.id}
          mission={mission}
          alreadyCompleted={alreadyCompleted}
          onSuccess={onSuccess}
        />
      )}
    </SimulatorMissionShell>
  );
}

function GitMissionView({
  mission,
  alreadyCompleted,
  onSuccess,
}: {
  mission: GitMission;
  alreadyCompleted: boolean;
  onSuccess: () => void;
}) {
  const [gitState, setGitState] = useState(() => createInitialGitState(mission));
  const [commandInput, setCommandInput] = useState('');
  const [commitMessage, setCommitMessage] = useState('feat: resolve atividade');
  const [terminalMsg, setTerminalMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [missionFeedback, setMissionFeedback] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  function runCommand(cmd: string) {
    const res = executeGitCommand(gitState, cmd);
    setGitState(res.state);
    setTerminalMsg({ ok: res.ok, text: res.output });
    setMissionFeedback(null);
  }

  function handleValidateMission() {
    const res = evaluateGitMission(gitState, mission);
    setMissionFeedback({ ok: res.ok, text: res.feedback });
    if (res.ok) onSuccess();
  }

  const workingFiles = Object.entries(gitState.files).filter(
    ([, st]) => st === 'untracked' || st === 'modified' || st === 'ignored',
  );
  const stagedFiles = Object.entries(gitState.files).filter(([, st]) => st === 'staged');
  const localCommits = gitState.commitsByBranch[gitState.currentBranch] ?? [];
  const remoteCommits = gitState.remoteCommitsByBranch[gitState.currentBranch] ?? [];

  const canUndoMainCommit =
    Boolean(mission.objetivo.branchMescladaEmMain) &&
    gitState.currentBranch === 'main' &&
    localCommits.length > 1 &&
    !localCommits.some((c) => c.branch === mission.objetivo.branchMescladaEmMain);

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-2 py-0.5 font-mono text-[var(--sem-blue-text)]">
              <GitBranch className="h-3.5 w-3.5" />
              branch atual: {gitState.currentBranch}
            </span>
            {mission.gitignoreRegras.length > 0 ? (
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 font-mono text-[var(--text-muted)]">
                .gitignore: {mission.gitignoreRegras.join(', ')}
              </span>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setGitState(createInitialGitState(mission));
            setTerminalMsg(null);
            setMissionFeedback(null);
          }}
          className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reiniciar Repo
        </button>
      </div>

      {/* 4 Zonas Visuais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
          <div className="font-semibold text-[var(--text-muted)] uppercase tracking-[0.06em] text-[11px]">
            1. Working Tree
          </div>
          <ul className="mt-2 space-y-1.5 font-mono">
            {workingFiles.length === 0 ? (
              <li className="text-[var(--text-muted)]">(limpo)</li>
            ) : (
              workingFiles.map(([name, st]) => (
                <li key={name} className="flex items-center justify-between gap-1">
                  <span
                    className={
                      st === 'ignored'
                        ? 'text-[var(--text-muted)] line-through'
                        : 'text-[var(--sem-amber-text)]'
                    }
                  >
                    {name}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)]">{st}</span>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-[var(--radius-sm)] border border-[var(--sem-blue-border)] bg-[var(--bg-inset)] p-3">
          <div className="font-semibold text-[var(--sem-blue-text)] uppercase tracking-[0.06em] text-[11px]">
            2. Staging Area
          </div>
          <ul className="mt-2 space-y-1.5 font-mono">
            {stagedFiles.length === 0 ? (
              <li className="text-[var(--text-muted)]">(vazio)</li>
            ) : (
              stagedFiles.map(([name]) => (
                <li key={name} className="flex items-center justify-between gap-2 text-[var(--sem-blue-text)]">
                  <span>+ {name}</span>
                  <button
                    type="button"
                    onClick={() => runCommand(`git restore --staged ${name}`)}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    title={`Remover ${name} da Staging Area`}
                  >
                    unstage
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-[var(--radius-sm)] border border-[var(--sem-green-border)] bg-[var(--bg-inset)] p-3">
          <div className="font-semibold text-[var(--sem-green-text)] uppercase tracking-[0.06em] text-[11px]">
            3. Local Repo ({gitState.currentBranch})
          </div>
          <ul className="mt-2 space-y-1 font-mono text-[11px]">
            {localCommits.map((c) => (
              <li key={c.id + c.branch} className="truncate text-[var(--text-primary)]">
                [{c.id}] {c.message}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
          <div className="font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] text-[11px]">
            4. GitHub (origin)
          </div>
          <ul className="mt-2 space-y-1 font-mono text-[11px]">
            {remoteCommits.length === 0 ? (
              <li className="text-[var(--text-muted)]">(sem push ainda)</li>
            ) : (
              remoteCommits.map((c) => (
                <li key={c.id + c.branch} className="truncate text-[var(--sem-green-text)]">
                  [{c.id}] {c.message}
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      {/* Ações rápidas + Mini-terminal */}
      <div className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => runCommand('git status')}
            className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--sem-blue)]"
          >
            git status
          </button>
          <button
            type="button"
            onClick={() => runCommand('git add .')}
            className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--sem-blue)]"
          >
            git add .
          </button>
          {stagedFiles.length > 0 ? (
            <button
              type="button"
              onClick={() => runCommand('git restore --staged .')}
              className="rounded-[var(--radius-sm)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] px-2.5 py-1 font-mono text-xs text-[var(--sem-amber-text)] hover:opacity-90"
            >
              git restore --staged .
            </button>
          ) : null}
          {canUndoMainCommit ? (
            <button
              type="button"
              onClick={() => runCommand('git reset HEAD~1')}
              className="rounded-[var(--radius-sm)] border border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] px-2.5 py-1 font-mono text-xs text-[var(--sem-coral-text)] hover:opacity-90"
            >
              git reset HEAD~1
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => runCommand(`git commit -m "${commitMessage}"`)}
            className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--sem-green)]"
          >
            git commit
          </button>
          <button
            type="button"
            onClick={() => runCommand('git push')}
            className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--sem-green)]"
          >
            git push
          </button>
          <input
            type="text"
            value={commitMessage}
            onChange={(e) => setCommitMessage(e.target.value)}
            aria-label="Mensagem de commit"
            placeholder="Mensagem do commit"
            className="min-w-[180px] flex-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(commandInput);
            setCommandInput('');
          }}
          className="flex items-center gap-2"
        >
          <Terminal className="h-4 w-4 shrink-0 text-[var(--sem-green-text)]" />
          <input
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder='Digite comando (ex.: git switch -c feature, git add main.c, git merge feature)...'
            className="flex-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
          />
          <button
            type="submit"
            className="min-h-[32px] rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--sem-blue)]"
          >
            Executar
          </button>
        </form>

        {terminalMsg ? (
          <div
            className={`rounded px-2.5 py-1.5 font-mono text-xs ${
              terminalMsg.ok
                ? 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                : 'bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
            }`}
          >
            {terminalMsg.text}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleValidateMission}
          className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          Conferir Objetivo Git
        </button>
        {alreadyCompleted ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sem-green-text)]">
            <CheckCircle2 className="h-4 w-4" />
            Missão concluída
          </span>
        ) : null}
      </div>

      {missionFeedback ? (
        <div
          className={`rounded-[var(--radius-md)] border p-3 text-xs ${
            missionFeedback.ok
              ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
              : 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
          }`}
        >
          {missionFeedback.text}
        </div>
      ) : null}
    </div>
  );
}
