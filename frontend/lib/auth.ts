import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { SignJWT } from "jose";

function resolveAuthSecret(): string {
  const configured = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXTAUTH_SECRET (or AUTH_SECRET) must be set in production.");
  }
  return "fallback-secret-for-dev-only-32-chars-long";
}

const isDemoLoginEnabled =
  process.env.ENABLE_DEMO_LOGIN === "true" || process.env.NODE_ENV !== "production";

const providers = [
  GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID || "missing-google-client-id",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "missing-google-client-secret",
  }),
  ...(isDemoLoginEnabled
    ? [
        CredentialsProvider({
          id: "credentials",
          name: "Demo Dev Account",
          credentials: {
            email: {
              label: "Email",
              type: "email",
              placeholder: "developer@venture-engine.com",
            },
            password: { label: "Password", type: "password" },
          },
          async authorize(credentials) {
            const email =
              (credentials?.email as string) || "developer@venture-engine.com";
            return {
              id: "dev-user-001",
              name: "LR Engine Developer",
              email,
              image: "https://api.dicebear.com/7.x/avataaars/svg?seed=LREngine",
            };
          },
        }),
      ]
    : []),
];

const authSecret = resolveAuthSecret();

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  trustHost: true,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
      }
      if (account?.provider) {
        token.provider = account.provider;
      }
      token.accessToken = await new SignJWT({
        sub: (token.email as string) || (token.sub as string),
        email: token.email as string,
        name: token.name as string,
        provider: (token.provider as string) || "google",
      })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("24h")
        .sign(new TextEncoder().encode(authSecret));
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
      }
      session.accessToken = token.accessToken as string;
      return session;
    },
  },
  secret: authSecret,
});
