// ─────────────────────────────────────────────────────────────
// GET /api/admin/newsletter — subscriber list (desc)
// ─────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const subscribers = await db.newsletterSubscriber.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    subscribers: subscribers.map((s) => ({
      id: s.id,
      email: s.email,
      isActive: s.isActive,
      createdAt: s.createdAt.toISOString(),
    })),
  });
}
