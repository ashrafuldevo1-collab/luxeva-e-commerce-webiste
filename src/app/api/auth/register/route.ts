// ─────────────────────────────────────────────────────────────
// POST /api/auth/register — customer signup
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import {
  CART_COOKIE,
  createSession,
  hashPassword,
  sameOrigin,
} from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";
import type { PublicCustomerDTO } from "@/lib/types";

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

/** Attach the guest cart (by cookie token) to the newly-authed customer. */
async function attachCart(customerId: string) {
  const token = (await cookies()).get(CART_COOKIE)?.value;
  if (!token) return;
  const cart = await db.cart.findUnique({ where: { token } });
  if (cart && !cart.customerId) {
    await db.cart.update({ where: { id: cart.id }, data: { customerId } });
  }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!rateLimit(`register:${clientIp(req)}`, 5, 30 * 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please try later." }, { status: 429 });
  }

  const parsed = registerSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { name, email, password, phone } = parsed.data;

  const existing = await db.customer.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  const customer = await db.customer.create({
    data: { name, email, passwordHash, phone: phone || null },
  });

  await createSession("CUSTOMER", customer.id, process.env.NODE_ENV === "production");
  await attachCart(customer.id);

  return NextResponse.json({ customer: toPublicCustomer(customer) }, { status: 201 });
}
