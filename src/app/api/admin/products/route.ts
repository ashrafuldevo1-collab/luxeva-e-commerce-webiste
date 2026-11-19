// ─────────────────────────────────────────────────────────────
// /api/admin/products — GET (search/list) + POST (create)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminProductSchema } from "@/lib/validation";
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

async function uniqueProductSlug(base: string, excludeId?: string): Promise<string> {
  const clean = slugify(base) || `p-${Date.now().toString(36)}`;
  let candidate = clean;
  let n = 2;
  for (;;) {
    const taken = await db.product.findUnique({ where: { slug: candidate } });
    if (!taken || taken.id === excludeId) return candidate;
    candidate = `${clean}-${n++}`;
  }
}

// ── GET: admin product list ──
export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const categoryId = sp.get("categoryId")?.trim() ?? "";
  const status = sp.get("status") ?? "all";
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(sp.get("pageSize") ?? 20) || 20));

  const where: Prisma.ProductWhereInput = {};
  if (q) {
    where.OR = [
      { nameEn: { contains: q } },
      { nameBn: { contains: q } },
      { sku: { contains: q } },
    ];
  }
  if (categoryId) where.categoryId = categoryId;
  if (status === "active") where.isActive = true;
  else if (status === "inactive") where.isActive = false;

  const total = await db.product.count({ where });
  const rows = await db.product.findMany({
    where,
    include: productInclude,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return NextResponse.json({
    products: rows.map(toProductDTO),
    total,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  });
}

// ── POST: create product ──
export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = adminProductSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const input = parsed.data;

  const category = await db.category.findUnique({ where: { id: input.categoryId } });
  if (!category) {
    return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  }
  if (input.collectionId) {
    const collection = await db.collection.findUnique({ where: { id: input.collectionId } });
    if (!collection) {
      return NextResponse.json({ error: "Invalid collection" }, { status: 400 });
    }
  }

  const slug = await uniqueProductSlug(input.slug || input.nameEn);
  const sku = input.sku || `LXV-${Date.now().toString(36).toUpperCase()}`;

  try {
    const product = await db.product.create({
      data: {
        slug,
        sku,
        nameEn: input.nameEn,
        nameBn: input.nameBn,
        shortDescEn: input.shortDescEn || null,
        shortDescBn: input.shortDescBn || null,
        descEn: input.descEn || null,
        descBn: input.descBn || null,
        materialEn: input.materialEn || null,
        materialBn: input.materialBn || null,
        specsEn: input.specsEn ? JSON.stringify(input.specsEn) : null,
        specsBn: input.specsBn ? JSON.stringify(input.specsBn) : null,
        price: input.price,
        salePrice: input.salePrice ?? null,
        categoryId: input.categoryId,
        collectionId: input.collectionId || null,
        featured: input.featured,
        isNew: input.isNew,
        isBestSeller: input.isBestSeller,
        isLimited: input.isLimited,
        isActive: input.isActive,
        images: {
          create: input.images.map((img, idx) => ({
            url: img.url,
            altEn: img.altEn || null,
            altBn: img.altBn || null,
            sort: idx,
          })),
        },
        variants: {
          create: input.variants.map((v, i) => ({
            size: v.size,
            color: v.color,
            colorHex: v.colorHex || null,
            stock: v.stock,
            sku: `SKU-${i + 1}`,
          })),
        },
      },
      include: productInclude,
    });

    await db.activityLog.create({
      data: {
        actorType: "ADMIN",
        actorId: guard.admin.id,
        actorName: guard.admin.name,
        action: "PRODUCT_CREATE",
        entity: "Product",
        entityId: product.id,
        meta: JSON.stringify({ nameEn: product.nameEn, sku: product.sku }),
      },
    });

    return NextResponse.json({ product: toProductDTO(product) }, { status: 201 });
  } catch (e) {
    if (
      typeof e === "object" &&
      e !== null &&
      "code" in e &&
      (e as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json({ error: "Slug or SKU already exists" }, { status: 409 });
    }
    throw e;
  }
}
