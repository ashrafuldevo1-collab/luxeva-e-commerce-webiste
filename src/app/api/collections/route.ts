// ─────────────────────────────────────────────────────────────
// GET /api/collections — public active collections with counts
// ─────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { CollectionDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const [collections, counts] = await Promise.all([
    db.collection.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    db.product.groupBy({
      by: ["collectionId"],
      where: { isActive: true, collectionId: { not: null } },
      _count: { _all: true },
    }),
  ]);

  const countMap = new Map<string, number>();
  for (const row of counts) {
    if (row.collectionId) countMap.set(row.collectionId, row._count._all);
  }

  const dtos: CollectionDTO[] = collections.map((c) => ({
    id: c.id,
    slug: c.slug,
    nameEn: c.nameEn,
    nameBn: c.nameBn,
    subtitleEn: c.subtitleEn,
    subtitleBn: c.subtitleBn,
    descriptionEn: c.descriptionEn,
    descriptionBn: c.descriptionBn,
    coverImage: c.coverImage,
    year: c.year,
    season: c.season,
    isFeatured: c.isFeatured,
    isActive: c.isActive,
    sortOrder: c.sortOrder,
    productCount: countMap.get(c.id) ?? 0,
  }));

  return NextResponse.json({ collections: dtos });
}
