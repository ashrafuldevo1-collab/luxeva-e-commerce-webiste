// ─────────────────────────────────────────────────────────────
// PATCH /api/account/profile — update customer name/phone
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser, sameOrigin } from "@/lib/auth";
import type { PublicCustomerDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

const profilePatchSchema = z.object({
  name: z.string().trim().min(2, "Name too short").max(80),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
});

export async function PATCH(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const customer = await getSessionUser("CUSTOMER");
  if (!customer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = profilePatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const updated = await db.customer.update({
    where: { id: customer.id },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone ? parsed.data.phone : null,
    },
  });

  const dto: PublicCustomerDTO = {
    id: updated.id,
    email: updated.email,
    name: updated.name,
    phone: updated.phone,
    status: updated.status,
    createdAt: updated.createdAt.toISOString(),
  };
  return NextResponse.json({ customer: dto });
}
