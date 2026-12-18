import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const ownerId = searchParams.get("ownerId");
    const incidentId = searchParams.get("incidentId");
    const q = searchParams.get("q")?.trim().toLowerCase();

    const items = await prisma.actionItem.findMany({
      where: {
        ...(status && status !== "ALL" ? { status } : {}),
        ...(priority && priority !== "ALL" ? { priority } : {}),
        ...(ownerId && ownerId !== "ALL" ? { ownerId } : {}),
        ...(incidentId ? { incidentId } : {}),
      },
      include: {
        owner: true,
        incident: {
          select: {
            id: true,
            incidentKey: true,
            title: true,
            severity: true,
            status: true,
          },
        },
      },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
    });

    const filtered = q
      ? items.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.incident.incidentKey.toLowerCase().includes(q) ||
            item.incident.title.toLowerCase().includes(q)
        )
      : items;

    return NextResponse.json({ actionItems: filtered });
  } catch (error) {
    console.error("GET /api/actions error:", error);
    return NextResponse.json(
      { error: "Failed to load action items" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const incidentId = String(body.incidentId ?? "").trim();
    const title = String(body.title ?? "").trim();

    if (!incidentId || !title) {
      return NextResponse.json(
        { error: "incidentId and title are required" },
        { status: 400 }
      );
    }

    const dueDate = body.dueDate
      ? new Date(body.dueDate)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const actionItem = await prisma.actionItem.create({
      data: {
        incidentId,
        title,
        description: String(body.description ?? ""),
        sourceSection: String(body.sourceSection ?? "GENERAL"),
        ownerId: body.ownerId || null,
        priority: String(body.priority ?? "P1"),
        status: String(body.status ?? "OPEN"),
        dueDate,
      },
      include: {
        owner: true,
        incident: {
          select: {
            id: true,
            incidentKey: true,
            title: true,
            severity: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json({ actionItem }, { status: 201 });
  } catch (error) {
    console.error("POST /api/actions error:", error);
    return NextResponse.json(
      { error: "Failed to create action item" },
      { status: 500 }
    );
  }
}
