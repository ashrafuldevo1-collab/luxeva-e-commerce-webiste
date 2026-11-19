// ─────────────────────────────────────────────────────────────
// GET /api/admin/returns — list with order info (?status=)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import type { ReturnRequestDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const status = req.nextUrl.searchParams.get("status")?.trim() ?? "";
  const valid = ["REQUESTED", "APPROVED", "REJECTED", "COMPLETED"];
  const where = status && valid.includes(status) ? { status } : {};

  const rows = await db.returnRequest.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { order: { select: { orderNumber: true, fullName: true } } },
  });

  const returns = rows.map((r) => ({
    id: r.id,
    orderId: r.orderId,
    reason: r.reason,
    details: r.details,
    status: r.status as ReturnRequestDTO["status"],
    refundAmount: r.refundAmount,
    adminNote: r.adminNote,
    createdAt: r.createdAt.toISOString(),
    order: { orderNumber: r.order.orderNumber, fullName: r.order.fullName },
  }));

  return NextResponse.json({ returns });
}
