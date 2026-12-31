import { forwardToGateway } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = (searchParams.get("user_id") ?? "").trim();
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  return forwardToGateway(`/api/v1/projects${query}`, { method: "GET" }, 10_000, request);
}

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = (searchParams.get("user_id") ?? "").trim();
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const body = await request.text();
  return forwardToGateway(
    `/api/v1/projects${query}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    },
    10_000,
    request,
  );
}
