// ─────────────────────────────────────────────────────────────
// GET /api/admin/activity — audit log (?limit=50, desc)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import type { ActivityLogDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const limitRaw = Number(req.nextUrl.searchParams.get("limit") ?? 50);
  const limit = Math.min(200, Math.max(1, Math.trunc(Number.isFinite(limitRaw) ? limitRaw : 50)));

  const rows = await db.activityLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  const logs: ActivityLogDTO[] = rows.map((l) => ({
    id: l.id,
    actorType: l.actorType,
    actorName: l.actorName,
    action: l.action,
    entity: l.entity,
    entityId: l.entityId,
    meta: l.meta,
    createdAt: l.createdAt.toISOString(),
  }));

  return NextResponse.json({ logs });
}
