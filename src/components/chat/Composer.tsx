"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import type { AgentInfo } from "@/lib/types";
import { ArrowUpIcon } from "@/components/icons";
import styles from "./Composer.module.css";

interface ComposerProps {
  value: string;
  agents: AgentInfo[];
  targetAgent: string;
  busy: boolean;
  focusKey?: string | null;
  onChange: (value: string) => void;
  onTargetAgentChange: (agent: string) => void;
  onSubmit: () => void;
  onStop: () => void;
}

export function Composer({
  value,
  agents,
  targetAgent,
  busy,
  focusKey,
  onChange,
  onTargetAgentChange,
  onSubmit,
  onStop,
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [focusKey]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (!busy && value.trim()) onSubmit();
    }
  }

  const canSend = !busy && value.trim().length > 0;

  return (
    <div className={styles.outer}>
      <div className={styles.card}>
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Paste a GitHub or GitLab URL, check Docker Hub tags, or ask an engineering question…"
          className={styles.textarea}
          aria-label="Message prompt"
        />

        <div className={styles.toolbar}>
          <div className={styles.left}>
            <label className={styles.routeLabel}>
              <span className={styles.routePrefix}>Route:</span>
              <select
                value={targetAgent}
                onChange={(e) => onTargetAgentChange(e.target.value)}
                className={styles.select}
                aria-label="Target specialist agent"
              >
                <option value="">Auto (Supervisor)</option>
                {agents.map((agent) => (
                  <option key={agent.name} value={agent.name}>
                    {agent.display_name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className={styles.right}>
            {busy ? (
              <button
                type="button"
                onClick={onStop}
                className={styles.stopButton}
                aria-label="Cancel request"
              >
                <span className={styles.stopSquare} />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSubmit}
                disabled={!canSend}
                className={styles.sendButton}
                aria-label="Send message"
              >
                <ArrowUpIcon width={16} height={16} />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className={styles.caption}>
        Enter to send · Shift + Enter for new line · Alt + N for new review · GitHub, GitLab &amp; Docker Hub MCP
      </p>
    </div>
  );
}
