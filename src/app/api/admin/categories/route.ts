// ─────────────────────────────────────────────────────────────
// /api/admin/categories — GET (full tree) + POST (create)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, sameOrigin } from "@/lib/auth";
import { adminCategorySchema } from "@/lib/validation";
import { slugify } from "@/lib/format";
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

async function uniqueCategorySlug(base: string, excludeId?: string): Promise<string> {
  const clean = slugify(base) || `c-${Date.now().toString(36)}`;
  let candidate = clean;
  let n = 2;
  for (;;) {
    const taken = await db.category.findUnique({ where: { slug: candidate } });
    if (!taken || taken.id === excludeId) return candidate;
    candidate = `${clean}-${n++}`;
  }
}

// ── GET: all categories (incl. inactive) with children + counts ──
export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const cats = await db.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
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

  return NextResponse.json({ categories: build(null) });
}

// ── POST: create category ──
export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = adminCategorySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const input = parsed.data;

  if (input.parentId) {
    const parent = await db.category.findUnique({ where: { id: input.parentId } });
    if (!parent) return NextResponse.json({ error: "Invalid parent category" }, { status: 400 });
  }

  const slug = await uniqueCategorySlug(input.slug || input.nameEn);

  const category = await db.category.create({
    data: {
      slug,
      nameEn: input.nameEn,
      nameBn: input.nameBn,
      descriptionEn: input.descriptionEn || null,
      descriptionBn: input.descriptionBn || null,
      image: input.image || null,
      parentId: input.parentId ?? null,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    },
  });

  await db.activityLog.create({
    data: {
      actorType: "ADMIN",
      actorId: guard.admin.id,
      actorName: guard.admin.name,
      action: "CATEGORY_CREATE",
      entity: "Category",
      entityId: category.id,
      meta: JSON.stringify({ nameEn: category.nameEn }),
    },
  });

  const dto = toDTO({ ...category, _count: { products: 0 } }, []);
  return NextResponse.json({ category: dto }, { status: 201 });
}
