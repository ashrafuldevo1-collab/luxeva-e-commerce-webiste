// ─────────────────────────────────────────────────────────────
// GET + PATCH /api/admin/orders/[id] — detail & status management
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminOrderPatchSchema } from "@/lib/validation";
import type { OrderDTO, PaymentDTO, ReturnRequestDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

const orderInclude = {
  items: { orderBy: { id: "asc" as const } },
  payments: { orderBy: { createdAt: "asc" as const } },
  returnRequests: { orderBy: { createdAt: "desc" as const } },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

function toOrderDTO(o: OrderRow): OrderDTO {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    customerId: o.customerId,
    email: o.email,
    fullName: o.fullName,
    phone: o.phone,
    addressLine: o.addressLine,
    city: o.city,
    postalCode: o.postalCode,
    notes: o.notes,
    subtotal: o.subtotal,
    discount: o.discount,
    shippingCost: o.shippingCost,
    tax: o.tax,
    total: o.total,
    currency: o.currency,
    couponCode: o.couponCode,
    paymentMethod: o.paymentMethod as OrderDTO["paymentMethod"],
    paymentStatus: o.paymentStatus as OrderDTO["paymentStatus"],
    status: o.status as OrderDTO["status"],
    shippingMethod: o.shippingMethod,
    trackingNote: o.trackingNote,
    paidAt: o.paidAt ? o.paidAt.toISOString() : null,
    deliveredAt: o.deliveredAt ? o.deliveredAt.toISOString() : null,
    cancelledAt: o.cancelledAt ? o.cancelledAt.toISOString() : null,
    cancelReason: o.cancelReason,
    createdAt: o.createdAt.toISOString(),
    items: o.items.map((i) => ({
      id: i.id,
      productId: i.productId,
      nameEn: i.nameEn,
      nameBn: i.nameBn,
      image: i.image,
      size: i.size,
      color: i.color,
      price: i.price,
      qty: i.qty,
    })),
    payments: o.payments.map(
      (p): PaymentDTO => ({
        id: p.id,
        method: p.method,
        provider: p.provider,
        status: p.status,
        amount: p.amount,
        transactionId: p.transactionId,
        senderNumber: p.senderNumber,
        verifiedAt: p.verifiedAt ? p.verifiedAt.toISOString() : null,
        notes: p.notes,
        createdAt: p.createdAt.toISOString(),
      })
    ),
    returns: o.returnRequests.map(
      (r): ReturnRequestDTO => ({
        id: r.id,
        orderId: r.orderId,
        reason: r.reason,
        details: r.details,
        status: r.status as ReturnRequestDTO["status"],
        refundAmount: r.refundAmount,
        adminNote: r.adminNote,
        createdAt: r.createdAt.toISOString(),
      })
    ),
  };
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { id } = await params;
  const order = await db.order.findUnique({ where: { id }, include: orderInclude });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  return NextResponse.json({ order: toOrderDTO(order) });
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

  const parsed = adminOrderPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const input = parsed.data;
  const now = new Date();

  const logInfo = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: { items: true, payments: true },
    });
    if (!order) return null;

    const data: Prisma.OrderUpdateInput = {};
    const statusFields: Prisma.OrderUpdateInput = {};
    let fromStatus = order.status;
    let toStatus = order.status;

    // ── Status transitions with side effects ──
    if (input.status && input.status !== order.status) {
      const to = input.status;
      statusFields.status = to;
      toStatus = to;

      if (to === "DELIVERED") {
        statusFields.deliveredAt = now;
        if (order.paymentMethod === "COD" && order.paymentStatus !== "PAID") {
          statusFields.paymentStatus = "PAID";
          statusFields.paidAt = order.paidAt ?? now;
          await tx.payment.updateMany({
            where: { orderId: order.id, status: { not: "VERIFIED" } },
            data: { status: "VERIFIED", verifiedAt: now, verifiedBy: guard.admin.id },
          });
        }
      }

      if (to === "CANCELLED") {
        statusFields.cancelledAt = now;
        statusFields.cancelReason = input.cancelReason ?? order.cancelReason ?? null;
        // Restore stock (only on first transition into CANCELLED)
        for (const item of order.items) {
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
        // Paid online payment → refund
        if (order.paymentStatus === "PAID" && order.paymentMethod !== "COD") {
          statusFields.paymentStatus = "REFUNDED";
          await tx.payment.updateMany({
            where: { orderId: order.id, status: { not: "REFUNDED" } },
            data: { status: "REFUNDED" },
          });
        }
      }
    } else if (input.cancelReason !== undefined) {
      statusFields.cancelReason = input.cancelReason;
    }

    Object.assign(data, statusFields);

    // ── Payment status transitions (body wins over status side effects) ──
    if (input.paymentStatus) {
      const to = input.paymentStatus;
      if (to === "PAID" && order.paymentStatus !== "PAID") {
        data.paymentStatus = "PAID";
        data.paidAt = order.paidAt ?? now;
        await tx.payment.updateMany({
          where: { orderId: order.id, status: { in: ["PENDING", "AWAITING_VERIFICATION"] } },
          data: { status: "VERIFIED", verifiedAt: now, verifiedBy: guard.admin.id },
        });
        // COD collected while still PENDING → confirm the order
        if (order.status === "PENDING" && !input.status) {
          data.status = "CONFIRMED";
          toStatus = "CONFIRMED";
        }
      } else if (to === "FAILED") {
        data.paymentStatus = "FAILED";
        await tx.payment.updateMany({
          where: { orderId: order.id, status: { in: ["PENDING", "AWAITING_VERIFICATION"] } },
          data: { status: "FAILED" },
        });
      } else if (to === "REFUNDED") {
        data.paymentStatus = "REFUNDED";
        await tx.payment.updateMany({
          where: { orderId: order.id, status: { not: "REFUNDED" } },
          data: { status: "REFUNDED" },
        });
      } else {
        data.paymentStatus = to;
      }
    }

    if (input.trackingNote !== undefined) data.trackingNote = input.trackingNote;

    await tx.order.update({ where: { id: order.id }, data });
    return { orderNumber: order.orderNumber, from: fromStatus, to: toStatus };
  });

  if (!logInfo) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "ORDER_UPDATE",
      entity: "Order",
      entityId: id,
      meta: JSON.stringify({
        orderNumber: logInfo.orderNumber,
        status: `${logInfo.from}→${logInfo.to}`,
      }),
    },
  });

  const full = await db.order.findUnique({ where: { id }, include: orderInclude });
  return NextResponse.json({ order: toOrderDTO(full!) });
}
