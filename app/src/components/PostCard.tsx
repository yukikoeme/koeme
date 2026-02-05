import Link from "next/link";

const DISCORD_GUILD_ID = process.env.NEXT_PUBLIC_DISCORD_GUILD_ID;

type Post = {
  id: string;
  gameName: string;
  description: string | null;
  startAt: Date;
  hasVc: boolean;
  vcInviteUrl: string | null;
  discordMessageId: string | null;
  discordChannelId: string | null;
  user: { profile: { displayName: string | null; username: string } | null };
};

export function PostCard({ post }: { post: Post }) {
  const discordLink =
    DISCORD_GUILD_ID && post.discordChannelId && post.discordMessageId
      ? `https://discord.com/channels/${DISCORD_GUILD_ID}/${post.discordChannelId}/${post.discordMessageId}`
      : null;
  const startAt = new Date(post.startAt);
  const dateStr = startAt.toLocaleString("ja-JP", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const author = post.user?.profile?.displayName ?? post.user?.profile?.username ?? "?";

  return (
    <article className="post-card">
      <div className="post-card__header">
        <h3 className="post-card__game">{post.gameName}</h3>
        <span className="post-card__meta">{dateStr}</span>
      </div>
      {post.description && <p className="post-card__desc">{post.description}</p>}
      <div className="post-card__footer">
        <span className="post-card__vc">{post.hasVc ? "VCあり" : "VCなし"}</span>
        <span className="post-card__author">{author}</span>
        {post.vcInviteUrl && (
          <a href={post.vcInviteUrl} target="_blank" rel="noopener noreferrer" className="post-card__vclink">
            VCはこちら
          </a>
        )}
        {discordLink && (
          <a href={discordLink} target="_blank" rel="noopener noreferrer" className="post-card__discord">
            Discordで見る
          </a>
        )}
      </div>
    </article>
  );
}
