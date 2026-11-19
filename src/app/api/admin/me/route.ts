// ─────────────────────────────────────────────────────────────
// GET /api/admin/me — current admin session
// ─────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  return NextResponse.json({ admin: guard.admin });
}
