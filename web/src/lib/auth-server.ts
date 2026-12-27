import "server-only";
import { cookies } from "next/headers";
import { decode, type JWT } from "next-auth/jwt";

const COOKIE_NAMES = ["__Secure-next-auth.session-token", "next-auth.session-token"];

/** Reads and decrypts the NextAuth JWT cookie on the server (Server Components, Route Handlers, Server Actions). */
export async function getServerToken(): Promise<JWT | null> {
  const jar = await cookies();
  const raw = COOKIE_NAMES.map((n) => jar.get(n)?.value).find(Boolean);
  if (!raw) return null;
  try {
    return await decode({ token: raw, secret: process.env.NEXTAUTH_SECRET! });
  } catch {
    return null;
  }
}
