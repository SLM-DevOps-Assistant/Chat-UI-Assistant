import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  commitChanges,
  commitDocument,
  deleteRemoteThread,
  disconnectGitHub,
  disconnectGitLab,
  fetchAgents,
  fetchAuthSession,
  fetchGitHubAuthStatus,
  fetchGitLabAuthStatus,
  fetchThreads,
  logoutAllSessions,
  logoutSession,
  sendChat,
} from "./api";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("api client", () => {
  it("fetches agent catalog", async () => {
    const agents = [
      { name: "devops_agent", display_name: "DevOps Agent", description: "CI/CD specialist" },
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ agents }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(fetchAgents()).resolves.toEqual(agents);
  });

  it("sends chat request and parses response", async () => {
    const payload = {
      thread_id: "t1",
      selected_agent: "devops_agent",
      routing_reason: "matched",
      response: "ok",
      tool_calls_made: 0,
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendChat({ prompt: "hello", thread_id: "t1" });
    expect(result).toEqual(payload);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/chat",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("throws ApiError with FastAPI string detail or validation list", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Unauthorized" }), { status: 401 }),
      ),
    );
    await expect(fetchAgents()).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      message: "Unauthorized",
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: [{ msg: "field required" }] }), { status: 422 }),
      ),
    );
    await expect(fetchAgents()).rejects.toThrow("field required");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("bad gateway", { status: 502 })));
    await expect(fetchAgents()).rejects.toThrow(ApiError);
  });

  it("handles auth status, disconnect, and commit endpoints", async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(new Response(JSON.stringify({ connected: true, disconnected: true }), { status: 200 })),
    );
    vi.stubGlobal("fetch", fetchMock);

    await fetchGitHubAuthStatus("user 1");
    await disconnectGitHub("user 1");
    await fetchGitLabAuthStatus("user 1");
    await disconnectGitLab("user 1");
    await commitDocument({
      user_id: "u1",
      owner: "org",
      repo: "repo",
      path: "README.md",
      content: "# Hi",
      branch: "docs/update",
      base_branch: "main",
      create_new_branch: true,
      open_pr: true,
      commit_message: "docs: update",
    });
    await commitChanges({
      user_id: "u1",
      owner: "org",
      repo: "repo",
      files: [{ path: "Dockerfile", content: "FROM node:24-alpine" }],
      branch: "ci/harden",
      base_branch: "main",
      create_new_branch: true,
      open_pr: true,
      commit_message: "ci: harden",
    });

    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it("fetches auth session and calls logout endpoint", async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({ auth_mode: "github", authenticated: true, logged_out: true }),
          { status: 200 },
        ),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const session = await fetchAuthSession();
    expect(session.auth_mode).toBe("github");
    await logoutSession();
    await logoutAllSessions();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("lists and deletes remote threads via /api/threads", async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ enabled: true, threads: [], deleted: true }), { status: 200 }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const threadsRes = await fetchThreads();
    expect(threadsRes.enabled).toBe(true);
    await deleteRemoteThread("t-1");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
