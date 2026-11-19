// ─────────────────────────────────────────────────────────────
// PATCH / DELETE /api/admin/categories/[id]
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminCategorySchema } from "@/lib/validation";
import { slugify } from "@/lib/format";
import type { CategoryDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

async function uniqueCategorySlug(base: string, excludeId: string): Promise<string> {
  const clean = slugify(base) || `c-${Date.now().toString(36)}`;
  let candidate = clean;
  let n = 2;
  for (;;) {
    const taken = await db.category.findUnique({ where: { slug: candidate } });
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
  const existing = await db.category.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  const parsed = adminCategorySchema.partial().safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const input = parsed.data;

  if (input.parentId) {
    if (input.parentId === id) {
      return NextResponse.json({ error: "Category cannot be its own parent" }, { status: 400 });
    }
    const parent = await db.category.findUnique({ where: { id: input.parentId } });
    if (!parent) return NextResponse.json({ error: "Invalid parent category" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (input.nameEn !== undefined) data.nameEn = input.nameEn;
  if (input.nameBn !== undefined) data.nameBn = input.nameBn;
  if (input.descriptionEn !== undefined) data.descriptionEn = input.descriptionEn || null;
  if (input.descriptionBn !== undefined) data.descriptionBn = input.descriptionBn || null;
  if (input.image !== undefined) data.image = input.image || null;
  if (input.parentId !== undefined) data.parentId = input.parentId ?? null;
  if (input.sortOrder !== undefined) data.sortOrder = input.sortOrder;
  if (input.isActive !== undefined) data.isActive = input.isActive;

  const nameEnChanged = input.nameEn !== undefined && input.nameEn !== existing.nameEn;
  if (input.slug && input.slug.trim() !== "") {
    data.slug = await uniqueCategorySlug(input.slug, id);
  } else if (nameEnChanged) {
    data.slug = await uniqueCategorySlug(input.nameEn!, id);
  }

  const updated = await db.category.update({ where: { id }, data: data as never });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "CATEGORY_UPDATE",
      entity: "Category",
      entityId: id,
      meta: JSON.stringify({ nameEn: updated.nameEn }),
    },
  });

  const dto: CategoryDTO = {
    id: updated.id,
    slug: updated.slug,
    nameEn: updated.nameEn,
    nameBn: updated.nameBn,
    descriptionEn: updated.descriptionEn,
    descriptionBn: updated.descriptionBn,
    image: updated.image,
    parentId: updated.parentId,
    sortOrder: updated.sortOrder,
    isActive: updated.isActive,
  };
  return NextResponse.json({ category: dto });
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
  const existing = await db.category.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  const productCount = await db.product.count({ where: { categoryId: id } });
  if (productCount > 0) {
    return NextResponse.json({ error: "Category has products" }, { status: 409 });
  }

  await db.category.delete({ where: { id } });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "CATEGORY_DELETE",
      entity: "Category",
      entityId: id,
      meta: JSON.stringify({ nameEn: existing.nameEn }),
    },
  });

  return NextResponse.json({ ok: true });
}
