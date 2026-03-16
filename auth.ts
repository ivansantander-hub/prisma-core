/**
 * NextAuth v5 (Auth.js) con Auth0.
 * Sincroniza el usuario con la tabla User de Prisma; la sesión expone session.user.id (id de nuestra BD).
 * Prisma se importa solo dentro del callback para que el middleware (edge) no cargue el cliente.
 */
import NextAuth from "next-auth";
import Auth0 from "next-auth/providers/auth0";

const AUTH0_ISSUER = process.env.AUTH0_ISSUER ?? "https://prisma-core.us.auth0.com";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Auth0({
      clientId: process.env.AUTH0_CLIENT_ID!,
      clientSecret: process.env.AUTH0_CLIENT_SECRET!,
      issuer: AUTH0_ISSUER,
    }),
  ],
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account?.provider === "auth0" && profile && "sub" in profile) {
        const auth0Id = profile.sub as string;
        const email = (profile.email ?? (profile as { email?: string }).email) as string | undefined;
        const name = (profile.name ?? (profile as { name?: string }).name) as string | undefined;
        if (email) {
          try {
            const { prisma } = await import("@/lib/db");
            let user = await prisma.user.findFirst({
              where: { OR: [{ auth0Id }, { email: email.toLowerCase().trim() }], deleted: false },
            });
            if (user) {
              if (!user.auth0Id) {
                user = await prisma.user.update({
                  where: { id: user.id },
                  data: { auth0Id, name: name ?? user.name },
                });
              }
            } else {
              user = await prisma.user.create({
                data: {
                  email: email.toLowerCase().trim(),
                  name: name ?? null,
                  auth0Id,
                  role: "Viewer",
                },
              });
            }
            token.userId = user.id;
          } catch (e) {
            console.error("Auth sync User:", e);
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.userId as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/auth/signin",
  },
  trustHost: true,
});

declare module "next-auth" {
  interface Session {
    user: { id?: string; name?: string | null; email?: string | null; image?: string | null };
  }
}
