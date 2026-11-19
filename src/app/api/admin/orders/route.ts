// ─────────────────────────────────────────────────────────────
// GET /api/admin/orders — search/filter orders (paged)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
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

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const status = sp.get("status")?.trim() ?? "";
  const paymentStatus = sp.get("paymentStatus")?.trim() ?? "";
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const pageSize = 20;

  const where: Prisma.OrderWhereInput = {};
  if (q) {
    where.OR = [
      { orderNumber: { contains: q } },
      { phone: { contains: q } },
      { email: { contains: q } },
    ];
  }
  if (status) where.status = status;
  if (paymentStatus) where.paymentStatus = paymentStatus;

  const total = await db.order.count({ where });
  const rows = await db.order.findMany({
    where,
    include: orderInclude,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return NextResponse.json({
    orders: rows.map(toOrderDTO),
    total,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  });
}
