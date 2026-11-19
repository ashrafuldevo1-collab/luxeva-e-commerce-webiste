// ─────────────────────────────────────────────────────────────
// POST /api/admin/logout — end admin session
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { destroySession, sameOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await destroySession("ADMIN");
  return NextResponse.json({ ok: true });
}
