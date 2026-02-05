import NextAuth from "next-auth";
import DiscordProvider from "next-auth/providers/discord";
import { prisma } from "@/lib/prisma";

function discordAvatarUrl(userId: string, avatarHash: string | null): string | null {
  if (!avatarHash) return null;
  return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.png`;
}

export const authOptions = {
  providers: [
    DiscordProvider({
      clientId: process.env.DISCORD_CLIENT_ID!,
      clientSecret: process.env.DISCORD_CLIENT_SECRET!,
      authorization: { params: { scope: "identify email" } },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }: {
      user: { name?: string | null; email?: string | null; image?: string | null };
      account: { provider: string };
      profile?: { id?: string; username?: string; global_name?: string; avatar?: string };
    }) {
      if (account?.provider !== "discord" || !profile?.id) return true;
      const discordUserId = profile.id;
      const email = user.email ?? null;
      const discordUser = await prisma.user.upsert({
        where: { discordUserId },
        create: { discordUserId, email: email ?? undefined },
        update: { email: email ?? undefined },
      });
      const avatarUrl = discordAvatarUrl(profile.id, profile.avatar ?? null) ?? user.image ?? null;
      await prisma.profile.upsert({
        where: { userId: discordUser.id },
        create: {
          userId: discordUser.id,
          discordUserId,
          username: profile.username ?? user.name ?? "unknown",
          displayName: profile.global_name ?? user.name ?? null,
          avatarUrl,
        },
        update: {
          username: profile.username ?? user.name ?? "unknown",
          displayName: profile.global_name ?? user.name ?? null,
          avatarUrl,
        },
      });
      return true;
    },
    async jwt({ token, account, profile }: { token: { userId?: string }; account?: { provider: string }; profile?: { id?: string } }) {
      if (account?.provider === "discord" && profile?.id) {
        const u = await prisma.user.findUnique({ where: { discordUserId: profile.id } });
        if (u) token.userId = u.id;
      }
      return token;
    },
    async session({ session, token }: { session: { user?: { id?: string } }; token: { userId?: string } }) {
      if (session.user) session.user.id = token.userId as string;
      return session;
    },
  },
  pages: { signIn: "/" },
  session: { strategy: "jwt" as const },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
