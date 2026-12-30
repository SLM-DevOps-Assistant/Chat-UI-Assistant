"use client";

import { useMemo, useState } from "react";
import type { ThemeMode } from "@/hooks/useTheme";
import type { AuthMode, Conversation, GatewayStatus, GitHubAuthStatus } from "@/lib/types";
import { cx, formatRelativeTime } from "@/lib/utils";
import {
  GitHubIcon,
  GitLabIcon,
  LogoMark,
  LogOutIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SunIcon,
  TrashIcon,
} from "@/components/icons";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  gatewayStatus: GatewayStatus;
  agentCount: number;
  authMode?: AuthMode;
  githubAuth: GitHubAuthStatus | null;
  gitlabAuth: GitHubAuthStatus | null;
  theme: ThemeMode;
  open: boolean;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
  onConnectGitHub: () => void;
  onDisconnectGitHub: () => void;
  onLogout?: () => void;
  onLogoutAll?: () => void;
  onConnectGitLab: () => void;
  onDisconnectGitLab: () => void;
  onToggleTheme: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  conversations,
  activeId,
  gatewayStatus,
  agentCount,
  authMode = "none",
  githubAuth,
  gitlabAuth,
  theme,
  open,
  onSelect,
  onNewChat,
  onDelete,
  onConnectGitHub,
  onDisconnectGitHub,
  onLogout,
  onLogoutAll,
  onConnectGitLab,
  onDisconnectGitLab,
  onToggleTheme,
  onCloseMobile,
}: SidebarProps) {
  const [filter, setFilter] = useState("");

  const filteredConversations = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => c.title.toLowerCase().includes(q));
  }, [conversations, filter]);

  return (
    <>
      {open && <div className={styles.backdrop} onClick={onCloseMobile} aria-hidden />}
      <aside className={cx(styles.sidebar, open && styles.open)} aria-label="Chat history">
        <div className={styles.header}>
          <div className={styles.brandRow}>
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
              onClick={onToggleTheme}
              className={styles.themeBtn}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <SunIcon width={15} height={15} /> : <MoonIcon width={15} height={15} />}
            </button>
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

          {conversations.length >= 4 && (
            <label className={styles.searchBox}>
              <SearchIcon width={13} height={13} className={styles.searchIcon} />
              <input
                type="search"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter threads…"
                className={styles.searchInput}
                aria-label="Filter threads"
              />
            </label>
          )}
        </div>

        <div className={styles.sectionLabel}>
          <span>Threads</span>
          {conversations.length > 0 && (
            <span className={styles.threadCount}>{conversations.length}</span>
          )}
        </div>
        <nav className={styles.list}>
          {conversations.length === 0 ? (
            <p className={styles.empty}>
              No threads yet. Paste a GitHub, GitLab, or Docker Hub prompt to begin.
            </p>
          ) : filteredConversations.length === 0 ? (
            <p className={styles.empty}>No threads match &ldquo;{filter}&rdquo;.</p>
          ) : (
            filteredConversations.map((conv) => {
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
                    <span className={styles.itemTime}>{formatRelativeTime(conv.updatedAt)}</span>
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
          <div className={styles.authLabel}>Connected Providers</div>
          <div className={styles.authList}>
            {githubAuth?.connected ? (
              <div className={styles.connectedRow}>
                <div className={styles.connectedInfo}>
                  <GitHubIcon width={15} height={15} className={styles.ghIcon} />
                  <div className={styles.connectedText}>
                    <span className={styles.connectedUser}>@{githubAuth.login}</span>
                    <span className={styles.connectedSub}>
                      {authMode === "github" ? "Signed in · GitHub" : "GitHub connected"}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={authMode === "github" && onLogout ? onLogout : onDisconnectGitHub}
                  className={styles.disconnectBtn}
                  title={authMode === "github" ? "Sign out of this device" : "Disconnect GitHub"}
                  aria-label={authMode === "github" ? "Sign out of this device" : "Disconnect GitHub"}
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

            {authMode === "github" && onLogoutAll && (
              <button
                type="button"
                onClick={onLogoutAll}
                className={styles.subtleActionBtn}
                title="Revoke all sessions across every device and disconnect OAuth tokens"
              >
                Sign out all devices
              </button>
            )}

            {gitlabAuth?.connected ? (
              <div className={styles.connectedRow}>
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
