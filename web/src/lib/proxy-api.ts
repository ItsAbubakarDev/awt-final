import "server-only";
import { NextResponse } from "next/server";
import { getServerToken } from "./auth-server";
import { requestLogger } from "./logger";

/**
 * Backend-for-frontend: the browser calls our Route Handlers, which attach the user's API token
 * (read from the encrypted session cookie) and forward to the booking API. The token and the API
 * base URL never reach the browser.
 */
export async function forwardToApi(req: Request, path: string, init: RequestInit = {}) {
  const log = requestLogger(req.headers);
  const token = await getServerToken();
  if (!token) {
    log.warn({ path }, "no session, 401");
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Please log in first" } }, { status: 401 });
  }
  const res = await fetch(`${process.env.API_BASE_URL}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token.accessToken}`,
      "x-correlation-id": req.headers.get("x-correlation-id") ?? "",
    },
  });
  const body = await res.json().catch(() => ({}));
  log.info({ path, method: init.method ?? "GET", apiStatus: res.status }, "forwarded to booking API");
  return NextResponse.json(body, { status: res.status });
}
