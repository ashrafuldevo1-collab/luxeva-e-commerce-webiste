// ─────────────────────────────────────────────────────────────
// PATCH / DELETE /api/account/address/[id] — owned address only
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser, sameOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const addressPatchSchema = z.object({
  label: z.string().trim().max(40).optional().or(z.literal("")),
  fullName: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().min(6).max(20).optional(),
  addressLine: z.string().trim().min(6).max(300).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  postalCode: z.string().trim().max(20).optional().or(z.literal("")),
  isDefault: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const customer = await getSessionUser("CUSTOMER");
  if (!customer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await db.shippingAddress.findFirst({
    where: { id, customerId: customer.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Address not found" }, { status: 404 });
  }

  const parsed = addressPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  if (data.isDefault) {
    await db.shippingAddress.updateMany({
      where: { customerId: customer.id, isDefault: true, id: { not: id } },
      data: { isDefault: false },
    });
  }

  const address = await db.shippingAddress.update({
    where: { id },
    data: {
      ...(data.label !== undefined ? { label: data.label || null } : {}),
      ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
      ...(data.addressLine !== undefined ? { addressLine: data.addressLine } : {}),
      ...(data.city !== undefined ? { city: data.city } : {}),
      ...(data.postalCode !== undefined ? { postalCode: data.postalCode || null } : {}),
      ...(data.isDefault !== undefined ? { isDefault: data.isDefault } : {}),
    },
  });

  return NextResponse.json({ address });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const customer = await getSessionUser("CUSTOMER");
  if (!customer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await db.shippingAddress.findFirst({
    where: { id, customerId: customer.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Address not found" }, { status: 404 });
  }

  await db.shippingAddress.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
