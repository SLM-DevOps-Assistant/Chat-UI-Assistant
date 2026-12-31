"use client";

import type { ComponentType, SVGProps } from "react";
import type { AgentInfo } from "@/lib/types";
import { cx } from "@/lib/utils";
import {
  ArrowRightIcon,
  CheckIcon,
  ContainerIcon,
  FileCheckIcon,
  FlaskIcon,
  GaugeIcon,
  GitHubIcon,
  GitLabIcon,
  LayersIcon,
  ShieldIcon,
  SlidersIcon,
  TerminalIcon,
  WorkflowIcon,
} from "@/components/icons";
import styles from "./EmptyState.module.css";

interface ToolchainItem {
  name: string;
  role: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}

const TOOLCHAIN: ToolchainItem[] = [
  { name: "GitHub", role: "Repos, PRs & issues", Icon: GitHubIcon },
  { name: "GitHub Actions", role: "Runs & log triage", Icon: WorkflowIcon },
  { name: "GitLab", role: "Projects, MRs & issues", Icon: GitLabIcon },
  { name: "GitLab CI/CD", role: "Pipelines & job logs", Icon: TerminalIcon },
  { name: "Docker Hub", role: "Image tags & digests", Icon: ContainerIcon },
  { name: "Semgrep", role: "Multi-language SAST", Icon: ShieldIcon },
  { name: "Ruff", role: "Python linting", Icon: SlidersIcon },
  { name: "Lizard", role: "Complexity metrics", Icon: GaugeIcon },
  { name: "Pytest", role: "Tests & coverage", Icon: FlaskIcon },
  { name: "Maven / Gradle", role: "JUnit & JaCoCo", Icon: LayersIcon },
  { name: "Hadolint", role: "Dockerfile lint", Icon: ContainerIcon },
  { name: "Actionlint", role: "CI YAML validation", Icon: FileCheckIcon },
];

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
  githubConnected?: boolean;
  gitlabConnected?: boolean;
  onSelectAgent: (agentName: string) => void;
  onPickPrompt: (prompt: string) => void;
  onConnectGitHub?: () => void;
  onConnectGitLab?: () => void;
}

export function EmptyState({
  agents,
  targetAgent,
  githubConnected = false,
  gitlabConnected = false,
  onSelectAgent,
  onPickPrompt,
  onConnectGitHub,
  onConnectGitLab,
}: EmptyStateProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.hero}>
        <p className={styles.eyebrow}>LangGraph Multi-Agent Gateway</p>
        <h1 className={styles.title}>Connect your stack. Code, debug, test, and ship.</h1>
        <p className={styles.subtitle}>
          Connect your GitHub or GitLab repositories to run SAST scans, diagnose failing CI runs,
          execute and debug tests in an isolated sandbox, and stage verified PRs or MRs — all from
          one workspace.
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
                  <span>{agent.display_name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <section className={styles.toolchain} aria-label="Connected tools and platforms">
        <div className={styles.toolchainHeader}>
          <div className={styles.toolchainCopy}>
            <span className={styles.toolchainEyebrow}>Connected Toolchain</span>
            <p className={styles.toolchainSubtitle}>
              Connect your app with these platforms and sandbox analyzers to start coding,
              debugging, and testing right away.
            </p>
          </div>
          {(onConnectGitHub || onConnectGitLab) && (
            <div className={styles.providerActions}>
              {onConnectGitHub &&
                (githubConnected ? (
                  <span className={styles.providerConnected}>
                    <GitHubIcon width={13} height={13} />
                    <span>GitHub</span>
                    <CheckIcon width={12} height={12} />
                  </span>
                ) : (
                  <button
                    type="button"
                    className={styles.providerBtn}
                    onClick={onConnectGitHub}
                  >
                    <GitHubIcon width={13} height={13} />
                    <span>Connect GitHub</span>
                  </button>
                ))}
              {onConnectGitLab &&
                (gitlabConnected ? (
                  <span className={styles.providerConnected}>
                    <GitLabIcon width={13} height={13} />
                    <span>GitLab</span>
                    <CheckIcon width={12} height={12} />
                  </span>
                ) : (
                  <button
                    type="button"
                    className={styles.providerBtn}
                    onClick={onConnectGitLab}
                  >
                    <GitLabIcon width={13} height={13} />
                    <span>Connect GitLab</span>
                  </button>
                ))}
            </div>
          )}
        </div>

        <ul className={styles.toolGrid}>
          {TOOLCHAIN.map(({ name, role, Icon }) => (
            <li key={name} className={styles.toolTile}>
              <span className={styles.toolIcon}>
                <Icon width={15} height={15} />
              </span>
              <span className={styles.toolMeta}>
                <span className={styles.toolName}>{name}</span>
                <span className={styles.toolRole}>{role}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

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
