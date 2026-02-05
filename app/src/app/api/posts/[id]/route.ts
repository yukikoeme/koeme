import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { updateDiscordMessage, deleteDiscordMessage } from "@/lib/bot-client";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await prisma.post.findFirst({
    where: { id, deletedAt: null },
    include: { user: { include: { profile: true } } },
  });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(post);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const post = await prisma.post.findFirst({ where: { id, deletedAt: null } });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (post.userId !== session.user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  let body: { gameName?: string; description?: string; startAt?: string; hasVc?: boolean; vcChannelId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const startAt = body.startAt != null ? new Date(body.startAt) : undefined;
  if (startAt !== undefined && Number.isNaN(startAt.getTime())) {
    return NextResponse.json({ error: "Invalid startAt" }, { status: 400 });
  }
  const updated = await prisma.post.update({
    where: { id },
    data: {
      ...(body.gameName != null && { gameName: body.gameName }),
      ...(body.description !== undefined && { description: body.description }),
      ...(startAt !== undefined && { startAt }),
      ...(body.hasVc !== undefined && { hasVc: body.hasVc }),
      ...(body.vcChannelId !== undefined && { vcChannelId: body.vcChannelId }),
    },
    include: { user: { include: { profile: true } } },
  });
  if (post.discordMessageId) {
    await updateDiscordMessage(post.discordMessageId, {
      gameName: updated.gameName,
      description: updated.description,
      startAt: updated.startAt.toISOString(),
      hasVc: updated.hasVc,
      vcChannelId: updated.vcChannelId,
    });
  }
  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const post = await prisma.post.findFirst({ where: { id, deletedAt: null } });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (post.userId !== session.user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await prisma.post.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
  if (post.discordMessageId) {
    await deleteDiscordMessage(post.discordMessageId);
  }
  return NextResponse.json({ ok: true });
}
