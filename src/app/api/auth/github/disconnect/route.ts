import { forwardToGateway } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = (searchParams.get("user_id") ?? "").trim();
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  return forwardToGateway(
    `/api/v1/auth/github/disconnect${query}`,
    { method: "POST" },
    10_000,
    request,
  );
}
