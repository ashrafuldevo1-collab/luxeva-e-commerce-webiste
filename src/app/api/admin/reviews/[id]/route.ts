// ─────────────────────────────────────────────────────────────
// PATCH / DELETE /api/admin/reviews/[id] — approve/reject/delete
// Recomputes product ratingAvg/ratingCount from approved reviews.
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminReviewPatchSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function recomputeRating(tx: Prisma.TransactionClient, productId: string) {
  const agg = await tx.review.aggregate({
    where: { productId, isApproved: true },
    _avg: { rating: true },
    _count: { _all: true },
  });
  await tx.product.update({
    where: { id: productId },
    data: {
      ratingAvg: agg._avg.rating ?? 0,
      ratingCount: agg._count._all,
    },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const existing = await db.review.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  const parsed = adminReviewPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const review = await db.$transaction(async (tx) => {
    const updated = await tx.review.update({
      where: { id },
      data: { isApproved: parsed.data.isApproved },
    });
    await recomputeRating(tx, updated.productId);
    return updated;
  });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "REVIEW_UPDATE",
      entity: "Review",
      entityId: id,
      meta: JSON.stringify({ isApproved: review.isApproved, productId: review.productId }),
    },
  });

  return NextResponse.json({
    review: {
      id: review.id,
      productId: review.productId,
      authorName: review.authorName,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      isApproved: review.isApproved,
      createdAt: review.createdAt.toISOString(),
    },
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const existing = await db.review.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  await db.$transaction(async (tx) => {
    await tx.review.delete({ where: { id } });
    await recomputeRating(tx, existing.productId);
  });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "REVIEW_DELETE",
      entity: "Review",
      entityId: id,
      meta: JSON.stringify({ productId: existing.productId, rating: existing.rating }),
    },
  });

  return NextResponse.json({ ok: true });
}
