// ─────────────────────────────────────────────────────────────
// GET /api/settings — public CMS settings (parsed JSON object)
// ─────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parseJson } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db.websiteSettings.findMany({ orderBy: { key: "asc" } });
  const settings: Record<string, unknown> = {};
  for (const row of rows) {
    settings[row.key] = parseJson<unknown>(row.value, row.value);
  }
  return NextResponse.json({ settings });
}
