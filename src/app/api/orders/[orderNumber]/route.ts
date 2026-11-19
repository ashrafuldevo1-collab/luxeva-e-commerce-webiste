// ─────────────────────────────────────────────────────────────
// GET /api/orders/[orderNumber] — owner-customer order detail
// ─────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import type { OrderDTO, ReturnRequestDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

type OrderRow = {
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
  items: {
    id: string;
    productId: string | null;
    nameEn: string;
    nameBn: string;
    image: string | null;
    size: string;
    color: string;
    price: number;
    qty: number;
  }[];
  payments: {
    id: string;
    method: string;
    provider: string | null;
    status: string;
    amount: number;
    transactionId: string | null;
    senderNumber: string | null;
    verifiedAt: Date | null;
    notes: string | null;
    createdAt: Date;
  }[];
  returnRequests: {
    id: string;
    orderId: string;
    reason: string;
    details: string | null;
    status: string;
    refundAmount: number | null;
    adminNote: string | null;
    createdAt: Date;
  }[];
};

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
    payments: o.payments.map((p) => ({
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
    })),
    returns: o.returnRequests.map((r) => ({
      id: r.id,
      orderId: r.orderId,
      reason: r.reason,
      details: r.details,
      status: r.status as ReturnRequestDTO["status"],
      refundAmount: r.refundAmount,
      adminNote: r.adminNote,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await params;

  const order = await db.order.findUnique({
    where: { orderNumber },
    include: {
      items: { orderBy: { id: "asc" } },
      payments: { orderBy: { createdAt: "asc" } },
      returnRequests: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const customer = await getSessionUser("CUSTOMER");
  if (!customer || order.customerId !== customer.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ order: toOrderDTO(order) });
}
