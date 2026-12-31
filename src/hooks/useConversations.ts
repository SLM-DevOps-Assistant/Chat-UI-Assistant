"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { deleteRemoteThread, fetchThreads } from "@/lib/api";
import type { Conversation } from "@/lib/types";
import { createId } from "@/lib/utils";

const BASE_STORAGE_KEY = "devops-assistant:conversations:v1";

function storageKeyFor(scopeKey?: string): string {
  return scopeKey ? `${BASE_STORAGE_KEY}:${scopeKey}` : BASE_STORAGE_KEY;
}

function loadConversations(storageKey: string): Conversation[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Conversation[]) : [];
  } catch {
    return [];
  }
}

interface UseConversationsOptions {
  scopeKey?: string;
  remoteSync?: boolean;
}

/**
 * Conversation history persisted in PostgreSQL when `remoteSync` + DB are enabled,
 * falling back cleanly to browser `localStorage` for local open-dev mode.
 */
export function useConversations(options: UseConversationsOptions = {}) {
  const { scopeKey, remoteSync = false } = options;
  const storageKey = storageKeyFor(scopeKey);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [remoteEnabled, setRemoteEnabled] = useState(false);

  useEffect(() => {
    setConversations(loadConversations(storageKey));
    setActiveId(null);
    setLoadedKey(storageKey);
    setRemoteEnabled(false);

    if (!remoteSync) return;

    const controller = new AbortController();
    let cancelled = false;
    void fetchThreads(undefined, controller.signal)
      .then((res) => {
        if (cancelled) return;
        setRemoteEnabled(Boolean(res.enabled));
        if (res.enabled && Array.isArray(res.threads)) {
          setConversations(res.threads);
        }
      })
      .catch(() => {
        /* Keep local cache if gateway is temporarily offline */
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [remoteSync, storageKey]);

  useEffect(() => {
    if (loadedKey === storageKey) {
      window.localStorage.setItem(storageKey, JSON.stringify(conversations));
    }
  }, [conversations, loadedKey, storageKey]);

  const sorted = useMemo(
    () => [...conversations].sort((a, b) => b.updatedAt - a.updatedAt),
    [conversations],
  );

  const active = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );

  const createConversation = useCallback((projectId?: string): string => {
    const now = Date.now();
    const conversation: Conversation = {
      id: createId(),
      projectId,
      title: "New chat",
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    setConversations((prev) => [conversation, ...prev]);
    setActiveId(conversation.id);
    return conversation.id;
  }, []);

  const detachProjectFromConversations = useCallback((projectId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.projectId === projectId ? { ...c, projectId: undefined } : c)),
    );
  }, []);

  const updateConversation = useCallback(
    (id: string, updater: (conversation: Conversation) => Conversation) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...updater(c), updatedAt: Date.now() } : c)),
      );
    },
    [],
  );

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      setActiveId((current) => (current === id ? null : current));
      if (remoteEnabled) {
        void deleteRemoteThread(id).catch(() => {});
      }
    },
    [remoteEnabled],
  );

  return {
    conversations: sorted,
    active,
    activeId,
    setActiveId,
    createConversation,
    updateConversation,
    deleteConversation,
    detachProjectFromConversations,
  };
}
