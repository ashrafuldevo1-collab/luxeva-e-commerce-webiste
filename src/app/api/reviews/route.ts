// ─────────────────────────────────────────────────────────────
// /api/reviews — GET (product reviews / featured) + POST (create)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, sameOrigin } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { reviewSchema } from "@/lib/validation";
import type { ReviewDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

type ReviewRow = {
  id: string;
  productId: string;
  customerId: string | null;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  isApproved: boolean;
  createdAt: Date;
  product?: { slug: string; nameEn: string; nameBn: string } | null;
};

function toReviewDTO(r: ReviewRow): ReviewDTO {
  return {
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
  };
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const productId = sp.get("productId")?.trim();
  const featured = sp.get("featured") === "1";
  const limitRaw = Number(sp.get("limit") ?? 8);
  const limit = Math.min(24, Math.max(1, Math.trunc(Number.isFinite(limitRaw) ? limitRaw : 8)));

  if (featured) {
    const reviews = await db.review.findMany({
      where: { isApproved: true, rating: { gte: 4 } },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { product: { select: { slug: true, nameEn: true, nameBn: true } } },
    });
    return NextResponse.json({ reviews: reviews.map(toReviewDTO) });
  }

  if (!productId) {
    return NextResponse.json({ error: "productId is required" }, { status: 400 });
  }

  const reviews = await db.review.findMany({
    where: { productId, isApproved: true },
    orderBy: { createdAt: "desc" },
    include: { product: { select: { slug: true, nameEn: true, nameBn: true } } },
  });
  return NextResponse.json({ reviews: reviews.map(toReviewDTO) });
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!rateLimit(`review:${clientIp(req)}`, 5, 60 * 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please try later." }, { status: 429 });
  }

  const parsed = reviewSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const product = await db.product.findUnique({
    where: { id: parsed.data.productId },
    select: { id: true, isActive: true },
  });
  if (!product || !product.isActive) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const customer = await getSessionUser("CUSTOMER");

  const review = await db.review.create({
    data: {
      productId: product.id,
      customerId: customer?.id ?? null,
      authorName: parsed.data.authorName,
      rating: parsed.data.rating,
      title: parsed.data.title || null,
      comment: parsed.data.comment,
      isApproved: false,
    },
  });

  return NextResponse.json({ review: toReviewDTO(review) }, { status: 201 });
}
