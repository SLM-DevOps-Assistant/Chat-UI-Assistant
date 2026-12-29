"use client";

import type { AgentInfo } from "@/lib/types";
import { ArrowRightIcon } from "@/components/icons";
import styles from "./EmptyState.module.css";

const STARTER_PROMPTS = [
  {
    label: "Debug failing tests & improve coverage",
    prompt: "Run the tests in https://github.com/JunaidUthman/slm-code-analyst-test-repo, debug why they fail, propose a verified fix, and add unit tests to improve coverage",
  },
  {
    label: "Review PR: code + outdated docs",
    prompt: "Review PR #1 on https://github.com/JunaidUthman/slm-code-analyst-test-repo for bugs, security issues, and flag any outdated docs",
  },
  {
    label: "Generate README & docstrings",
    prompt: "Generate an updated README.md and inline docstrings for https://github.com/JunaidUthman/slm-code-analyst-test-repo",
  },
  {
    label: "Full audit: static checks, tests & CI",
    prompt: "Run static analysis, execute unit tests, and diagnose GitHub Actions CI for https://github.com/JunaidUthman/slm-code-analyst-test-repo",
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
        <h1 className={styles.title}>Inspect, test, and document repositories.</h1>
        <p className={styles.subtitle}>
          Share any public or OAuth-connected private GitHub repository URL. Specialist agents run
          static analysis, debug failing tests with sandbox verification, diagnose CI runs, and
          stage docs or fixes for one-click PR commits.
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
