"use client";

import { useCallback, useEffect, useState } from "react";
import {
  disconnectGitHub,
  disconnectGitLab,
  fetchAuthSession,
  fetchGitHubAuthStatus,
  fetchGitLabAuthStatus,
  logoutAllSessions,
  logoutSession,
} from "@/lib/api";
import type { AuthMode, GitHubAuthStatus, SessionUser } from "@/lib/types";
import { createId } from "@/lib/utils";

const USER_ID_KEY = "devops-assistant:user-id:v1";

function getOrCreateLocalUserId(): string {
  try {
    const existing = window.localStorage.getItem(USER_ID_KEY);
    if (existing && existing.trim()) return existing;
    const generated = `user-${createId()}`;
    window.localStorage.setItem(USER_ID_KEY, generated);
    return generated;
  } catch {
    return `user-${createId()}`;
  }
}

export function useGitHubAuth() {
  const [authMode, setAuthMode] = useState<AuthMode>("none");
  const [authenticated, setAuthenticated] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionOAuthConfigured, setSessionOAuthConfigured] = useState(true);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [userId, setUserId] = useState<string>("");
  const [auth, setAuth] = useState<GitHubAuthStatus | null>(null);
  const [gitlabAuth, setGitlabAuth] = useState<GitHubAuthStatus | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async (uid?: string, signal?: AbortSignal) => {
    const [ghRes, glRes] = await Promise.allSettled([
      fetchGitHubAuthStatus(uid, signal),
      fetchGitLabAuthStatus(uid, signal),
    ]);
    if (ghRes.status === "fulfilled") setAuth(ghRes.value);
    else if (!(ghRes.reason instanceof DOMException && ghRes.reason.name === "AbortError")) {
      setAuth(null);
    }
    if (glRes.status === "fulfilled") setGitlabAuth(glRes.value);
    else if (!(glRes.reason instanceof DOMException && glRes.reason.name === "AbortError")) {
      setGitlabAuth(null);
    }
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    const ghOutcome = url.searchParams.get("github_auth");
    if (ghOutcome) {
      const login = url.searchParams.get("github_user");
      const reason = url.searchParams.get("reason");
      if (ghOutcome === "connected") {
        setNotice(
          login
            ? `Connected GitHub as @${login}. Private repositories are now accessible.`
            : "GitHub connected.",
        );
      } else if (ghOutcome === "error") {
        setNotice(`GitHub connection failed: ${reason ?? "unknown error"}`);
      }
      url.searchParams.delete("github_auth");
      url.searchParams.delete("github_user");
      url.searchParams.delete("reason");
      window.history.replaceState({}, "", url.pathname + url.search);
    }

    const glOutcome = url.searchParams.get("gitlab_auth");
    if (glOutcome) {
      const login = url.searchParams.get("gitlab_user");
      const reason = url.searchParams.get("reason");
      if (glOutcome === "connected") {
        setNotice(
          login
            ? `Connected GitLab as @${login}. Private GitLab projects & MRs are now accessible.`
            : "GitLab connected.",
        );
      } else if (glOutcome === "error") {
        setNotice(`GitLab connection failed: ${reason ?? "unknown error"}`);
      }
      url.searchParams.delete("gitlab_auth");
      url.searchParams.delete("gitlab_user");
      url.searchParams.delete("reason");
      window.history.replaceState({}, "", url.pathname + url.search);
    }

    const controller = new AbortController();
    let active = true;

    async function bootstrap() {
      try {
        const session = await fetchAuthSession(controller.signal);
        if (!active) return;

        setAuthMode(session.auth_mode);
        setSessionOAuthConfigured(session.oauth_configured);

        if (session.auth_mode === "github") {
          setAuthenticated(session.authenticated);
          setSessionUser(session.user);
          const verifiedUid = session.user?.user_id ?? "";
          setUserId(verifiedUid);
          if (session.authenticated && verifiedUid) {
            await refresh(undefined, controller.signal);
          } else {
            setAuth(null);
            setGitlabAuth(null);
          }
        } else {
          const localUid = getOrCreateLocalUserId();
          setAuthenticated(true);
          setSessionUser(null);
          setUserId(localUid);
          await refresh(localUid, controller.signal);
        }
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError") && active) {
          const localUid = getOrCreateLocalUserId();
          setAuthMode("none");
          setAuthenticated(true);
          setUserId(localUid);
          void refresh(localUid, controller.signal);
        }
      } finally {
        if (active) setSessionLoading(false);
      }
    }

    void bootstrap();
    return () => {
      active = false;
      controller.abort();
    };
  }, [refresh]);

  const connect = useCallback(() => {
    if (authMode === "github") {
      window.location.href = "/api/auth/github/login";
      return;
    }
    if (!userId) return;
    window.location.href = `/api/auth/github/login?user_id=${encodeURIComponent(userId)}`;
  }, [authMode, userId]);

  const logout = useCallback(async () => {
    await logoutSession();
    setAuthenticated(false);
    setSessionUser(null);
    setAuth(null);
    setGitlabAuth(null);
    if (authMode === "github") {
      setUserId("");
      setNotice("Signed out of this device.");
    } else if (userId) {
      await refresh(userId);
    }
  }, [authMode, refresh, userId]);

  const logoutAll = useCallback(async () => {
    await logoutAllSessions();
    setAuthenticated(false);
    setSessionUser(null);
    setAuth(null);
    setGitlabAuth(null);
    if (authMode === "github") {
      setUserId("");
      setNotice("Signed out across all devices.");
    } else if (userId) {
      await refresh(userId);
    }
  }, [authMode, refresh, userId]);

  const handleSessionExpired = useCallback(() => {
    if (authMode !== "github") return;
    setAuthenticated(false);
    setSessionUser(null);
    setUserId("");
    setAuth(null);
    setGitlabAuth(null);
    setNotice("Your session expired or was signed out. Please sign in again.");
  }, [authMode]);

  const disconnect = useCallback(async () => {
    if (authMode === "github") {
      await disconnectGitHub();
      setAuthenticated(false);
      setSessionUser(null);
      setUserId("");
      setAuth(null);
      setGitlabAuth(null);
      setNotice("Signed out and disconnected GitHub.");
      return;
    }
    if (!userId) return;
    await disconnectGitHub(userId);
    setNotice("Disconnected GitHub account.");
    await refresh(userId);
  }, [authMode, refresh, userId]);

  const connectGitLab = useCallback(() => {
    if (authMode === "github") {
      window.location.href = "/api/auth/gitlab/login";
      return;
    }
    if (!userId) return;
    window.location.href = `/api/auth/gitlab/login?user_id=${encodeURIComponent(userId)}`;
  }, [authMode, userId]);

  const disconnectGitLabAccount = useCallback(async () => {
    if (authMode === "github") {
      await disconnectGitLab();
      setNotice("Disconnected GitLab account.");
      await refresh();
      return;
    }
    if (!userId) return;
    await disconnectGitLab(userId);
    setNotice("Disconnected GitLab account.");
    await refresh(userId);
  }, [authMode, refresh, userId]);

  const dismissNotice = useCallback(() => setNotice(null), []);

  return {
    authMode,
    authenticated,
    sessionLoading,
    sessionOAuthConfigured,
    sessionUser,
    userId,
    auth,
    gitlabAuth,
    notice,
    dismissNotice,
    connect,
    disconnect,
    logout,
    logoutAll,
    handleSessionExpired,
    connectGitLab,
    disconnectGitLab: disconnectGitLabAccount,
  };
}
