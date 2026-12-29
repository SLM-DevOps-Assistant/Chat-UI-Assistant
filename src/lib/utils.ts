/** Join truthy class names. */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/** UUID v4 that also works outside secure contexts (e.g. plain-HTTP LAN access). */
export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const rand = (Math.random() * 16) | 0;
    return (char === "x" ? rand : (rand & 0x3) | 0x8).toString(16);
  });
}

const REPO_SLUG_PATTERN = /(?:github|gitlab)\.com\/([\w.-]+(?:\/[\w.-]+)+)/i;

/** Short sidebar title: `owner/repo` slug for GitHub or GitLab URLs, otherwise a trimmed prompt. */
export function deriveTitle(prompt: string): string {
  const match = REPO_SLUG_PATTERN.exec(prompt)?.[1];
  if (match) {
    const cleaned = match
      .replace(/\/-\/.*$/, "")
      .replace(/\/(?:pull|issues|tree|blob)\/.*$/, "")
      .replace(/\.git$/, "")
      .replace(/\/+$/, "");
    if (cleaned) return cleaned;
  }
  const clean = prompt.replace(/\s+/g, " ").trim();
  return clean.length > 48 ? `${clean.slice(0, 47)}…` : clean;
}

/** `code_analyst` -> `Code Analyst`; `code_analyst,devops_agent` -> `Code Analyst → DevOps Agent` */
export function humanizeAgent(name?: string): string {
  if (!name) return "Assistant";
  return name
    .split(",")
    .map((segment) => {
      const trimmed = segment.trim();
      if (!trimmed) return "";
      if (trimmed === "fallback") return "Gateway";
      if (trimmed === "test_debug_agent") return "Test & Debug Agent";
      if (trimmed === "devops_agent") return "DevOps Agent";
      return trimmed
        .split(/[_-]/)
        .filter(Boolean)
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join(" ");
    })
    .filter(Boolean)
    .join(" → ");
}

/** Compact relative timestamp for sidebar threads (`Now`, `4m`, `2h`, `Yesterday`, `Dec 29`). */
export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "Now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "1d";
  if (diffDays < 7) return `${diffDays}d`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Short 24h clock timestamp for message metadata (`14:32`). */
export function formatClockTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
