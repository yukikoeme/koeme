# Koemi — Discord 募集アプリ

Discord OAuth2 ログインと募集の双方向同期（Web UI ⇔ Discord）を行うアプリです。

## GitHub と連携する

1. **GitHub でリポジトリを作成**  
   [github.com/new](https://github.com/new) で新しいリポジトリを作成（Private/Public は任意）。  
   「Initialize with README」は付けずに作成。

2. **ローカルで Git を初期化してプッシュ**

   ```bash
   cd /path/to/koemi
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<あなたのユーザー名>/<リポジトリ名>.git
   git push -u origin main
   ```

   SSH を使う場合:

   ```bash
   git remote add origin git@github.com:<あなたのユーザー名>/<リポジトリ名>.git
   git push -u origin main
   ```

3. **秘密情報**  
   `.env` は `.gitignore` に含まれているのでコミットされません。  
   GitHub にデプロイする場合は、Vercel / Railway 等の「Environment Variables」に同じ変数を設定してください。

4. **CI（任意）**  
   `main` にプッシュしたときにビルドとチェックを回したい場合は、`.github/workflows/ci.yml` が使われます。  
   初回プッシュ前に `npm install` を実行し、生成された `package-lock.json` をコミットしておくと CI が安定します。

## 構成

- **app/** — Next.js (App Router) + BFF（/api/auth, /api/posts）
- **bot/** — Node.js + discord.js（Discord イベント + 内部 HTTP API）
- **prisma/** — PostgreSQL スキーマ（users, profiles, posts）

## セットアップ

### 1. 環境変数

```bash
cp .env.example .env
# .env を編集して Discord / DB の値を設定
```

### 2. データベース

```bash
docker compose up -d
npm run db:generate
npm run db:push
# または: npm run db:migrate
```

### 3. 依存関係と Prisma クライアント

```bash
npm install
npm run db:generate
```

### 4. 起動

- Next.js: `npm run dev`（http://localhost:3000）
- Bot: `npm run dev:bot`（Discord 接続 + 内部 API :4000）

## Discord 側の準備

1. [Discord Developer Portal](https://discord.com/developers/applications) でアプリを作成。
2. OAuth2: Redirect に `http://localhost:3000/api/auth/callback/discord` を追加。
3. Bot を追加し、トークンを取得。サーバーに招待し、募集用チャンネルのメッセージ閲覧・送信権限を付与。
4. `.env` に `DISCORD_BOT_TOKEN`, `RECRUIT_CHANNEL_ID`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` を設定。
5. BFF から Bot を呼ぶ場合: `BOT_SERVER_URL`, `BOT_INTERNAL_API_KEY` と Bot 側の `INTERNAL_API_KEY` を同じに。

## 募集フォーマット（Discord で手書きする場合）

- `ゲーム名 | 日時 | VCあり` または `ゲーム名 / 日時 / VCなし`
- 日時は ISO（`2025-01-15T20:00`）や「2 時間後」などに対応。

## 環境変数一覧

| 変数 | 用途 |
|------|------|
| DATABASE_URL | PostgreSQL 接続（app / bot 共通） |
| DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET | OAuth2（Next.js） |
| NEXTAUTH_SECRET, NEXTAUTH_URL | セッション（Next.js） |
| BOT_SERVER_URL, BOT_INTERNAL_API_KEY | BFF → Bot 呼び出し |
| DISCORD_BOT_TOKEN, RECRUIT_CHANNEL_ID | Bot |
| INTERNAL_API_KEY | Bot 内部 API 認証 |
| NEXT_PUBLIC_DISCORD_GUILD_ID | （任意）Discord メッセージリンク用サーバー ID |
