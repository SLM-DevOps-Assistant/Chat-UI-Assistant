"use client";

import { useCallback, useEffect, useState } from "react";
import { disconnectGitHub, fetchGitHubAuthStatus } from "@/lib/api";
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
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async (uid: string, signal?: AbortSignal) => {
    try {
      const status = await fetchGitHubAuthStatus(uid, signal);
      setAuth(status);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setAuth(null);
    }
  }, []);

  useEffect(() => {
    const uid = getOrCreateUserId();
    setUserId(uid);

    // Handle redirect params returning from GitHub OAuth callback
    const url = new URL(window.location.href);
    const outcome = url.searchParams.get("github_auth");
    if (outcome) {
      const login = url.searchParams.get("github_user");
      const reason = url.searchParams.get("reason");
      if (outcome === "connected") {
        setNotice(login ? `Connected GitHub as @${login}. Private repositories are now accessible.` : "GitHub connected.");
      } else if (outcome === "error") {
        setNotice(`GitHub connection failed: ${reason ?? "unknown error"}`);
      }
      url.searchParams.delete("github_auth");
      url.searchParams.delete("github_user");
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

  const dismissNotice = useCallback(() => setNotice(null), []);

  return {
    userId,
    auth,
    notice,
    dismissNotice,
    connect,
    disconnect,
  };
}
