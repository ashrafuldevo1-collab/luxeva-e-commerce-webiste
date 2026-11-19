// ─────────────────────────────────────────────────────────────
// PATCH /api/admin/returns/[id] — move return through lifecycle.
// COMPLETED: restore stock, refund (order + payments → REFUNDED).
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminReturnPatchSchema } from "@/lib/validation";
import type { ReturnRequestDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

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
  const existing = await db.returnRequest.findUnique({
    where: { id },
    include: { order: { include: { items: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Return request not found" }, { status: 404 });
  }

  const parsed = adminReturnPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const input = parsed.data;

  const becomesCompleted =
    input.status === "COMPLETED" && existing.status !== "COMPLETED";

  const updated = await db.$transaction(async (tx) => {
    const rr = await tx.returnRequest.update({
      where: { id },
      data: {
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.adminNote !== undefined ? { adminNote: input.adminNote || null } : {}),
        ...(input.refundAmount !== undefined ? { refundAmount: input.refundAmount } : {}),
      },
    });

    if (becomesCompleted) {
      // Restore stock for each order item (variant matched by size+color)
      for (const item of existing.order.items) {
        if (!item.productId) continue;
        const variant = await tx.productVariant.findFirst({
          where: { productId: item.productId, size: item.size, color: item.color },
        });
        if (variant) {
          await tx.productVariant.update({
            where: { id: variant.id },
            data: { stock: { increment: item.qty } },
          });
        }
      }
      // Mark order refunded (keep DELIVERED status)
      await tx.order.update({
        where: { id: existing.orderId },
        data: { paymentStatus: "REFUNDED" },
      });
      await tx.payment.updateMany({
        where: { orderId: existing.orderId, status: { not: "REFUNDED" } },
        data: { status: "REFUNDED" },
      });
    }

    return rr;
  });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "RETURN_UPDATE",
      entity: "ReturnRequest",
      entityId: id,
      meta: JSON.stringify({
        orderNumber: existing.order.orderNumber,
        status: `${existing.status}→${updated.status}`,
        refundAmount: updated.refundAmount,
      }),
    },
  });

  const dto: ReturnRequestDTO = {
    id: updated.id,
    orderId: updated.orderId,
    reason: updated.reason,
    details: updated.details,
    status: updated.status as ReturnRequestDTO["status"],
    refundAmount: updated.refundAmount,
    adminNote: updated.adminNote,
    createdAt: updated.createdAt.toISOString(),
  };
  return NextResponse.json({ returnRequest: dto });
}
