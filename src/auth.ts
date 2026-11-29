import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import {
  googleAuthConfigured,
  isAllowedAdminEmail,
} from "@/lib/auth-config";
import { sql } from "@/lib/db";

/**
 * Cursor Apps serve a public host (*.apps.grok.bot) while Vercel sets
 * VERCEL_URL to the internal deployment host. Auth.js prefers that internal
 * host unless AUTH_URL points at the public origin — wrong callback breaks Google.
 */
const PUBLIC_APP_ORIGIN = "https://anuario-psjc.apps.grok.bot";
if (!process.env.AUTH_URL?.trim() && process.env.VERCEL) {
  process.env.AUTH_URL = PUBLIC_APP_ORIGIN;
}

const googleId =
  process.env.AUTH_GOOGLE_ID?.trim() ||
  process.env.GOOGLE_CLIENT_ID?.trim() ||
  "";
const googleSecret =
  process.env.AUTH_GOOGLE_SECRET?.trim() ||
  process.env.GOOGLE_CLIENT_SECRET?.trim() ||
  "";

/**
 * Creates a new admin or refreshes profile fields on an existing one.
 * Never flips ativo back to true — deactivated admins stay blocked.
 */
async function upsertAdminUser(params: {
  email: string;
  nome: string | null;
  googleSubject: string | null;
}): Promise<string | null> {
  const existing = await sql<{ id: string; ativo: boolean }>(
    `select id, ativo from usuario where email = $1 limit 1`,
    [params.email.toLowerCase()],
  );
  if (existing[0]) {
    if (!existing[0].ativo) {
      return null;
    }
    await sql(
      `update usuario set nome = coalesce($2, nome), google_subject = coalesce($3, google_subject) where id = $1`,
      [existing[0].id, params.nome, params.googleSubject],
    );
    return existing[0].id;
  }
  const inserted = await sql<{ id: string }>(
    `insert into usuario (email, nome, google_subject, papel, ativo)
     values ($1, $2, $3, 'admin', true)
     returning id`,
    [params.email.toLowerCase(), params.nome, params.googleSubject],
  );
  return inserted[0]?.id ?? null;
}

const providers = [];

if (googleAuthConfigured()) {
  providers.push(
    Google({
      clientId: googleId,
      clientSecret: googleSecret,
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  pages: {
    signIn: "/admin/login",
    error: "/admin/login",
  },
  session: { strategy: "jwt" },
  callbacks: {
    async signIn({ user, account }) {
      const email = user.email?.toLowerCase();
      if (!email || !isAllowedAdminEmail(email)) {
        return false;
      }
      if (account?.provider === "google") {
        try {
          const id = await upsertAdminUser({
            email,
            nome: user.name ?? null,
            googleSubject: account.providerAccountId ?? null,
          });
          if (!id) {
            return false;
          }
        } catch (error) {
          console.error("upsertAdminUser failed", error);
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.email) {
        token.email = user.email;
        token.name = user.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.email = (token.email as string) ?? session.user.email;
        session.user.name = (token.name as string) ?? session.user.name;
      }
      return session;
    },
  },
  trustHost: true,
});
