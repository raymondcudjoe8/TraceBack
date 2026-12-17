import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isIncidentManagerRole } from "@/lib/types";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const teamName = String(body.teamName ?? "").trim();
    if (!teamName) {
      return NextResponse.json(
        { error: "teamName is required" },
        { status: 400 }
      );
    }

    const incident = await prisma.incident.findUnique({ where: { id } });
    if (!incident) {
      return NextResponse.json({ error: "Incident not found" }, { status: 404 });
    }

    let assigneeId: string | null = body.assigneeId || null;
    if (!assigneeId) {
      const matching = await prisma.user.findFirst({
        where: { role: teamName },
      });
      assigneeId = matching?.id ?? null;
    }

    const assignment = await prisma.teamAssignment.upsert({
      where: {
        incidentId_teamName: { incidentId: id, teamName },
      },
      update: {
        ...(assigneeId !== null ? { assigneeId } : {}),
      },
      create: {
        incidentId: id,
        teamName,
        assigneeId,
        status: "ASSIGNED",
      },
      include: { assignee: true },
    });

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    console.error("POST /api/incidents/[id]/teams error:", error);
    return NextResponse.json(
      { error: "Failed to assign team" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const assignmentId = String(body.assignmentId ?? "").trim();

    if (!assignmentId) {
      return NextResponse.json(
        { error: "assignmentId is required" },
        { status: 400 }
      );
    }

    const existing = await prisma.teamAssignment.findFirst({
      where: { id: assignmentId, incidentId: id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Team assignment not found" },
        { status: 404 }
      );
    }

    if (
      body.status === "APPROVED" ||
      body.status === "REVISION_REQUESTED"
    ) {
      const actor = body.actorUserId
        ? await prisma.user.findUnique({
            where: { id: String(body.actorUserId) },
          })
        : null;
      if (!actor || !isIncidentManagerRole(actor.role)) {
        return NextResponse.json(
          {
            error:
              "Only an Incident Manager can approve or request revisions on team submissions.",
          },
          { status: 403 }
        );
      }
    }

    const updateData: Record<string, unknown> = {};
    if (body.whatHappened !== undefined) {
      updateData.whatHappened = String(body.whatHappened);
    }
    if (body.mitigationTaken !== undefined) {
      updateData.mitigationTaken = String(body.mitigationTaken);
    }
    if (body.preventiveRecommendations !== undefined) {
      updateData.preventiveRecommendations = String(
        body.preventiveRecommendations
      );
    }
    if (body.managerFeedback !== undefined) {
      updateData.managerFeedback = String(body.managerFeedback);
    }
    if ("assigneeId" in body) {
      updateData.assigneeId = body.assigneeId || null;
    }

    if (body.status !== undefined) {
      const nextStatus = String(body.status);
      updateData.status = nextStatus;
      if (nextStatus === "SUBMITTED") {
        updateData.submittedAt = new Date();
      }
      if (nextStatus === "APPROVED" || nextStatus === "REVISION_REQUESTED") {
        updateData.reviewedAt = new Date();
      }
    }

    const assignment = await prisma.teamAssignment.update({
      where: { id: assignmentId },
      data: updateData,
      include: { assignee: true },
    });

    // If a team submits findings on a DRAFT incident, move incident into Manager Review automatically
    if (body.status === "SUBMITTED") {
      const inc = await prisma.incident.findUnique({ where: { id } });
      if (inc && inc.status === "DRAFT") {
        await prisma.incident.update({
          where: { id },
          data: {
            status: "IN_REVIEW",
            submittedForReviewAt: inc.submittedForReviewAt ?? new Date(),
          },
        });
      }
    }

    return NextResponse.json({ assignment });
  } catch (error) {
    console.error("PATCH /api/incidents/[id]/teams error:", error);
    return NextResponse.json(
      { error: "Failed to update team assignment" },
      { status: 500 }
    );
  }
}
