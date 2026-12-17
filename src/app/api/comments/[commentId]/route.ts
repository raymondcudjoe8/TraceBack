import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ commentId: string }> }
) {
  try {
    const { commentId } = await context.params;
    const body = await request.json();

    const resolved = Boolean(body.resolved);
    const comment = await prisma.comment.update({
      where: { id: commentId },
      data: {
        resolved,
        resolvedById: resolved ? body.resolvedById || null : null,
      },
      include: {
        author: true,
        resolvedBy: true,
      },
    });

    return NextResponse.json({ comment });
  } catch (error) {
    console.error("PATCH /api/comments/[commentId] error:", error);
    return NextResponse.json({ error: "Failed to update comment" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ commentId: string }> }
) {
  try {
    const { commentId } = await context.params;
    await prisma.comment.delete({ where: { id: commentId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/comments/[commentId] error:", error);
    return NextResponse.json({ error: "Failed to delete comment" }, { status: 500 });
  }
}
