import "server-only";

import NextAuth, { type DefaultSession } from "next-auth";
import GitHub from "next-auth/providers/github";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & { githubId?: string };
  }
}

export function feedbackAuthIsConfigured() {
  return Boolean(
    process.env.AUTH_GITHUB_ID &&
    process.env.AUTH_GITHUB_SECRET &&
    process.env.AUTH_SECRET &&
    /^[1-9][0-9]*$/.test(process.env.FEEDBACK_ADMIN_GITHUB_ID ?? ""),
  );
}

export function isFeedbackOwner(githubId: string | undefined): boolean {
  return (
    feedbackAuthIsConfigured() &&
    githubId === process.env.FEEDBACK_ADMIN_GITHUB_ID
  );
}

export const { auth, handlers, signIn, signOut } = NextAuth({
  providers: [GitHub({ authorization: { params: { scope: "read:user" } } })],
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: { error: "/admin/feedback" },
  callbacks: {
    signIn({ account }) {
      return (
        account?.provider === "github" &&
        isFeedbackOwner(account.providerAccountId)
      );
    },
    jwt({ token, account }) {
      if (
        account?.provider === "github" &&
        isFeedbackOwner(account.providerAccountId)
      ) {
        token.githubId = account.providerAccountId;
      }
      return token;
    },
    session({ session, token }) {
      if (typeof token.githubId === "string") {
        session.user.githubId = token.githubId;
      }
      return session;
    },
  },
});

export async function hasFeedbackAccess(): Promise<boolean> {
  if (!feedbackAuthIsConfigured()) return false;
  const session = await auth();
  return isFeedbackOwner(session?.user?.githubId);
}
