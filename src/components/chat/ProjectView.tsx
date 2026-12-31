"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { UpdateProjectInput } from "@/hooks/useProjects";
import type { Conversation, Project } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";
import {
  BookOpenIcon,
  CheckIcon,
  FileTextIcon,
  FolderIcon,
  GitBranchIcon,
  PlusIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/icons";
import styles from "./ProjectView.module.css";

interface ProjectViewProps {
  project: Project;
  threads: Conversation[];
  onSelectThread: (id: string) => void;
  onDeleteThread: (id: string) => void;
  onUpdateProject: (projectId: string, patch: UpdateProjectInput) => void;
  onDeleteProject: (projectId: string) => void;
  onAddFile: (projectId: string, filename: string, content: string) => void;
  onDeleteFile: (projectId: string, fileId: string) => void;
}

function formatChars(len: number): string {
  if (len < 1000) return `${len} chars`;
  return `${(len / 1000).toFixed(1)}k chars`;
}

export function ProjectView({
  project,
  threads,
  onSelectThread,
  onDeleteThread,
  onUpdateProject,
  onDeleteProject,
  onAddFile,
  onDeleteFile,
}: ProjectViewProps) {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [repoUrl, setRepoUrl] = useState(project.repoUrl ?? "");
  const [defaultBranch, setDefaultBranch] = useState(project.defaultBranch ?? "");
  const [instructions, setInstructions] = useState(project.customInstructions);
  const [savedFlag, setSavedFlag] = useState(false);

  const [addingSnippet, setAddingSnippet] = useState(false);
  const [snippetName, setSnippetName] = useState("");
  const [snippetContent, setSnippetContent] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(project.name);
    setDescription(project.description);
    setRepoUrl(project.repoUrl ?? "");
    setDefaultBranch(project.defaultBranch ?? "");
    setInstructions(project.customInstructions);
    setSavedFlag(false);
    setAddingSnippet(false);
  }, [project]);

  const isDirty =
    name.trim() !== project.name ||
    description.trim() !== project.description ||
    repoUrl.trim() !== (project.repoUrl ?? "") ||
    defaultBranch.trim() !== (project.defaultBranch ?? "") ||
    instructions.trim() !== project.customInstructions;

  function persistChanges() {
    if (!isDirty) return;
    onUpdateProject(project.id, {
      name: name.trim() || project.name,
      description: description.trim(),
      repoUrl: repoUrl.trim() || null,
      defaultBranch: defaultBranch.trim() || null,
      customInstructions: instructions.trim(),
    });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  }

  // Auto-save edits shortly after typing so attaching a repo works immediately without clicking Save
  useEffect(() => {
    if (!isDirty) return;
    const timer = window.setTimeout(() => {
      onUpdateProject(project.id, {
        name: name.trim() || project.name,
        description: description.trim(),
        repoUrl: repoUrl.trim() || null,
        defaultBranch: defaultBranch.trim() || null,
        customInstructions: instructions.trim(),
      });
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 1400);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [
    isDirty,
    project.id,
    project.name,
    name,
    description,
    repoUrl,
    defaultBranch,
    instructions,
    onUpdateProject,
  ]);

  function handleSaveContext(e: FormEvent) {
    e.preventDefault();
    persistChanges();
  }

  function handleUploadFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === "string" ? reader.result : "";
        if (text.trim()) {
          onAddFile(project.id, file.name, text.slice(0, 60_000));
        }
      };
      reader.readAsText(file);
    });
    e.target.value = "";
  }

  function handleAddSnippet(e: FormEvent) {
    e.preventDefault();
    if (!snippetName.trim() || !snippetContent.trim()) return;
    onAddFile(project.id, snippetName.trim(), snippetContent);
    setSnippetName("");
    setSnippetContent("");
    setAddingSnippet(false);
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.hero}>
        <div className={styles.heroLeft}>
          <span className={styles.badge}>
            <FolderIcon width={13} height={13} />
            <span>Project Workspace</span>
          </span>
          <h1 className={styles.title}>{project.name}</h1>
          {project.description && <p className={styles.description}>{project.description}</p>}
          {project.repoUrl && (
            <div className={styles.repoPill}>
              <GitBranchIcon width={13} height={13} />
              <span className={styles.repoText}>{project.repoUrl}</span>
              {project.defaultBranch && (
                <span className={styles.branchTag}>{project.defaultBranch}</span>
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          className={styles.deleteProjectBtn}
          onClick={() => onDeleteProject(project.id)}
          title="Delete project (keeps existing threads as standalone)"
        >
          <TrashIcon width={14} height={14} />
          <span>Delete</span>
        </button>
      </div>

      <div className={styles.grid}>
        {/* Left column: Project Threads */}
        <section className={styles.threadsCol} aria-label="Project threads">
          <div className={styles.colHeader}>
            <h2 className={styles.sectionTitle}>Project threads</h2>
            <span className={styles.countBadge}>{threads.length}</span>
          </div>

          {threads.length === 0 ? (
            <div className={styles.emptyCard}>
              <p className={styles.emptyTitle}>No threads in this project yet</p>
              <p className={styles.emptySub}>
                Ask a question in the composer below to start a thread. Every specialist agent will
                automatically inherit this project&apos;s repository, instructions, and knowledge files.
              </p>
            </div>
          ) : (
            <div className={styles.threadList}>
              {threads.map((t) => (
                <div key={t.id} className={styles.threadRow}>
                  <button
                    type="button"
                    className={styles.threadSelect}
                    onClick={() => onSelectThread(t.id)}
                  >
                    <span className={styles.threadTitle}>{t.title}</span>
                    <span className={styles.threadMeta}>
                      {t.messages.length} {t.messages.length === 1 ? "msg" : "msgs"} ·{" "}
                      {formatRelativeTime(t.updatedAt)}
                    </span>
                  </button>
                  <button
                    type="button"
                    className={styles.threadDelete}
                    onClick={() => onDeleteThread(t.id)}
                    aria-label={`Delete ${t.title}`}
                    title="Delete thread"
                  >
                    <TrashIcon width={14} height={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right column: Instructions, Repository & Knowledge */}
        <aside className={styles.contextCol} aria-label="Project context">
          <form onSubmit={handleSaveContext} className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.sectionTitle}>Project context &amp; instructions</h2>
              <button
                type="submit"
                className={styles.saveBtn}
                disabled={!isDirty}
              >
                {savedFlag ? (
                  <>
                    <CheckIcon width={13} height={13} />
                    <span>Saved</span>
                  </>
                ) : (
                  <span>Save</span>
                )}
              </button>
            </div>

            <label className={styles.field}>
              <span className={styles.label}>Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={styles.input}
                maxLength={160}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Description</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary of this project"
                className={styles.input}
                maxLength={1000}
              />
            </label>

            <div className={styles.repoRow}>
              <label className={styles.field}>
                <span className={styles.label}>Default repository URL</span>
                <input
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo"
                  className={styles.input}
                  maxLength={512}
                />
              </label>
              <label className={styles.branchField}>
                <span className={styles.label}>Branch</span>
                <input
                  type="text"
                  value={defaultBranch}
                  onChange={(e) => setDefaultBranch(e.target.value)}
                  placeholder="main"
                  className={styles.input}
                  maxLength={128}
                />
              </label>
            </div>

            <label className={styles.field}>
              <span className={styles.label}>Custom instructions</span>
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Add conventions, stack details, or guardrails that every agent should follow in this project…"
                className={styles.textarea}
                rows={5}
                maxLength={8000}
              />
            </label>
          </form>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.knowledgeTitleRow}>
                <BookOpenIcon width={14} height={14} className={styles.knowledgeIcon} />
                <h2 className={styles.sectionTitle}>Project knowledge</h2>
                <span className={styles.countBadge}>{project.files.length}</span>
              </div>
              <div className={styles.knowledgeActions}>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".md,.txt,.json,.yaml,.yml,.toml,.py,.ts,.tsx,.js,.jsx,.go,.rs,.java,.sh,.dockerfile,Dockerfile"
                  onChange={handleUploadFiles}
                  className={styles.hiddenInput}
                />
                <button
                  type="button"
                  className={styles.smallBtn}
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload text, markdown, config, or code files"
                >
                  <UploadIcon width={13} height={13} />
                  <span>Upload</span>
                </button>
                <button
                  type="button"
                  className={styles.smallBtn}
                  onClick={() => setAddingSnippet((v) => !v)}
                  title="Paste a text or code snippet"
                >
                  <PlusIcon width={13} height={13} />
                  <span>Snippet</span>
                </button>
              </div>
            </div>

            {addingSnippet && (
              <form onSubmit={handleAddSnippet} className={styles.snippetForm}>
                <input
                  type="text"
                  value={snippetName}
                  onChange={(e) => setSnippetName(e.target.value)}
                  placeholder="Filename (e.g. architecture.md)"
                  className={styles.input}
                  required
                  maxLength={256}
                />
                <textarea
                  value={snippetContent}
                  onChange={(e) => setSnippetContent(e.target.value)}
                  placeholder="Paste architecture notes, runbooks, API contracts, or config snippets…"
                  className={styles.textarea}
                  rows={4}
                  required
                />
                <div className={styles.snippetActions}>
                  <button
                    type="button"
                    className={styles.smallBtn}
                    onClick={() => setAddingSnippet(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={styles.saveBtn}
                    disabled={!snippetName.trim() || !snippetContent.trim()}
                  >
                    Add file
                  </button>
                </div>
              </form>
            )}

            {project.files.length === 0 ? (
              <p className={styles.knowledgeEmpty}>
                No knowledge files attached. Upload architecture docs, runbooks, or configs to give
                agents shared reference context across all threads.
              </p>
            ) : (
              <ul className={styles.fileList}>
                {project.files.map((f) => (
                  <li key={f.id} className={styles.fileItem}>
                    <div className={styles.fileInfo}>
                      <FileTextIcon width={14} height={14} className={styles.fileIcon} />
                      <span className={styles.fileName} title={f.filename}>
                        {f.filename}
                      </span>
                      <span className={styles.fileSize}>{formatChars(f.content.length)}</span>
                    </div>
                    <button
                      type="button"
                      className={styles.fileDelete}
                      onClick={() => onDeleteFile(project.id, f.id)}
                      aria-label={`Remove ${f.filename}`}
                      title="Remove file"
                    >
                      <TrashIcon width={13} height={13} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
