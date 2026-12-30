"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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

/**
 * Conversation history persisted in localStorage, optionally scoped per authenticated user.
 * Each conversation id doubles as the LangGraph `thread_id`, so gateway memory follows the chat.
 */
export function useConversations(scopeKey?: string) {
  const storageKey = storageKeyFor(scopeKey);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  useEffect(() => {
    setConversations(loadConversations(storageKey));
    setActiveId(null);
    setLoadedKey(storageKey);
  }, [storageKey]);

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

  const createConversation = useCallback((): string => {
    const now = Date.now();
    const conversation: Conversation = {
      id: createId(),
      title: "New chat",
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    setConversations((prev) => [conversation, ...prev]);
    setActiveId(conversation.id);
    return conversation.id;
  }, []);

  const updateConversation = useCallback(
    (id: string, updater: (conversation: Conversation) => Conversation) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...updater(c), updatedAt: Date.now() } : c)),
      );
    },
    [],
  );

  const deleteConversation = useCallback((id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    setActiveId((current) => (current === id ? null : current));
  }, []);

  return {
    conversations: sorted,
    active,
    activeId,
    setActiveId,
    createConversation,
    updateConversation,
    deleteConversation,
  };
}
