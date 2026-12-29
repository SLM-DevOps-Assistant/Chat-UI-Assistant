"use client";

import type { AgentInfo } from "@/lib/types";
import { ArrowRightIcon } from "@/components/icons";
import styles from "./EmptyState.module.css";

const STARTER_PROMPTS = [
  {
    label: "Full review + static analysis",
    prompt: "Run static analysis, tests, and review code quality in https://github.com/octocat/Hello-World",
  },
  {
    label: "Diagnose failing GitHub Actions",
    prompt: "Inspect the latest GitHub Actions CI runs and diagnose any failures in https://github.com/owner/repo",
  },
  {
    label: "Review a private repository",
    prompt: "Analyze my private repository for security risks, complexity, and missing tests",
  },
];

interface EmptyStateProps {
  agents: AgentInfo[];
  onPickPrompt: (prompt: string) => void;
}

export function EmptyState({ agents, onPickPrompt }: EmptyStateProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.hero}>
        <p className={styles.eyebrow}>LangGraph Multi-Agent Gateway</p>
        <h1 className={styles.title}>Inspect repositories with specialist agents.</h1>
        <p className={styles.subtitle}>
          Share any public or OAuth-connected private GitHub repository URL. The analyst runs
          multi-language static analysis, executes tests, and diagnoses GitHub Actions CI runs.
        </p>

        {agents.length > 0 && (
          <div className={styles.agents} aria-label="Registered specialist agents">
            {agents.map((agent) => (
              <span key={agent.name} className={styles.agentPill} title={agent.description}>
                <span className={styles.agentDot} />
                <span>{agent.display_name}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className={styles.prompts}>
        {STARTER_PROMPTS.map((item) => (
          <button
            key={item.label}
            type="button"
            className={styles.card}
            onClick={() => onPickPrompt(item.prompt)}
          >
            <div className={styles.cardBody}>
              <span className={styles.cardLabel}>{item.label}</span>
              <span className={styles.cardPrompt}>{item.prompt}</span>
            </div>
            <ArrowRightIcon width={15} height={15} className={styles.cardArrow} />
          </button>
        ))}
      </div>
    </div>
  );
}
