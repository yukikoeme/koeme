import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  return (
    <main style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
      <h1 style={{ fontSize: "1.75rem", marginBottom: "1rem" }}>Koemi</h1>
      <p style={{ color: "var(--muted)", marginBottom: "1.5rem" }}>
        ゲーム募集を Discord と同期
      </p>
      {session?.user ? (
        <div>
          <p>ログイン中: {session.user.name ?? session.user.email}</p>
          <Link href="/posts" style={{ marginRight: "1rem" }}>募集一覧</Link>
          <Link href="/posts/new" style={{ marginRight: "1rem" }}>募集を作成</Link>
          <Link href="/profile">プロフィール</Link>
        </div>
      ) : (
        <Link href="/api/auth/signin">Discord でログイン</Link>
      )}
    </main>
  );
}
