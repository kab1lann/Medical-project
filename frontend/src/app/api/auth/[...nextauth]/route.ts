import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { JWT } from "next-auth/jwt";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
        role: { label: "Role", type: "text" },
      },
      async authorize(credentials) {
        const { email, password, role } = credentials ?? {};
        if (!email || !password || !role) return null;
        // Mock validation – accept any non‑empty values.
        return { id: `${role}-${email}`, email, role };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }: { token: JWT; user?: any }) {
      if (user) token.role = (user as any).role;
      return token;
    },
    async session({ session, token }: { session: any; token: JWT }) {
      if (token) (session as any).role = token.role;
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt" as const },
  pages: {
    signIn: "/portal-selection",
  },
};

export const GET = NextAuth(authOptions);
export const POST = NextAuth(authOptions);
