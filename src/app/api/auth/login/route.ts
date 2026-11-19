// ─────────────────────────────────────────────────────────────
// POST /api/auth/login — customer login
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import {
  CART_COOKIE,
  createSession,
  verifyPassword,
  sameOrigin,
} from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";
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

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!rateLimit(`login:${clientIp(req)}`, 8, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please try later." }, { status: 429 });
  }

  const parsed = loginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;
  const customer = await db.customer.findUnique({ where: { email } });

  if (!customer || !(await verifyPassword(password, customer.passwordHash))) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }
  if (customer.status === "BLOCKED") {
    return NextResponse.json({ error: "Account suspended" }, { status: 403 });
  }

  await createSession("CUSTOMER", customer.id, process.env.NODE_ENV === "production");

  // Attach the guest cart to this customer (only if not already owned)
  const token = (await cookies()).get(CART_COOKIE)?.value;
  if (token) {
    const cart = await db.cart.findUnique({ where: { token } });
    if (cart && !cart.customerId) {
      await db.cart.update({ where: { id: cart.id }, data: { customerId: customer.id } });
    }
  }

  return NextResponse.json({ customer: toPublicCustomer(customer) });
}
