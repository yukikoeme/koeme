const BOT_URL = process.env.BOT_SERVER_URL;
const API_KEY = process.env.BOT_INTERNAL_API_KEY;

export type PostPayload = {
  postId: string;
  gameName: string;
  description?: string | null;
  startAt: string; // ISO
  hasVc: boolean;
  vcChannelId?: string | null;
};

export async function postToDiscord(payload: PostPayload): Promise<{ messageId: string } | null> {
  if (!BOT_URL || !API_KEY) {
    return { messageId: `mock-${payload.postId}` };
  }
  const res = await fetch(`${BOT_URL.replace(/\/$/, "")}/internal/post`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { messageId?: string };
  return data.messageId ? { messageId: data.messageId } : null;
}

export async function updateDiscordMessage(messageId: string, payload: Omit<PostPayload, "postId">): Promise<boolean> {
  if (!BOT_URL || !API_KEY) return true;
  const res = await fetch(`${BOT_URL.replace(/\/$/, "")}/internal/post/${messageId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
    },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

export async function deleteDiscordMessage(messageId: string): Promise<boolean> {
  if (!BOT_URL || !API_KEY) return true;
  const res = await fetch(`${BOT_URL.replace(/\/$/, "")}/internal/post/${messageId}`, {
    method: "DELETE",
    headers: { "x-api-key": API_KEY },
  });
  return res.ok;
}
