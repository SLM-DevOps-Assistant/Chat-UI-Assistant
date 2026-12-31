"use client";

import { useMemo, useState } from "react";
import type { ThemeMode } from "@/hooks/useTheme";
import type { AuthMode, Conversation, GitHubAuthStatus, Project } from "@/lib/types";
import { cx, formatRelativeTime } from "@/lib/utils";
import {
  FolderIcon,
  FolderPlusIcon,
  GitHubIcon,
  GitLabIcon,
  LockIcon,
  LogOutIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  ShieldIcon,
  SunIcon,
  TrashIcon,
  WorkflowIcon,
} from "@/components/icons";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  projects: Project[];
  activeProjectId: string | null;
  scannerActive: boolean;
  scannerAlertCount: number;
  authMode?: AuthMode;
  githubAuth: GitHubAuthStatus | null;
  gitlabAuth: GitHubAuthStatus | null;
  theme: ThemeMode;
  open: boolean;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
  onSelectProject: (projectId: string) => void;
  onNewProject: () => void;
  onDeleteProject: (projectId: string) => void;
  onOpenScanner: () => void;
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
  projects,
  activeProjectId,
  scannerActive,
  scannerAlertCount,
  authMode = "none",
  githubAuth,
  gitlabAuth,
  theme,
  open,
  onSelect,
  onNewChat,
  onDelete,
  onSelectProject,
  onNewProject,
  onDeleteProject,
  onOpenScanner,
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

  const projectThreadCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of conversations) {
      if (c.projectId) {
        counts.set(c.projectId, (counts.get(c.projectId) ?? 0) + 1);
      }
    }
    return counts;
  }, [conversations]);

  const projectNames = useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects],
  );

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
                <img src="/bimo-logo.png" alt="Bimo Code" className={styles.logoImg} />
              </span>
              <div className={styles.brandText}>
                <span className={styles.brandName}>Bimo Code</span>
                <span className={styles.brandSub}>Your coding assistant</span>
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
            <span>New chat</span>
          </button>
        </div>

        <section className={styles.section} aria-label="Tools">
          <div className={styles.sectionLabel}>
            <span>Tools</span>
          </div>
          <div className={styles.toolsList}>
            <button
              type="button"
              onClick={() => {
                onOpenScanner();
                onCloseMobile();
              }}
              className={cx(styles.toolItem, scannerActive && styles.toolItemActive)}
            >
              <ShieldIcon width={14} height={14} className={styles.toolIcon} />
              <span className={styles.toolLabel}>Security scanner</span>
              {scannerAlertCount > 0 && (
                <span className={styles.alertBadge}>{scannerAlertCount}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                /* Coming soon */
              }}
              className={styles.toolItem}
              title="CI/CD Auto Analyser — coming soon"
            >
              <WorkflowIcon width={14} height={14} className={styles.toolIcon} />
              <span className={styles.toolLabel}>CI/CD auto analyser</span>
              <LockIcon width={13} height={13} className={styles.lockIcon} />
            </button>
          </div>
        </section>

        <section className={styles.section} aria-label="Projects">
          <div className={styles.sectionLabel}>
            <span>Projects</span>
            <button
              type="button"
              className={styles.sectionActionBtn}
              onClick={() => {
                onNewProject();
                onCloseMobile();
              }}
              title="New project"
              aria-label="New project"
            >
              <FolderPlusIcon width={14} height={14} />
            </button>
          </div>
          <div className={styles.projectList}>
          {projects.length === 0 ? (
            <button
              type="button"
              className={styles.emptyProjectBtn}
              onClick={() => {
                onNewProject();
                onCloseMobile();
              }}
            >
              <PlusIcon width={13} height={13} />
              <span>Create a project</span>
            </button>
          ) : (
            projects.map((proj) => {
              const isSelected = proj.id === activeProjectId && activeId === null;
              const isParentOfActive = proj.id === activeProjectId && activeId !== null;
              const count = projectThreadCounts.get(proj.id) ?? 0;
              return (
                <div
                  key={proj.id}
                  className={cx(
                    styles.item,
                    isSelected && styles.active,
                    isParentOfActive && styles.projectParent,
                  )}
                >
                  <button
                    type="button"
                    className={styles.projectSelect}
                    onClick={() => {
                      onSelectProject(proj.id);
                      onCloseMobile();
                    }}
                    title={proj.description || proj.name}
                  >
                    <FolderIcon width={14} height={14} className={styles.projectIcon} />
                    <span className={styles.itemTitle}>{proj.name}</span>
                    {count > 0 && <span className={styles.projectCount}>{count}</span>}
                  </button>
                  <button
                    type="button"
                    className={styles.itemDelete}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteProject(proj.id);
                    }}
                    aria-label={`Delete project ${proj.name}`}
                    title="Delete project"
                  >
                    <TrashIcon width={14} height={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        </section>

        <section className={styles.chatSection} aria-label="Chat history">
          <div className={styles.sectionLabel}>
            <span>Chat history</span>
            {conversations.length > 0 && (
              <span className={styles.threadCount}>{conversations.length}</span>
            )}
          </div>

          <div className={styles.chatSearchWrap}>
            <label className={styles.searchBox}>
              <SearchIcon width={13} height={13} className={styles.searchIcon} />
              <input
                type="search"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Search chats…"
                className={styles.searchInput}
                aria-label="Search chats"
              />
            </label>
          </div>

          <nav className={styles.list}>
            {conversations.length === 0 ? (
              <p className={styles.empty}>
                No chats yet. Paste a GitHub, GitLab, or Docker Hub prompt to begin.
              </p>
            ) : filteredConversations.length === 0 ? (
              <p className={styles.empty}>No chats match &ldquo;{filter}&rdquo;.</p>
            ) : (
              filteredConversations.map((conv) => {
                const isActive = conv.id === activeId;
                const projName = conv.projectId ? projectNames.get(conv.projectId) : undefined;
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
                      <span className={styles.itemTime}>
                        {projName ? `${projName} · ` : ""}
                        {formatRelativeTime(conv.updatedAt)}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={styles.itemDelete}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(conv.id);
                      }}
                      aria-label={`Delete ${conv.title}`}
                      title="Delete chat"
                    >
                      <TrashIcon width={14} height={14} />
                    </button>
                  </div>
                );
              })
            )}
          </nav>
        </section>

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
      </aside>
    </>
  );
}
