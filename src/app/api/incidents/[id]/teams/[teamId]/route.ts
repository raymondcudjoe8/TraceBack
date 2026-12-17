import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string; teamId: string }> }
) {
  try {
    const { id, teamId } = await context.params;
    await prisma.teamAssignment.deleteMany({
      where: { id: teamId, incidentId: id },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/incidents/[id]/teams/[teamId] error:", error);
    return NextResponse.json(
      { error: "Failed to remove team assignment" },
      { status: 500 }
    );
  }
}
