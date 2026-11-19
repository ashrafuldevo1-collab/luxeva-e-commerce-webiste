// ─────────────────────────────────────────────────────────────
// PATCH / DELETE /api/admin/products/[id]
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminProductPatchSchema } from "@/lib/validation";
import { slugify, parseJson } from "@/lib/format";
import type { ProductDTO, SpecItem, VariantDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

const productInclude = {
  images: { orderBy: { sort: "asc" as const } },
  variants: true,
  category: { select: { id: true, slug: true, nameEn: true, nameBn: true } },
  collection: { select: { id: true, slug: true, nameEn: true, nameBn: true } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function toProductDTO(p: ProductRow): ProductDTO {
  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    nameEn: p.nameEn,
    nameBn: p.nameBn,
    shortDescEn: p.shortDescEn,
    shortDescBn: p.shortDescBn,
    descEn: p.descEn,
    descBn: p.descBn,
    materialEn: p.materialEn,
    materialBn: p.materialBn,
    specsEn: parseJson<SpecItem[] | null>(p.specsEn, null),
    specsBn: parseJson<SpecItem[] | null>(p.specsBn, null),
    price: p.price,
    salePrice: p.salePrice,
    categoryId: p.categoryId,
    category: p.category
      ? { id: p.category.id, slug: p.category.slug, nameEn: p.category.nameEn, nameBn: p.category.nameBn }
      : undefined,
    collectionId: p.collectionId,
    collection: p.collection
      ? { id: p.collection.id, slug: p.collection.slug, nameEn: p.collection.nameEn, nameBn: p.collection.nameBn }
      : null,
    images: p.images.map((i) => ({ id: i.id, url: i.url, altEn: i.altEn, altBn: i.altBn, sort: i.sort })),
    variants: p.variants.map(
      (v): VariantDTO => ({
        id: v.id,
        size: v.size,
        color: v.color,
        colorHex: v.colorHex,
        stock: v.stock,
        sku: v.sku,
        priceDelta: v.priceDelta,
      })
    ),
    featured: p.featured,
    isNew: p.isNew,
    isBestSeller: p.isBestSeller,
    isLimited: p.isLimited,
    isActive: p.isActive,
    ratingAvg: p.ratingAvg,
    ratingCount: p.ratingCount,
    soldCount: p.soldCount,
    createdAt: p.createdAt.toISOString(),
  };
}

async function uniqueProductSlug(base: string, excludeId: string): Promise<string> {
  const clean = slugify(base) || `p-${Date.now().toString(36)}`;
  let candidate = clean;
  let n = 2;
  for (;;) {
    const taken = await db.product.findUnique({ where: { slug: candidate } });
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
  const existing = await db.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const parsed = adminProductPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const input = parsed.data;

  // FK validations
  if (input.categoryId) {
    const category = await db.category.findUnique({ where: { id: input.categoryId } });
    if (!category) return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  }
  if (input.collectionId) {
    const collection = await db.collection.findUnique({ where: { id: input.collectionId } });
    if (!collection) return NextResponse.json({ error: "Invalid collection" }, { status: 400 });
  }

  const data: Prisma.ProductUpdateInput = {};

  // ── Scalar fields ──
  if (input.nameEn !== undefined) data.nameEn = input.nameEn;
  if (input.nameBn !== undefined) data.nameBn = input.nameBn;
  if (input.shortDescEn !== undefined) data.shortDescEn = input.shortDescEn || null;
  if (input.shortDescBn !== undefined) data.shortDescBn = input.shortDescBn || null;
  if (input.descEn !== undefined) data.descEn = input.descEn || null;
  if (input.descBn !== undefined) data.descBn = input.descBn || null;
  if (input.materialEn !== undefined) data.materialEn = input.materialEn || null;
  if (input.materialBn !== undefined) data.materialBn = input.materialBn || null;
  if (input.specsEn !== undefined) data.specsEn = input.specsEn ? JSON.stringify(input.specsEn) : null;
  if (input.specsBn !== undefined) data.specsBn = input.specsBn ? JSON.stringify(input.specsBn) : null;
  if (input.price !== undefined) data.price = input.price;
  if (input.salePrice !== undefined) data.salePrice = input.salePrice;
  if (input.categoryId) data.category = { connect: { id: input.categoryId } };
  if (input.collectionId !== undefined)
    data.collection = input.collectionId ? { connect: { id: input.collectionId } } : { disconnect: true };
  if (input.featured !== undefined) data.featured = input.featured;
  if (input.isNew !== undefined) data.isNew = input.isNew;
  if (input.isBestSeller !== undefined) data.isBestSeller = input.isBestSeller;
  if (input.isLimited !== undefined) data.isLimited = input.isLimited;
  if (input.isActive !== undefined) data.isActive = input.isActive;

  // ── Slug: provided wins; else regenerate only when nameEn changed ──
  const nameEnChanged = input.nameEn !== undefined && input.nameEn !== existing.nameEn;
  if (input.slug && input.slug.trim() !== "") {
    data.slug = await uniqueProductSlug(input.slug, id);
  } else if (nameEnChanged) {
    data.slug = await uniqueProductSlug(input.nameEn!, id);
  }

  const updated = await db.$transaction(async (tx) => {
    // ── Images: delete + recreate when provided ──
    if (input.images !== undefined) {
      await tx.productImage.deleteMany({ where: { productId: id } });
      if (input.images.length > 0) {
        await tx.productImage.createMany({
          data: input.images.map((img, idx) => ({
            productId: id,
            url: img.url,
            altEn: img.altEn || null,
            altBn: img.altBn || null,
            sort: idx,
          })),
        });
      }
    }

    // ── Variants: delete + recreate when provided ──
    if (input.variants !== undefined) {
      await tx.productVariant.deleteMany({ where: { productId: id } });
      if (input.variants.length > 0) {
        await tx.productVariant.createMany({
          data: input.variants.map((v, i) => ({
            productId: id,
            size: v.size,
            color: v.color,
            colorHex: v.colorHex || null,
            stock: v.stock,
            sku: `SKU-${i + 1}`,
          })),
        });
      }
    }

    return tx.product.update({ where: { id }, data, include: productInclude });
  });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "PRODUCT_UPDATE",
      entity: "Product",
      entityId: id,
      meta: JSON.stringify({ nameEn: updated.nameEn, sku: updated.sku }),
    },
  });

  return NextResponse.json({ product: toProductDTO(updated) });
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
  const existing = await db.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const orderItemCount = await db.orderItem.count({ where: { productId: id } });

  if (orderItemCount > 0) {
    // Soft delete — keep order history references intact
    await db.product.update({ where: { id }, data: { isActive: false } });
  } else {
    await db.product.delete({ where: { id } });
  }

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "PRODUCT_DELETE",
      entity: "Product",
      entityId: id,
      meta: JSON.stringify({
        nameEn: existing.nameEn,
        sku: existing.sku,
        soft: orderItemCount > 0,
      }),
    },
  });

  return NextResponse.json({ ok: true });
}
