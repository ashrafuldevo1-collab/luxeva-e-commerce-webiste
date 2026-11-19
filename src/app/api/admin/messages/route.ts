// ─────────────────────────────────────────────────────────────
// GET /api/admin/messages — contact inbox (desc)
// ─────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import type { ContactMessageDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const rows = await db.contactMessage.findMany({ orderBy: { createdAt: "desc" } });

  const messages: ContactMessageDTO[] = rows.map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    subject: m.subject,
    message: m.message,
    isRead: m.isRead,
    createdAt: m.createdAt.toISOString(),
  }));

  return NextResponse.json({ messages });
}
