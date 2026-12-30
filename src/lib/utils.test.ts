import { describe, expect, it, vi } from "vitest";
import {
  createId,
  cx,
  deriveTitle,
  formatClockTime,
  formatRelativeTime,
  humanizeAgent,
} from "./utils";

describe("cx", () => {
  it("joins truthy class names and ignores falsy values", () => {
    expect(cx("btn", false, null, undefined, "active")).toBe("btn active");
    expect(cx(false, null, undefined)).toBe("");
  });
});

describe("createId", () => {
  it("generates unique UUID-like strings", () => {
    const a = createId();
    const b = createId();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[0-9a-f-]{36}$/i);
  });
});

describe("deriveTitle", () => {
  it("extracts owner/repo slug from GitHub and GitLab URLs", () => {
    expect(deriveTitle("Review https://github.com/octocat/hello-world.git")).toBe(
      "octocat/hello-world",
    );
    expect(deriveTitle("Inspect https://github.com/org/repo/pull/42")).toBe("org/repo");
    expect(deriveTitle("Audit https://gitlab.com/team/sub/service/-/merge_requests/3")).toBe(
      "team/sub/service",
    );
  });

  it("trims and truncates plain prompts over 48 chars", () => {
    expect(deriveTitle("   short   prompt  ")).toBe("short prompt");
    const longPrompt = "a".repeat(60);
    const derived = deriveTitle(longPrompt);
    expect(derived.length).toBe(48);
    expect(derived.endsWith("…")).toBe(true);
  });
});

describe("humanizeAgent", () => {
  it("formats known agents, unknown slugs, and multi-agent chains", () => {
    expect(humanizeAgent(undefined)).toBe("Assistant");
    expect(humanizeAgent("fallback")).toBe("Gateway");
    expect(humanizeAgent("test_debug_agent")).toBe("Test & Debug Agent");
    expect(humanizeAgent("devops_agent")).toBe("DevOps Agent");
    expect(humanizeAgent("code_analyst,devops_agent")).toBe("Code Analyst → DevOps Agent");
  });
});

describe("time formatters", () => {
  it("formats relative timestamps across ranges", () => {
    const now = 1_700_000_000_000;
    vi.spyOn(Date, "now").mockReturnValue(now);

    expect(formatRelativeTime(now - 10_000)).toBe("Now");
    expect(formatRelativeTime(now - 5 * 60_000)).toBe("5m");
    expect(formatRelativeTime(now - 3 * 3_600_000)).toBe("3h");
    expect(formatRelativeTime(now - 24 * 3_600_000)).toBe("1d");
    expect(formatRelativeTime(now - 4 * 24 * 3_600_000)).toBe("4d");
    expect(formatRelativeTime(now - 14 * 24 * 3_600_000).length).toBeGreaterThan(0);

    vi.restoreAllMocks();
  });

  it("formats 24h clock time", () => {
    const formatted = formatClockTime(Date.UTC(2026, 0, 1, 14, 30));
    expect(formatted).toMatch(/\d{2}:\d{2}/);
  });
});
