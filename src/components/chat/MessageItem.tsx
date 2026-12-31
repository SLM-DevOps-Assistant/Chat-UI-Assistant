"use client";

import { useEffect, useMemo, useState } from "react";
import { ApiError, commitChanges } from "@/lib/api";
import type { ChatMessage, DocumentArtifact } from "@/lib/types";
import { formatClockTime, humanizeAgent } from "@/lib/utils";
import { CopyButton } from "@/components/CopyButton";
import { GitBranchIcon, GitHubIcon, GitLabIcon, RetryIcon } from "@/components/icons";
import { Markdown } from "@/components/markdown/Markdown";
import { DocumentPreview } from "./DocumentPreview";
import styles from "./MessageItem.module.css";

interface MessageItemProps {
  message: ChatMessage;
  userId: string;
  githubConnected: boolean;
  gitlabConnected?: boolean;
  onRetry?: () => void;
  onConnectGitHub?: () => void;
  onConnectGitLab?: () => void;
  onArtifactCommitted?: (artifact: DocumentArtifact) => void;
  onArtifactsCommitted?: (artifacts: DocumentArtifact[]) => void;
}

export function MessageItem({
  message,
  userId,
  githubConnected,
  gitlabConnected = false,
  onRetry,
  onConnectGitHub,
  onConnectGitLab,
  onArtifactCommitted,
  onArtifactsCommitted,
}: MessageItemProps) {
  // Detect a multi-file batch targeting the same repository (e.g., source fix + regression tests)
  const batchGroup = useMemo(() => {
    const arts = message.artifacts ?? [];
    const uncommitted = arts.filter((a) => !a.committed && a.owner && a.repo);
    if (uncommitted.length < 2) return null;
    const owner = uncommitted[0].owner!;
    const repo = uncommitted[0].repo!;
    const sameRepo = uncommitted.filter((a) => a.owner === owner && a.repo === repo);
    if (sameRepo.length < 2) return null;
    const hasWorkflows = sameRepo.some((a) =>
      a.filename.toLowerCase().startsWith(".github/workflows/"),
    );
    const isDevopsBatch =
      hasWorkflows ||
      sameRepo.every((a) =>
        /(^|\/)(dockerfile|compose|docker-compose|\.dockerignore|\.env\.example|nginx)|^(k8s|deploy|infra)\//i.test(
          a.filename,
        ),
      );
    const suggestedBranch =
      sameRepo.find((a) => a.branch && a.branch !== "main")?.branch ||
      (isDevopsBatch ? "devops/add-docker-and-ci" : "test/add-tests-and-fixes");
    const defaultMessage = isDevopsBatch
      ? "add validated devops and ci-cd configs"
      : "add verified tests and bug fixes";
    const provider: "github" | "gitlab" = sameRepo[0].provider === "gitlab" ? "gitlab" : "github";
    return { owner, repo, provider, files: sameRepo, suggestedBranch, defaultMessage, hasWorkflows };
  }, [message.artifacts]);

  const [batchOpen, setBatchOpen] = useState(false);
  const [batchBranch, setBatchBranch] = useState(
    batchGroup?.suggestedBranch ?? "test/add-tests-and-fixes",
  );
  const [batchMessage, setBatchMessage] = useState("add verified tests and bug fixes");
  const [batchCreatePr, setBatchCreatePr] = useState(true);
  const [batchCommitting, setBatchCommitting] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);

  if (message.role === "user") {
    return (
      <article className={styles.userRow}>
        <div className={styles.userBubble}>{message.content}</div>
      </article>
    );
  }

  const isError = message.status === "error";

  async function handleBatchCommit() {
    if (!batchGroup || !userId || batchCommitting) return;
    setBatchCommitting(true);
    setBatchError(null);
    try {
      const targetBranch = batchBranch.trim() || batchGroup.suggestedBranch;
      const res = await commitChanges({
        user_id: userId,
        provider: batchGroup.provider,
        owner: batchGroup.owner,
        repo: batchGroup.repo,
        files: batchGroup.files.map((f) => ({ path: f.filename, content: f.content })),
        branch: targetBranch,
        base_branch: "main",
        create_new_branch: targetBranch !== "main",
        open_pr: batchCreatePr && targetBranch !== "main",
        allow_workflows: batchGroup.hasWorkflows,
        commit_message: batchMessage.trim() || batchGroup.defaultMessage,
      });

      const updated = batchGroup.files.map((art) => ({
        ...art,
        branch: res.branch,
        committed: true,
        commit_url: res.commit_url,
        pr_url: res.pr_url,
      }));
      onArtifactsCommitted?.(updated);
      setBatchOpen(false);
    } catch (err) {
      setBatchError(
        err instanceof ApiError ? err.message : "Failed to commit files in one Pull Request.",
      );
    } finally {
      setBatchCommitting(false);
    }
  }

  return (
    <article className={styles.assistantRow}>
      <header className={styles.meta}>
        <span className={styles.agentBadge} title={message.routingReason || undefined}>
          <span>{humanizeAgent(message.agent)}</span>
        </span>
        {typeof message.toolCalls === "number" && message.toolCalls > 0 && (
          <span className={styles.toolMeta}>
            {message.toolCalls} tool {message.toolCalls === 1 ? "call" : "calls"}
          </span>
        )}
        {!message.streaming && (
          <span className={styles.timestamp}>{formatClockTime(message.createdAt)}</span>
        )}
      </header>

      {isError ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{message.content}</p>
          {onRetry && (
            <button type="button" onClick={onRetry} className={styles.retryButton}>
              <RetryIcon width={14} height={14} />
              <span>Retry</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {message.streaming && !message.content ? (
            <ThinkingIndicator statusText={message.statusText} />
          ) : (
            <div className={styles.body}>
              <Markdown content={message.content} />
              {message.streaming && (
                <div className={styles.streamFooter}>
                  <span className={styles.streamCursor} aria-hidden="true" />
                  {message.statusText && (
                    <span className={styles.streamHint}>{message.statusText}</span>
                  )}
                </div>
              )}
            </div>
          )}

          {message.artifacts && message.artifacts.length > 0 && (
            <div className={styles.artifacts}>
              {message.artifacts.map((artifact) => (
                <DocumentPreview
                  key={artifact.id}
                  artifact={artifact}
                  userId={userId}
                  githubConnected={
                    artifact.provider === "gitlab" ? gitlabConnected : githubConnected
                  }
                  onConnectGitHub={
                    artifact.provider === "gitlab"
                      ? (onConnectGitLab ?? (() => {}))
                      : (onConnectGitHub ?? (() => {}))
                  }
                  onArtifactCommitted={onArtifactCommitted}
                />
              ))}

              {batchGroup && (
                <section className={styles.batchBar} aria-label="Commit all files in one PR">
                  {!batchOpen ? (
                    <div className={styles.batchSummary}>
                      <div className={styles.batchInfo}>
                        <span className={styles.batchTitle}>
                          Commit all {batchGroup.files.length} files together on{" "}
                          <code>
                            {batchGroup.owner}/{batchGroup.repo}
                          </code>
                        </span>
                        <div className={styles.batchChips}>
                          {batchGroup.files.map((f) => (
                            <span key={f.id} className={styles.batchChip}>
                              {f.filename}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBatchBranch(batchGroup.suggestedBranch);
                          setBatchMessage(batchGroup.defaultMessage);
                          setBatchOpen(true);
                        }}
                        className={styles.authActionBtn}
                      >
                        <GitBranchIcon width={14} height={14} />
                        <span>Commit All in One PR</span>
                      </button>
                    </div>
                  ) : (
                    <div className={styles.batchForm}>
                      <div className={styles.batchFormGrid}>
                        <label className={styles.batchField}>
                          <span className={styles.batchFieldLabel}>Target branch</span>
                          <input
                            type="text"
                            value={batchBranch}
                            onChange={(e) => setBatchBranch(e.target.value)}
                            className={styles.batchInput}
                          />
                        </label>
                        <label className={styles.batchField}>
                          <span className={styles.batchFieldLabel}>Commit & PR title</span>
                          <input
                            type="text"
                            value={batchMessage}
                            onChange={(e) => setBatchMessage(e.target.value)}
                            className={styles.batchInput}
                          />
                        </label>
                      </div>

                      <label className={styles.batchCheck}>
                        <input
                          type="checkbox"
                          checked={batchCreatePr}
                          onChange={(e) => setBatchCreatePr(e.target.checked)}
                        />
                        <span>Open a single Pull Request into `main`</span>
                      </label>

                      {batchError && <p className={styles.batchError}>{batchError}</p>}

                      <div className={styles.batchActions}>
                        <button
                          type="button"
                          onClick={() => {
                            setBatchOpen(false);
                            setBatchError(null);
                          }}
                          className={styles.batchCancelBtn}
                          disabled={batchCommitting}
                        >
                          Cancel
                        </button>
                        {(batchGroup.provider === "gitlab" ? gitlabConnected : githubConnected) ? (
                          <button
                            type="button"
                            onClick={() => void handleBatchCommit()}
                            className={styles.authActionBtn}
                            disabled={batchCommitting}
                          >
                            <GitBranchIcon width={14} height={14} />
                            <span>
                              {batchCommitting
                                ? "Committing…"
                                : `Push ${batchGroup.files.length} Files & Open ${batchGroup.provider === "gitlab" ? "MR" : "PR"}`}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={
                              batchGroup.provider === "gitlab"
                                ? onConnectGitLab
                                : onConnectGitHub
                            }
                            className={styles.authActionBtn}
                          >
                            <GitHubIcon width={14} height={14} />
                            <span>
                              Connect {batchGroup.provider === "gitlab" ? "GitLab" : "GitHub"} to Commit
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {message.authRequired && (() => {
            const isGitLabAuth =
              message.authProvider === "gitlab" ||
              (!message.authProvider && /\bgitlab\b/i.test(message.content));
            const handler = isGitLabAuth ? onConnectGitLab : onConnectGitHub;
            if (!handler) return null;
            return (
              <div className={styles.authPrompt}>
                <span className={styles.authPromptText}>
                  This action requires {isGitLabAuth ? "GitLab" : "GitHub"} OAuth authorization.
                </span>
                <button type="button" onClick={handler} className={styles.authActionBtn}>
                  {isGitLabAuth ? (
                    <GitLabIcon width={14} height={14} />
                  ) : (
                    <GitHubIcon width={14} height={14} />
                  )}
                  <span>Connect {isGitLabAuth ? "GitLab" : "GitHub"}</span>
                </button>
              </div>
            );
          })()}

          {!message.streaming && (
            <footer className={styles.actions}>
              <CopyButton text={message.content} label="Copy markdown" />
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className={styles.actionBtn}
                  title="Regenerate response"
                >
                  <RetryIcon width={13} height={13} />
                  <span>Regenerate</span>
                </button>
              )}
            </footer>
          )}
        </>
      )}
    </article>
  );
}

const THINKING_STAGES = [
  "Routing request through supervisor…",
  "Inspecting repository & MCP tools…",
  "Running sandbox analysis, tests, or validation…",
  "Synthesizing structured engineering report…",
];

export function ThinkingIndicator({ statusText }: { statusText?: string }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const fallbackStage =
    THINKING_STAGES[Math.min(Math.floor(elapsed / 6), THINKING_STAGES.length - 1)];

  return (
    <div className={styles.thinkingRow} role="status" aria-live="polite">
      <span className={styles.thinkingText}>{statusText || fallbackStage}</span>
      <span className={styles.thinkingTimer}>{elapsed}s</span>
    </div>
  );
}
