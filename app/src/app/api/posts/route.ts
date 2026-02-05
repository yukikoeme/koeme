import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { postToDiscord } from "@/lib/bot-client";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const gameName = searchParams.get("gameName") ?? undefined;
  const res = await prisma.post.findMany({
    where: {
      deletedAt: null,
      ...(gameName ? { gameName: { contains: gameName, mode: "insensitive" } } : {}),
    },
    orderBy: { startAt: "asc" },
    include: {
      user: { include: { profile: true } },
    },
  });
  return NextResponse.json(res);
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { gameName: string; description?: string; startAt: string; hasVc?: boolean; vcChannelId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { gameName, description, startAt, hasVc = false, vcChannelId } = body;
  if (!gameName || !startAt) {
    return NextResponse.json({ error: "gameName and startAt are required" }, { status: 400 });
  }
  const startAtDate = new Date(startAt);
  if (Number.isNaN(startAtDate.getTime())) {
    return NextResponse.json({ error: "Invalid startAt" }, { status: 400 });
  }
  const post = await prisma.post.create({
    data: {
      userId: session.user.id,
      gameName,
      description: description ?? null,
      startAt: startAtDate,
      hasVc: !!hasVc,
      vcChannelId: vcChannelId ?? null,
    },
  });
  const result = await postToDiscord({
    postId: post.id,
    gameName: post.gameName,
    description: post.description,
    startAt: post.startAt.toISOString(),
    hasVc: post.hasVc,
    vcChannelId: post.vcChannelId,
  });
  if (result?.messageId) {
    await prisma.post.update({
      where: { id: post.id },
      data: {
        discordMessageId: result.messageId,
        discordChannelId: process.env.RECRUIT_CHANNEL_ID ?? undefined,
      },
    });
    const updated = await prisma.post.findUnique({
      where: { id: post.id },
      include: { user: { include: { profile: true } } },
    });
    return NextResponse.json(updated);
  }
  return NextResponse.json(post, { status: 201 });
}
