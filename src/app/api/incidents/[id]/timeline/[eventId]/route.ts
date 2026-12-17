import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; eventId: string }> }
) {
  try {
    const { id, eventId } = await context.params;
    const body = await request.json();

    const updated = await prisma.timelineEvent.updateMany({
      where: { id: eventId, incidentId: id },
      data: {
        ...(body.timestamp ? { timestamp: new Date(body.timestamp) } : {}),
        ...(body.eventType ? { eventType: String(body.eventType) } : {}),
        ...(body.source !== undefined ? { source: String(body.source) } : {}),
        ...(body.description !== undefined
          ? { description: String(body.description) }
          : {}),
        ...(body.authorName !== undefined
          ? { authorName: String(body.authorName) }
          : {}),
      },
    });

    if (updated.count === 0) {
      return NextResponse.json({ error: "Timeline event not found" }, { status: 404 });
    }

    const event = await prisma.timelineEvent.findUnique({
      where: { id: eventId },
      include: {
        author: true,
        comments: { include: { author: true, resolvedBy: true } },
      },
    });

    return NextResponse.json({ event });
  } catch (error) {
    console.error("PATCH /api/incidents/[id]/timeline/[eventId] error:", error);
    return NextResponse.json({ error: "Failed to update event" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string; eventId: string }> }
) {
  try {
    const { id, eventId } = await context.params;
    await prisma.timelineEvent.deleteMany({
      where: { id: eventId, incidentId: id },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/incidents/[id]/timeline/[eventId] error:", error);
    return NextResponse.json({ error: "Failed to delete event" }, { status: 500 });
  }
}
