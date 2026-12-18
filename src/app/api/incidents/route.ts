import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PIR_TEMPLATES } from "@/lib/templates";
import { parseJsonArray, SIGN_OFF_TEAMS, type TemplateType } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const severity = searchParams.get("severity");
    const q = searchParams.get("q")?.trim().toLowerCase();

    const incidents = await prisma.incident.findMany({
      where: {
        ...(status && status !== "ALL" ? { status } : {}),
        ...(severity && severity !== "ALL" ? { severity } : {}),
      },
      include: {
        lead: true,
        incidentManager: true,
        teamAssignments: {
          include: { assignee: true },
          orderBy: { createdAt: "asc" },
        },
        actionItems: {
          select: { id: true, status: true, dueDate: true, priority: true },
        },
        comments: {
          select: { id: true, resolved: true },
        },
        signOffs: {
          select: { id: true, team: true, status: true },
        },
        _count: {
          select: { timelineEvents: true },
        },
      },
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    });

    const formatted = incidents
      .map((inc) => {
        const affectedServices = parseJsonArray<string>(inc.affectedServices);
        const openActionCount = inc.actionItems.filter(
          (a) => a.status !== "VERIFIED"
        ).length;
        const overdueActionCount = inc.actionItems.filter(
          (a) =>
            a.status !== "VERIFIED" &&
            new Date(a.dueDate).getTime() < Date.now()
        ).length;
        const openCommentCount = inc.comments.filter((c) => !c.resolved).length;
        const submittedTeamsCount = inc.teamAssignments.filter(
          (t) => t.status === "SUBMITTED" || t.status === "APPROVED"
        ).length;

        return {
          ...inc,
          affectedServices,
          fiveWhys: parseJsonArray(inc.fiveWhys),
          openActionCount,
          overdueActionCount,
          totalActionCount: inc.actionItems.length,
          openCommentCount,
          timelineCount: inc._count.timelineEvents,
          submittedTeamsCount,
          totalTeamsCount: inc.teamAssignments.length,
        };
      })
      .filter((inc) => {
        if (!q) return true;
        return (
          inc.incidentKey.toLowerCase().includes(q) ||
          inc.title.toLowerCase().includes(q) ||
          inc.rootCauseCategory.toLowerCase().includes(q) ||
          inc.executiveSummary.toLowerCase().includes(q) ||
          inc.affectedServices.some((s) => s.toLowerCase().includes(q)) ||
          inc.teamAssignments.some((t) =>
            t.teamName.toLowerCase().includes(q)
          )
        );
      });

    return NextResponse.json({ incidents: formatted });
  } catch (error) {
    console.error("GET /api/incidents error:", error);
    return NextResponse.json(
      { error: "Failed to load incidents" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const title = String(body.title ?? "").trim();
    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const severity = String(body.severity ?? "SEV-2");
    const templateType = (body.templateType ?? "STANDARD") as TemplateType;
    const useTemplateDefaults = body.useTemplateDefaults !== false;
    const template = PIR_TEMPLATES[templateType] ?? PIR_TEMPLATES.STANDARD;

    const servicesRaw: string[] = Array.isArray(body.affectedServices)
      ? body.affectedServices.map((s: unknown) => String(s).trim()).filter(Boolean)
      : String(body.affectedServices ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const assignedTeams: string[] = Array.isArray(body.assignedTeams)
      ? body.assignedTeams.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];

    const occurredAt = body.occurredAt ? new Date(body.occurredAt) : new Date();
    const detectedAt = body.detectedAt ? new Date(body.detectedAt) : occurredAt;
    const resolvedAt = body.resolvedAt ? new Date(body.resolvedAt) : null;

    const year = occurredAt.getUTCFullYear();
    const existingCount = await prisma.incident.count();
    let seq = existingCount + 1;
    let incidentKey = `PIR-${year}-${String(seq).padStart(3, "0")}`;
    while (await prisma.incident.findUnique({ where: { incidentKey } })) {
      seq += 1;
      incidentKey = `PIR-${year}-${String(seq).padStart(3, "0")}`;
    }

    const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });
    const managerUser =
      users.find((u) => u.id === body.incidentManagerId) ??
      users.find((u) => u.role === "Incident Manager") ??
      users[0] ??
      null;
    const leadId = body.leadId || managerUser?.id || users[0]?.id || null;

    const created = await prisma.incident.create({
      data: {
        incidentKey,
        title,
        status: "DRAFT",
        severity,
        rootCauseCategory:
          body.rootCauseCategory ||
          (useTemplateDefaults ? template.defaultCategory : "Other"),
        affectedServices: JSON.stringify(servicesRaw),
        templateType,
        occurredAt,
        detectedAt,
        resolvedAt,
        leadId,
        incidentManagerId: managerUser?.id ?? null,
        executiveSummary: useTemplateDefaults ? template.executiveSummary : "",
        userImpact: useTemplateDefaults ? template.userImpact : "",
        detectionMethod: useTemplateDefaults ? template.detectionMethod : "",
        primaryRootCause: useTemplateDefaults ? template.primaryRootCause : "",
        contributingFactors: useTemplateDefaults
          ? template.contributingFactors
          : "",
        fiveWhys: JSON.stringify(useTemplateDefaults ? template.fiveWhys : []),
        wentWell: useTemplateDefaults ? template.wentWell : "",
        couldBeImproved: useTemplateDefaults ? template.couldBeImproved : "",
        gotLucky: useTemplateDefaults ? template.gotLucky : "",
      },
    });

    const leadUser = users.find((u) => u.id === leadId) ?? users[0];
    await prisma.timelineEvent.create({
      data: {
        incidentId: created.id,
        timestamp: occurredAt,
        eventType: "STATUS_CHANGE",
        source: "PIR Platform",
        description: `Incident ${incidentKey} opened (${severity}).${
          assignedTeams.length > 0
            ? ` Assigned teams: ${assignedTeams.join(", ")}.`
            : ""
        }`,
        authorName: leadUser?.name ?? "System",
        authorId: leadUser?.id ?? null,
      },
    });

    for (const teamName of assignedTeams) {
      const assignee = users.find((u) => u.role === teamName) ?? null;
      await prisma.teamAssignment.create({
        data: {
          incidentId: created.id,
          teamName,
          assigneeId: assignee?.id ?? null,
          status: "ASSIGNED",
        },
      });
    }

    for (const team of SIGN_OFF_TEAMS) {
      const matchingUser =
        users.find((u) => u.role === team) ?? leadUser;
      if (matchingUser) {
        await prisma.signOff.create({
          data: {
            incidentId: created.id,
            userId: matchingUser.id,
            team,
            status: "PENDING",
          },
        });
      }
    }

    return NextResponse.json({ incident: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/incidents error:", error);
    return NextResponse.json(
      { error: "Failed to create incident" },
      { status: 500 }
    );
  }
}
