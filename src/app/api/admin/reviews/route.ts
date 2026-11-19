// ─────────────────────────────────────────────────────────────
// GET /api/admin/reviews — moderation list (?approved=all|true|false)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import type { ReviewDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const sp = req.nextUrl.searchParams;
  const approvedParam = sp.get("approved") ?? "false";
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const pageSize = 20;

  const where =
    approvedParam === "all"
      ? {}
      : { isApproved: approvedParam === "true" };

  const total = await db.review.count({ where });
  const rows = await db.review.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: { product: { select: { slug: true, nameEn: true, nameBn: true } } },
  });

  const reviews: ReviewDTO[] = rows.map((r) => ({
    id: r.id,
    productId: r.productId,
    authorName: r.authorName,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    isApproved: r.isApproved,
    createdAt: r.createdAt.toISOString(),
    product: r.product
      ? { slug: r.product.slug, nameEn: r.product.nameEn, nameBn: r.product.nameBn }
      : undefined,
  }));

  return NextResponse.json({
    reviews,
    total,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  });
}
