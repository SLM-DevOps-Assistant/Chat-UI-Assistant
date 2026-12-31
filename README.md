<div align="center">
  <img src="public/bimo-logo.png" alt="Bimo Code" width="64" />
  <h1>Bimo Code</h1>
  <p>
    <strong>Software engineering and DevOps assistant</strong> · Next.js web client
  </p>
  <p>
    <img src="https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16.5" />
    <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vitest-Tested-6E9F18?logo=vitest&logoColor=white" alt="Vitest" />
    <img src="https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white" alt="Docker" />
  </p>
</div>

## Introduction

**Bimo Code is a software engineering and DevOps assistant** that helps you write, debug, test, document, and review application code, configuration files, and infrastructure as code. You can trace a failing test to its cause, review a Terraform change, or turn a deployment procedure into a runbook.

Connect **GitHub or GitLab through OAuth** to work with private repositories. Bimo Code can inspect diffs and comments, draft review feedback, and use tools such as **Semgrep** for static analysis and **Trivy** for security scans. With [human-in-the-loop approval](#human-in-the-loop-approval), you choose which generated file to commit and whether to open a GitHub pull request or GitLab merge request.

| Light mode | Dark mode |
| :---: | :---: |
| ![Bimo Code home in light mode](docs/screenshots/home-light.png) | ![Bimo Code home in dark mode](docs/screenshots/home-dark.png) |

[Features](#features) · [Getting started](#getting-started) · [Architecture](#architecture--data-flow) · [API routes](#bff-api-proxy-routes) · [Troubleshooting](#troubleshooting)

## Features

### Engineering agents

Choose **Auto (Supervisor)** to route a request to a specialist, or select an agent in the message composer.

| Agent | What it does | Example prompt |
| :--- | :--- | :--- |
| **Code Analyst** | Reviews diffs, diagnoses CI failures, and checks code with Semgrep, Ruff, and Lizard. | “Review this pull request and flag any change that could break existing clients.” |
| **Test & Debug** | Runs Python and Java tests in a sandbox with pytest, Maven, or Gradle. Investigates failures and suggests fixes and regression tests. | “Reproduce the failing checkout test and explain which assertion fails.” |
| **Documentation** | Writes READMEs, API references, and setup guides. Checks whether documentation still matches a proposed change. | “Compare the new environment variables with the setup guide and update it.” |
| **DevOps** | Generates Dockerfiles, Kubernetes manifests, and CI/CD workflows. Looks up Docker Hub tags and checks configurations with Hadolint and actionlint. | “Build a multi-stage Dockerfile and a GitHub Actions workflow that tests it.” |

Responses stream as the agent works. Follow progress from repository inspection through test execution, stop a response, or regenerate it. Chat supports Markdown tables, task lists, and syntax-highlighted code with a copy button.

### GitHub and GitLab OAuth

Select **Connect GitHub** or **Connect GitLab** in the sidebar, authorize Bimo Code with the provider, then paste a repository URL into chat. You can connect both accounts and see the active usernames under **Connected providers**.

| GitHub OAuth | GitLab OAuth |
| :---: | :---: |
| ![GitHub sign-in during OAuth authorization](docs/screenshots/github-oauth.png) | ![GitLab sign-in during OAuth authorization](docs/screenshots/gitlab-oauth.png) |

Use your account permissions to inspect private code, follow issue discussions, and investigate failed GitHub Actions or GitLab CI/CD jobs. To turn a review into a change, ask the agent to prepare a patch and [review it before committing](#human-in-the-loop-approval).

### Project workspaces

Create a project from the sidebar to keep related conversations together. Set a default repository and branch once, then start separate threads for debugging, deployment, and documentation.

| Create a project | Work across project threads |
| :---: | :---: |
| ![New project dialog with repository and branch fields](docs/screenshots/project-modal.png) | ![Project workspace with three threads, shared instructions, and knowledge files](docs/screenshots/project-workspace.png) |

- **Custom instructions** tell every agent which conventions, deployment targets, and constraints to follow.
- **Project knowledge** lets you share architecture notes, runbooks, and configuration examples across threads by uploading files or pasting snippets.

### Trivy security scanner

Open **Tools → Security scanner** and attach a GitHub repository. Trivy checks dependencies for known vulnerabilities, scans Dockerfiles and infrastructure configuration for misconfigurations, and detects exposed secrets.

![Trivy dashboard showing two linked repositories and 15 alerts, including critical EKS findings in Terraform](docs/screenshots/security-scanner.png)

1. Choose **Scan now** or let scans run automatically every six hours by default. You can pause automatic scans per repository.
2. Filter **Alerts** by severity to find the affected file and rule. In the example above, Trivy flags public access to an EKS cluster in `modules/eks/main.tf`.
3. Open **Full report & fixes** for remediation guidance, or select **Ask agent to fix** to start a chat with the finding already included.

### Human-in-the-loop approval

**You approve each file individually.** If an agent proposes both a code fix and a test suite, you can commit just the tests and leave the implementation in chat for further review.

1. Review the generated file in chat and click **Commit File** on the file you want to publish.
2. Enter a new branch name and a commit message. Keep **Open a Pull Request** checked to propose the change against `main`.
3. Click **Confirm & Commit**. Bimo Code commits the selected file to your repository and opens a **GitHub pull request** or **GitLab merge request** for review. Merging remains a separate step.

![Commit form for CalculatorTest.java with the target branch, commit message, pull request option, and Confirm & Commit button](docs/screenshots/commit-file.png)

You can also download the file for local review. For Markdown documents, switch between **Preview** and **Code** to check the rendered output and source.

### Workspace access and history

The orchestrator’s `AUTH_MODE` setting controls who can enter the workspace. GitLab OAuth is available for repository access after you enter the workspace.

| Mode | How it works |
| :--- | :--- |
| Local (`AUTH_MODE=none`) | Open the workspace directly and connect providers from the sidebar as needed. |
| Cloud (`AUTH_MODE=github`) | Sign in with GitHub. Each user has separate threads, projects, and provider connections. Sign out on one device or all devices. |

| Cloud sign-in · Light mode | Cloud sign-in · Dark mode |
| :---: | :---: |
| ![Bimo Code sign-in page in light mode with Continue with GitHub](docs/screenshots/login-light.png) | ![Bimo Code sign-in page in dark mode with Continue with GitHub](docs/screenshots/login-page.png) |

Search chat history from the sidebar, resume saved threads, and switch between light and dark themes. The workspace remembers your theme and collapses the sidebar into a drawer on smaller screens.

---

## Getting Started

### Prerequisites
- **Node.js 22+** (or Docker Compose from the repository root)
- A running instance of `agent_orchestrator` (default `http://localhost:8000`)

### Environment Variables

The Next.js server reads the gateway address from `.env`.

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `ORCHESTRATOR_URL` | No | `http://localhost:8000` | Server-side base URL of `agent_orchestrator`. Never exposed to the browser. |

### Run Locally

From the frontend repository root (`chat_ui/` in the full workspace), run the following commands.

```bash
cp .env.example .env
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser (or [http://localhost:3000/login](http://localhost:3000/login) to preview the Cloud login screen).

### Run with Docker Compose (Full Stack)

From the parent workspace containing `docker-compose.yml`, start the UI and its dependencies.

```bash
docker compose up -d --build chat-ui
```

---

## Architecture & Data Flow

The browser never communicates with the Python gateway directly. All requests pass through Next.js App Router **Backend-for-Frontend (BFF)** route handlers under `src/app/api/`, which forward `HttpOnly` session cookies and stream SSE chunks back to the client.

```mermaid
flowchart LR
    Browser["Browser (React 19 UI)"] -->|"HTTP / SSE + Cookies"| BFF["Next.js BFF Route Handlers (/api/*)"]
    BFF -->|"Internal Network (ORCHESTRATOR_URL)"| Gateway["agent_orchestrator (FastAPI + LangGraph)"]
    Gateway -->|"SSE Tokens & Status"| BFF
    Gateway --> GitHubMCP["GitHub MCP"]
    Gateway --> SandboxMCP["Sandbox MCP (Semgrep, Ruff, Pytest, Maven, Trivy)"]
    Gateway --> IntegrationsMCP["Integrations MCP (GitLab, Docker Hub)"]
```

### Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js `16.5` (App Router, Turbopack, standalone Docker output) |
| UI Runtime | React `19`, TypeScript (strict mode) |
| Styling | CSS Modules + CSS Custom Properties (`globals.css`) |
| Markdown & Code | `react-markdown`, `remark-gfm`, `rehype-highlight`, `highlight.js` |
| Testing | Vitest `5`, React Testing Library, `jsdom`, `@vitest/coverage-v8` |
| Containerization | Multi-stage `node:24-alpine` Dockerfile |

---

## Project Structure

```text
chat_ui/
├── docs/
│   └── screenshots/              # UI preview screenshots embedded in this README
├── public/
│   ├── bimo-logo.png             # Sidebar & header brand mark
│   └── login-hero.jpg            # Split-screen Cloud login photograph
├── src/
│   ├── app/
│   │   ├── api/                  # BFF proxy routes (chat/stream, auth, projects, repos, scans, threads, commits)
│   │   ├── login/page.tsx        # Standalone Cloud login view (/login)
│   │   ├── globals.css           # Theme tokens (light/dark), typography, markdown & selection styles
│   │   ├── icon.png              # Browser tab favicon
│   │   ├── layout.tsx            # Root layout, Google Fonts (Inter, Newsreader, JetBrains Mono), metadata
│   │   └── page.tsx              # Main entry point mounting <ChatShell />
│   ├── components/
│   │   ├── chat/
│   │   │   ├── ChatShell.tsx     # Top-level workspace state, streaming lifecycle, auth gate & view routing
│   │   │   ├── Sidebar.tsx       # Branding, Tools (Security Scanner), Projects, Chat History, OAuth providers
│   │   │   ├── EmptyState.tsx    # Minimal hero canvas + sliding colorful tool marquee
│   │   │   ├── LoginView.tsx     # Split-screen editorial Cloud authentication page
│   │   │   ├── Composer.tsx      # Auto-growing prompt input + custom upward-opening Agent Selector menu
│   │   │   ├── MessageItem.tsx   # Live streaming markdown renderer, tool status shimmer, actions
│   │   │   ├── DocumentPreview.tsx # Rendered/Raw file previewer & one-click PR/MR commit flow
│   │   │   ├── ProjectModal.tsx  # Create-project dialog
│   │   │   ├── ProjectView.tsx   # Project details, repo binding, custom instructions, knowledge files
│   │   │   └── SecurityScannerView.tsx # Trivy repository scanner dashboard, alerts & AI reports
│   │   ├── markdown/             # Markdown & syntax-highlighted CodeBlock components
│   │   ├── BrandLogos.tsx        # Official colorful SVG logos for the 13 integrated tools
│   │   ├── ToolMarquee.tsx       # Infinite horizontal logo marquee with edge fades & reduced-motion support
│   │   ├── CopyButton.tsx        # Clipboard copy button with visual confirmation
│   │   └── icons.tsx             # Minimal monochrome UI icons
│   ├── hooks/                    # useAgents, useConversations, useGitHubAuth, useProjects, useSecurityScanner, useTheme
│   └── lib/
│       ├── api.ts                # Typed frontend API & SSE stream client
│       ├── server/gateway.ts     # Server-side proxy helper forwarding cookies to ORCHESTRATOR_URL
│       ├── types.ts              # Shared TypeScript interfaces
│       └── utils.ts              # ID generation, thread title derivation, relative time formatting
├── Dockerfile
├── next.config.ts
├── package.json
└── vitest.config.ts
```

---

## BFF API Proxy Routes

Next.js forwards API requests and session cookies to the orchestrator.

| Domain | Endpoints | Purpose |
| :--- | :--- | :--- |
| **Chat & Agents** | `POST /api/chat/stream`, `POST /api/chat`, `GET /api/agents` | Live SSE streaming chat, non-streaming fallback, and agent catalog. |
| **Authentication** | `GET /api/auth/session`, `GET /api/auth/sessions`, `POST /api/auth/logout`, `POST /api/auth/logout-all` | Cloud session inspection and single/multi-device sign-out. |
| **GitHub & GitLab OAuth** | `/api/auth/github/{login,status,disconnect}`, `/api/auth/gitlab/{login,status,disconnect}` | Provider OAuth initiation, connection status, and disconnection. |
| **Threads** | `GET /api/threads`, `GET/DELETE /api/threads/[id]` | Per-user persisted chat thread history. |
| **Projects** | `GET/POST /api/projects`, `PATCH/DELETE /api/projects/[id]`, `POST/DELETE /api/projects/[id]/files` | Project CRUD, repo bindings, custom instructions, and knowledge files. |
| **Security Scanner** | `GET/POST /api/repos`, `PATCH/DELETE /api/repos/[id]`, `POST /api/repos/[id]/scan`, `GET /api/repos/[id]/scans`, `GET /api/scans/[id]` | Monitored Trivy repositories, manual scans, scan history, and findings. |
| **Commits** | `POST /api/changes/commit`, `POST /api/docs/commit` | Human-approved branch creation, file commits, and PR/MR opening. |

---

## Testing & Quality Checks

```bash
# Run unit & component tests with coverage (Vitest + React Testing Library)
npm test

# Strict TypeScript type checking
npm run typecheck

# Production Next.js build verification
npm run build
```

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Enter` | Send prompt |
| `Shift + Enter` | Insert new line in prompt |
| `Alt + N` | Start a new chat thread |
| `Esc` | Close open Agent Selector popover or modal |

---

## Troubleshooting

- **Gateway unreachable / empty agent list**: Confirm `agent_orchestrator` is running and `ORCHESTRATOR_URL` in `.env` (or `docker-compose.yml`) points to the right host and port.
- **GitHub or GitLab OAuth button disabled**: Configure the corresponding OAuth client ID/secret and callback URL in `agent_orchestrator/.env`, then restart `agent-orchestrator`.
- **Cloud login loop (`AUTH_MODE=github`)**: Verify `FRONTEND_URL`, `CORS_ORIGINS`, and `SESSION_SECRET` are set consistently on `agent_orchestrator`.
