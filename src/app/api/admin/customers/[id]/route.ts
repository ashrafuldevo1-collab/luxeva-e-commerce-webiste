// ─────────────────────────────────────────────────────────────
// GET + PATCH /api/admin/customers/[id]
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminCustomerPatchSchema } from "@/lib/validation";
import type { OrderDTO, PaymentDTO, PublicCustomerDTO, ReturnRequestDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

function toPublicCustomer(c: {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  status: string;
  createdAt: Date;
}): PublicCustomerDTO {
  return {
    id: c.id,
    email: c.email,
    name: c.name,
    phone: c.phone,
    status: c.status,
    createdAt: c.createdAt.toISOString(),
  };
}

function toOrderDTO(o: {
  id: string;
  orderNumber: string;
  customerId: string | null;
  email: string;
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string | null;
  notes: string | null;
  subtotal: number;
  discount: number;
  shippingCost: number;
  tax: number;
  total: number;
  currency: string;
  couponCode: string | null;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  shippingMethod: string;
  trackingNote: string | null;
  paidAt: Date | null;
  deliveredAt: Date | null;
  cancelledAt: Date | null;
  cancelReason: string | null;
  createdAt: Date;
  items: { id: string; productId: string | null; nameEn: string; nameBn: string; image: string | null; size: string; color: string; price: number; qty: number }[];
  payments: { id: string; method: string; provider: string | null; status: string; amount: number; transactionId: string | null; senderNumber: string | null; verifiedAt: Date | null; notes: string | null; createdAt: Date }[];
  returnRequests?: { id: string; orderId: string; reason: string; details: string | null; status: string; refundAmount: number | null; adminNote: string | null; createdAt: Date }[];
}): OrderDTO {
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
    returns: o.returnRequests?.map(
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

// ── GET: customer detail with addresses + orders ──
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { id } = await params;
  const customer = await db.customer.findUnique({
    where: { id },
    include: { addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] } },
  });
  if (!customer) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const orders = await db.order.findMany({
    where: { customerId: id },
    orderBy: { createdAt: "desc" },
    include: { items: { orderBy: { id: "asc" } }, payments: { orderBy: { createdAt: "asc" } } },
  });

  const orderAgg = await db.order.aggregate({
    where: { customerId: id, status: { not: "CANCELLED" } },
    _count: { _all: true },
    _sum: { total: true },
  });

  return NextResponse.json({
    customer: {
      ...toPublicCustomer(customer),
      addresses: customer.addresses.map((a) => ({
        id: a.id,
        label: a.label,
        fullName: a.fullName,
        phone: a.phone,
        addressLine: a.addressLine,
        city: a.city,
        postalCode: a.postalCode,
        isDefault: a.isDefault,
      })),
      orderCount: orderAgg._count._all,
      totalSpent: orderAgg._sum.total ?? 0,
    },
    orders: orders.map(toOrderDTO),
  });
}

// ── PATCH: set status (BLOCKED also kills sessions) ──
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
  const existing = await db.customer.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const parsed = adminCustomerPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const updated = await db.$transaction(async (tx) => {
    const customer = await tx.customer.update({
      where: { id },
      data: { status: parsed.data.status },
    });
    if (parsed.data.status === "BLOCKED") {
      await tx.session.deleteMany({ where: { customerId: id } });
    }
    return customer;
  });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "CUSTOMER_UPDATE",
      entity: "Customer",
      entityId: id,
      meta: JSON.stringify({ email: updated.email, status: updated.status }),
    },
  });

  return NextResponse.json({ customer: toPublicCustomer(updated) });
}
