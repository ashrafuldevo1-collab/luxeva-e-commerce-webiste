// ─────────────────────────────────────────────────────────────
// GET /api/admin/stats — dashboard aggregate (AdminStatsDTO)
// ─────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import type { AdminStatsDTO, OrderDTO, ReturnRequestDTO, PaymentDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    salesAgg,
    todayAgg,
    totalOrders,
    pendingOrders,
    totalCustomers,
    totalProducts,
    activeProductsWithVariants,
    bestSellerRows,
    recentOrderRows,
    recentWindowOrders,
    statusGroups,
    pendingReviews,
    openReturns,
    unreadMessages,
    subscribers,
  ] = await Promise.all([
    db.order.aggregate({ where: { status: { not: "CANCELLED" } }, _sum: { total: true } }),
    db.order.aggregate({
      where: { status: { not: "CANCELLED" }, createdAt: { gte: startOfToday } },
      _sum: { total: true },
    }),
    db.order.count(),
    db.order.count({ where: { status: "PENDING" } }),
    db.customer.count(),
    db.product.count({ where: { isActive: true } }),
    db.product.findMany({
      where: { isActive: true },
      select: {
        id: true,
        slug: true,
        nameEn: true,
        nameBn: true,
        images: { orderBy: { sort: "asc" }, take: 1 },
        variants: { select: { stock: true } },
      },
    }),
    db.product.findMany({
      where: { isActive: true },
      orderBy: { soldCount: "desc" },
      take: 8,
      select: {
        id: true,
        slug: true,
        nameEn: true,
        nameBn: true,
        soldCount: true,
        price: true,
        images: { orderBy: { sort: "asc" }, take: 1 },
      },
    }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { items: { orderBy: { id: "asc" } }, payments: true },
    }),
    db.order.findMany({
      where: { status: { not: "CANCELLED" }, createdAt: { gte: new Date(startOfToday.getTime() - 13 * 864e5) } },
      select: { createdAt: true, total: true },
    }),
    db.order.groupBy({ by: ["status"], _count: { _all: true } }),
    db.review.count({ where: { isApproved: false } }),
    db.returnRequest.count({ where: { status: "REQUESTED" } }),
    db.contactMessage.count({ where: { isRead: false } }),
    db.newsletterSubscriber.count({ where: { isActive: true } }),
  ]);

  // Low stock: active products with total variant stock < 5
  const lowStockAll = activeProductsWithVariants
    .map((p) => ({ p, stock: p.variants.reduce((s, v) => s + v.stock, 0) }))
    .filter((x) => x.stock < 5)
    .sort((a, b) => a.stock - b.stock);

  const toOrderLite = (o: {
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
  }): OrderDTO => ({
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
  });

  // Revenue by day — last 14 days (including today), zero-filled
  const dayMap = new Map<string, { revenue: number; orders: number }>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(startOfToday);
    d.setDate(d.getDate() - i);
    dayMap.set(ymd(d), { revenue: 0, orders: 0 });
  }
  for (const o of recentWindowOrders) {
    const entry = dayMap.get(ymd(o.createdAt));
    if (entry) {
      entry.revenue = Math.round((entry.revenue + o.total) * 100) / 100;
      entry.orders += 1;
    }
  }
  const revenueByDay = Array.from(dayMap.entries()).map(([date, v]) => ({
    date,
    revenue: v.revenue,
    orders: v.orders,
  }));

  // Orders by status — canonical order with zero fill
  const statusCount = new Map<string, number>();
  for (const g of statusGroups) statusCount.set(g.status, g._count._all);
  const canonical = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
  const ordersByStatus = canonical.map((status) => ({
    status,
    count: statusCount.get(status) ?? 0,
  }));

  const stats: AdminStatsDTO = {
    totalSales: salesAgg._sum.total ?? 0,
    todayRevenue: todayAgg._sum.total ?? 0,
    totalOrders,
    pendingOrders,
    totalCustomers,
    totalProducts,
    lowStockCount: lowStockAll.length,
    lowStock: lowStockAll.slice(0, 8).map((x) => ({
      id: x.p.id,
      slug: x.p.slug,
      nameEn: x.p.nameEn,
      nameBn: x.p.nameBn,
      stock: x.stock,
      images: x.p.images.map((i) => ({ url: i.url })),
    })),
    bestSellers: bestSellerRows.map((p) => ({
      id: p.id,
      slug: p.slug,
      nameEn: p.nameEn,
      nameBn: p.nameBn,
      soldCount: p.soldCount,
      price: p.price,
      images: p.images.map((i) => ({ url: i.url })),
    })),
    recentOrders: recentOrderRows.map(toOrderLite),
    revenueByDay,
    ordersByStatus,
    pendingReviews,
    openReturns,
    unreadMessages,
    subscribers,
  };

  return NextResponse.json(stats);
}
