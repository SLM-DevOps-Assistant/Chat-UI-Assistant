"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addRemoteProjectFile,
  createRemoteProject,
  deleteRemoteProject,
  deleteRemoteProjectFile,
  fetchProjects,
  updateRemoteProject,
} from "@/lib/api";
import type { Project, ProjectFile } from "@/lib/types";
import { createId } from "@/lib/utils";

const BASE_STORAGE_KEY = "devops-assistant:projects:v1";

function storageKeyFor(scopeKey?: string): string {
  return scopeKey ? `${BASE_STORAGE_KEY}:${scopeKey}` : BASE_STORAGE_KEY;
}

function loadProjects(storageKey: string): Project[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Project[]) : [];
  } catch {
    return [];
  }
}

interface UseProjectsOptions {
  scopeKey?: string;
  remoteSync?: boolean;
}

export interface CreateProjectInput {
  name: string;
  description?: string;
  customInstructions?: string;
  repoUrl?: string | null;
  defaultBranch?: string | null;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
  customInstructions?: string;
  repoUrl?: string | null;
  defaultBranch?: string | null;
}

/**
 * Project workspaces persisted in PostgreSQL when `remoteSync` + DB are enabled,
 * falling back cleanly to browser `localStorage` for local open-dev mode.
 */
export function useProjects(options: UseProjectsOptions = {}) {
  const { scopeKey, remoteSync = false } = options;
  const storageKey = storageKeyFor(scopeKey);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [remoteEnabled, setRemoteEnabled] = useState(false);

  useEffect(() => {
    setProjects(loadProjects(storageKey));
    setActiveProjectId(null);
    setLoadedKey(storageKey);
    setRemoteEnabled(false);

    if (!remoteSync) return;

    const controller = new AbortController();
    let cancelled = false;
    void fetchProjects(undefined, controller.signal)
      .then((res) => {
        if (cancelled) return;
        setRemoteEnabled(Boolean(res.enabled));
        if (res.enabled && Array.isArray(res.projects)) {
          setProjects(res.projects);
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
      window.localStorage.setItem(storageKey, JSON.stringify(projects));
    }
  }, [projects, loadedKey, storageKey]);

  const sorted = useMemo(
    () => [...projects].sort((a, b) => b.updatedAt - a.updatedAt),
    [projects],
  );

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId],
  );

  const createProject = useCallback(
    (input: CreateProjectInput): Project => {
      const now = Date.now();
      const project: Project = {
        id: createId(),
        name: input.name.trim() || "Untitled Project",
        description: (input.description ?? "").trim(),
        customInstructions: (input.customInstructions ?? "").trim(),
        repoUrl: input.repoUrl?.trim() || null,
        defaultBranch: input.defaultBranch?.trim() || null,
        files: [],
        createdAt: now,
        updatedAt: now,
      };
      setProjects((prev) => [project, ...prev]);
      setActiveProjectId(project.id);

      if (remoteEnabled) {
        void createRemoteProject({
          id: project.id,
          name: project.name,
          description: project.description,
          custom_instructions: project.customInstructions,
          repo_url: project.repoUrl,
          default_branch: project.defaultBranch,
        })
          .then((saved) => {
            setProjects((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
          })
          .catch(() => {});
      }

      return project;
    },
    [remoteEnabled],
  );

  const updateProject = useCallback(
    (projectId: string, patch: UpdateProjectInput) => {
      const now = Date.now();
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            name: patch.name !== undefined ? patch.name.trim() || p.name : p.name,
            description:
              patch.description !== undefined ? patch.description.trim() : p.description,
            customInstructions:
              patch.customInstructions !== undefined
                ? patch.customInstructions.trim()
                : p.customInstructions,
            repoUrl:
              patch.repoUrl !== undefined ? patch.repoUrl?.trim() || null : p.repoUrl,
            defaultBranch:
              patch.defaultBranch !== undefined
                ? patch.defaultBranch?.trim() || null
                : p.defaultBranch,
            updatedAt: now,
          };
        }),
      );

      if (remoteEnabled) {
        void updateRemoteProject(projectId, {
          ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
          ...(patch.description !== undefined ? { description: patch.description.trim() } : {}),
          ...(patch.customInstructions !== undefined
            ? { custom_instructions: patch.customInstructions.trim() }
            : {}),
          ...(patch.repoUrl !== undefined ? { repo_url: patch.repoUrl?.trim() || null } : {}),
          ...(patch.defaultBranch !== undefined
            ? { default_branch: patch.defaultBranch?.trim() || null }
            : {}),
        })
          .then((saved) => {
            setProjects((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
          })
          .catch(() => {});
      }
    },
    [remoteEnabled],
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setActiveProjectId((current) => (current === projectId ? null : current));
      if (remoteEnabled) {
        void deleteRemoteProject(projectId).catch(() => {});
      }
    },
    [remoteEnabled],
  );

  const addProjectFile = useCallback(
    (projectId: string, filename: string, content: string) => {
      const cleanName = filename.trim();
      if (!cleanName || !content.trim()) return;
      const now = Date.now();
      const file: ProjectFile = {
        id: createId(),
        filename: cleanName,
        content,
        createdAt: now,
      };
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? { ...p, files: [...p.files, file], updatedAt: now }
            : p,
        ),
      );
      if (remoteEnabled) {
        void addRemoteProjectFile(projectId, {
          id: file.id,
          filename: file.filename,
          content: file.content,
        }).catch(() => {});
      }
    },
    [remoteEnabled],
  );

  const deleteProjectFile = useCallback(
    (projectId: string, fileId: string) => {
      const now = Date.now();
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? { ...p, files: p.files.filter((f) => f.id !== fileId), updatedAt: now }
            : p,
        ),
      );
      if (remoteEnabled) {
        void deleteRemoteProjectFile(projectId, fileId).catch(() => {});
      }
    },
    [remoteEnabled],
  );

  return {
    projects: sorted,
    activeProject,
    activeProjectId,
    setActiveProjectId,
    createProject,
    updateProject,
    deleteProject,
    addProjectFile,
    deleteProjectFile,
    remoteEnabled,
  };
}
