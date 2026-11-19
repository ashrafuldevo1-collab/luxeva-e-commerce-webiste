// ─────────────────────────────────────────────────────────────
// POST /api/coupons/validate — check a coupon against a subtotal
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sameOrigin } from "@/lib/auth";
import { couponValidateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = couponValidateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const code = parsed.data.code.toUpperCase();
  const subtotal = parsed.data.subtotal;
  const now = new Date();

  const coupon = await db.coupon.findUnique({ where: { code } });

  const valid =
    !!coupon &&
    coupon.isActive &&
    (!coupon.startsAt || coupon.startsAt.getTime() <= now.getTime()) &&
    (!coupon.expiresAt || coupon.expiresAt.getTime() >= now.getTime()) &&
    subtotal >= coupon.minOrder &&
    (coupon.maxUses === 0 || coupon.usedCount < coupon.maxUses);

  if (!coupon || !valid) {
    return NextResponse.json({ valid: false });
  }

  const discount =
    coupon.type === "PERCENT"
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.min(coupon.value, subtotal);

  return NextResponse.json({ valid: true, code: coupon.code, discount: Math.min(discount, subtotal) });
}
