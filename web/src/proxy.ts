import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { logger, CORRELATION_HEADER } from "@/lib/logger";

/**
 * Next.js 16 renamed `middleware.ts` to `proxy.ts` (same feature, always runs on the Node.js runtime,
 * which lets pino run here). It does two jobs:
 *  1. Correlation ID: read x-correlation-id (or create one), pass it on to the route, echo it in the response.
 *  2. Optimistic auth checks: /dashboard needs a login, /staff needs the staff role.
 *     Pages and Route Handlers check the role AGAIN on the server: this is not the only gate.
 */
export async function proxy(req: NextRequest) {
  const correlationId = req.headers.get(CORRELATION_HEADER) || crypto.randomUUID();
  const log = logger.child({ correlationId });
  const { pathname } = req.nextUrl;
  log.info({ method: req.method, path: pathname }, "request received");

  const headers = new Headers(req.headers);
  headers.set(CORRELATION_HEADER, correlationId);

  const isDashboard = pathname.startsWith("/dashboard");
  const isStaff = pathname.startsWith("/staff");
  let res: NextResponse;

  if (isDashboard || isStaff) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      const login = new URL("/login", req.url);
      login.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
      log.info({ path: pathname }, "not logged in, redirecting to /login");
      res = NextResponse.redirect(login);
    } else if (isStaff && token.role !== "staff" && token.role !== "admin") {
      log.warn({ path: pathname, role: token.role }, "role not allowed on /staff");
      res = NextResponse.redirect(new URL("/forbidden", req.url));
    } else {
      res = NextResponse.next({ request: { headers } });
    }
  } else {
    res = NextResponse.next({ request: { headers } });
  }

  res.headers.set(CORRELATION_HEADER, correlationId);
  return res;
}

export const config = {
  // Everything except static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico)$).*)"],
};
