import { afterEach, describe, expect, it, vi } from "vitest";
import { forwardToGateway } from "./gateway";

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.ORCHESTRATOR_URL;
});

describe("forwardToGateway", () => {
  it("relays upstream status, body, and content-type", async () => {
    process.env.ORCHESTRATOR_URL = "http://orchestrator:8000/";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await forwardToGateway("/api/v1/agents", { method: "GET" });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://orchestrator:8000/api/v1/agents",
      expect.objectContaining({ method: "GET", cache: "no-store" }),
    );
    expect(res.status).toBe(201);
    await expect(res.json()).resolves.toEqual({ ok: true });
  });

  it("maps network errors to 502 and timeouts to 504", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    const unreachable = await forwardToGateway("/health");
    expect(unreachable.status).toBe(502);
    await expect(unreachable.json()).resolves.toMatchObject({
      detail: expect.stringContaining("unreachable"),
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("Aborted", "TimeoutError")),
    );
    const timedOut = await forwardToGateway("/health");
    expect(timedOut.status).toBe(504);
    await expect(timedOut.json()).resolves.toMatchObject({
      detail: expect.stringContaining("too long"),
    });
  });
});
