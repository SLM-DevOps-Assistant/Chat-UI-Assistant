import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AgentInfo } from "@/lib/types";
import { Composer } from "./Composer";
import { EmptyState } from "./EmptyState";
import { LoginView } from "./LoginView";

const MOCK_AGENTS: AgentInfo[] = [
  {
    name: "devops_agent",
    display_name: "DevOps Agent",
    description: "Docker & CI",
    version: "1.0.0",
    capabilities: ["docker", "ci"],
    allowed_tools: ["validate_devops"],
  },
  {
    name: "code_analyst",
    display_name: "Code Analyst",
    description: "SAST & bugs",
    version: "1.0.0",
    capabilities: ["sast"],
    allowed_tools: ["analyze_repo"],
  },
];

describe("Composer", () => {
  it("disables send when empty and submits on Enter when non-empty", () => {
    const onSubmit = vi.fn();
    const onStop = vi.fn();

    const { rerender } = render(
      <Composer
        value="   "
        agents={MOCK_AGENTS}
        targetAgent=""
        busy={false}
        onChange={vi.fn()}
        onTargetAgentChange={vi.fn()}
        onSubmit={onSubmit}
        onStop={onStop}
      />,
    );

    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();

    rerender(
      <Composer
        value="Check Dockerfile"
        agents={MOCK_AGENTS}
        targetAgent=""
        busy={false}
        onChange={vi.fn()}
        onTargetAgentChange={vi.fn()}
        onSubmit={onSubmit}
        onStop={onStop}
      />,
    );

    const textarea = screen.getByLabelText("Message prompt");
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });
    expect(onSubmit).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("shows Stop button while busy and switches target agent", () => {
    const onStop = vi.fn();
    const onTargetAgentChange = vi.fn();

    render(
      <Composer
        value="Working"
        agents={MOCK_AGENTS}
        targetAgent=""
        busy={true}
        onChange={vi.fn()}
        onTargetAgentChange={onTargetAgentChange}
        onSubmit={vi.fn()}
        onStop={onStop}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel request" }));
    expect(onStop).toHaveBeenCalledTimes(1);

    const trigger = screen.getByRole("button", { name: "Select specialist agent" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(screen.getByRole("option", { name: /DevOps Agent/i }));
    expect(onTargetAgentChange).toHaveBeenCalledWith("devops_agent");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});

describe("EmptyState", () => {
  it("renders the headline quote and sliding colorful tool logos", () => {
    render(<EmptyState />);

    expect(screen.getByText("Code, debug, test, and ship.")).toBeInTheDocument();
    expect(screen.getAllByText("GitHub").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("GitHub Actions").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("GitLab").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("GitLab CI/CD").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Semgrep").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Docker Hub").length).toBeGreaterThanOrEqual(1);
  });
});

describe("LoginView", () => {
  it("renders GitHub sign-in, disabled GitLab sign-in, and tool marquee", () => {
    const onConnectGitHub = vi.fn();
    render(<LoginView oauthConfigured={true} onConnectGitHub={onConnectGitHub} />);

    expect(screen.getByText("Bimo Code")).toBeInTheDocument();
    const ghBtn = screen.getByRole("button", { name: /Continue with GitHub/i });
    expect(ghBtn).toBeEnabled();
    fireEvent.click(ghBtn);
    expect(onConnectGitHub).toHaveBeenCalledTimes(1);

    const glBtn = screen.getByRole("button", { name: /Continue with GitLab/i });
    expect(glBtn).toBeDisabled();
    expect(screen.getAllByText("Semgrep").length).toBeGreaterThanOrEqual(1);
  });
});
