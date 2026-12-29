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

const GITHUB_REPO_PATTERN = /github\.com\/([\w.-]+\/[\w.-]+)/i;

/** Short sidebar title: the `owner/repo` slug when present, otherwise a trimmed prompt. */
export function deriveTitle(prompt: string): string {
  const repo = GITHUB_REPO_PATTERN.exec(prompt)?.[1]?.replace(/\.git$/, "");
  if (repo) return repo;
  const clean = prompt.replace(/\s+/g, " ").trim();
  return clean.length > 48 ? `${clean.slice(0, 47)}…` : clean;
}

/** `code_analyst` -> `Code Analyst`; `code_analyst,documentation_agent` -> `Code Analyst → Documentation Agent` */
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
