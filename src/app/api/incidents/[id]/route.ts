import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  isIncidentManagerRole,
  parseJsonArray,
  type FiveWhyItem,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const incident = await prisma.incident.findUnique({
      where: { id },
      include: {
        lead: true,
        incidentManager: true,
        teamAssignments: {
          include: { assignee: true },
          orderBy: { createdAt: "asc" },
        },
        timelineEvents: {
          orderBy: { timestamp: "asc" },
          include: {
            author: true,
            comments: {
              include: { author: true, resolvedBy: true },
              orderBy: { createdAt: "asc" },
            },
          },
        },
        comments: {
          include: { author: true, resolvedBy: true },
          orderBy: { createdAt: "asc" },
        },
        signOffs: {
          include: { user: true },
          orderBy: { team: "asc" },
        },
        actionItems: {
          include: { owner: true },
          orderBy: [{ status: "asc" }, { dueDate: "asc" }],
        },
      },
    });

    if (!incident) {
      return NextResponse.json({ error: "Incident not found" }, { status: 404 });
    }

    return NextResponse.json({
      incident: {
        ...incident,
        affectedServices: parseJsonArray<string>(incident.affectedServices),
        fiveWhys: parseJsonArray<FiveWhyItem>(incident.fiveWhys),
      },
    });
  } catch (error) {
    console.error("GET /api/incidents/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load incident" },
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

    const existing = await prisma.incident.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Incident not found" }, { status: 404 });
    }

    // Incident Manager ownership gate for finalization / reopening finalized PIRs
    if ("status" in body && body.status !== existing.status) {
      const touchesFinalized =
        body.status === "FINALIZED" || existing.status === "FINALIZED";

      if (touchesFinalized) {
        if (!body.actorUserId) {
          return NextResponse.json(
            {
              error:
                "Only an Incident Manager can finalize or reopen a finalized review.",
            },
            { status: 403 }
          );
        }
        const actor = await prisma.user.findUnique({
          where: { id: String(body.actorUserId) },
        });
        if (!actor || !isIncidentManagerRole(actor.role)) {
          return NextResponse.json(
            {
              error:
                "Only the Incident Manager owns final review and can finalize or reopen this PIR.",
            },
            { status: 403 }
          );
        }
      }
    }

    const updateData: Record<string, unknown> = {};

    const stringFields = [
      "title",
      "status",
      "severity",
      "rootCauseCategory",
      "templateType",
      "executiveSummary",
      "userImpact",
      "detectionMethod",
      "primaryRootCause",
      "contributingFactors",
      "wentWell",
      "couldBeImproved",
      "gotLucky",
      "managerReviewNotes",
    ] as const;

    for (const field of stringFields) {
      if (field in body && body[field] !== undefined) {
        updateData[field] = String(body[field]);
      }
    }

    if ("leadId" in body) {
      updateData.leadId = body.leadId || null;
    }

    if ("incidentManagerId" in body) {
      updateData.incidentManagerId = body.incidentManagerId || null;
    }

    if ("affectedServices" in body) {
      const list = Array.isArray(body.affectedServices)
        ? body.affectedServices
            .map((s: unknown) => String(s).trim())
            .filter(Boolean)
        : String(body.affectedServices ?? "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
      updateData.affectedServices = JSON.stringify(list);
    }

    if ("fiveWhys" in body) {
      const items = Array.isArray(body.fiveWhys) ? body.fiveWhys : [];
      updateData.fiveWhys = JSON.stringify(items);
    }

    if ("occurredAt" in body && body.occurredAt) {
      updateData.occurredAt = new Date(body.occurredAt);
    }
    if ("detectedAt" in body && body.detectedAt) {
      updateData.detectedAt = new Date(body.detectedAt);
    }
    if ("resolvedAt" in body) {
      updateData.resolvedAt = body.resolvedAt ? new Date(body.resolvedAt) : null;
    }

    if ("status" in body) {
      if (body.status === "IN_REVIEW" && existing.status === "DRAFT") {
        updateData.submittedForReviewAt = new Date();
      }
      if (body.status === "FINALIZED" && existing.status !== "FINALIZED") {
        updateData.finalizedAt = new Date();
        if (!existing.submittedForReviewAt) {
          updateData.submittedForReviewAt = new Date();
        }
      } else if (body.status !== "FINALIZED" && existing.finalizedAt) {
        updateData.finalizedAt = null;
      }
    }

    const updated = await prisma.incident.update({
      where: { id },
      data: updateData,
      include: {
        lead: true,
        incidentManager: true,
        teamAssignments: {
          include: { assignee: true },
          orderBy: { createdAt: "asc" },
        },
        signOffs: { include: { user: true }, orderBy: { team: "asc" } },
      },
    });

    return NextResponse.json({
      incident: {
        ...updated,
        affectedServices: parseJsonArray<string>(updated.affectedServices),
        fiveWhys: parseJsonArray<FiveWhyItem>(updated.fiveWhys),
      },
    });
  } catch (error) {
    console.error("PATCH /api/incidents/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update incident" },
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
    await prisma.incident.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/incidents/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete incident" },
      { status: 500 }
    );
  }
}
