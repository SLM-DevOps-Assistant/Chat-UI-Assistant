import { proxyOAuthLogin } from "@/lib/server/gateway";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return proxyOAuthLogin(request, "github");
}
