"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAgents } from "@/hooks/useAgents";
import { useConversations } from "@/hooks/useConversations";
import { useGitHubAuth } from "@/hooks/useGitHubAuth";
import { useProjects } from "@/hooks/useProjects";
import { useSecurityScanner } from "@/hooks/useSecurityScanner";
import { useTheme } from "@/hooks/useTheme";
import { ApiError, sendChatStream } from "@/lib/api";
import type { ChatMessage, DocumentArtifact, MonitoredRepo, SecurityFinding } from "@/lib/types";
import { createId, deriveTitle } from "@/lib/utils";
import {
  ArrowLeftIcon,
  ChevronDownIcon,
  FolderIcon,
  MenuIcon,
  PlusIcon,
} from "@/components/icons";
import { Composer } from "./Composer";
import { EmptyState } from "./EmptyState";
import { LoginView } from "./LoginView";
import { MessageItem } from "./MessageItem";
import { ProjectModal } from "./ProjectModal";
import { ProjectView } from "./ProjectView";
import { SecurityScannerView } from "./SecurityScannerView";
import { Sidebar } from "./Sidebar";
import styles from "./ChatShell.module.css";

export function ChatShell() {
  const { theme, toggleTheme } = useTheme();
  const {
    authMode,
    authenticated,
    sessionLoading,
    sessionOAuthConfigured,
    userId,
    auth: githubAuth,
    gitlabAuth,
    notice: authNotice,
    dismissNotice,
    connect: connectGitHub,
    disconnect: disconnectGitHub,
    logout,
    logoutAll,
    handleSessionExpired,
    connectGitLab,
    disconnectGitLab,
  } = useGitHubAuth();
  const {
    conversations,
    active,
    activeId,
    setActiveId,
    createConversation,
    updateConversation,
    deleteConversation,
    detachProjectFromConversations,
  } = useConversations({
    scopeKey: authMode === "github" ? userId || "signed-out" : undefined,
    remoteSync: authMode === "github" && authenticated,
  });
  const {
    projects,
    activeProject,
    activeProjectId,
    setActiveProjectId,
    createProject,
    updateProject,
    deleteProject,
    addProjectFile,
    deleteProjectFile,
  } = useProjects({
    scopeKey: authMode === "github" ? userId || "signed-out" : undefined,
    remoteSync: authMode === "github" && authenticated,
  });
  const { agents } = useAgents();

  const [draft, setDraft] = useState("");
  const [targetAgent, setTargetAgent] = useState("");
  const [busy, setBusy] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const scanner = useSecurityScanner({
    userId: userId || undefined,
    active: scannerOpen,
  });

  const currentProject = useMemo(() => {
    const pid = active?.projectId ?? activeProjectId;
    if (!pid) return null;
    return projects.find((p) => p.id === pid) ?? null;
  }, [active?.projectId, activeProjectId, projects]);

  const projectThreads = useMemo(() => {
    if (!activeProject) return [];
    return conversations.filter((c) => c.projectId === activeProject.id);
  }, [activeProject, conversations]);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stickToBottomRef = useRef(true);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = scrollerRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const lastMessageContentLen = active?.messages[active.messages.length - 1]?.content.length ?? 0;

  useEffect(() => {
    if (stickToBottomRef.current) {
      scrollToBottom(busy ? "auto" : "smooth");
    }
  }, [active?.messages.length, lastMessageContentLen, busy, scrollToBottom]);

  function handleScroll() {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distance < 100;
    setShowScrollBottom(distance > 140);
  }

  const submitPrompt = useCallback(
    async (rawPrompt: string, existingThreadId?: string) => {
      const prompt = rawPrompt.trim();
      if (!prompt || busy) return;

      const scopedProjectId = existingThreadId
        ? (conversations.find((c) => c.id === existingThreadId)?.projectId ?? currentProject?.id)
        : (active?.projectId ?? activeProjectId ?? undefined);
      const scopedProject = scopedProjectId
        ? (projects.find((p) => p.id === scopedProjectId) ?? null)
        : null;

      const threadId = existingThreadId ?? activeId ?? createConversation(scopedProject?.id);
      const userMessage: ChatMessage = {
        id: createId(),
        role: "user",
        content: prompt,
        createdAt: Date.now(),
      };
      const assistantId = createId();
      const placeholderAssistant: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        createdAt: Date.now(),
        agent: targetAgent || undefined,
        streaming: true,
        statusText: "Routing request…",
      };

      stickToBottomRef.current = true;
      updateConversation(threadId, (conv) => ({
        ...conv,
        title: conv.messages.length === 0 ? deriveTitle(prompt) : conv.title,
        messages: [...conv.messages, userMessage, placeholderAssistant],
      }));

      setDraft("");
      setBusy(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await sendChatStream(
          {
            thread_id: threadId,
            prompt,
            user_id: userId || undefined,
            target_agent: targetAgent || null,
            project_id: scopedProject?.id ?? null,
            metadata: scopedProject
              ? {
                  project_context: {
                    id: scopedProject.id,
                    name: scopedProject.name,
                    description: scopedProject.description,
                    customInstructions: scopedProject.customInstructions,
                    repoUrl: scopedProject.repoUrl ?? null,
                    defaultBranch: scopedProject.defaultBranch ?? null,
                    files: scopedProject.files.map((f) => ({
                      filename: f.filename,
                      content: f.content,
                    })),
                  },
                }
              : undefined,
          },
          {
            onStatus: (ev) => {
              updateConversation(threadId, (conv) => ({
                ...conv,
                messages: conv.messages.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        statusText: ev.message,
                        agent: ev.agent ?? m.agent,
                      }
                    : m,
                ),
              }));
            },
            onDelta: (chunk) => {
              updateConversation(threadId, (conv) => ({
                ...conv,
                messages: conv.messages.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: m.content + chunk,
                        statusText: undefined,
                      }
                    : m,
                ),
              }));
            },
          },
          controller.signal,
        );

        if (res) {
          updateConversation(threadId, (conv) => ({
            ...conv,
            messages: conv.messages.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: res.response,
                    agent: res.selected_agent,
                    routingReason: res.routing_reason,
                    toolCalls: res.tool_calls_made,
                    authRequired: Boolean(res.auth_required),
                    authProvider: res.auth_provider ?? undefined,
                    artifacts:
                      res.artifacts && res.artifacts.length > 0 ? res.artifacts : undefined,
                    streaming: false,
                    statusText: undefined,
                  }
                : m,
            ),
          }));
        } else {
          updateConversation(threadId, (conv) => ({
            ...conv,
            messages: conv.messages.map((m) =>
              m.id === assistantId ? { ...m, streaming: false, statusText: undefined } : m,
            ),
          }));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          updateConversation(threadId, (conv) => ({
            ...conv,
            messages: conv.messages
              .map((m) =>
                m.id === assistantId ? { ...m, streaming: false, statusText: undefined } : m,
              )
              .filter((m) => m.id !== assistantId || m.content.trim().length > 0),
          }));
          return;
        }
        if (err instanceof ApiError && err.status === 401 && authMode === "github") {
          updateConversation(threadId, (conv) => ({
            ...conv,
            messages: conv.messages.filter((m) => m.id !== assistantId),
          }));
          handleSessionExpired();
          return;
        }
        const detail =
          err instanceof ApiError
            ? err.message
            : "Unexpected network error while contacting the gateway.";

        updateConversation(threadId, (conv) => ({
          ...conv,
          messages: conv.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: detail,
                  agent: "fallback",
                  status: "error",
                  streaming: false,
                  statusText: undefined,
                }
              : m,
          ),
        }));
      } finally {
        abortRef.current = null;
        setBusy(false);
      }
    },
    [
      active?.projectId,
      activeId,
      activeProjectId,
      authMode,
      busy,
      conversations,
      createConversation,
      currentProject?.id,
      handleSessionExpired,
      projects,
      targetAgent,
      updateConversation,
      userId,
    ],
  );

  function handleStop() {
    abortRef.current?.abort();
  }

  const handleNewChat = useCallback(() => {
    if (busy) abortRef.current?.abort();
    setScannerOpen(false);
    setActiveId(null);
    setActiveProjectId(null);
    setDraft("");
  }, [busy, setActiveId, setActiveProjectId]);

  const handleSelectThread = useCallback(
    (id: string) => {
      setScannerOpen(false);
      setActiveId(id);
      const found = conversations.find((c) => c.id === id);
      setActiveProjectId(found?.projectId ?? null);
    },
    [conversations, setActiveId, setActiveProjectId],
  );

  const handleSelectProject = useCallback(
    (projectId: string) => {
      if (busy) abortRef.current?.abort();
      setScannerOpen(false);
      setActiveProjectId(projectId);
      setActiveId(null);
    },
    [busy, setActiveId, setActiveProjectId],
  );

  const handleOpenScanner = useCallback(() => {
    if (busy) abortRef.current?.abort();
    setScannerOpen(true);
    setActiveId(null);
    setActiveProjectId(null);
  }, [busy, setActiveId, setActiveProjectId]);

  const handleAskAgentToFix = useCallback(
    (repo: MonitoredRepo, finding: SecurityFinding) => {
      setScannerOpen(false);
      setActiveId(null);
      setActiveProjectId(null);
      const pkgPart = finding.package
        ? ` in package ${finding.package}${finding.installed_version ? ` (${finding.installed_version})` : ""}${finding.fixed_version ? `, fixed in ${finding.fixed_version}` : ""}`
        : "";
      const targetPart = finding.target ? ` (${finding.target})` : "";
      const prompt = `Fix the ${finding.severity} security issue ${finding.rule_id}${pkgPart}${targetPart} in ${repo.repo_url} (branch: ${repo.branch}). Issue: ${finding.title || finding.description || finding.rule_id}`;
      setDraft(prompt);
    },
    [setActiveId, setActiveProjectId],
  );

  const handleDeleteProject = useCallback(
    (projectId: string) => {
      detachProjectFromConversations(projectId);
      deleteProject(projectId);
    },
    [deleteProject, detachProjectFromConversations],
  );

  useEffect(() => {
    function onKeyDown(e: globalThis.KeyboardEvent) {
      if (e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        handleNewChat();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNewChat]);

  function handleRetry(failedAssistantId: string) {
    if (!active || busy) return;
    const idx = active.messages.findIndex((m) => m.id === failedAssistantId);
    if (idx <= 0) return;
    const priorUser = [...active.messages.slice(0, idx)].reverse().find((m) => m.role === "user");
    if (!priorUser) return;

    updateConversation(active.id, (conv) => ({
      ...conv,
      messages: conv.messages.filter(
        (m) => m.id !== failedAssistantId && m.id !== priorUser.id,
      ),
    }));
    void submitPrompt(priorUser.content, active.id);
  }

  function handleArtifactCommitted(messageId: string, updatedArtifact: DocumentArtifact) {
    if (!active) return;
    updateConversation(active.id, (conv) => ({
      ...conv,
      messages: conv.messages.map((m) => {
        if (m.id !== messageId || !m.artifacts) return m;
        return {
          ...m,
          artifacts: m.artifacts.map((art) =>
            art.id === updatedArtifact.id ? updatedArtifact : art,
          ),
        };
      }),
    }));
  }

  function handleArtifactsCommitted(messageId: string, updatedList: DocumentArtifact[]) {
    if (!active) return;
    const byId = new Map(updatedList.map((a) => [a.id, a]));
    updateConversation(active.id, (conv) => ({
      ...conv,
      messages: conv.messages.map((m) => {
        if (m.id !== messageId || !m.artifacts) return m;
        return {
          ...m,
          artifacts: m.artifacts.map((art) => byId.get(art.id) ?? art),
        };
      }),
    }));
  }

  const messages = active?.messages ?? [];

  if (sessionLoading) {
    return (
      <div className={styles.authGate}>
        <div className={styles.authCard}>
          <span className={styles.authLogo}>
            <img src="/bimo-logo.png" alt="Bimo Code" style={{ height: 64, width: "auto" }} />
          </span>
          <h1 className={styles.authTitle}>Bimo Code</h1>
          <p className={styles.authSubtitle}>Checking session…</p>
        </div>
      </div>
    );
  }

  if (authMode === "github" && !authenticated) {
    return (
      <LoginView
        oauthConfigured={sessionOAuthConfigured}
        authNotice={authNotice}
        onConnectGitHub={connectGitHub}
      />
    );
  }

  return (
    <div className={styles.layout}>
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        projects={projects}
        activeProjectId={activeProjectId}
        scannerActive={scannerOpen}
        scannerAlertCount={scanner.totalAlerts}
        authMode={authMode}
        githubAuth={githubAuth}
        gitlabAuth={gitlabAuth}
        theme={theme}
        open={sidebarOpen}
        onSelect={handleSelectThread}
        onNewChat={handleNewChat}
        onDelete={deleteConversation}
        onSelectProject={handleSelectProject}
        onNewProject={() => setProjectModalOpen(true)}
        onDeleteProject={handleDeleteProject}
        onOpenScanner={handleOpenScanner}
        onConnectGitHub={connectGitHub}
        onDisconnectGitHub={() => void disconnectGitHub()}
        onLogout={() => void logout()}
        onLogoutAll={() => void logoutAll()}
        onConnectGitLab={connectGitLab}
        onDisconnectGitLab={() => void disconnectGitLab()}
        onToggleTheme={toggleTheme}
        onCloseMobile={() => setSidebarOpen(false)}
      />

      {projectModalOpen && (
        <ProjectModal
          onClose={() => setProjectModalOpen(false)}
          onCreate={(input) => {
            createProject(input);
            setActiveId(null);
          }}
        />
      )}

      <div className={styles.main}>
        <header className={styles.topbar}>
          <button
            type="button"
            className={styles.iconButton}
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <MenuIcon width={18} height={18} />
          </button>
          <span className={styles.topbarTitle}>
            {scannerOpen
              ? "Security Scanner"
              : (active?.title ?? activeProject?.name ?? "Bimo Code")}
          </span>
          <button
            type="button"
            className={styles.iconButton}
            onClick={handleNewChat}
            aria-label="New review"
          >
            <PlusIcon width={18} height={18} />
          </button>
        </header>

        {messages.length > 0 && (
          <header className={styles.desktopBar}>
            <div className={styles.desktopTitleGroup}>
              {currentProject && (
                <button
                  type="button"
                  className={styles.projectBreadcrumb}
                  onClick={() => handleSelectProject(currentProject.id)}
                  title={`Back to project: ${currentProject.name}`}
                >
                  <ArrowLeftIcon width={12} height={12} />
                  <FolderIcon width={13} height={13} />
                  <span>{currentProject.name}</span>
                </button>
              )}
              <span className={styles.desktopTitle} title={active?.title}>
                {active?.title ?? "Active Review"}
              </span>
            </div>
            <span className={styles.desktopMeta}>
              {messages.length} {messages.length === 1 ? "message" : "messages"}
            </span>
          </header>
        )}

        {authNotice && (
          <div className={styles.noticeBanner} role="status">
            <span>{authNotice}</span>
            <button type="button" onClick={dismissNotice} className={styles.noticeClose}>
              Dismiss
            </button>
          </div>
        )}

        <div ref={scrollerRef} onScroll={handleScroll} className={styles.scroller}>
          {scannerOpen ? (
            <SecurityScannerView
              dbEnabled={scanner.dbEnabled}
              repos={scanner.repos}
              selectedRepo={scanner.selectedRepo}
              scanDetail={scanner.scanDetail}
              loadingRepos={scanner.loadingRepos}
              loadingScan={scanner.loadingScan}
              scanningRepoId={scanner.scanningRepoId}
              error={scanner.error}
              onSelectRepo={scanner.setSelectedRepoId}
              onAttachRepo={scanner.attachRepo}
              onScanNow={scanner.scanRepoNow}
              onToggleEnabled={scanner.toggleRepoEnabled}
              onDeleteRepo={scanner.removeRepo}
              onAskAgentToFix={handleAskAgentToFix}
            />
          ) : messages.length === 0 ? (
            activeProject ? (
              <ProjectView
                project={activeProject}
                threads={projectThreads}
                onSelectThread={handleSelectThread}
                onDeleteThread={deleteConversation}
                onUpdateProject={updateProject}
                onDeleteProject={handleDeleteProject}
                onAddFile={addProjectFile}
                onDeleteFile={deleteProjectFile}
              />
            ) : (
              <EmptyState />
            )
          ) : (
            <div className={styles.thread}>
              {messages.map((msg, idx) => {
                const isLastAssistant =
                  msg.role === "assistant" && idx === messages.length - 1 && !busy;
                return (
                  <MessageItem
                    key={msg.id}
                    message={msg}
                    userId={userId}
                    githubConnected={Boolean(githubAuth?.connected)}
                    gitlabConnected={Boolean(gitlabAuth?.connected)}
                    onRetry={
                      msg.status === "error" || isLastAssistant
                        ? () => handleRetry(msg.id)
                        : undefined
                    }
                    onConnectGitHub={connectGitHub}
                    onConnectGitLab={connectGitLab}
                    onArtifactCommitted={(art) => handleArtifactCommitted(msg.id, art)}
                    onArtifactsCommitted={(arts) => handleArtifactsCommitted(msg.id, arts)}
                  />
                );
              })}
            </div>
          )}
        </div>

        {showScrollBottom && messages.length > 0 && (
          <button
            type="button"
            className={styles.scrollButton}
            onClick={() => scrollToBottom("smooth")}
            aria-label="Scroll to latest message"
          >
            <ChevronDownIcon width={16} height={16} />
          </button>
        )}

        {!scannerOpen && (
          <Composer
            value={draft}
            agents={agents}
            targetAgent={targetAgent}
            busy={busy}
            focusKey={activeId}
            onChange={setDraft}
            onTargetAgentChange={setTargetAgent}
            onSubmit={() => void submitPrompt(draft)}
            onStop={handleStop}
          />
        )}
      </div>
    </div>
  );
}
