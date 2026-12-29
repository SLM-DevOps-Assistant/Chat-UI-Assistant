"use client";

import type { ChatMessage, DocumentArtifact } from "@/lib/types";
import { humanizeAgent } from "@/lib/utils";
import { CopyButton } from "@/components/CopyButton";
import { GitHubIcon, RetryIcon } from "@/components/icons";
import { Markdown } from "@/components/markdown/Markdown";
import { DocumentPreview } from "./DocumentPreview";
import styles from "./MessageItem.module.css";

interface MessageItemProps {
  message: ChatMessage;
  userId: string;
  githubConnected: boolean;
  onRetry?: () => void;
  onConnectGitHub?: () => void;
  onArtifactCommitted?: (artifact: DocumentArtifact) => void;
}

export function MessageItem({
  message,
  userId,
  githubConnected,
  onRetry,
  onConnectGitHub,
  onArtifactCommitted,
}: MessageItemProps) {
  if (message.role === "user") {
    return (
      <article className={styles.userRow}>
        <div className={styles.userBubble}>{message.content}</div>
      </article>
    );
  }

  const isError = message.status === "error";

  return (
    <article className={styles.assistantRow}>
      <header className={styles.meta}>
        <span className={styles.agentBadge} title={message.routingReason || undefined}>
          <span className={styles.agentMarker} />
          <span>{humanizeAgent(message.agent)}</span>
        </span>
        {typeof message.toolCalls === "number" && message.toolCalls > 0 && (
          <span className={styles.toolMeta}>
            {message.toolCalls} tool {message.toolCalls === 1 ? "call" : "calls"}
          </span>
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
          <div className={styles.body}>
            <Markdown content={message.content} />
          </div>

          {message.artifacts && message.artifacts.length > 0 && (
            <div className={styles.artifacts}>
              {message.artifacts.map((artifact) => (
                <DocumentPreview
                  key={artifact.id}
                  artifact={artifact}
                  userId={userId}
                  githubConnected={githubConnected}
                  onConnectGitHub={onConnectGitHub ?? (() => {})}
                  onArtifactCommitted={onArtifactCommitted}
                />
              ))}
            </div>
          )}

          {message.authRequired && onConnectGitHub && (
            <div className={styles.authPrompt}>
              <span className={styles.authPromptText}>
                This action requires GitHub OAuth authorization.
              </span>
              <button type="button" onClick={onConnectGitHub} className={styles.authActionBtn}>
                <GitHubIcon width={14} height={14} />
                <span>Connect GitHub</span>
              </button>
            </div>
          )}

          <footer className={styles.actions}>
            <CopyButton text={message.content} label="Copy markdown" />
          </footer>
        </>
      )}
    </article>
  );
}

export function ThinkingIndicator() {
  return (
    <div className={styles.thinkingRow} role="status" aria-live="polite">
      <span className={styles.pulse} />
      <span className={styles.thinkingText}>Analyzing repository, docs & CI logs…</span>
    </div>
  );
}
