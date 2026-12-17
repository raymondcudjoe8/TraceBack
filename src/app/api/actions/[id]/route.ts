import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const existing = await prisma.actionItem.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Action item not found" }, { status: 404 });
    }

    const nextStatus =
      body.status !== undefined ? String(body.status) : existing.status;

    const actionItem = await prisma.actionItem.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: String(body.title) } : {}),
        ...(body.description !== undefined
          ? { description: String(body.description) }
          : {}),
        ...(body.priority !== undefined
          ? { priority: String(body.priority) }
          : {}),
        ...(body.ownerId !== undefined ? { ownerId: body.ownerId || null } : {}),
        ...(body.dueDate ? { dueDate: new Date(body.dueDate) } : {}),
        status: nextStatus,
        verifiedAt:
          nextStatus === "VERIFIED"
            ? existing.verifiedAt ?? new Date()
            : null,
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

    return NextResponse.json({ actionItem });
  } catch (error) {
    console.error("PATCH /api/actions/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update action item" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.actionItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/actions/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete action item" },
      { status: 500 }
    );
  }
}
