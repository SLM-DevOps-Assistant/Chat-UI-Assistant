export type Role = "user" | "assistant";

export type VCSProvider = "github" | "gitlab";

export interface DocumentArtifact {
  id: string;
  filename: string;
  content: string;
  language: string;
  provider?: VCSProvider;
  owner?: string | null;
  repo?: string | null;
  branch: string;
  committed: boolean;
  commit_url?: string | null;
  pr_url?: string | null;
}

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  agent?: string;
  routingReason?: string;
  toolCalls?: number;
  authRequired?: boolean;
  authProvider?: VCSProvider;
  artifacts?: DocumentArtifact[];
  streaming?: boolean;
  statusText?: string;
  status?: "error";
}

export interface ProjectFile {
  id: string;
  filename: string;
  content: string;
  createdAt: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  customInstructions: string;
  repoUrl?: string | null;
  defaultBranch?: string | null;
  files: ProjectFile[];
  createdAt: number;
  updatedAt: number;
}

export interface ProjectsListResponse {
  enabled: boolean;
  projects: Project[];
}

export interface CreateProjectRequest {
  id?: string;
  name: string;
  description?: string;
  custom_instructions?: string;
  repo_url?: string | null;
  default_branch?: string | null;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string;
  custom_instructions?: string;
  repo_url?: string | null;
  default_branch?: string | null;
}

export interface Conversation {
  id: string;
  projectId?: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

/** Mirrors `OrchestrateRequest` in agent_orchestrator/app/schemas/orchestrator.py */
export interface OrchestrateRequest {
  thread_id: string;
  prompt: string;
  user_id?: string;
  target_agent?: string | null;
  project_id?: string | null;
  metadata?: Record<string, unknown>;
}

/** Mirrors `OrchestrateResponse` in agent_orchestrator/app/schemas/orchestrator.py */
export interface OrchestrateResponse {
  thread_id: string;
  selected_agent: string;
  routing_reason: string;
  response: string;
  tool_calls_made: number;
  auth_required?: boolean;
  auth_provider?: VCSProvider | null;
  auth_url?: string | null;
  artifacts?: DocumentArtifact[];
}

export interface CommitDocRequest {
  user_id: string;
  provider?: VCSProvider;
  owner: string;
  repo: string;
  path: string;
  content: string;
  branch: string;
  base_branch: string;
  create_new_branch: boolean;
  open_pr: boolean;
  commit_message: string;
}

export interface CommitDocResponse {
  committed: boolean;
  owner: string;
  repo: string;
  path: string;
  branch: string;
  commit_url?: string | null;
  pr_url?: string | null;
  message: string;
}

export interface CommitFileItem {
  path: string;
  content: string;
}

export interface CommitChangesRequest {
  user_id: string;
  provider?: VCSProvider;
  owner: string;
  repo: string;
  files: CommitFileItem[];
  branch: string;
  base_branch: string;
  create_new_branch: boolean;
  open_pr: boolean;
  commit_message: string;
  allow_workflows?: boolean;
  pr_title?: string;
  pr_body?: string;
}

export interface CommitChangesResponse {
  committed: boolean;
  owner: string;
  repo: string;
  branch: string;
  files_committed: string[];
  commit_url?: string | null;
  pr_url?: string | null;
  message: string;
}

export interface GitHubAuthStatus {
  oauth_configured: boolean;
  connected: boolean;
  login: string | null;
  avatar_url: string | null;
  login_url: string;
}

export type AuthMode = "none" | "github";

export interface SessionUser {
  user_id: string;
  login: string;
  avatar_url: string | null;
}

export interface AuthSessionResponse {
  auth_mode: AuthMode;
  authenticated: boolean;
  oauth_configured: boolean;
  user: SessionUser | null;
  login_url: string;
}

export interface ThreadsListResponse {
  enabled: boolean;
  threads: Conversation[];
}

export interface AgentInfo {
  name: string;
  display_name: string;
  description: string;
  version: string;
  capabilities: string[];
  allowed_tools: string[];
}

export interface AgentCatalogResponse {
  count: number;
  agents: AgentInfo[];
}

export type GatewayStatus = "loading" | "online" | "offline";

export type TrivyScannerType = "vuln" | "misconfig" | "secret";

export type FindingSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";

export interface SecurityFinding {
  fingerprint?: string;
  category: string;
  severity: FindingSeverity | string;
  rule_id: string;
  title?: string;
  description?: string;
  target?: string;
  package?: string;
  installed_version?: string;
  fixed_version?: string;
  primary_url?: string;
  start_line?: number | null;
  end_line?: number | null;
}

export interface SecuritySolution {
  category?: string;
  severity?: string;
  target?: string;
  package?: string;
  rule_id?: string;
  action?: string;
  details?: string;
}

export interface ScanRunSummary {
  id: string;
  repo_id: string;
  trigger_type: string;
  status: "queued" | "running" | "completed" | "failed" | string;
  commit_sha?: string | null;
  trivy_db_updated_at?: string | null;
  findings_count: number;
  new_findings_count: number;
  fixed_findings_count: number;
  counts: Record<string, number>;
  has_report: boolean;
  error_message?: string | null;
  created_at?: string | null;
  started_at?: string | null;
  finished_at?: string | null;
}

export interface ScanRunDetail extends ScanRunSummary {
  findings: SecurityFinding[];
  new_findings: SecurityFinding[];
  fixed_findings: SecurityFinding[];
  report_markdown?: string | null;
  solutions: SecuritySolution[];
}

export interface MonitoredRepo {
  id: string;
  user_id: string;
  repo_url: string;
  branch: string;
  installation_id?: number | null;
  enabled: boolean;
  scan_interval_minutes: number;
  scanners: TrivyScannerType[];
  last_commit_sha?: string | null;
  last_db_updated_at?: string | null;
  last_status: string;
  last_error?: string | null;
  last_scanned_at?: string | null;
  next_scan_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  latest_scan?: ScanRunSummary | null;
}

export interface MonitoredReposListResponse {
  enabled: boolean;
  repositories: MonitoredRepo[];
}

export interface CreateMonitoredRepoRequest {
  repo_url: string;
  branch?: string;
  enabled?: boolean;
  scan_interval_minutes?: number;
  scanners?: TrivyScannerType[];
  scan_immediately?: boolean;
}
