// ─────────────────────────────────────────────────────────────
// POST /api/admin/login — admin authentication
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession, verifyPassword, sameOrigin } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { adminLoginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!rateLimit(`admin-login:${clientIp(req)}`, 10, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please try later." }, { status: 429 });
  }

  const parsed = adminLoginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;
  const admin = await db.adminUser.findUnique({ where: { email } });

  if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }
  if (!admin.isActive) {
    return NextResponse.json({ error: "Account disabled" }, { status: 403 });
  }

  await createSession("ADMIN", admin.id, process.env.NODE_ENV === "production");
  await db.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      actorName: admin.name,
      action: "ADMIN_LOGIN",
      entity: "AdminUser",
      entityId: admin.id,
      meta: JSON.stringify({ email: admin.email }),
    },
  });

  return NextResponse.json({ admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } });
}
