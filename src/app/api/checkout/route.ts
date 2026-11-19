// ─────────────────────────────────────────────────────────────
// POST /api/checkout — place an order from the cart (one tx)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { CART_COOKIE, getSessionUser, sameOrigin } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { checkoutSchema } from "@/lib/validation";
import { getShopConfig } from "@/lib/server-settings";
import type { OrderDTO, OrderItemDTO, PaymentDTO, ReturnRequestDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function yyyymmdd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

type OrderFull = {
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
  returnRequests?: {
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

function toOrderDTO(o: OrderFull): OrderDTO {
  const items: OrderItemDTO[] = o.items.map((i) => ({
    id: i.id,
    productId: i.productId,
    nameEn: i.nameEn,
    nameBn: i.nameBn,
    image: i.image,
    size: i.size,
    color: i.color,
    price: i.price,
    qty: i.qty,
  }));
  const payments: PaymentDTO[] = (o.payments ?? []).map((p) => ({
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
  }));
  const returns: ReturnRequestDTO[] | undefined = o.returnRequests?.map((r) => ({
    id: r.id,
    orderId: r.orderId,
    reason: r.reason,
    details: r.details,
    status: r.status as ReturnRequestDTO["status"],
    refundAmount: r.refundAmount,
    adminNote: r.adminNote,
    createdAt: r.createdAt.toISOString(),
  }));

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
    items,
    payments,
    returns,
  };
}

class CheckoutError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!rateLimit(`checkout:${clientIp(req)}`, 10, 30 * 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please try later." }, { status: 429 });
  }

  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const input = parsed.data;

  const jar = await cookies();
  const token = jar.get(CART_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
  }

  const cart = await db.cart.findUnique({
    where: { token },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: {
          product: {
            include: { images: { orderBy: { sort: "asc" } }, variants: true },
          },
        },
      },
    },
  });
  if (!cart || cart.items.length === 0) {
    return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
  }

  const customer = await getSessionUser("CUSTOMER");
  const cfg = await getShopConfig();
  const now = new Date();

  try {
    const order = await db.$transaction(async (tx) => {
      // ── Source of truth: re-read the cart INSIDE the transaction ──
      const freshCart = await tx.cart.findUnique({
        where: { token },
        include: {
          items: {
            orderBy: { id: "asc" },
            include: {
              product: {
                include: { images: { orderBy: { sort: "asc" } }, variants: true },
              },
            },
          },
        },
      });
      if (!freshCart || freshCart.items.length === 0) {
        throw new CheckoutError("Your cart is empty", 400);
      }

      // ── Re-validate every line against live DB state ──
      const prepared: {
        productId: string;
        nameEn: string;
        nameBn: string;
        image: string | null;
        size: string;
        color: string;
        unit: number;
        qty: number;
        variantId: string;
      }[] = [];
      let subtotal = 0;

      for (const line of freshCart.items) {
        const p = line.product;
        if (!p || !p.isActive) {
          throw new CheckoutError("Some items in your cart are no longer available", 400);
        }
        const variant = p.variants.find((v) => v.size === line.size && v.color === line.color);
        if (!variant) {
          throw new CheckoutError(
            `Insufficient stock for ${p.nameEn} (${line.size}/${line.color})`,
            409
          );
        }
        if (variant.stock < line.qty) {
          throw new CheckoutError(
            `Insufficient stock for ${p.nameEn} (${line.size}/${line.color})`,
            409
          );
        }
        const unit = round2((p.salePrice ?? p.price) + variant.priceDelta);
        subtotal += unit * line.qty;
        prepared.push({
          productId: p.id,
          nameEn: p.nameEn,
          nameBn: p.nameBn,
          image: p.images[0]?.url ?? null,
          size: line.size,
          color: line.color,
          unit,
          qty: line.qty,
          variantId: variant.id,
        });
      }
      subtotal = round2(subtotal);

      // ── Coupon (same rules as /api/coupons/validate) ──
      let discount = 0;
      let couponCode: string | null = null;
      if (input.couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: input.couponCode.toUpperCase() },
        });
        if (
          coupon &&
          coupon.isActive &&
          (!coupon.startsAt || coupon.startsAt.getTime() <= now.getTime()) &&
          (!coupon.expiresAt || coupon.expiresAt.getTime() >= now.getTime()) &&
          subtotal >= coupon.minOrder &&
          (coupon.maxUses === 0 || coupon.usedCount < coupon.maxUses)
        ) {
          discount = round2(
            coupon.type === "PERCENT"
              ? Math.round((subtotal * coupon.value) / 100)
              : Math.min(coupon.value, subtotal)
          );
          discount = Math.min(discount, subtotal);
          couponCode = coupon.code;
        }
      }

      // ── Shipping & tax from settings ──
      const afterDiscount = Math.max(0, round2(subtotal - discount));
      const shippingCost =
        afterDiscount >= cfg.freeThreshold
          ? 0
          : input.shippingMethod === "EXPRESS"
            ? cfg.shippingExpress
            : cfg.shippingStandard;
      const tax = Math.round((afterDiscount * cfg.taxRate) / 100);
      const total = round2(afterDiscount + shippingCost + tax);

      // ── Order number (retry on collision) ──
      const datePart = yyyymmdd(now);
      let orderNumber = "";
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = `LXV-${datePart}-${Math.floor(1000 + Math.random() * 9000)}`;
        const exists = await tx.order.findUnique({ where: { orderNumber: candidate } });
        if (!exists) {
          orderNumber = candidate;
          break;
        }
      }
      if (!orderNumber) {
        throw new CheckoutError("Could not generate order number, please retry", 500);
      }

      const paymentStatus =
        input.paymentMethod === "COD" ? "PENDING" : "AWAITING_VERIFICATION";
      const provider =
        input.paymentMethod === "COD"
          ? "MANUAL"
          : input.paymentMethod === "ONLINE_BKASH"
            ? "BKASH"
            : input.paymentMethod === "ONLINE_SSLCOMMERZ"
              ? "SSLCOMMERZ"
              : "BANK";

      const created = await tx.order.create({
        data: {
          orderNumber,
          customerId: customer?.id ?? null,
          email: input.email,
          fullName: input.fullName,
          phone: input.phone,
          addressLine: input.addressLine,
          city: input.city,
          postalCode: input.postalCode || null,
          notes: input.notes || null,
          subtotal,
          discount,
          shippingCost,
          tax,
          total,
          currency: "BDT",
          couponCode,
          paymentMethod: input.paymentMethod,
          paymentStatus,
          status: "PENDING",
          shippingMethod: input.shippingMethod,
        },
      });

      await tx.orderItem.createMany({
        data: prepared.map((item) => ({
          orderId: created.id,
          productId: item.productId,
          nameEn: item.nameEn,
          nameBn: item.nameBn,
          image: item.image,
          size: item.size,
          color: item.color,
          price: item.unit,
          qty: item.qty,
        })),
      });

      await tx.payment.create({
        data: {
          orderId: created.id,
          method: input.paymentMethod,
          provider,
          status: paymentStatus,
          amount: total,
          transactionId: input.transactionId || null,
          senderNumber: input.senderNumber || null,
        },
      });

      // ── Stock + counters ──
      for (const item of prepared) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { decrement: item.qty } },
        });
        await tx.product.update({
          where: { id: item.productId },
          data: { soldCount: { increment: item.qty } },
        });
      }
      if (couponCode) {
        await tx.coupon.update({
          where: { code: couponCode },
          data: { usedCount: { increment: 1 } },
        });
      }

      // ── Clear cart ──
      await tx.cartItem.deleteMany({ where: { cartId: freshCart.id } });

      return created;
    });

    // ── Audit log (outside transaction) ──
    await db.activityLog.create({
      data: {
        actorType: "CUSTOMER",
        actorId: customer?.id ?? null,
        actorName: customer?.name ?? input.fullName,
        action: "CREATE_ORDER",
        entity: "Order",
        entityId: order.id,
        meta: JSON.stringify({ orderNumber: order.orderNumber, total: order.total }),
      },
    });

    const full = await db.order.findUnique({
      where: { id: order.id },
      include: { items: { orderBy: { id: "asc" } }, payments: true, returnRequests: true },
    });
    if (!full) {
      return NextResponse.json({ error: "Order could not be loaded" }, { status: 500 });
    }
    return NextResponse.json({ order: toOrderDTO(full) }, { status: 201 });
  } catch (e) {
    if (e instanceof CheckoutError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}
