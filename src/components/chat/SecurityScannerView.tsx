"use client";

import { useMemo, useState, type FormEvent } from "react";
import type {
  CreateMonitoredRepoRequest,
  MonitoredRepo,
  ScanRunDetail,
  SecurityFinding,
  TrivyScannerType,
} from "@/lib/types";
import { cx, formatRelativeTime } from "@/lib/utils";
import {
  CheckIcon,
  ExternalLinkIcon,
  GitBranchIcon,
  PlusIcon,
  RetryIcon,
  ShieldIcon,
  TrashIcon,
} from "@/components/icons";
import { Markdown } from "@/components/markdown/Markdown";
import styles from "./SecurityScannerView.module.css";

interface SecurityScannerViewProps {
  dbEnabled: boolean;
  repos: MonitoredRepo[];
  selectedRepo: MonitoredRepo | null;
  scanDetail: ScanRunDetail | null;
  loadingRepos: boolean;
  loadingScan: boolean;
  scanningRepoId: string | null;
  error: string | null;
  onSelectRepo: (repoId: string) => void;
  onAttachRepo: (payload: CreateMonitoredRepoRequest) => Promise<unknown>;
  onScanNow: (repoId: string) => Promise<void>;
  onToggleEnabled: (repo: MonitoredRepo) => Promise<void>;
  onDeleteRepo: (repoId: string) => Promise<void>;
  onAskAgentToFix: (repo: MonitoredRepo, finding: SecurityFinding) => void;
}

const SEVERITY_ORDER = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"] as const;

function repoShortName(url: string): string {
  return url.replace(/^https?:\/\/(?:www\.)?github\.com\//i, "").replace(/\.git$/i, "");
}

function severityClass(sev: string): string {
  switch (sev.toUpperCase()) {
    case "CRITICAL":
      return styles.sevCritical;
    case "HIGH":
      return styles.sevHigh;
    case "MEDIUM":
      return styles.sevMedium;
    case "LOW":
      return styles.sevLow;
    default:
      return styles.sevUnknown;
  }
}

export function SecurityScannerView({
  dbEnabled,
  repos,
  selectedRepo,
  scanDetail,
  loadingRepos,
  loadingScan,
  scanningRepoId,
  error,
  onSelectRepo,
  onAttachRepo,
  onScanNow,
  onToggleEnabled,
  onDeleteRepo,
  onAskAgentToFix,
}: SecurityScannerViewProps) {
  const [showAttach, setShowAttach] = useState(false);
  const [repoUrl, setRepoUrl] = useState("");
  const [branch, setBranch] = useState("main");
  const [scanners, setScanners] = useState<TrivyScannerType[]>(["vuln", "misconfig", "secret"]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"alerts" | "report">("alerts");

  function toggleScanner(type: TrivyScannerType) {
    setScanners((prev) => {
      if (prev.includes(type)) {
        return prev.length > 1 ? prev.filter((s) => s !== type) : prev;
      }
      return [...prev, type];
    });
  }

  async function handleAttach(e: FormEvent) {
    e.preventDefault();
    if (!repoUrl.trim() || submitting) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await onAttachRepo({
        repo_url: repoUrl.trim(),
        branch: branch.trim() || "main",
        scanners,
        enabled: true,
        scan_interval_minutes: 360,
        scan_immediately: true,
      });
      setRepoUrl("");
      setBranch("main");
      setShowAttach(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to attach repository.");
    } finally {
      setSubmitting(false);
    }
  }

  const findings = scanDetail?.findings ?? [];
  const filteredFindings = useMemo(() => {
    const sorted = [...findings].sort((a, b) => {
      const ra = SEVERITY_ORDER.indexOf(
        (a.severity || "UNKNOWN").toUpperCase() as (typeof SEVERITY_ORDER)[number],
      );
      const rb = SEVERITY_ORDER.indexOf(
        (b.severity || "UNKNOWN").toUpperCase() as (typeof SEVERITY_ORDER)[number],
      );
      return (ra === -1 ? 99 : ra) - (rb === -1 ? 99 : rb);
    });
    if (severityFilter === "ALL") return sorted;
    return sorted.filter((f) => (f.severity || "UNKNOWN").toUpperCase() === severityFilter);
  }, [findings, severityFilter]);

  const counts = scanDetail?.counts ?? selectedRepo?.latest_scan?.counts ?? {};
  const isScanningSelected =
    Boolean(selectedRepo && scanningRepoId === selectedRepo.id) ||
    selectedRepo?.last_status === "running" ||
    selectedRepo?.latest_scan?.status === "running";

  const isReportExpanded = Boolean(selectedRepo && activeTab === "report");

  return (
    <div className={cx(styles.wrap, isReportExpanded && styles.wrapExpanded)}>
      <header className={styles.hero}>
        <div className={styles.heroLeft}>
          <h1 className={styles.title}>Security scanner</h1>
          <p className={styles.subtitle}>
            Attach GitHub repositories for automated Trivy CVE, misconfiguration, and secret checks
            with AI-assisted remediation reports.
          </p>
        </div>
        <button
          type="button"
          className={styles.primaryBtn}
          onClick={() => setShowAttach((v) => !v)}
          disabled={!dbEnabled}
        >
          <PlusIcon width={14} height={14} />
          <span>Attach repository</span>
        </button>
      </header>

      {!dbEnabled && (
        <div className={styles.bannerWarn} role="alert">
          PostgreSQL persistence is currently disabled in the orchestrator. Enable `DATABASE_URL`
          in Docker Compose to attach repositories and store Trivy security reports.
        </div>
      )}

      {(error || formError) && (
        <div className={styles.bannerError} role="alert">
          {formError || error}
        </div>
      )}

      {showAttach && (
        <form onSubmit={(e) => void handleAttach(e)} className={styles.attachCard}>
          <div className={styles.attachRow}>
            <label className={styles.field}>
              <span className={styles.label}>GitHub repository URL *</span>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className={styles.input}
                required
                autoFocus
              />
            </label>
            <label className={styles.branchField}>
              <span className={styles.label}>Branch</span>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                className={styles.input}
              />
            </label>
          </div>

          <div className={styles.attachFooter}>
            <div className={styles.scannerChecks}>
              <span className={styles.label}>Checks:</span>
              {(
                [
                  ["vuln", "CVEs / Dependencies"],
                  ["misconfig", "IaC / Misconfigs"],
                  ["secret", "Secrets"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className={styles.checkLabel}>
                  <input
                    type="checkbox"
                    checked={scanners.includes(key)}
                    onChange={() => toggleScanner(key)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className={styles.attachActions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => setShowAttach(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={styles.primaryBtn}
                disabled={submitting || !repoUrl.trim()}
              >
                {submitting ? "Attaching & scanning…" : "Attach & scan now"}
              </button>
            </div>
          </div>
        </form>
      )}

      {loadingRepos && repos.length === 0 ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyTitle}>Loading linked repositories…</p>
        </div>
      ) : repos.length === 0 ? (
        <div className={styles.emptyState}>
          <ShieldIcon width={28} height={28} className={styles.emptyIcon} />
          <p className={styles.emptyTitle}>No repositories linked yet</p>
          <p className={styles.emptySub}>
            Attach a GitHub repository to run Trivy CVE, misconfiguration, and secret scans
            automatically every 6 hours and view security alerts here.
          </p>
          {dbEnabled && !showAttach && (
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => setShowAttach(true)}
            >
              <PlusIcon width={14} height={14} />
              <span>Attach your first repository</span>
            </button>
          )}
        </div>
      ) : (
        <div className={cx(styles.grid, isReportExpanded && styles.gridExpanded)}>
          {/* Left column: Linked Repositories (hidden when Full report & fixes is expanded) */}
          {!isReportExpanded && (
            <section className={styles.repoCol} aria-label="Linked repositories">
            <div className={styles.colHeader}>
              <h2 className={styles.sectionTitle}>Linked repositories</h2>
              <span className={styles.countBadge}>{repos.length}</span>
            </div>

            <div className={styles.repoList}>
              {repos.map((repo) => {
                const isSelected = repo.id === selectedRepo?.id;
                const latest = repo.latest_scan;
                const isBusy =
                  scanningRepoId === repo.id ||
                  repo.last_status === "running" ||
                  latest?.status === "running";
                const crit = latest?.counts?.CRITICAL ?? 0;
                const high = latest?.counts?.HIGH ?? 0;
                const total = latest?.findings_count ?? 0;

                return (
                  <div
                    key={repo.id}
                    className={cx(styles.repoCard, isSelected && styles.repoCardActive)}
                  >
                    <button
                      type="button"
                      className={styles.repoSelect}
                      onClick={() => {
                        onSelectRepo(repo.id);
                        setSeverityFilter("ALL");
                      }}
                    >
                      <div className={styles.repoTop}>
                        <span className={styles.repoName}>{repoShortName(repo.repo_url)}</span>
                        <span className={styles.branchTag}>
                          <GitBranchIcon width={11} height={11} />
                          {repo.branch}
                        </span>
                      </div>

                      <div className={styles.repoMeta}>
                        <span
                          className={cx(
                            styles.statusPill,
                            isBusy && styles.statusRunning,
                            repo.last_status === "failed" && styles.statusFailed,
                          )}
                        >
                          {isBusy ? "scanning…" : repo.last_status}
                        </span>
                        {total > 0 ? (
                          <span className={styles.alertSummary}>
                            {crit > 0 && <span className={styles.sevCritical}>{crit} CRIT</span>}
                            {high > 0 && <span className={styles.sevHigh}>{high} HIGH</span>}
                            <span className={styles.totalCount}>{total} total</span>
                          </span>
                        ) : latest?.status === "completed" ? (
                          <span className={styles.cleanTag}>
                            <CheckIcon width={12} height={12} />
                            Clean
                          </span>
                        ) : null}
                      </div>

                      {repo.last_scanned_at && (
                        <span className={styles.timeMeta}>
                          Scanned {formatRelativeTime(Date.parse(repo.last_scanned_at))}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      className={styles.deleteBtn}
                      onClick={() => void onDeleteRepo(repo.id)}
                      aria-label={`Remove ${repoShortName(repo.repo_url)}`}
                      title="Remove repository"
                    >
                      <TrashIcon width={14} height={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
          )}

          {/* Right column: Security Alerts for clicked repo */}
          <section className={styles.alertsCol} aria-label="Security alerts">
            {!selectedRepo ? (
              <div className={styles.emptyCard}>
                <p className={styles.emptyTitle}>Select a repository</p>
                <p className={styles.emptySub}>
                  Click any linked repository on the left to inspect its Trivy CVE alerts,
                  misconfigurations, secret findings, and AI remediation report.
                </p>
              </div>
            ) : (
              <>
                {isReportExpanded && repos.length > 1 && (
                  <div className={styles.repoStrip} aria-label="Switch repository">
                    {repos.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        className={cx(
                          styles.repoStripPill,
                          r.id === selectedRepo.id && styles.repoStripPillActive,
                        )}
                        onClick={() => {
                          onSelectRepo(r.id);
                          setSeverityFilter("ALL");
                        }}
                      >
                        {repoShortName(r.repo_url)}
                      </button>
                    ))}
                  </div>
                )}

                <div className={styles.detailHeader}>
                  <div className={styles.detailTitleBlock}>
                    <h2 className={styles.detailTitle}>{repoShortName(selectedRepo.repo_url)}</h2>
                    <span className={styles.detailSub}>
                      Branch <code>{selectedRepo.branch}</code>
                      {scanDetail?.commit_sha ? ` · ${scanDetail.commit_sha.slice(0, 7)}` : ""}
                      {selectedRepo.enabled ? " · Auto-scan every 6h" : " · Auto-scan paused"}
                    </span>
                  </div>
                  <div className={styles.detailActions}>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => void onToggleEnabled(selectedRepo)}
                    >
                      {selectedRepo.enabled ? "Pause auto" : "Enable auto"}
                    </button>
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={() => void onScanNow(selectedRepo.id)}
                      disabled={isScanningSelected}
                    >
                      <RetryIcon width={13} height={13} />
                      <span>{isScanningSelected ? "Scanning…" : "Scan now"}</span>
                    </button>
                  </div>
                </div>

                {selectedRepo.last_error && (
                  <div className={styles.bannerError}>{selectedRepo.last_error}</div>
                )}

                <div className={styles.tabRow}>
                  <div className={styles.tabs}>
                    <button
                      type="button"
                      className={cx(styles.tab, activeTab === "alerts" && styles.tabActive)}
                      onClick={() => setActiveTab("alerts")}
                    >
                      Alerts ({findings.length})
                    </button>
                    <button
                      type="button"
                      className={cx(styles.tab, activeTab === "report" && styles.tabActive)}
                      onClick={() => setActiveTab("report")}
                      disabled={!scanDetail?.report_markdown}
                    >
                      Full report &amp; fixes
                    </button>
                  </div>

                  {activeTab === "alerts" && findings.length > 0 && (
                    <div className={styles.sevFilters}>
                      {(["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"] as const).map((sev) => {
                        const c = sev === "ALL" ? findings.length : (counts[sev] ?? 0);
                        if (sev !== "ALL" && c === 0) return null;
                        return (
                          <button
                            key={sev}
                            type="button"
                            className={cx(
                              styles.filterPill,
                              severityFilter === sev && styles.filterPillActive,
                            )}
                            onClick={() => setSeverityFilter(sev)}
                          >
                            {sev === "ALL" ? "All" : sev} ({c})
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {loadingScan || isScanningSelected ? (
                  <div className={styles.emptyCard}>
                    <p className={styles.emptyTitle}>
                      {isScanningSelected
                        ? "Running Trivy security scan…"
                        : "Loading security alerts…"}
                    </p>
                    <p className={styles.emptySub}>
                      Checking dependencies for CVEs, scanning IaC/Dockerfiles for
                      misconfigurations, and checking for leaked secrets.
                    </p>
                  </div>
                ) : activeTab === "report" && scanDetail?.report_markdown ? (
                  <div className={styles.reportCard}>
                    <Markdown content={scanDetail.report_markdown} />
                  </div>
                ) : filteredFindings.length === 0 ? (
                  <div className={styles.emptyCard}>
                    <CheckIcon width={22} height={22} className={styles.cleanIcon} />
                    <p className={styles.emptyTitle}>No security alerts found</p>
                    <p className={styles.emptySub}>
                      {scanDetail
                        ? "Trivy reported no matching security issues in the latest scan."
                        : "No completed scan yet. Click 'Scan now' to run Trivy on this repository."}
                    </p>
                  </div>
                ) : (
                  <div className={styles.alertList}>
                    {filteredFindings.map((finding, idx) => (
                      <article
                        key={finding.fingerprint || `${finding.rule_id}-${idx}`}
                        className={styles.alertCard}
                      >
                        <div className={styles.alertTop}>
                          <span className={cx(styles.sevBadge, severityClass(finding.severity))}>
                            {finding.severity}
                          </span>
                          <code className={styles.ruleId}>{finding.rule_id}</code>
                          <span className={styles.catBadge}>{finding.category}</span>
                          {finding.primary_url && (
                            <a
                              href={finding.primary_url}
                              target="_blank"
                              rel="noreferrer"
                              className={styles.refLink}
                              title="Open advisory"
                            >
                              <ExternalLinkIcon width={12} height={12} />
                            </a>
                          )}
                        </div>

                        <h3 className={styles.alertTitle}>
                          {finding.title || finding.description || finding.rule_id}
                        </h3>

                        <div className={styles.alertMeta}>
                          {finding.target && (
                            <span>
                              Target: <code>{finding.target}</code>
                            </span>
                          )}
                          {finding.package && (
                            <span>
                              Package: <code>{finding.package}</code>
                              {finding.installed_version ? ` (${finding.installed_version})` : ""}
                              {finding.fixed_version ? ` → fix: ${finding.fixed_version}` : ""}
                            </span>
                          )}
                        </div>

                        <div className={styles.alertActions}>
                          <button
                            type="button"
                            className={styles.fixBtn}
                            onClick={() => onAskAgentToFix(selectedRepo, finding)}
                          >
                            Ask agent to fix
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
