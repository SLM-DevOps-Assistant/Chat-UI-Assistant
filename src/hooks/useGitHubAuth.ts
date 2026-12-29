"use client";

import { useCallback, useEffect, useState } from "react";
import {
  disconnectGitHub,
  disconnectGitLab,
  fetchGitHubAuthStatus,
  fetchGitLabAuthStatus,
} from "@/lib/api";
import type { GitHubAuthStatus } from "@/lib/types";
import { createId } from "@/lib/utils";

const USER_ID_KEY = "devops-assistant:user-id:v1";

function getOrCreateUserId(): string {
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
  const [userId, setUserId] = useState<string>("");
  const [auth, setAuth] = useState<GitHubAuthStatus | null>(null);
  const [gitlabAuth, setGitlabAuth] = useState<GitHubAuthStatus | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async (uid: string, signal?: AbortSignal) => {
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
    const uid = getOrCreateUserId();
    setUserId(uid);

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
    void refresh(uid, controller.signal);
    return () => controller.abort();
  }, [refresh]);

  const connect = useCallback(() => {
    if (!userId) return;
    window.location.href = `/api/auth/github/login?user_id=${encodeURIComponent(userId)}`;
  }, [userId]);

  const disconnect = useCallback(async () => {
    if (!userId) return;
    await disconnectGitHub(userId);
    setNotice("Disconnected GitHub account.");
    await refresh(userId);
  }, [refresh, userId]);

  const connectGitLab = useCallback(() => {
    if (!userId) return;
    window.location.href = `/api/auth/gitlab/login?user_id=${encodeURIComponent(userId)}`;
  }, [userId]);

  const disconnectGitLabAccount = useCallback(async () => {
    if (!userId) return;
    await disconnectGitLab(userId);
    setNotice("Disconnected GitLab account.");
    await refresh(userId);
  }, [refresh, userId]);

  const dismissNotice = useCallback(() => setNotice(null), []);

  return {
    userId,
    auth,
    gitlabAuth,
    notice,
    dismissNotice,
    connect,
    disconnect,
    connectGitLab,
    disconnectGitLab: disconnectGitLabAccount,
  };
}
