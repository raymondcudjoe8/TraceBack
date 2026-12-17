import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const team = String(body.team ?? "").trim();
    const userId = String(body.userId ?? "").trim();
    const status = String(body.status ?? "APPROVED");
    const note = String(body.note ?? "");

    if (!team || !userId) {
      return NextResponse.json(
        { error: "Team and userId are required" },
        { status: 400 }
      );
    }

    const signOff = await prisma.signOff.upsert({
      where: {
        incidentId_team: { incidentId: id, team },
      },
      update: {
        userId,
        status,
        note,
        signedAt: status === "APPROVED" ? new Date() : null,
      },
      create: {
        incidentId: id,
        userId,
        team,
        status,
        note,
        signedAt: status === "APPROVED" ? new Date() : null,
      },
      include: { user: true },
    });

    return NextResponse.json({ signOff });
  } catch (error) {
    console.error("POST /api/incidents/[id]/signoffs error:", error);
    return NextResponse.json({ error: "Failed to save sign-off" }, { status: 500 });
  }
}
