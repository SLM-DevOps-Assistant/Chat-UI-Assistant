"use client";

import type { ChatMessage } from "@/lib/types";
import { humanizeAgent } from "@/lib/utils";
import { CopyButton } from "@/components/CopyButton";
import { GitHubIcon, RetryIcon } from "@/components/icons";
import { Markdown } from "@/components/markdown/Markdown";
import styles from "./MessageItem.module.css";

interface MessageItemProps {
  message: ChatMessage;
  onRetry?: () => void;
  onConnectGitHub?: () => void;
}

export function MessageItem({ message, onRetry, onConnectGitHub }: MessageItemProps) {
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
          {message.authRequired && onConnectGitHub && (
            <div className={styles.authPrompt}>
              <span className={styles.authPromptText}>
                Private repository access requires GitHub authorization.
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
      <span className={styles.thinkingText}>Analyzing repository, static checks & CI logs…</span>
    </div>
  );
}
