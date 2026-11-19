// ─────────────────────────────────────────────────────────────
// PATCH / DELETE /api/admin/collections/[id]
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminCollectionSchema } from "@/lib/validation";
import { slugify } from "@/lib/format";
import type { CollectionDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

async function uniqueCollectionSlug(base: string, excludeId: string): Promise<string> {
  const clean = slugify(base) || `col-${Date.now().toString(36)}`;
  let candidate = clean;
  let n = 2;
  for (;;) {
    const taken = await db.collection.findUnique({ where: { slug: candidate } });
    if (!taken || taken.id === excludeId) return candidate;
    candidate = `${clean}-${n++}`;
  }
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
  const existing = await db.collection.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Collection not found" }, { status: 404 });
  }

  const parsed = adminCollectionSchema.partial().safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const input = parsed.data;

  const data: Record<string, unknown> = {};
  if (input.nameEn !== undefined) data.nameEn = input.nameEn;
  if (input.nameBn !== undefined) data.nameBn = input.nameBn;
  if (input.subtitleEn !== undefined) data.subtitleEn = input.subtitleEn || null;
  if (input.subtitleBn !== undefined) data.subtitleBn = input.subtitleBn || null;
  if (input.descriptionEn !== undefined) data.descriptionEn = input.descriptionEn || null;
  if (input.descriptionBn !== undefined) data.descriptionBn = input.descriptionBn || null;
  if (input.coverImage !== undefined) data.coverImage = input.coverImage || null;
  if (input.year !== undefined) data.year = input.year || null;
  if (input.season !== undefined) data.season = input.season || null;
  if (input.isFeatured !== undefined) data.isFeatured = input.isFeatured;
  if (input.isActive !== undefined) data.isActive = input.isActive;
  if (input.sortOrder !== undefined) data.sortOrder = input.sortOrder;

  const nameEnChanged = input.nameEn !== undefined && input.nameEn !== existing.nameEn;
  if (input.slug && input.slug.trim() !== "") {
    data.slug = await uniqueCollectionSlug(input.slug, id);
  } else if (nameEnChanged) {
    data.slug = await uniqueCollectionSlug(input.nameEn!, id);
  }

  const updated = await db.collection.update({ where: { id }, data: data as never });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "COLLECTION_UPDATE",
      entity: "Collection",
      entityId: id,
      meta: JSON.stringify({ nameEn: updated.nameEn }),
    },
  });

  const dto: CollectionDTO = {
    id: updated.id,
    slug: updated.slug,
    nameEn: updated.nameEn,
    nameBn: updated.nameBn,
    subtitleEn: updated.subtitleEn,
    subtitleBn: updated.subtitleBn,
    descriptionEn: updated.descriptionEn,
    descriptionBn: updated.descriptionBn,
    coverImage: updated.coverImage,
    year: updated.year,
    season: updated.season,
    isFeatured: updated.isFeatured,
    isActive: updated.isActive,
    sortOrder: updated.sortOrder,
  };
  return NextResponse.json({ collection: dto });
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
  const existing = await db.collection.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Collection not found" }, { status: 404 });
  }

  // Product.collectionId is onDelete: SetNull — safe to hard delete
  await db.collection.delete({ where: { id } });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "COLLECTION_DELETE",
      entity: "Collection",
      entityId: id,
      meta: JSON.stringify({ nameEn: existing.nameEn }),
    },
  });

  return NextResponse.json({ ok: true });
}
