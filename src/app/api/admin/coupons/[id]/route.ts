// ─────────────────────────────────────────────────────────────
// PATCH / DELETE /api/admin/coupons/[id]
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminCouponSchema } from "@/lib/validation";
import type { CouponDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

function toCouponDTO(c: {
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
}): CouponDTO {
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

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const existing = await db.coupon.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
  }

  const parsed = adminCouponSchema.partial().safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const input = parsed.data;

  const data: Record<string, unknown> = {};
  if (input.code !== undefined) data.code = input.code;
  if (input.type !== undefined) data.type = input.type;
  if (input.value !== undefined) data.value = input.value;
  if (input.minOrder !== undefined) data.minOrder = input.minOrder;
  if (input.maxUses !== undefined) data.maxUses = input.maxUses;
  if (input.isActive !== undefined) data.isActive = input.isActive;
  if ("startsAt" in input) {
    if (input.startsAt === null || input.startsAt === "") data.startsAt = null;
    else if (input.startsAt !== undefined) {
      const d = new Date(input.startsAt);
      if (Number.isNaN(d.getTime())) {
        return NextResponse.json({ error: "Invalid startsAt date" }, { status: 400 });
      }
      data.startsAt = d;
    }
  }
  if ("expiresAt" in input) {
    if (input.expiresAt === null || input.expiresAt === "") data.expiresAt = null;
    else if (input.expiresAt !== undefined) {
      const d = new Date(input.expiresAt);
      if (Number.isNaN(d.getTime())) {
        return NextResponse.json({ error: "Invalid expiresAt date" }, { status: 400 });
      }
      data.expiresAt = d;
    }
  }

  try {
    const coupon = await db.coupon.update({ where: { id }, data: data as never });

    await db.activityLog.create({
      data: {
        actorType: "ADMIN",
        actorId: guard.admin.id,
        actorName: guard.admin.name,
        action: "COUPON_UPDATE",
        entity: "Coupon",
        entityId: id,
        meta: JSON.stringify({ code: coupon.code }),
      },
    });

    return NextResponse.json({ coupon: toCouponDTO(coupon) });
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

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const existing = await db.coupon.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
  }

  await db.coupon.delete({ where: { id } });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "COUPON_DELETE",
      entity: "Coupon",
      entityId: id,
      meta: JSON.stringify({ code: existing.code }),
    },
  });

  return NextResponse.json({ ok: true });
}
