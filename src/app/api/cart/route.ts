// ─────────────────────────────────────────────────────────────
// /api/cart — server-backed cart (cookie token)
// GET / POST (add) / PATCH (update qty) / DELETE (line or all)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, getOrCreateCartToken, sameOrigin } from "@/lib/auth";
import { addToCartSchema, updateCartSchema } from "@/lib/validation";
import type { CartDTO, CartLineDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

async function findCartByToken(token: string) {
  let cart = await db.cart.findUnique({
    where: { token },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: {
          product: {
            include: {
              images: { orderBy: { sort: "asc" } },
              variants: true,
            },
          },
        },
      },
    },
  });
  if (!cart) {
    cart = await db.cart.create({
      data: { token },
      include: {
        items: {
          orderBy: { id: "asc" },
          include: {
            product: {
              include: {
                images: { orderBy: { sort: "asc" } },
                variants: true,
              },
            },
          },
        },
      },
    });
  }
  return cart;
}

/** Build CartDTO from a cart row; silently drops (and deletes) dead lines. */
async function buildCartDTO(cartId: string): Promise<CartDTO> {
  const cart = await db.cart.findUnique({
    where: { id: cartId },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: {
          product: {
            include: {
              images: { orderBy: { sort: "asc" } },
              variants: true,
            },
          },
        },
      },
    },
  });
  if (!cart) {
    return { id: "", items: [], count: 0, subtotal: 0 };
  }

  const items: CartLineDTO[] = [];
  const droppedIds: string[] = [];
  let subtotal = 0;
  let count = 0;

  for (const line of cart.items) {
    const p = line.product;
    if (!p || !p.isActive) {
      droppedIds.push(line.id);
      continue;
    }
    const variant = p.variants.find((v) => v.size === line.size && v.color === line.color);
    if (!variant) {
      droppedIds.push(line.id);
      continue;
    }
    const unitPrice = round2((p.salePrice ?? p.price) + variant.priceDelta);
    const lineTotal = round2(unitPrice * line.qty);
    subtotal = round2(subtotal + lineTotal);
    count += line.qty;
    items.push({
      id: line.id,
      productId: p.id,
      qty: line.qty,
      size: line.size,
      color: line.color,
      unitPrice,
      lineTotal,
      product: {
        id: p.id,
        slug: p.slug,
        nameEn: p.nameEn,
        nameBn: p.nameBn,
        images: p.images.map((i) => ({ url: i.url })),
      },
    });
  }

  if (droppedIds.length > 0) {
    await db.cartItem.deleteMany({ where: { id: { in: droppedIds } } });
  }

  return { id: cart.id, items, count, subtotal };
}

// ── GET ──
export async function GET() {
  const token = await getOrCreateCartToken();
  const cart = await findCartByToken(token);

  const customer = await getSessionUser("CUSTOMER");
  if (customer && !cart.customerId) {
    await db.cart.update({ where: { id: cart.id }, data: { customerId: customer.id } });
  }

  const dto = await buildCartDTO(cart.id);
  return NextResponse.json(dto);
}

// ── POST: add to cart ──
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = addToCartSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const { productId, size, color, qty } = parsed.data;

  const product = await db.product.findUnique({
    where: { id: productId },
    include: { variants: true },
  });
  if (!product || !product.isActive) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const variant = product.variants.find((v) => v.size === size && v.color === color);
  if (!variant) {
    return NextResponse.json({ error: "Selected size/color is unavailable" }, { status: 400 });
  }

  const token = await getOrCreateCartToken();
  const cart = await findCartByToken(token);
  const customer = await getSessionUser("CUSTOMER");
  if (customer && !cart.customerId) {
    await db.cart.update({ where: { id: cart.id }, data: { customerId: customer.id } });
  }

  const existing = await db.cartItem.findFirst({
    where: { cartId: cart.id, productId, size, color },
  });

  const currentQty = existing?.qty ?? 0;
  const newQty = Math.min(currentQty + qty, variant.stock);

  if (variant.stock < currentQty + qty) {
    return NextResponse.json(
      { error: `Insufficient stock — only ${variant.stock} left` },
      { status: 400 }
    );
  }

  if (existing) {
    await db.cartItem.update({ where: { id: existing.id }, data: { qty: newQty } });
  } else {
    await db.cartItem.create({
      data: { cartId: cart.id, productId, size, color, qty, variantId: variant.id },
    });
  }

  const dto = await buildCartDTO(cart.id);
  return NextResponse.json(dto, { status: 201 });
}

// ── PATCH: update line qty ──
export async function PATCH(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = updateCartSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const { lineId, qty } = parsed.data;

  const token = await getOrCreateCartToken();
  const cart = await findCartByToken(token);

  const line = await db.cartItem.findFirst({
    where: { id: lineId, cartId: cart.id },
    include: { product: { include: { variants: true } } },
  });
  if (!line) {
    return NextResponse.json({ error: "Cart line not found" }, { status: 404 });
  }

  if (qty === 0) {
    await db.cartItem.delete({ where: { id: line.id } });
    const dto = await buildCartDTO(cart.id);
    return NextResponse.json(dto);
  }

  if (!line.product || !line.product.isActive) {
    await db.cartItem.delete({ where: { id: line.id } });
    const dto = await buildCartDTO(cart.id);
    return NextResponse.json(dto);
  }

  const variant = line.product.variants.find(
    (v) => v.size === line.size && v.color === line.color
  );
  if (!variant) {
    return NextResponse.json({ error: "Selected size/color is unavailable" }, { status: 400 });
  }
  if (variant.stock < qty) {
    return NextResponse.json(
      { error: `Insufficient stock — only ${variant.stock} left` },
      { status: 400 }
    );
  }

  await db.cartItem.update({ where: { id: line.id }, data: { qty } });
  const dto = await buildCartDTO(cart.id);
  return NextResponse.json(dto);
}

// ── DELETE: one line (?lineId=) or all lines ──
export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const token = await getOrCreateCartToken();
  const cart = await findCartByToken(token);

  const lineId = req.nextUrl.searchParams.get("lineId");
  if (lineId) {
    await db.cartItem.deleteMany({ where: { id: lineId, cartId: cart.id } });
  } else {
    await db.cartItem.deleteMany({ where: { cartId: cart.id } });
  }

  const dto = await buildCartDTO(cart.id);
  return NextResponse.json(dto);
}
