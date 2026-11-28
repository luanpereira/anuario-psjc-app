import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import {
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_NAME,
  googleAuthConfigured,
  isAllowedAdminEmail,
} from "@/lib/auth-config";
import { sql } from "@/lib/db";

const googleId =
  process.env.AUTH_GOOGLE_ID?.trim() ||
  process.env.GOOGLE_CLIENT_ID?.trim() ||
  "";
const googleSecret =
  process.env.AUTH_GOOGLE_SECRET?.trim() ||
  process.env.GOOGLE_CLIENT_SECRET?.trim() ||
  "";

/** Auth.js exige AUTH_SECRET; em preview local usamos um valor de desenvolvimento. */
if (!process.env.AUTH_SECRET?.trim()) {
  process.env.AUTH_SECRET =
    "dev-only-anuario-psjc-auth-secret-change-me-in-production";
}

async function upsertAdminUser(params: {
  email: string;
  nome: string | null;
  googleSubject: string | null;
}) {
  const existing = await sql<{ id: string }>(
    `select id from usuario where email = $1 limit 1`,
    [params.email.toLowerCase()],
  );
  if (existing[0]) {
    await sql(
      `update usuario set nome = coalesce($2, nome), google_subject = coalesce($3, google_subject), ativo = true where id = $1`,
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

providers.push(
  Credentials({
    id: "demo",
    name: "Modo demonstração",
    credentials: {},
    async authorize() {
      const id = await upsertAdminUser({
        email: DEMO_ADMIN_EMAIL,
        nome: DEMO_ADMIN_NAME,
        googleSubject: null,
      });
      return {
        id: id ?? "demo",
        email: DEMO_ADMIN_EMAIL,
        name: DEMO_ADMIN_NAME,
      };
    },
  }),
);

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
        await upsertAdminUser({
          email,
          nome: user.name ?? null,
          googleSubject: account.providerAccountId ?? null,
        });
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.email) {
        token.email = user.email;
        token.name = user.name;
        token.isDemo = user.email.toLowerCase() === DEMO_ADMIN_EMAIL;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.email = (token.email as string) ?? session.user.email;
        session.user.name = (token.name as string) ?? session.user.name;
        (session as { isDemo?: boolean }).isDemo = Boolean(token.isDemo);
      }
      return session;
    },
  },
  trustHost: true,
});
