"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewPostPage() {
  const router = useRouter();
  const [gameName, setGameName] = useState("");
  const [description, setDescription] = useState("");
  const [startAt, setStartAt] = useState("");
  const [hasVc, setHasVc] = useState(false);
  const [vcChannelId, setVcChannelId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!gameName.trim()) {
      setError("ゲーム名を入力してください");
      return;
    }
    let at = startAt;
    if (!at) {
      const d = new Date();
      d.setMinutes(0, 0, 0);
      at = d.toISOString().slice(0, 16);
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameName: gameName.trim(),
          description: description.trim() || undefined,
          startAt: new Date(at).toISOString(),
          hasVc,
          vcChannelId: vcChannelId.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "作成に失敗しました");
        return;
      }
      router.push("/posts");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="form-page">
      <header className="page-header">
        <h1>募集を作成</h1>
        <nav>
          <Link href="/posts">一覧</Link>
          <Link href="/">トップ</Link>
        </nav>
      </header>
      <form onSubmit={onSubmit} className="post-form">
        {error && <p className="form-error">{error}</p>}
        <label>
          ゲーム名 <span className="required">*</span>
          <input
            type="text"
            value={gameName}
            onChange={(e) => setGameName(e.target.value)}
            placeholder="例: フォートナイト"
          />
        </label>
        <label>
          日時
          <input
            type="datetime-local"
            value={startAt}
            onChange={(e) => setStartAt(e.target.value)}
          />
        </label>
        <label>
          説明（任意）
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="条件や人数など"
          />
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={hasVc} onChange={(e) => setHasVc(e.target.checked)} />
          VCあり
        </label>
        <label>
          VCチャンネルID（任意）
          <input
            type="text"
            value={vcChannelId}
            onChange={(e) => setVcChannelId(e.target.value)}
            placeholder="DiscordのVCチャンネルID"
          />
        </label>
        <div className="form-actions">
          <button type="submit" disabled={submitting}>
            {submitting ? "作成中…" : "作成"}
          </button>
          <Link href="/posts" className="cancel">キャンセル</Link>
        </div>
      </form>
    </main>
  );
}
