import { forwardToGateway } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return forwardToGateway("/api/v1/auth/session", { method: "GET" }, 10_000, request);
}

