// ─────────────────────────────────────────────────────────────
// LUXEVA — Shop view (/shop,/new,/men,/women,/accessories,/shoes-bags)
// Route-driven filtering: every filter change rewrites the hash.
// ─────────────────────────────────────────────────────────────
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { useLangValue, useT } from "@/lib/stores";
import { api } from "@/lib/api-client";
import { navigate, useHashRoute } from "@/components/router";
import { ProductCard } from "@/components/shared/product-card";
import { EmptyState } from "@/components/shared/ui-lux";
import { cn, formatNumber } from "@/lib/format";
import type { CategoryDTO, ProductListResult } from "@/lib/types";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const PAGE_SIZE = 12;

interface Preset {
  isNew?: boolean;
  cat?: string;
}

const PRESETS: Record<string, Preset> = {
  new: { isNew: true },
  men: { cat: "men" },
  women: { cat: "women" },
  accessories: { cat: "accessories" },
  "shoes-bags": { cat: "shoes,bags" },
};

// ─── Filter panel (shared by sidebar + mobile sheet) ───
function FilterPanel({
  categories,
  catSet,
  toggleCat,
  minInput,
  maxInput,
  setMinInput,
  setMaxInput,
  applyPrice,
  inStock,
  toggleStock,
}: {
  categories: CategoryDTO[];
  catSet: Set<string>;
  toggleCat: (slug: string) => void;
  minInput: string;
  maxInput: string;
  setMinInput: (v: string) => void;
  setMaxInput: (v: string) => void;
  applyPrice: () => void;
  inStock: boolean;
  toggleStock: () => void;
}) {
  const t = useT();
  const lang = useLangValue();

  const catName = (c: CategoryDTO) => (lang === "bn" ? c.nameBn : c.nameEn);

  return (
    <div className="space-y-10">
      {categories.length > 0 && (
        <div>
          <p className="mb-5 text-[11px] font-medium tracking-luxe uppercase text-muted-foreground">
            {t("category")}
          </p>
          <div className="space-y-3">
            {categories.map((c) => (
              <div key={c.id}>
                <div className="flex items-center gap-3">
                  <Checkbox
                    id={`cat-${c.slug}`}
                    checked={catSet.has(c.slug)}
                    onCheckedChange={() => toggleCat(c.slug)}
                    className="rounded-none border-foreground/30 data-[state=checked]:border-gold data-[state=checked]:bg-gold data-[state=checked]:text-white"
                  />
                  <label
                    htmlFor={`cat-${c.slug}`}
                    className="cursor-pointer text-sm text-foreground/80 transition-colors hover:text-gold"
                  >
                    {catName(c)}
                  </label>
                </div>
                {c.children && c.children.length > 0 && (
                  <div className="mt-2.5 space-y-2.5 pl-7">
                    {c.children.map((ch) => (
                      <div key={ch.id} className="flex items-center gap-3">
                        <Checkbox
                          id={`cat-${ch.slug}`}
                          checked={catSet.has(ch.slug)}
                          onCheckedChange={() => toggleCat(ch.slug)}
                          className="size-3.5 rounded-none border-foreground/30 data-[state=checked]:border-gold data-[state=checked]:bg-gold data-[state=checked]:text-white"
                        />
                        <label
                          htmlFor={`cat-${ch.slug}`}
                          className="cursor-pointer text-[13px] text-muted-foreground transition-colors hover:text-gold"
                        >
                          {catName(ch)}
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="mb-5 text-[11px] font-medium tracking-luxe uppercase text-muted-foreground">
          {t("price_range")}
        </p>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="price-min"
              className="mb-1.5 block text-[10px] tracking-luxe uppercase text-muted-foreground/70"
            >
              {t("min_price")}
            </label>
            <Input
              id="price-min"
              type="number"
              min={0}
              inputMode="numeric"
              value={minInput}
              onChange={(e) => setMinInput(e.target.value)}
              placeholder="0"
              className="h-10 w-full rounded-none border-border bg-transparent text-sm"
            />
          </div>
          <span className="mt-8 h-px w-4 shrink-0 bg-border" aria-hidden />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="price-max"
              className="mb-1.5 block text-[10px] tracking-luxe uppercase text-muted-foreground/70"
            >
              {t("max_price")}
            </label>
            <Input
              id="price-max"
              type="number"
              min={0}
              inputMode="numeric"
              value={maxInput}
              onChange={(e) => setMaxInput(e.target.value)}
              placeholder="100000"
              className="h-10 w-full rounded-none border-border bg-transparent text-sm"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={applyPrice}
          className="mt-4 w-full border border-foreground/40 py-2.5 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
        >
          {t("apply")}
        </button>
      </div>

      <div>
        <p className="mb-5 text-[11px] font-medium tracking-luxe uppercase text-muted-foreground">
          {t("availability")}
        </p>
        <div className="flex items-center gap-3">
          <Checkbox
            id="in-stock"
            checked={inStock}
            onCheckedChange={toggleStock}
            className="rounded-none border-foreground/30 data-[state=checked]:border-gold data-[state=checked]:bg-gold data-[state=checked]:text-white"
          />
          <label
            htmlFor="in-stock"
            className="cursor-pointer text-sm text-foreground/80 transition-colors hover:text-gold"
          >
            {t("in_stock_only")}
          </label>
        </div>
      </div>
    </div>
  );
}

export default function ShopView() {
  const route = useHashRoute();
  const seg0 = route.segments[0] || "shop";
  const q = route.query;
  const t = useT();
  const lang = useLangValue();

  const preset = PRESETS[seg0] || {};

  // ── Route-derived state ──
  const sort = q.sort || "new";
  const page = Math.max(1, parseInt(q.page || "1", 10) || 1);
  const min = q.min || "";
  const max = q.max || "";
  const inStock = q.inStock === "1";
  const searchQ = q.q || "";
  const col = q.col || "";
  const catParam = q.cat ?? preset.cat ?? "";
  const isNewPreset = !!preset.isNew;
  const routeKey = route.path + "?" + JSON.stringify(q);

  // ── Local state ──
  const [data, setData] = useState<ProductListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [minInput, setMinInput] = useState(min);
  const [maxInput, setMaxInput] = useState(max);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Sync price inputs whenever the route changes
  useEffect(() => {
    setMinInput(q.min || "");
    setMaxInput(q.max || "");
     
  }, [routeKey]);

  // ── Categories (fetch once) ──
  useEffect(() => {
    const ctrl = new AbortController();
    api<{ categories: CategoryDTO[] }>("/api/categories", { signal: ctrl.signal })
      .then((res) => setCategories((res.categories || []).filter((c) => !c.parentId)))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, []);

  // ── Products ──
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    const sp = new URLSearchParams();
    if (isNewPreset) sp.set("isNew", "1");
    if (catParam) sp.set("cat", catParam);
    if (col) sp.set("col", col);
    if (searchQ) sp.set("q", searchQ);
    sp.set("sort", sort);
    sp.set("page", String(page));
    sp.set("pageSize", String(PAGE_SIZE));
    if (min) sp.set("min", min);
    if (max) sp.set("max", max);
    if (inStock) sp.set("inStock", "1");

    api<ProductListResult>(`/api/products?${sp.toString()}`, { signal: ctrl.signal })
      .then((res) => {
        if (ctrl.signal.aborted) return;
        setData(res);
        setLoading(false);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
    // Derived values all change together with the route key
     
  }, [routeKey]);

  // ── Param rewriting (preserves the current route preset) ──
  const updateParams = useCallback(
    (patch: Record<string, string | number | undefined>, pathOverride?: string) => {
      const merged: Record<string, string | number | undefined> = {
        cat: catParam || undefined,
        col: col || undefined,
        sort: sort !== "new" ? sort : undefined,
        page: page > 1 ? page : undefined,
        min: min || undefined,
        max: max || undefined,
        inStock: inStock ? "1" : undefined,
        q: searchQ || undefined,
        ...patch,
      };
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(merged)) {
        const val = v === undefined ? undefined : String(v);
        if (val === undefined || val === "") continue;
        if (k === "page" && val === "1") continue;
        if (k === "sort" && val === "new") continue;
        next[k] = val;
      }
      const qs = new URLSearchParams(next).toString();
      const path = pathOverride ?? `/${seg0}`;
      navigate(qs ? `${path}?${qs}` : path, { replace: true });
    },
    [catParam, col, sort, page, min, max, inStock, searchQ, seg0]
  );

  const catSet = useMemo(
    () => new Set(catParam ? catParam.split(",").filter(Boolean) : []),
    [catParam]
  );

  const toggleCat = (slug: string) => {
    const next = new Set(catSet);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    if (next.size === 0 && preset.cat) {
      // Leaving a preset category → continue on the neutral /shop route
      updateParams({ cat: undefined, page: undefined }, "/shop");
    } else {
      updateParams({ cat: [...next].join(",") || undefined, page: undefined });
    }
  };

  const toggleStock = () => updateParams({ inStock: inStock ? undefined : "1", page: undefined });
  const applyPrice = () =>
    updateParams({ min: minInput || undefined, max: maxInput || undefined, page: undefined });
  const setSort = (v: string) => updateParams({ sort: v, page: undefined });
  const goToPage = (p: number) => updateParams({ page: p });
  const clearFilters = () => navigate(`/${seg0}`, { replace: true });

  // ── Header copy ──
  const header = (() => {
    switch (seg0) {
      case "new":
        return {
          overline: t("home_new_season"),
          title: t("nav_new"),
          desc:
            lang === "bn"
              ? "এই মৌসুমের সর্বশেষ সংগ্রহ — অ্যাটেলিয়ে থেকে সরাসরি।"
              : "The latest arrivals, straight from the atelier.",
        };
      case "men":
        return {
          overline: t("home_men"),
          title: t("nav_men"),
          desc:
            lang === "bn"
              ? "শালীন কাটিং ও নিখুঁত কারুকাজের পুরুষদের পোশাক।"
              : "Tailoring and quiet luxury for the modern gentleman.",
        };
      case "women":
        return {
          overline: t("home_women"),
          title: t("nav_women"),
          desc:
            lang === "bn"
              ? "প্রবহমান রেখা ও চিরন্তন সিলুয়েটের মহিলাদের সংগ্রহ।"
              : "Fluid lines and timeless silhouettes for her.",
        };
      case "accessories":
        return {
          overline: t("home_accessories"),
          title: t("nav_accessories"),
          desc:
            lang === "bn"
              ? "সম্পূর্ণ লুকটি সম্পন্ন করে এমন নির্বাচিত এক্সেসরিজ।"
              : "The finishing gestures — watches, jewellery and leather.",
        };
      case "shoes-bags":
        return {
          overline: lang === "bn" ? "জুতো ও ব্যাগ" : "Shoes & Bags",
          title: t("nav_shoes_bags"),
          desc:
            lang === "bn"
              ? "প্রতিটি পদক্ষেপে বিলাসিতা — চামড়া ও কারুকাজের নির্বাচন।"
              : "Leather goods and footwear made to be inherited.",
        };
      default:
        return {
          overline: lang === "bn" ? "সম্পূর্ণ কালেকশন" : "The Complete Collection",
          title: t("nav_shop_all"),
          desc:
            lang === "bn"
              ? "লাক্সেভার প্রতিটি নিখুঁত সৃষ্টি — এক পাতায়।"
              : "Every LUXEVA piece, gathered in one place.",
        };
    }
  })();

  const total = data?.total ?? 0;
  const pages = data?.pages ?? 1;
  const products = data?.products ?? [];

  const pageItems = useMemo<(number | "…")[]>(() => {
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
    const arr: (number | "…")[] = [1];
    if (page > 3) arr.push("…");
    for (let i = Math.max(2, page - 1); i <= Math.min(pages - 1, page + 1); i++) arr.push(i);
    if (page < pages - 2) arr.push("…");
    arr.push(pages);
    return arr;
  }, [pages, page]);

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
      {/* ── Header band ── */}
      <motion.header
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        className="pt-16 pb-10 text-center md:pt-24 md:pb-14"
      >
        <p className="text-[11px] font-medium tracking-luxe-wide uppercase text-gold">
          {header.overline}
        </p>
        <h1 className="mt-4 font-display text-5xl leading-tight md:text-7xl">{header.title}</h1>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground">
          {header.desc}
        </p>
        {!loading && (
          <p className="price-num mt-7 text-[11px] tracking-luxe uppercase text-muted-foreground">
            {formatNumber(total, lang)} {t("products_count")}
          </p>
        )}
      </motion.header>

      {/* ── Toolbar ── */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-4">
        <p className="price-num hidden text-[11px] tracking-luxe uppercase text-muted-foreground sm:block">
          {t("showing")} {formatNumber(from, lang)}–{formatNumber(to, lang)}{" "}
          {t("products_count")}
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-luxe uppercase text-muted-foreground transition-colors hover:text-gold"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            {t("clear_filters")}
          </button>

          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label={t("filters")}
                className="inline-flex items-center gap-2 border border-foreground/40 px-4 py-2.5 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
                {t("filters")}
              </button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-80 overflow-y-auto rounded-none border-border bg-background p-8 sm:max-w-sm"
            >
              <SheetTitle className="font-display text-2xl">{t("filters")}</SheetTitle>
              <div className="mt-8">
                <FilterPanel
                  categories={categories}
                  catSet={catSet}
                  toggleCat={toggleCat}
                  minInput={minInput}
                  maxInput={maxInput}
                  setMinInput={setMinInput}
                  setMaxInput={setMaxInput}
                  applyPrice={() => {
                    applyPrice();
                    setSheetOpen(false);
                  }}
                  inStock={inStock}
                  toggleStock={toggleStock}
                />
              </div>
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] tracking-luxe uppercase text-muted-foreground md:inline">
              {t("sort_by")}
            </span>
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger
                aria-label={t("sort_by")}
                className="h-10 w-[190px] rounded-none border-border bg-transparent text-[11px] tracking-luxe uppercase"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-none border-border">
                <SelectItem value="new">{t("sort_new")}</SelectItem>
                <SelectItem value="price_asc">{t("sort_price_asc")}</SelectItem>
                <SelectItem value="price_desc">{t("sort_price_desc")}</SelectItem>
                <SelectItem value="popular">{t("sort_popular")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* ── Body: sidebar + grid ── */}
      <div className="flex gap-12 py-12 md:py-16">
        <aside className="hidden w-56 shrink-0 lg:block" aria-label={t("filters")}>
          <div className="sticky top-24">
            <FilterPanel
              categories={categories}
              catSet={catSet}
              toggleCat={toggleCat}
              minInput={minInput}
              maxInput={maxInput}
              setMinInput={setMinInput}
              setMaxInput={setMaxInput}
              applyPrice={applyPrice}
              inStock={inStock}
              toggleStock={toggleStock}
            />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {loading ? (
            <div
              className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 xl:grid-cols-4"
              aria-busy="true"
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i}>
                  <div className="aspect-[3/4] shimmer" />
                  <div className="mt-4 h-4 w-3/4 bg-muted" />
                  <div className="mt-2 h-3 w-1/3 bg-muted" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              title={t("no_results")}
              hint={
                lang === "bn"
                  ? "ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।"
                  : "Try adjusting or clearing your filters."
              }
              action={
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-2 bg-primary px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase text-primary-foreground transition-opacity hover:opacity-90"
                >
                  {t("clear_filters")}
                </button>
              }
            />
          ) : (
            <motion.div
              key={routeKey}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: EASE }}
              className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 xl:grid-cols-4"
            >
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 4} />
              ))}
            </motion.div>
          )}

          {/* ── Pagination ── */}
          {!loading && pages > 1 && (
            <nav className="mt-16 flex items-center justify-center gap-1.5" aria-label="Pagination">
              <button
                type="button"
                onClick={() => goToPage(page - 1)}
                disabled={page <= 1}
                aria-label={t("previous")}
                className={cn(
                  "flex h-10 w-10 items-center justify-center border border-transparent text-muted-foreground transition-colors hover:border-border hover:text-gold",
                  page <= 1 && "cursor-not-allowed opacity-30"
                )}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </button>
              {pageItems.map((it, idx) =>
                it === "…" ? (
                  <span key={`gap-${idx}`} className="px-1.5 text-sm text-muted-foreground" aria-hidden>
                    …
                  </span>
                ) : (
                  <button
                    key={it}
                    type="button"
                    onClick={() => goToPage(it)}
                    aria-current={it === page ? "page" : undefined}
                    className={cn(
                      "price-num flex h-10 min-w-10 items-center justify-center border px-2 text-sm transition-colors",
                      it === page
                        ? "border-gold bg-gold text-white"
                        : "border-transparent text-muted-foreground hover:border-border hover:text-gold"
                    )}
                  >
                    {formatNumber(it, lang)}
                  </button>
                )
              )}
              <button
                type="button"
                onClick={() => goToPage(page + 1)}
                disabled={page >= pages}
                aria-label={t("next")}
                className={cn(
                  "flex h-10 w-10 items-center justify-center border border-transparent text-muted-foreground transition-colors hover:border-border hover:text-gold",
                  page >= pages && "cursor-not-allowed opacity-30"
                )}
              >
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
