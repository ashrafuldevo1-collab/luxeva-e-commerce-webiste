// ─────────────────────────────────────────────────────────────
// GET /api/products — public product list with filters/sort/pagination
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { parseJson } from "@/lib/format";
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

function boolParam(sp: URLSearchParams, name: string): boolean {
  return sp.get(name) === "1" || sp.get(name) === "true";
}

function numParam(sp: URLSearchParams, name: string): number | null {
  const raw = sp.get(name);
  if (raw === null || raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;

  const q = sp.get("q")?.trim() ?? "";
  const catSlugs = (sp.get("cat") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const col = sp.get("col")?.trim() ?? "";
  const sort = sp.get("sort") ?? "popular";
  const page = Math.max(1, Math.trunc(numParam(sp, "page") ?? 1));
  const pageSizeRaw = Math.trunc(numParam(sp, "pageSize") ?? 12);
  const pageSize = Math.min(48, Math.max(1, pageSizeRaw || 12));
  const min = numParam(sp, "min");
  const max = numParam(sp, "max");
  const ids = (sp.get("ids") ?? "").split(",").map((s) => s.trim()).filter(Boolean);

  const where: Prisma.ProductWhereInput = { isActive: true };

  const andConds: Prisma.ProductWhereInput[] = [];

  if (q) {
    andConds.push({
      OR: [
        { nameEn: { contains: q } },
        { nameBn: { contains: q } },
        { descEn: { contains: q } },
        { sku: { contains: q } },
      ],
    });
  }

  if (catSlugs.length > 0) {
    where.category = {
      OR: [{ slug: { in: catSlugs } }, { parent: { slug: { in: catSlugs } } }],
    };
  }

  if (col) {
    where.collection = { slug: col };
  }

  if (boolParam(sp, "featured")) where.featured = true;
  if (boolParam(sp, "best")) where.isBestSeller = true;
  if (boolParam(sp, "isNew")) where.isNew = true;
  if (boolParam(sp, "limited")) where.isLimited = true;
  if (boolParam(sp, "inStock")) where.variants = { some: { stock: { gt: 0 } } };

  if (ids.length > 0) where.id = { in: ids };

  // Price range on effective price (salePrice ?? price) via OR clauses
  if (min !== null || max !== null) {
    const saleCond: Prisma.ProductWhereInput = { salePrice: { not: null } };
    const baseCond: Prisma.ProductWhereInput = { salePrice: null };
    const saleFilter = saleCond.salePrice as Prisma.FloatNullableFilter;
    const baseFilter = baseCond.price as Prisma.FloatFilter;
    if (min !== null) {
      saleFilter.gte = min;
      baseFilter.gte = min;
    }
    if (max !== null) {
      saleFilter.lte = max;
      baseFilter.lte = max;
    }
    andConds.push({ OR: [saleCond, baseCond] });
  }

  if (andConds.length > 0) where.AND = andConds;

  const skip = (page - 1) * pageSize;
  let rows: ProductRow[];
  let total: number;

  if (sort === "price_asc" || sort === "price_desc") {
    // Sort on effective price: fetch matching ids, sort in JS, slice page
    const all = await db.product.findMany({
      where,
      select: { id: true, price: true, salePrice: true },
    });
    all.sort((a, b) => {
      const pa = a.salePrice ?? a.price;
      const pb = b.salePrice ?? b.price;
      return sort === "price_asc" ? pa - pb : pb - pa;
    });
    total = all.length;
    const pageIds = all.slice(skip, skip + pageSize).map((p) => p.id);
    const fetched = pageIds.length
      ? await db.product.findMany({ where: { id: { in: pageIds } }, include: productInclude })
      : [];
    const byId = new Map(fetched.map((p) => [p.id, p]));
    rows = pageIds.map((id) => byId.get(id)).filter((p): p is ProductRow => Boolean(p));
  } else {
    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
      sort === "new"
        ? [{ createdAt: "desc" }]
        : [{ soldCount: "desc" }, { createdAt: "desc" }];
    total = await db.product.count({ where });
    rows = await db.product.findMany({
      where,
      include: productInclude,
      orderBy,
      skip,
      take: pageSize,
    });
  }

  const pages = Math.max(1, Math.ceil(total / pageSize));
  return NextResponse.json({
    products: rows.map(toProductDTO),
    total,
    page,
    pageSize,
    pages,
  });
}
