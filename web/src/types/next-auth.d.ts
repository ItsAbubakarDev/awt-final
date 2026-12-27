import type { DefaultSession } from "next-auth";

export type Role = "student" | "staff" | "admin";

declare module "next-auth" {
  interface User {
    id: string;
    role: Role;
    username?: string | null;
    regNo?: string | null;
    accessToken: string;
  }
  interface Session {
    user: { id: string; role: Role; username?: string | null } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    username?: string | null;
    /** API access token: kept inside the encrypted JWT cookie, never exposed to the browser session. */
    accessToken: string;
  }
}
