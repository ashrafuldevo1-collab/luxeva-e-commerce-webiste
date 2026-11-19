// ─────────────────────────────────────────────────────────────
// /api/account/address — list + create shipping addresses
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser, sameOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const addressSchema = z.object({
  label: z.string().trim().max(40).optional().or(z.literal("")),
  fullName: z.string().trim().min(2, "Name too short").max(80),
  phone: z.string().trim().min(6, "Invalid phone").max(20),
  addressLine: z.string().trim().min(6, "Address too short").max(300),
  city: z.string().trim().min(2, "City too short").max(80),
  postalCode: z.string().trim().max(20).optional().or(z.literal("")),
  isDefault: z.boolean().default(false),
});

export async function GET() {
  const customer = await getSessionUser("CUSTOMER");
  if (!customer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const addresses = await db.shippingAddress.findMany({
    where: { customerId: customer.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ addresses });
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const customer = await getSessionUser("CUSTOMER");
  if (!customer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = addressSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  if (data.isDefault) {
    await db.shippingAddress.updateMany({
      where: { customerId: customer.id, isDefault: true },
      data: { isDefault: false },
    });
  }

  const address = await db.shippingAddress.create({
    data: {
      customerId: customer.id,
      label: data.label || null,
      fullName: data.fullName,
      phone: data.phone,
      addressLine: data.addressLine,
      city: data.city,
      postalCode: data.postalCode || null,
      isDefault: data.isDefault,
    },
  });

  return NextResponse.json({ address }, { status: 201 });
}
