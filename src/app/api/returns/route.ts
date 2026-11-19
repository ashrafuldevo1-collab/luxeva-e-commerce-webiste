// ─────────────────────────────────────────────────────────────
// POST /api/returns — customer requests a return
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sameOrigin } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { returnRequestSchema } from "@/lib/validation";
import type { ReturnRequestDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!rateLimit(`return:${clientIp(req)}`, 5, 60 * 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please try later." }, { status: 429 });
  }

  const parsed = returnRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const orderNumber = parsed.data.orderNumber.trim();
  const phone = parsed.data.phone.trim();

  const order = await db.order.findUnique({
    where: { orderNumber },
    include: { returnRequests: true },
  });

  if (!order) {
    return NextResponse.json({ error: "No order found" }, { status: 404 });
  }
  if (order.phone.trim() !== phone) {
    return NextResponse.json({ error: "Phone does not match this order" }, { status: 403 });
  }
  if (order.status !== "DELIVERED" && order.status !== "SHIPPED") {
    return NextResponse.json(
      { error: "Returns can only be requested for shipped or delivered orders" },
      { status: 400 }
    );
  }
  const activeReturn = order.returnRequests.find((r) => r.status !== "REJECTED");
  if (activeReturn) {
    return NextResponse.json(
      { error: "A return request already exists for this order" },
      { status: 409 }
    );
  }

  const returnRequest = await db.returnRequest.create({
    data: {
      orderId: order.id,
      reason: parsed.data.reason,
      details: parsed.data.details || null,
      status: "REQUESTED",
    },
  });

  const dto: ReturnRequestDTO = {
    id: returnRequest.id,
    orderId: returnRequest.orderId,
    reason: returnRequest.reason,
    details: returnRequest.details,
    status: returnRequest.status as ReturnRequestDTO["status"],
    refundAmount: returnRequest.refundAmount,
    adminNote: returnRequest.adminNote,
    createdAt: returnRequest.createdAt.toISOString(),
  };

  return NextResponse.json({ returnRequest: dto }, { status: 201 });
}
