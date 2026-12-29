"use client";

import type { Conversation, GatewayStatus, GitHubAuthStatus } from "@/lib/types";
import { cx } from "@/lib/utils";
import {
  GitHubIcon,
  GitLabIcon,
  LogoMark,
  LogOutIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/icons";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  gatewayStatus: GatewayStatus;
  agentCount: number;
  githubAuth: GitHubAuthStatus | null;
  gitlabAuth: GitHubAuthStatus | null;
  open: boolean;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
  onConnectGitHub: () => void;
  onDisconnectGitHub: () => void;
  onConnectGitLab: () => void;
  onDisconnectGitLab: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  conversations,
  activeId,
  gatewayStatus,
  agentCount,
  githubAuth,
  gitlabAuth,
  open,
  onSelect,
  onNewChat,
  onDelete,
  onConnectGitHub,
  onDisconnectGitHub,
  onConnectGitLab,
  onDisconnectGitLab,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {open && <div className={styles.backdrop} onClick={onCloseMobile} aria-hidden />}
      <aside className={cx(styles.sidebar, open && styles.open)} aria-label="Chat history">
        <div className={styles.header}>
          <div className={styles.brand}>
            <span className={styles.logo}>
              <LogoMark width={24} height={24} />
            </span>
            <div className={styles.brandText}>
              <span className={styles.brandName}>DevOps Studio</span>
              <span className={styles.brandSub}>SLM Gateway</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className={styles.newButton}
          >
            <PlusIcon width={15} height={15} />
            <span>New review</span>
          </button>
        </div>

        <div className={styles.sectionLabel}>Threads</div>
        <nav className={styles.list}>
          {conversations.length === 0 ? (
            <p className={styles.empty}>No conversations yet. Paste a GitHub URL to begin.</p>
          ) : (
            conversations.map((conv) => {
              const isActive = conv.id === activeId;
              return (
                <div
                  key={conv.id}
                  className={cx(styles.item, isActive && styles.active)}
                >
                  <button
                    type="button"
                    className={styles.itemSelect}
                    onClick={() => {
                      onSelect(conv.id);
                      onCloseMobile();
                    }}
                    title={conv.title}
                  >
                    <span className={styles.itemTitle}>{conv.title}</span>
                  </button>
                  <button
                    type="button"
                    className={styles.itemDelete}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(conv.id);
                    }}
                    aria-label={`Delete ${conv.title}`}
                    title="Delete thread"
                  >
                    <TrashIcon width={14} height={14} />
                  </button>
                </div>
              );
            })
          )}
        </nav>

        <div className={styles.authSection}>
          {githubAuth?.connected ? (
            <div className={styles.connectedRow}>
              <div className={styles.connectedInfo}>
                <GitHubIcon width={15} height={15} className={styles.ghIcon} />
                <div className={styles.connectedText}>
                  <span className={styles.connectedUser}>@{githubAuth.login}</span>
                  <span className={styles.connectedSub}>GitHub connected</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onDisconnectGitHub}
                className={styles.disconnectBtn}
                title="Disconnect GitHub"
                aria-label="Disconnect GitHub"
              >
                <LogOutIcon width={14} height={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onConnectGitHub}
              className={styles.connectBtn}
              title={
                githubAuth?.oauth_configured === false
                  ? "Set GITHUB_OAUTH_CLIENT_ID and GITHUB_OAUTH_CLIENT_SECRET in agent_orchestrator/.env"
                  : "Authorize GitHub to inspect private repositories and open PRs"
              }
            >
              <GitHubIcon width={15} height={15} />
              <span>Connect GitHub</span>
            </button>
          )}

          {gitlabAuth?.connected ? (
            <div className={styles.connectedRow} style={{ marginTop: 8 }}>
              <div className={styles.connectedInfo}>
                <GitLabIcon width={15} height={15} className={styles.ghIcon} />
                <div className={styles.connectedText}>
                  <span className={styles.connectedUser}>@{gitlabAuth.login}</span>
                  <span className={styles.connectedSub}>GitLab connected</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onDisconnectGitLab}
                className={styles.disconnectBtn}
                title="Disconnect GitLab"
                aria-label="Disconnect GitLab"
              >
                <LogOutIcon width={14} height={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onConnectGitLab}
              className={styles.connectBtn}
              style={{ marginTop: 8 }}
              title={
                gitlabAuth?.oauth_configured === false
                  ? "Set GITLAB_OAUTH_CLIENT_ID and GITLAB_OAUTH_CLIENT_SECRET in agent_orchestrator/.env"
                  : "Authorize GitLab to inspect private projects and open Merge Requests"
              }
            >
              <GitLabIcon width={15} height={15} />
              <span>Connect GitLab</span>
            </button>
          )}
        </div>

        <div className={styles.footer}>
          <span
            className={cx(
              styles.statusDot,
              gatewayStatus === "online" && styles.online,
              gatewayStatus === "offline" && styles.offline,
            )}
          />
          <span className={styles.statusText}>
            {gatewayStatus === "loading" && "Connecting to gateway…"}
            {gatewayStatus === "online" &&
              `Gateway online · ${agentCount} ${agentCount === 1 ? "agent" : "agents"}`}
            {gatewayStatus === "offline" && "Gateway offline"}
          </span>
        </div>
      </aside>
    </>
  );
}
