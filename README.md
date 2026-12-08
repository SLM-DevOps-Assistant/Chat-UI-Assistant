# DevOps Studio (`chat_ui`)

A clean Next.js chat interface for the **Agent Orchestrator** LangGraph gateway.

## Highlights
- **Authentic Editorial Palette**: Warm paper neutrals (`#f6f4ef` / `#eeebe3`) paired with deep pine (`#1f5c4a`) in light mode, and slate charcoal (`#151716`) with sage (`#5aa78b`) in dark mode.
- **Server-Side Gateway Proxy**: Next.js App Router route handlers (`/api/chat` and `/api/agents`) forward requests server-side to `ORCHESTRATOR_URL`, avoiding browser CORS exposure and keeping gateway URLs internal to Docker networks.
- **Full GFM & Syntax-Highlighted Reviews**: Renders structured agent Markdown (headings, tables, blockquotes, and fenced code blocks with one-click copy).
- **Thread Persistence & Routing Control**: Conversation threads persist locally and map 1:1 to LangGraph `thread_id` checkpoints in Redis, with optional explicit agent routing or automatic Supervisor routing.

## Local Development

```bash
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000` while `agent_orchestrator` is running on `http://localhost:8000`.

## Production Build / Docker

Built with Next.js `output: "standalone"` for minimal production container footprint. Managed from the workspace root `docker-compose.yml`.
