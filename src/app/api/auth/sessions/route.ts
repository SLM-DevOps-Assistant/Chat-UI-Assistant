import { forwardToGateway } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return forwardToGateway("/api/v1/auth/sessions", { method: "GET" }, 10_000, request);
}

