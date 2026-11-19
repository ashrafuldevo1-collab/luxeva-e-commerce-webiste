// ─────────────────────────────────────────────────────────────
// GET /api/products/[slug] — single active product (full DTO)
// ─────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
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

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const product = await db.product.findFirst({
    where: { slug, isActive: true },
    include: productInclude,
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json({ product: toProductDTO(product) });
}
