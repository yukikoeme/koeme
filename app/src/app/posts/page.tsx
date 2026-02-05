import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { PostCard } from "@/components/PostCard";

export default async function PostsPage() {
  const session = await getServerSession(authOptions);
  const posts = await prisma.post.findMany({
    where: { deletedAt: null },
    orderBy: { startAt: "asc" },
    include: { user: { include: { profile: true } } },
  });
  return (
    <main className="posts-page">
      <header className="page-header">
        <h1>募集一覧</h1>
        <nav>
          <Link href="/">トップ</Link>
          {session ? (
            <>
              <Link href="/posts/new">募集を作成</Link>
              <Link href="/profile">プロフィール</Link>
              <Link href="/api/auth/signout">ログアウト</Link>
            </>
          ) : (
            <Link href="/api/auth/signin">ログイン</Link>
          )}
        </nav>
      </header>
      <section className="posts-grid">
        {posts.length === 0 ? (
          <p className="empty">まだ募集がありません</p>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </section>
    </main>
  );
}
