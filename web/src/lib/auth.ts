import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { logger } from "./logger";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Campus account",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      // Calls the booking API's login endpoint; NextAuth never sees the database.
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null;
        const res = await fetch(`${process.env.API_BASE_URL}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: credentials.username, password: credentials.password }),
          cache: "no-store",
        });
        if (!res.ok) {
          logger.warn({ username: credentials.username, status: res.status }, "login rejected by API");
          return null;
        }
        const { accessToken, user } = await res.json();
        return {
          id: String(user.id),
          name: user.name,
          email: user.email,
          username: user.username,
          regNo: user.regNo,
          role: user.role,
          accessToken,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.username = user.username;
        token.accessToken = user.accessToken;
      }
      return token;
    },
    // The session (visible to the browser) carries the role, but NOT the API access token.
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.username = token.username;
      return session;
    },
  },
};

export const isStaffRole = (role?: string) => role === "staff" || role === "admin";
