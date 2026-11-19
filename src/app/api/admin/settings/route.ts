// ─────────────────────────────────────────────────────────────
// GET + PUT /api/admin/settings — CMS settings management
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { settingsPutSchema } from "@/lib/validation";
import { parseJson } from "@/lib/format";

export const dynamic = "force-dynamic";

const KEY_RE = /^[a-z0-9.\-]+$/i;

function readAllSettings(): Promise<Record<string, unknown>> {
  return db.websiteSettings
    .findMany({ orderBy: { key: "asc" } })
    .then((rows) => {
      const settings: Record<string, unknown> = {};
      for (const row of rows) {
        settings[row.key] = parseJson<unknown>(row.value, row.value);
      }
      return settings;
    });
}

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  return NextResponse.json({ settings: await readAllSettings() });
}

export async function PUT(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = settingsPutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const body = parsed.data.settings as Record<string, unknown>;
  const keys = Object.keys(body);

  // Validate every key before writing anything
  for (const key of keys) {
    if (!KEY_RE.test(key)) {
      return NextResponse.json({ error: `Invalid settings key: ${key}` }, { status: 400 });
    }
  }

  for (const key of keys) {
    const value = JSON.stringify(body[key]);
    await db.websiteSettings.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
  }

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "SETTINGS_UPDATE",
      entity: "WebsiteSettings",
      entityId: null,
      meta: JSON.stringify({ keys }),
    },
  });

  return NextResponse.json({ settings: await readAllSettings() });
}
