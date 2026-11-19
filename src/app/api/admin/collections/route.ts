// ─────────────────────────────────────────────────────────────
// /api/admin/collections — GET (list) + POST (create)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminCollectionSchema } from "@/lib/validation";
import { slugify } from "@/lib/format";
import type { CollectionDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

async function uniqueCollectionSlug(base: string, excludeId?: string): Promise<string> {
  const clean = slugify(base) || `col-${Date.now().toString(36)}`;
  let candidate = clean;
  let n = 2;
  for (;;) {
    const taken = await db.collection.findUnique({ where: { slug: candidate } });
    if (!taken || taken.id === excludeId) return candidate;
    candidate = `${clean}-${n++}`;
  }
}

function toDTO(c: {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  subtitleEn: string | null;
  subtitleBn: string | null;
  descriptionEn: string | null;
  descriptionBn: string | null;
  coverImage: string | null;
  year: string | null;
  season: string | null;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
}, productCount?: number): CollectionDTO {
  return {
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
    productCount,
  };
}

// ── GET: all collections with product counts ──
export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const [collections, counts] = await Promise.all([
    db.collection.findMany({ orderBy: { sortOrder: "asc" } }),
    db.product.groupBy({
      by: ["collectionId"],
      where: { collectionId: { not: null } },
      _count: { _all: true },
    }),
  ]);
  const countMap = new Map<string, number>();
  for (const row of counts) {
    if (row.collectionId) countMap.set(row.collectionId, row._count._all);
  }

  return NextResponse.json({
    collections: collections.map((c) => toDTO(c, countMap.get(c.id) ?? 0)),
  });
}

// ── POST: create collection ──
export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = adminCollectionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const input = parsed.data;

  const slug = await uniqueCollectionSlug(input.slug || input.nameEn);

  const collection = await db.collection.create({
    data: {
      slug,
      nameEn: input.nameEn,
      nameBn: input.nameBn,
      subtitleEn: input.subtitleEn || null,
      subtitleBn: input.subtitleBn || null,
      descriptionEn: input.descriptionEn || null,
      descriptionBn: input.descriptionBn || null,
      coverImage: input.coverImage || null,
      year: input.year || null,
      season: input.season || null,
      isFeatured: input.isFeatured,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    },
  });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "COLLECTION_CREATE",
      entity: "Collection",
      entityId: collection.id,
      meta: JSON.stringify({ nameEn: collection.nameEn }),
    },
  });

  return NextResponse.json({ collection: toDTO(collection, 0) }, { status: 201 });
}
