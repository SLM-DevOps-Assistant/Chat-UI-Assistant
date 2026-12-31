"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ApiError,
  createMonitoredRepo,
  deleteMonitoredRepo,
  fetchMonitoredRepos,
  fetchRepoScans,
  fetchScanDetail,
  triggerRepoScan,
  updateMonitoredRepo,
} from "@/lib/api";
import type {
  CreateMonitoredRepoRequest,
  MonitoredRepo,
  ScanRunDetail,
} from "@/lib/types";

interface UseSecurityScannerOptions {
  userId?: string;
  active: boolean;
}

export function useSecurityScanner({ userId, active }: UseSecurityScannerOptions) {
  const effectiveUserId = userId || "local-dev";
  const [dbEnabled, setDbEnabled] = useState<boolean>(true);
  const [repos, setRepos] = useState<MonitoredRepo[]>([]);
  const [selectedRepoId, setSelectedRepoId] = useState<string | null>(null);
  const [scanDetail, setScanDetail] = useState<ScanRunDetail | null>(null);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [loadingScan, setLoadingScan] = useState(false);
  const [scanningRepoId, setScanningRepoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRepos = useCallback(
    async (signal?: AbortSignal) => {
      setLoadingRepos(true);
      try {
        const res = await fetchMonitoredRepos(effectiveUserId, signal);
        setDbEnabled(res.enabled);
        setRepos(res.repositories ?? []);
        setError(null);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof ApiError ? err.message : "Failed to load monitored repositories.");
      } finally {
        setLoadingRepos(false);
      }
    },
    [effectiveUserId],
  );

  // Load initial list (for sidebar alert badge and scanner view)
  useEffect(() => {
    const controller = new AbortController();
    void loadRepos(controller.signal);
    return () => controller.abort();
  }, [loadRepos]);

  // Refresh whenever user opens the Security Scanner tool
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    void loadRepos(controller.signal);
    return () => controller.abort();
  }, [active, loadRepos]);

  const selectedRepo = useMemo(
    () => repos.find((r) => r.id === selectedRepoId) ?? null,
    [repos, selectedRepoId],
  );

  const loadSelectedRepoAlerts = useCallback(
    async (repo: MonitoredRepo, signal?: AbortSignal) => {
      setLoadingScan(true);
      setError(null);
      try {
        let scanId = repo.latest_scan?.id ?? null;
        if (!scanId) {
          const scans = await fetchRepoScans(repo.id, effectiveUserId, signal);
          scanId = scans[0]?.id ?? null;
        }
        if (!scanId) {
          setScanDetail(null);
          return;
        }
        const detail = await fetchScanDetail(scanId, effectiveUserId, signal);
        setScanDetail(detail);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof ApiError ? err.message : "Failed to load security alerts.");
        setScanDetail(null);
      } finally {
        setLoadingScan(false);
      }
    },
    [effectiveUserId],
  );

  useEffect(() => {
    if (!active || !selectedRepo) {
      if (!selectedRepo) setScanDetail(null);
      return;
    }
    const controller = new AbortController();
    void loadSelectedRepoAlerts(selectedRepo, controller.signal);
    return () => controller.abort();
  }, [active, selectedRepo?.id, selectedRepo?.latest_scan?.id, selectedRepo?.latest_scan?.status, loadSelectedRepoAlerts]);

  // Poll while any repo scan is queued or running
  useEffect(() => {
    if (!active) return;
    const hasInFlight = repos.some(
      (r) =>
        r.last_status === "queued" ||
        r.last_status === "running" ||
        r.latest_scan?.status === "queued" ||
        r.latest_scan?.status === "running",
    );
    if (!hasInFlight) return;
    const timer = window.setInterval(() => {
      void loadRepos();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [active, repos, loadRepos]);

  const attachRepo = useCallback(
    async (payload: CreateMonitoredRepoRequest) => {
      setError(null);
      const created = await createMonitoredRepo(
        { ...payload, scan_immediately: false },
        effectiveUserId,
      );
      const repo = created.repository;
      setRepos((prev) => [repo, ...prev]);
      setSelectedRepoId(repo.id);
      setScanDetail(null);

      // Trigger an immediate inline Trivy scan so alerts appear automatically
      if (payload.scan_immediately !== false) {
        setScanningRepoId(repo.id);
        try {
          const completed = await triggerRepoScan(repo.id, "inline", effectiveUserId);
          if ("findings" in completed) {
            setScanDetail(completed);
          }
          await loadRepos();
        } catch (err) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Repository attached, but the initial Trivy scan failed.",
          );
          await loadRepos();
        } finally {
          setScanningRepoId(null);
        }
      }
      return repo;
    },
    [effectiveUserId, loadRepos],
  );

  const scanRepoNow = useCallback(
    async (repoId: string) => {
      setError(null);
      setScanningRepoId(repoId);
      try {
        const completed = await triggerRepoScan(repoId, "inline", effectiveUserId);
        if ("findings" in completed) {
          setScanDetail(completed);
        }
        await loadRepos();
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Failed to run Trivy security scan.");
      } finally {
        setScanningRepoId(null);
      }
    },
    [effectiveUserId, loadRepos],
  );

  const toggleRepoEnabled = useCallback(
    async (repo: MonitoredRepo) => {
      setError(null);
      try {
        const updated = await updateMonitoredRepo(
          repo.id,
          { enabled: !repo.enabled },
          effectiveUserId,
        );
        setRepos((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Failed to update repository settings.");
      }
    },
    [effectiveUserId],
  );

  const removeRepo = useCallback(
    async (repoId: string) => {
      setError(null);
      try {
        await deleteMonitoredRepo(repoId, effectiveUserId);
        setRepos((prev) => prev.filter((r) => r.id !== repoId));
        setSelectedRepoId((curr) => (curr === repoId ? null : curr));
        if (selectedRepoId === repoId) {
          setScanDetail(null);
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Failed to remove repository.");
      }
    },
    [effectiveUserId, selectedRepoId],
  );

  const totalAlerts = useMemo(
    () =>
      repos.reduce(
        (sum, r) => sum + (r.latest_scan?.findings_count ?? 0),
        0,
      ),
    [repos],
  );

  return {
    dbEnabled,
    repos,
    selectedRepo,
    selectedRepoId,
    setSelectedRepoId,
    scanDetail,
    loadingRepos,
    loadingScan,
    scanningRepoId,
    error,
    totalAlerts,
    loadRepos,
    attachRepo,
    scanRepoNow,
    toggleRepoEnabled,
    removeRepo,
  };
}
