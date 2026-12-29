"use client";

import type { AgentInfo } from "@/lib/types";
import { cx } from "@/lib/utils";
import { ArrowRightIcon } from "@/components/icons";
import styles from "./EmptyState.module.css";

const STARTER_PROMPTS = [
  {
    tag: "DevOps · CI/CD",
    label: "Containerize & add CI pipeline",
    prompt:
      "Create a hardened multi-stage Dockerfile, .dockerignore, and GitHub Actions CI workflow for https://github.com/JunaidUthman/slm-java-test-repo and validate them",
  },
  {
    tag: "Test & Debug",
    label: "Debug failing tests & improve coverage",
    prompt:
      "Run the tests in https://github.com/JunaidUthman/slm-code-analyst-test-repo, debug why they fail, propose a verified fix, and add unit tests to improve coverage",
  },
  {
    tag: "Multi-Agent",
    label: "Audit code & harden Docker/CI",
    prompt:
      "Audit https://github.com/JunaidUthman/slm-code-analyst-test-repo for bugs, security, and CI issues, then harden its Dockerfile and GitHub Actions workflow",
  },
  {
    tag: "PR & Docs",
    label: "Review PR for bugs & outdated docs",
    prompt:
      "Review PR #1 on https://github.com/JunaidUthman/slm-code-analyst-test-repo for bugs, security issues, and flag any outdated docs",
  },
];

interface EmptyStateProps {
  agents: AgentInfo[];
  targetAgent: string;
  onSelectAgent: (agentName: string) => void;
  onPickPrompt: (prompt: string) => void;
}

export function EmptyState({
  agents,
  targetAgent,
  onSelectAgent,
  onPickPrompt,
}: EmptyStateProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.hero}>
        <p className={styles.eyebrow}>LangGraph Multi-Agent Gateway</p>
        <h1 className={styles.title}>Inspect, test, ship, and document repositories.</h1>
        <p className={styles.subtitle}>
          Point to any public or OAuth-connected GitHub or GitLab repository. Specialist agents run
          SAST &amp; complexity checks, debug tests in an isolated sandbox, validate Docker/CI/K8s
          configs, and stage verified files for one-click PR or MR commits.
        </p>

        {agents.length > 0 && (
          <div className={styles.agents} role="group" aria-label="Filter by specialist agent">
            {agents.map((agent) => {
              const selected = targetAgent === agent.name;
              return (
                <button
                  key={agent.name}
                  type="button"
                  onClick={() => onSelectAgent(selected ? "" : agent.name)}
                  className={cx(styles.agentPill, selected && styles.agentPillSelected)}
                  title={`${agent.description} (Click to pin route)`}
                  aria-pressed={selected}
                >
                  <span className={styles.agentDot} />
                  <span>{agent.display_name}</span>
                </button>
              );
            })}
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
              <span className={styles.cardTag}>{item.tag}</span>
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
