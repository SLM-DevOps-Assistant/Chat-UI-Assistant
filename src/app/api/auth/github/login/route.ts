export const dynamic = "force-dynamic";

function gatewayBaseUrl(): string {
  return (process.env.ORCHESTRATOR_URL ?? "http://localhost:8000").replace(/\/+$/, "");
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const userId = url.searchParams.get("user_id") ?? "";
  const origin = url.origin;

  if (!userId.trim()) {
    return Response.redirect(`${origin}/?github_auth=error&reason=missing_user_id`, 302);
  }

  const params = new URLSearchParams({
    user_id: userId,
    redirect_to: origin,
  });

  try {
    const upstream = await fetch(
      `${gatewayBaseUrl()}/api/v1/auth/github/login?${params.toString()}`,
      {
        method: "GET",
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );

    const location = upstream.headers.get("location");
    if (location && upstream.status >= 300 && upstream.status < 400) {
      return Response.redirect(location, 302);
    }

    const body = (await upstream.json().catch(() => null)) as { detail?: string } | null;
    const reason = body?.detail ?? "oauth_unavailable";
    return Response.redirect(
      `${origin}/?github_auth=error&reason=${encodeURIComponent(reason)}`,
      302,
    );
  } catch {
    return Response.redirect(
      `${origin}/?github_auth=error&reason=${encodeURIComponent("Agent gateway unreachable")}`,
      302,
    );
  }
}
