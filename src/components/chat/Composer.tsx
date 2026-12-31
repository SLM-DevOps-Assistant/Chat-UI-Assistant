"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { AgentInfo } from "@/lib/types";
import { cx } from "@/lib/utils";
import { ArrowUpIcon, CheckIcon, ChevronDownIcon } from "@/components/icons";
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

function summarizeAgent(description: string): string {
  const firstSentence = description.split(".")[0]?.trim() || description;
  return firstSentence.length > 74 ? `${firstSentence.slice(0, 73)}…` : firstSentence;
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
  const pickerRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [focusKey]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  useEffect(() => {
    if (!menuOpen) return;
    function handlePointerDown(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKey(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (!busy && value.trim()) onSubmit();
    }
  }

  const selectedAgent = agents.find((a) => a.name === targetAgent);
  const triggerLabel = selectedAgent ? selectedAgent.display_name : "Auto";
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
          <div className={styles.left} ref={pickerRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className={cx(styles.pickerTrigger, menuOpen && styles.pickerTriggerOpen)}
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              aria-label="Select specialist agent"
            >
              <span className={styles.pickerPrefix}>Agent</span>
              <span className={styles.pickerValue}>{triggerLabel}</span>
              <ChevronDownIcon
                width={13}
                height={13}
                className={cx(styles.pickerChevron, menuOpen && styles.pickerChevronOpen)}
              />
            </button>

            {menuOpen && (
              <div className={styles.pickerMenu} role="listbox" aria-label="Specialist agents">
                <button
                  type="button"
                  role="option"
                  aria-selected={targetAgent === ""}
                  className={cx(styles.pickerOption, targetAgent === "" && styles.pickerOptionActive)}
                  onClick={() => {
                    onTargetAgentChange("");
                    setMenuOpen(false);
                  }}
                >
                  <div className={styles.optionBody}>
                    <span className={styles.optionTitle}>Auto (Supervisor)</span>
                    <span className={styles.optionDesc}>
                      Routes automatically to the right specialist or chains multiple agents
                    </span>
                  </div>
                  {targetAgent === "" && (
                    <CheckIcon width={14} height={14} className={styles.optionCheck} />
                  )}
                </button>

                {agents.length > 0 && <div className={styles.pickerDivider} />}

                {agents.map((agent) => {
                  const isSelected = targetAgent === agent.name;
                  return (
                    <button
                      key={agent.name}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={cx(styles.pickerOption, isSelected && styles.pickerOptionActive)}
                      onClick={() => {
                        onTargetAgentChange(agent.name);
                        setMenuOpen(false);
                      }}
                    >
                      <div className={styles.optionBody}>
                        <span className={styles.optionTitle}>{agent.display_name}</span>
                        <span className={styles.optionDesc}>
                          {summarizeAgent(agent.description)}
                        </span>
                      </div>
                      {isSelected && (
                        <CheckIcon width={14} height={14} className={styles.optionCheck} />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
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
        Enter to send · Shift + Enter for new line · Alt + N for new review
      </p>
    </div>
  );
}
