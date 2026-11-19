// ─────────────────────────────────────────────────────────────
// GET /api/admin/customers — paged list with order aggregates
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import type { PublicCustomerDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const pageSize = 20;

  const where: Prisma.CustomerWhereInput = q
    ? {
        OR: [
          { name: { contains: q } },
          { email: { contains: q } },
          { phone: { contains: q } },
        ],
      }
    : {};

  const total = await db.customer.count({ where });
  const customers = await db.customer.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const ids = customers.map((c) => c.id);
  const agg = ids.length
    ? await db.order.groupBy({
        by: ["customerId"],
        where: { customerId: { in: ids }, status: { not: "CANCELLED" } },
        _count: { _all: true },
        _sum: { total: true },
      })
    : [];
  const aggMap = new Map<string, { count: number; spent: number }>();
  for (const row of agg) {
    if (row.customerId) {
      aggMap.set(row.customerId, {
        count: row._count._all,
        spent: row._sum.total ?? 0,
      });
    }
  }

  const dtos: (PublicCustomerDTO & { orderCount: number; totalSpent: number })[] = customers.map(
    (c) => ({
      id: c.id,
      email: c.email,
      name: c.name,
      phone: c.phone,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
      orderCount: aggMap.get(c.id)?.count ?? 0,
      totalSpent: aggMap.get(c.id)?.spent ?? 0,
    })
  );

  return NextResponse.json({
    customers: dtos,
    total,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  });
}
