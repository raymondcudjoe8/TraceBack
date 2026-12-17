import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface IncomingEvent {
  timestamp?: string;
  eventType?: string;
  source?: string;
  description?: string;
  authorName?: string;
  authorId?: string | null;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const incident = await prisma.incident.findUnique({ where: { id } });
    if (!incident) {
      return NextResponse.json({ error: "Incident not found" }, { status: 404 });
    }

    const rawEvents: IncomingEvent[] = Array.isArray(body.events)
      ? body.events
      : [body];

    const validEvents = rawEvents
      .map((ev) => ({
        incidentId: id,
        timestamp: ev.timestamp ? new Date(ev.timestamp) : new Date(),
        eventType: String(ev.eventType ?? "NOTE"),
        source: String(ev.source ?? "Manual").trim() || "Manual",
        description: String(ev.description ?? "").trim(),
        authorName: String(ev.authorName ?? "Responder").trim() || "Responder",
        authorId: ev.authorId || null,
      }))
      .filter((ev) => ev.description.length > 0 && !Number.isNaN(ev.timestamp.getTime()));

    if (validEvents.length === 0) {
      return NextResponse.json(
        { error: "At least one valid timeline event with description is required" },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(
      validEvents.map((data) =>
        prisma.timelineEvent.create({
          data,
          include: {
            author: true,
            comments: { include: { author: true, resolvedBy: true } },
          },
        })
      )
    );

    return NextResponse.json({ events: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/incidents/[id]/timeline error:", error);
    return NextResponse.json({ error: "Failed to add timeline events" }, { status: 500 });
  }
}
