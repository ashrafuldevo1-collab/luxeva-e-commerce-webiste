// ─────────────────────────────────────────────────────────────
// /api/admin/coupons — GET list + POST create
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminCouponSchema } from "@/lib/validation";
import type { CouponDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

type CouponRow = {
  id: string;
  code: string;
  type: string;
  value: number;
  minOrder: number;
  maxUses: number;
  usedCount: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
  createdAt: Date;
};

function toCouponDTO(c: CouponRow): CouponDTO {
  return {
    id: c.id,
    code: c.code,
    type: c.type as CouponDTO["type"],
    value: c.value,
    minOrder: c.minOrder,
    maxUses: c.maxUses,
    usedCount: c.usedCount,
    startsAt: c.startsAt ? c.startsAt.toISOString() : null,
    expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    isActive: c.isActive,
    createdAt: c.createdAt.toISOString(),
  };
}

function parseDate(raw: string | null | undefined): Date | null | "invalid" {
  if (raw === undefined || raw === null || raw === "") return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? "invalid" : d;
}

// ── GET ──
export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ coupons: coupons.map(toCouponDTO) });
}

// ── POST ──
export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = adminCouponSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const input = parsed.data;

  const startsAt = parseDate(input.startsAt);
  const expiresAt = parseDate(input.expiresAt);
  if (startsAt === "invalid" || expiresAt === "invalid") {
    return NextResponse.json({ error: "Invalid date format" }, { status: 400 });
  }

  try {
    const coupon = await db.coupon.create({
      data: {
        code: input.code,
        type: input.type,
        value: input.value,
        minOrder: input.minOrder,
        maxUses: input.maxUses,
        startsAt: startsAt as Date | null,
        expiresAt: expiresAt as Date | null,
        isActive: input.isActive,
      },
    });

    await db.activityLog.create({
      data: {
        actorType: "ADMIN",
        actorId: guard.admin.id,
        actorName: guard.admin.name,
        action: "COUPON_CREATE",
        entity: "Coupon",
        entityId: coupon.id,
        meta: JSON.stringify({ code: coupon.code, type: coupon.type, value: coupon.value }),
      },
    });

    return NextResponse.json({ coupon: toCouponDTO(coupon) }, { status: 201 });
  } catch (e) {
    if (
      typeof e === "object" &&
      e !== null &&
      "code" in e &&
      (e as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json({ error: "Coupon code already exists" }, { status: 409 });
    }
    throw e;
  }
}
