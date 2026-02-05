import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config();
dotenv.config({ path: path.join(__dirname, "..", ".env") });
import { Client, GatewayIntentBits } from "discord.js";
import { PrismaClient } from "@prisma/client";
import { parseRecruitMessage } from "./parse-recruit.js";
import { startInternalServer } from "./internal-server.js";

const prisma = new PrismaClient();
const RECRUIT_CHANNEL_ID = process.env.RECRUIT_CHANNEL_ID;

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
});

async function ensureUser(discordUserId, username, displayName, avatarUrl) {
  const user = await prisma.user.upsert({
    where: { discordUserId },
    create: { discordUserId },
    update: {},
  });
  await prisma.profile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      discordUserId,
      username: username || "unknown",
      displayName: displayName || null,
      avatarUrl: avatarUrl || null,
    },
    update: {
      username: username || "unknown",
      displayName: displayName || null,
      avatarUrl: avatarUrl || null,
    },
  });
  return user;
}

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  if (RECRUIT_CHANNEL_ID && message.channelId !== RECRUIT_CHANNEL_ID) return;
  const content = message.content || message.embeds?.[0]?.description;
  const parsed = parseRecruitMessage(content);
  if (!parsed) return;
  const user = await ensureUser(
    message.author.id,
    message.author.username,
    message.author.globalName ?? message.author.username,
    message.author.displayAvatarURL({ size: 128 })
  );
  const existing = await prisma.post.findFirst({
    where: { discordMessageId: message.id },
  });
  if (existing) return;
  await prisma.post.create({
    data: {
      userId: user.id,
      discordMessageId: message.id,
      discordChannelId: message.channelId,
      gameName: parsed.gameName,
      description: parsed.description,
      startAt: parsed.startAt,
      hasVc: parsed.hasVc,
    },
  });
});

client.on("messageUpdate", async (oldMessage, newMessage) => {
  if (newMessage.partial) await newMessage.fetch();
  if (newMessage.author?.bot) return;
  if (RECRUIT_CHANNEL_ID && newMessage.channelId !== RECRUIT_CHANNEL_ID) return;
  const content = newMessage.content || newMessage.embeds?.[0]?.description;
  const parsed = parseRecruitMessage(content);
  if (!parsed) return;
  const post = await prisma.post.findFirst({
    where: { discordMessageId: newMessage.id },
  });
  if (!post) return;
  await prisma.post.update({
    where: { id: post.id },
    data: {
      gameName: parsed.gameName,
      description: parsed.description,
      startAt: parsed.startAt,
      hasVc: parsed.hasVc,
    },
  });
});

client.on("messageDelete", async (message) => {
  const id = message.id;
  const post = await prisma.post.findFirst({
    where: { discordMessageId: id },
  });
  if (!post) return;
  await prisma.post.update({
    where: { id: post.id },
    data: { deletedAt: new Date() },
  });
});

client.once("ready", () => {
  console.log(`Bot logged in as ${client.user.tag}`);
});

const token = process.env.DISCORD_BOT_TOKEN;
if (!token) {
  console.error("DISCORD_BOT_TOKEN is required");
  process.exit(1);
}

await client.login(token);
startInternalServer(prisma, client);
