import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function ProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/api/auth/signin");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { profile: true, posts: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 10 } },
  });
  if (!user) redirect("/");
  const profile = user.profile;

  return (
    <main className="profile-page">
      <header className="page-header">
        <h1>プロフィール</h1>
        <nav>
          <Link href="/posts">募集一覧</Link>
          <Link href="/posts/new">募集を作成</Link>
          <Link href="/">トップ</Link>
          <Link href="/api/auth/signout">ログアウト</Link>
        </nav>
      </header>
      <section className="profile-card">
        {profile?.avatarUrl && (
          <img src={profile.avatarUrl} alt="" className="profile-avatar" width={80} height={80} />
        )}
        <div className="profile-info">
          <h2>{profile?.displayName ?? profile?.username ?? session.user.name ?? "ユーザー"}</h2>
          <p className="profile-username">@{profile?.username ?? "—"}</p>
        </div>
      </section>
      <section className="my-posts">
        <h3>自分の募集（直近10件）</h3>
        {user.posts.length === 0 ? (
          <p className="empty">まだ募集がありません</p>
        ) : (
          <ul className="my-posts-list">
            {user.posts.map((post) => (
              <li key={post.id}>
                <Link href={`/posts?highlight=${post.id}`}>
                  {post.gameName} — {new Date(post.startAt).toLocaleString("ja-JP")}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href="/posts/new" className="cta">新しい募集を作成</Link>
      </section>
    </main>
  );
}
