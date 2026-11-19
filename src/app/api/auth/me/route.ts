// ─────────────────────────────────────────────────────────────
// GET /api/auth/me — current customer session (or null)
// ─────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import type { PublicCustomerDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSessionUser("CUSTOMER");
  if (!session) {
    return NextResponse.json({ customer: null });
  }
  const customer = await db.customer.findUnique({ where: { id: session.id } });
  if (!customer) {
    return NextResponse.json({ customer: null });
  }
  const dto: PublicCustomerDTO = {
    id: customer.id,
    email: customer.email,
    name: customer.name,
    phone: customer.phone,
    status: customer.status,
    createdAt: customer.createdAt.toISOString(),
  };
  return NextResponse.json({ customer: dto });
}
