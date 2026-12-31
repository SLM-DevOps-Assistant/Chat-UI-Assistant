"use client";

import { useState, type FormEvent } from "react";
import type { CreateProjectInput } from "@/hooks/useProjects";
import { FolderPlusIcon, XIcon } from "@/components/icons";
import styles from "./ProjectModal.module.css";

interface ProjectModalProps {
  onClose: () => void;
  onCreate: (input: CreateProjectInput) => void;
}

export function ProjectModal({ onClose, onCreate }: ProjectModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [defaultBranch, setDefaultBranch] = useState("");
  const [customInstructions, setCustomInstructions] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate({
      name: name.trim(),
      description: description.trim(),
      repoUrl: repoUrl.trim() || null,
      defaultBranch: defaultBranch.trim() || null,
      customInstructions: customInstructions.trim(),
    });
    onClose();
  }

  return (
    <div className={styles.overlay} onClick={onClose} role="dialog" aria-modal="true" aria-label="Create project">
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.titleRow}>
            <FolderPlusIcon width={18} height={18} className={styles.titleIcon} />
            <h2 className={styles.title}>New project</h2>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close modal"
          >
            <XIcon width={16} height={16} />
          </button>
        </div>

        <p className={styles.subtitle}>
          Group related threads with a default repository, custom instructions, and reference knowledge files.
        </p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            <span className={styles.label}>Project name *</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Payments API Migration"
              className={styles.input}
              autoFocus
              required
              maxLength={160}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Description</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What are you working on in this project?"
              className={styles.input}
              maxLength={1000}
            />
          </label>

          <div className={styles.row}>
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

            <label className={styles.fieldSmall}>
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
            <span className={styles.label}>Project instructions</span>
            <textarea
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              placeholder="Optional rules applied to every agent in this project (e.g. tech stack, coding standards, security rules, deployment target)…"
              className={styles.textarea}
              rows={4}
              maxLength={8000}
            />
          </label>

          <div className={styles.actions}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.submitBtn} disabled={!name.trim()}>
              Create project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
