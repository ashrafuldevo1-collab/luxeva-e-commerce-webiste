// ─────────────────────────────────────────────────────────────
// GET /api/categories — public category tree with product counts
// ─────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { CategoryDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

type CatRow = {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string | null;
  descriptionBn: string | null;
  image: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  _count: { products: number };
};

function toDTO(row: CatRow, children: CategoryDTO[]): CategoryDTO {
  return {
    id: row.id,
    slug: row.slug,
    nameEn: row.nameEn,
    nameBn: row.nameBn,
    descriptionEn: row.descriptionEn,
    descriptionBn: row.descriptionBn,
    image: row.image,
    parentId: row.parentId,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    productCount: row._count.products,
    children,
  };
}

export async function GET() {
  const cats = await db.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });

  const byParent = new Map<string | null, CatRow[]>();
  for (const c of cats) {
    const key = c.parentId ?? null;
    const list = byParent.get(key) ?? [];
    list.push(c);
    byParent.set(key, list);
  }

  function build(parentId: string | null): CategoryDTO[] {
    const rows = byParent.get(parentId) ?? [];
    return rows.map((row) => toDTO(row, build(row.id)));
  }

  const categories = build(null);
  return NextResponse.json({ categories });
}
