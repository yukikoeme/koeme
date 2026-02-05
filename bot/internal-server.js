import express from "express";

const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY;
const RECRUIT_CHANNEL_ID = process.env.RECRUIT_CHANNEL_ID;

function auth(req, res, next) {
  const key = req.headers["x-api-key"];
  if (INTERNAL_API_KEY && key !== INTERNAL_API_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

export function startInternalServer(prisma, client) {
  const app = express();
  app.use(express.json());
  app.use(auth);

  app.post("/internal/post", async (req, res) => {
    if (!RECRUIT_CHANNEL_ID) {
      return res.status(503).json({ error: "RECRUIT_CHANNEL_ID not set" });
    }
    const channel = await client.channels.fetch(RECRUIT_CHANNEL_ID).catch(() => null);
    if (!channel || !channel.isTextBased()) {
      return res.status(503).json({ error: "Channel not found or not text" });
    }
    const { postId, gameName, description, startAt, hasVc, vcChannelId } = req.body || {};
    if (!postId || !gameName || !startAt) {
      return res.status(400).json({ error: "postId, gameName, startAt required" });
    }
    const start = new Date(startAt);
    const line = [gameName, start.toISOString(), hasVc ? "VCあり" : "VCなし"].join(" | ");
    const text = description ? `${line}\n${description}` : line;
    try {
      const msg = await channel.send(text);
      return res.json({ messageId: msg.id });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: "Failed to send message" });
    }
  });

  app.patch("/internal/post/:messageId", async (req, res) => {
    const { messageId } = req.params;
    const { gameName, description, startAt, hasVc, vcChannelId } = req.body || {};
    if (!RECRUIT_CHANNEL_ID) return res.status(503).json({ error: "RECRUIT_CHANNEL_ID not set" });
    const channel = await client.channels.fetch(RECRUIT_CHANNEL_ID).catch(() => null);
    if (!channel?.isTextBased()) return res.status(503).json({ error: "Channel not found" });
    try {
      const msg = await channel.messages.fetch(messageId);
      const start = startAt ? new Date(startAt) : new Date();
      const line = [
        gameName ?? "募集",
        start.toISOString(),
        hasVc ? "VCあり" : "VCなし",
      ].join(" | ");
      const content = description ? `${line}\n${description}` : line;
      await msg.edit(content);
      return res.json({ ok: true });
    } catch (e) {
      if (e.code === 10008) return res.status(404).json({ error: "Message not found" });
      console.error(e);
      return res.status(500).json({ error: "Failed to edit" });
    }
  });

  app.delete("/internal/post/:messageId", async (req, res) => {
    const { messageId } = req.params;
    if (!RECRUIT_CHANNEL_ID) return res.status(503).json({ error: "RECRUIT_CHANNEL_ID not set" });
    const channel = await client.channels.fetch(RECRUIT_CHANNEL_ID).catch(() => null);
    if (!channel?.isTextBased()) return res.status(503).json({ error: "Channel not found" });
    try {
      const msg = await channel.messages.fetch(messageId);
      await msg.delete();
      return res.json({ ok: true });
    } catch (e) {
      if (e.code === 10008) return res.status(404).json({ error: "Message not found" });
      console.error(e);
      return res.status(500).json({ error: "Failed to delete" });
    }
  });

  const port = Number(process.env.BOT_HTTP_PORT) || 4000;
  app.listen(port, () => console.log(`Internal API listening on ${port}`));
}
