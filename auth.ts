import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import type { NextAuthConfig } from "next-auth"
import { parseAllowlist, isAllowedEmail } from "@/lib/allowlist"

const ALLOWED = parseAllowlist(process.env.ALLOWED_EMAILS)

const config: NextAuthConfig = {
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
  },
  callbacks: {
    signIn({ user }) {
      if (!isAllowedEmail(user.email, ALLOWED)) {
        return "/auth/denied"
      }
      return true
    },
    jwt({ token, user }) {
      if (user) {
        token.paidTier = "free"
      }
      return token
    },
    session({ session, token }) {
      session.user.id = token.sub!
      session.user.paidTier = token.paidTier as string | undefined
      return session
    },
  },
}

export const { handlers, signIn, signOut, auth } = NextAuth(config)
