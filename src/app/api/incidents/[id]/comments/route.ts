import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const text = String(body.body ?? "").trim();
    const authorId = String(body.authorId ?? "").trim();
    const targetType = String(body.targetType ?? "SECTION");

    if (!text || !authorId) {
      return NextResponse.json(
        { error: "Comment body and authorId are required" },
        { status: 400 }
      );
    }

    const comment = await prisma.comment.create({
      data: {
        incidentId: id,
        authorId,
        targetType,
        targetSection:
          targetType === "SECTION" ? String(body.targetSection ?? "SUMMARY") : null,
        timelineEventId:
          targetType === "TIMELINE_EVENT" && body.timelineEventId
            ? String(body.timelineEventId)
            : null,
        body: text,
      },
      include: {
        author: true,
        resolvedBy: true,
      },
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error("POST /api/incidents/[id]/comments error:", error);
    return NextResponse.json({ error: "Failed to post comment" }, { status: 500 });
  }
}
