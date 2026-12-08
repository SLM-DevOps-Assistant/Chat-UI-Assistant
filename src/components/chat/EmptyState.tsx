"use client";

import type { AgentInfo } from "@/lib/types";
import { ArrowRightIcon } from "@/components/icons";
import styles from "./EmptyState.module.css";

const STARTER_PROMPTS = [
  {
    label: "Audit a Python repository",
    prompt: "Review the code quality, error handling, and security posture of https://github.com/octocat/Hello-World",
  },
  {
    label: "Check architecture & bugs",
    prompt: "Analyze https://github.com/kennethreitz/setup.py for maintainability issues and outdated patterns",
  },
  {
    label: "Discover active capabilities",
    prompt: "What tasks can this assistant currently perform?",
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
          Share a public GitHub repository URL or describe a software engineering task. The
          supervisor routes your request to the right specialist agent automatically.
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
