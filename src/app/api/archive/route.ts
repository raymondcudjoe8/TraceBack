import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeIncidentMetrics } from "@/lib/metrics";
import { parseJsonArray, type FiveWhyItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim().toLowerCase() ?? "";
    const severity = searchParams.get("severity") ?? "ALL";
    const category = searchParams.get("category") ?? "ALL";
    const service = searchParams.get("service")?.trim().toLowerCase() ?? "";
    const status = searchParams.get("status") ?? "FINALIZED_FIRST";
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const incidents = await prisma.incident.findMany({
      where: {
        ...(severity !== "ALL" ? { severity } : {}),
        ...(category !== "ALL" ? { rootCauseCategory: category } : {}),
        ...(status === "FINALIZED"
          ? { status: "FINALIZED" }
          : status !== "ALL" && status !== "FINALIZED_FIRST"
            ? { status }
            : {}),
        ...(from || to
          ? {
              occurredAt: {
                ...(from ? { gte: new Date(from) } : {}),
                ...(to ? { lte: new Date(`${to}T23:59:59Z`) } : {}),
              },
            }
          : {}),
      },
      include: {
        lead: true,
        actionItems: {
          select: { id: true, title: true, status: true, priority: true },
        },
        timelineEvents: {
          select: { id: true, description: true, source: true },
        },
      },
      orderBy: { occurredAt: "desc" },
    });

    const parsed = incidents
      .map((inc) => {
        const affectedServices = parseJsonArray<string>(inc.affectedServices);
        const fiveWhys = parseJsonArray<FiveWhyItem>(inc.fiveWhys);
        const metrics = computeIncidentMetrics(
          inc.occurredAt,
          inc.detectedAt,
          inc.resolvedAt
        );
        return {
          ...inc,
          affectedServices,
          fiveWhys,
          metrics,
          verifiedActionCount: inc.actionItems.filter((a) => a.status === "VERIFIED")
            .length,
          totalActionCount: inc.actionItems.length,
        };
      })
      .filter((inc) => {
        if (service && !inc.affectedServices.some((s) => s.toLowerCase().includes(service))) {
          return false;
        }
        if (!q) return true;

        const searchableText = [
          inc.incidentKey,
          inc.title,
          inc.rootCauseCategory,
          inc.executiveSummary,
          inc.userImpact,
          inc.primaryRootCause,
          inc.contributingFactors,
          inc.wentWell,
          inc.couldBeImproved,
          ...inc.affectedServices,
          ...inc.fiveWhys.map((w) => `${w.question} ${w.answer}`),
          ...inc.timelineEvents.map((t) => `${t.source} ${t.description}`),
          ...inc.actionItems.map((a) => a.title),
        ]
          .join(" ")
          .toLowerCase();

        return searchableText.includes(q);
      });

    // Aggregate recurring failure patterns across filtered incidents
    const byCategory: Record<string, number> = {};
    const byService: Record<string, number> = {};
    const bySeverity: Record<string, number> = {};
    let mttrSum = 0;
    let mttrCount = 0;

    for (const inc of parsed) {
      byCategory[inc.rootCauseCategory] =
        (byCategory[inc.rootCauseCategory] ?? 0) + 1;
      bySeverity[inc.severity] = (bySeverity[inc.severity] ?? 0) + 1;
      for (const svc of inc.affectedServices) {
        byService[svc] = (byService[svc] ?? 0) + 1;
      }
      if (inc.metrics.mttrMinutes !== null) {
        mttrSum += inc.metrics.mttrMinutes;
        mttrCount += 1;
      }
    }

    const topCategories = Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));

    const topServices = Object.entries(byService)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));

    return NextResponse.json({
      incidents: parsed,
      analytics: {
        totalCount: parsed.length,
        finalizedCount: parsed.filter((i) => i.status === "FINALIZED").length,
        avgMttrMinutes: mttrCount > 0 ? Math.round(mttrSum / mttrCount) : null,
        topCategories,
        topServices,
        bySeverity,
      },
    });
  } catch (error) {
    console.error("GET /api/archive error:", error);
    return NextResponse.json(
      { error: "Failed to search archive" },
      { status: 500 }
    );
  }
}
