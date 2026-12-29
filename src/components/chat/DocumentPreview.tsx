"use client";

import { useMemo, useState } from "react";
import hljs from "highlight.js";
import { ApiError, commitChanges, commitDocument } from "@/lib/api";
import type { DocumentArtifact } from "@/lib/types";
import { cx } from "@/lib/utils";
import { CopyButton } from "@/components/CopyButton";
import {
  CheckIcon,
  CodeIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  FileTextIcon,
  GitBranchIcon,
  GitHubIcon,
} from "@/components/icons";
import { Markdown } from "@/components/markdown/Markdown";
import styles from "./DocumentPreview.module.css";

interface DocumentPreviewProps {
  artifact: DocumentArtifact;
  userId: string;
  githubConnected: boolean;
  onConnectGitHub: () => void;
  onArtifactCommitted?: (updated: DocumentArtifact) => void;
}

export function DocumentPreview({
  artifact,
  userId,
  githubConnected,
  onConnectGitHub,
  onArtifactCommitted,
}: DocumentPreviewProps) {
  const isMarkdown = useMemo(
    () => artifact.language === "markdown" || /\.(md|mdx)$/i.test(artifact.filename),
    [artifact.filename, artifact.language],
  );
  const isWorkflow = useMemo(
    () => artifact.filename.toLowerCase().startsWith(".github/workflows/"),
    [artifact.filename],
  );

  const defaultBranch = useMemo(() => {
    if (artifact.branch && artifact.branch !== "main") return artifact.branch;
    if (isMarkdown) return "docs/update-readme";
    if (isWorkflow || /dockerfile|compose|k8s\//i.test(artifact.filename)) {
      return "devops/add-docker-and-ci";
    }
    return "test/add-tests-and-fixes";
  }, [artifact.branch, artifact.filename, isMarkdown, isWorkflow]);

  const [view, setView] = useState<"preview" | "code">(isMarkdown ? "preview" : "code");
  const [commitOpen, setCommitOpen] = useState(false);
  const [branch, setBranch] = useState(defaultBranch);
  const [commitMessage, setCommitMessage] = useState(
    isMarkdown
      ? `update ${artifact.filename} documentation`
      : `update ${artifact.filename} with verified changes`,
  );
  const [createPr, setCreatePr] = useState(true);
  const [committing, setCommitting] = useState(false);
  const [commitError, setCommitError] = useState<string | null>(null);

  const codeLines = useMemo(() => artifact.content.split("\n"), [artifact.content]);
  const highlightedHtml = useMemo(() => {
    const lang = (artifact.language || "").toLowerCase();
    try {
      return lang && hljs.getLanguage(lang)
        ? hljs.highlight(artifact.content, { language: lang, ignoreIllegals: true }).value
        : hljs.highlightAuto(artifact.content).value;
    } catch {
      return null;
    }
  }, [artifact.content, artifact.language]);
  const hasRepo = Boolean(artifact.owner && artifact.repo);

  function handleDownload() {
    const mime = isMarkdown ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8";
    const blob = new Blob([artifact.content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = artifact.filename.split("/").pop() || "artifact.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleCommit() {
    if (!artifact.owner || !artifact.repo || !userId || committing) return;
    setCommitting(true);
    setCommitError(null);

    try {
      const targetBranch = branch.trim() || defaultBranch;
      const msg = commitMessage.trim() || `update ${artifact.filename}`;

      if (isMarkdown) {
        const res = await commitDocument({
          user_id: userId,
          provider: artifact.provider ?? "github",
          owner: artifact.owner,
          repo: artifact.repo,
          path: artifact.filename,
          content: artifact.content,
          branch: targetBranch,
          base_branch: "main",
          create_new_branch: targetBranch !== "main",
          open_pr: createPr && targetBranch !== "main",
          commit_message: msg,
        });
        onArtifactCommitted?.({
          ...artifact,
          branch: res.branch,
          committed: true,
          commit_url: res.commit_url,
          pr_url: res.pr_url,
        });
      } else {
        const res = await commitChanges({
          user_id: userId,
          provider: artifact.provider ?? "github",
          owner: artifact.owner,
          repo: artifact.repo,
          files: [{ path: artifact.filename, content: artifact.content }],
          branch: targetBranch,
          base_branch: "main",
          create_new_branch: targetBranch !== "main",
          open_pr: createPr && targetBranch !== "main",
          allow_workflows: isWorkflow,
          commit_message: msg,
        });
        onArtifactCommitted?.({
          ...artifact,
          branch: res.branch,
          committed: true,
          commit_url: res.commit_url,
          pr_url: res.pr_url,
        });
      }

      setCommitOpen(false);
    } catch (err) {
      setCommitError(
        err instanceof ApiError ? err.message : "Failed to commit file to GitHub.",
      );
    } finally {
      setCommitting(false);
    }
  }

  return (
    <section className={styles.card} aria-label={`${artifact.filename} preview`}>
      <header className={styles.header}>
        <div className={styles.fileMeta}>
          <span className={styles.fileIcon}>
            {isMarkdown ? (
              <FileTextIcon width={15} height={15} />
            ) : (
              <CodeIcon width={15} height={15} />
            )}
          </span>
          <span className={styles.filename}>{artifact.filename}</span>
          {hasRepo && (
            <span className={styles.repoTag}>
              {artifact.owner}/{artifact.repo}
            </span>
          )}
          {!isMarkdown && artifact.language && (
            <span className={styles.langPill}>{artifact.language}</span>
          )}
          <span className={cx(styles.statusPill, artifact.committed && styles.committedPill)}>
            {artifact.committed ? (
              <>
                <CheckIcon width={12} height={12} />
                <span>Committed</span>
              </>
            ) : (
              <span>{isMarkdown ? "Draft" : "Verified"}</span>
            )}
          </span>
        </div>

        <div className={styles.controls}>
          {isMarkdown ? (
            <div className={styles.segmented} role="tablist" aria-label="View mode">
              <button
                type="button"
                role="tab"
                aria-selected={view === "preview"}
                className={cx(styles.segBtn, view === "preview" && styles.segActive)}
                onClick={() => setView("preview")}
              >
                <EyeIcon width={13} height={13} />
                <span>Preview</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === "code"}
                className={cx(styles.segBtn, view === "code" && styles.segActive)}
                onClick={() => setView("code")}
              >
                <CodeIcon width={13} height={13} />
                <span>Code</span>
              </button>
            </div>
          ) : (
            <span className={styles.lineCount}>{codeLines.length} lines</span>
          )}

          <CopyButton text={artifact.content} label="Copy" />

          <button
            type="button"
            onClick={handleDownload}
            className={styles.iconAction}
            title={`Download ${artifact.filename}`}
            aria-label={`Download ${artifact.filename}`}
          >
            <DownloadIcon width={14} height={14} />
          </button>
        </div>
      </header>

      <div className={styles.viewport}>
        {isMarkdown && view === "preview" ? (
          <div className={styles.previewPane}>
            <Markdown content={artifact.content} />
          </div>
        ) : (
          <div className={styles.codePane}>
            <div className={styles.codeGrid}>
              <div className={styles.gutter} aria-hidden="true">
                {codeLines.map((_, i) => (
                  <span key={i} className={styles.lineNum}>
                    {i + 1}
                  </span>
                ))}
              </div>
              <pre className={styles.codePre}>
                {highlightedHtml ? (
                  <code
                    className="hljs"
                    dangerouslySetInnerHTML={{ __html: highlightedHtml }}
                  />
                ) : (
                  <code>{artifact.content}</code>
                )}
              </pre>
            </div>
          </div>
        )}
      </div>

      {hasRepo && (
        <footer className={styles.footer}>
          {artifact.committed ? (
            <div className={styles.committedBar}>
              <span className={styles.committedInfo}>
                <GitBranchIcon width={14} height={14} />
                <span>
                  Saved on <code>{artifact.branch}</code>
                </span>
              </span>
              <div className={styles.links}>
                {artifact.pr_url && (
                  <a
                    href={artifact.pr_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.extLink}
                  >
                    <span>View Pull Request</span>
                    <ExternalLinkIcon width={13} height={13} />
                  </a>
                )}
                {artifact.commit_url && (
                  <a
                    href={artifact.commit_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.extLink}
                  >
                    <span>View Commit</span>
                    <ExternalLinkIcon width={13} height={13} />
                  </a>
                )}
              </div>
            </div>
          ) : !commitOpen ? (
            <div className={styles.draftBar}>
              <span className={styles.draftHint}>
                Not committed yet — review above or push this file to GitHub.
              </span>
              <button
                type="button"
                onClick={() => setCommitOpen(true)}
                className={styles.primaryBtn}
              >
                <GitBranchIcon width={14} height={14} />
                <span>Commit File</span>
              </button>
            </div>
          ) : (
            <div className={styles.commitForm}>
              <div className={styles.formGrid}>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Target branch</span>
                  <input
                    type="text"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className={styles.input}
                    placeholder={defaultBranch}
                  />
                </label>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Commit message</span>
                  <input
                    type="text"
                    value={commitMessage}
                    onChange={(e) => setCommitMessage(e.target.value)}
                    className={styles.input}
                    placeholder={`update ${artifact.filename}`}
                  />
                </label>
              </div>

              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={createPr}
                  onChange={(e) => setCreatePr(e.target.checked)}
                />
                <span>Open a Pull Request into `main` (recommended)</span>
              </label>

              {commitError && <p className={styles.commitError}>{commitError}</p>}

              <div className={styles.formActions}>
                <button
                  type="button"
                  onClick={() => {
                    setCommitOpen(false);
                    setCommitError(null);
                  }}
                  className={styles.cancelBtn}
                  disabled={committing}
                >
                  Cancel
                </button>
                {githubConnected ? (
                  <button
                    type="button"
                    onClick={() => void handleCommit()}
                    className={styles.primaryBtn}
                    disabled={committing}
                  >
                    <GitBranchIcon width={14} height={14} />
                    <span>{committing ? "Committing…" : "Confirm & Commit"}</span>
                  </button>
                ) : (
                  <button type="button" onClick={onConnectGitHub} className={styles.primaryBtn}>
                    <GitHubIcon width={14} height={14} />
                    <span>Connect GitHub to Commit</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </footer>
      )}
    </section>
  );
}
