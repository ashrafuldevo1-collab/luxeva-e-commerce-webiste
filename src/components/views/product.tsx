// ─────────────────────────────────────────────────────────────
// LUXEVA — Product detail view (PDP)
// Zoom gallery · variants · accordions · reviews · related
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Heart, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { useAuth, useCart, useLangValue, useSettings, useT, useWishlist } from "@/lib/stores";
import { api, ApiError } from "@/lib/api-client";
import { Link, navigate, useHashRoute } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { ProductCard, Stars } from "@/components/shared/product-card";
import { Spinner } from "@/components/shared/ui-lux";
import {
  cn,
  discountPercent,
  effectivePrice,
  formatDate,
  formatNumber,
  formatPrice,
} from "@/lib/format";
import type { ProductDTO, ProductListResult, ReviewDTO } from "@/lib/types";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.8, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export default function ProductView() {
  const route = useHashRoute();
  const slug = route.segments[1] || "";

  const t = useT();
  const lang = useLangValue();

  const addItem = useCart((s) => s.addItem);
  const setCartOpen = useCart((s) => s.setOpen);
  const customer = useAuth((s) => s.customer);
  const wishlistIds = useWishlist((s) => s.ids);
  const toggleWish = useWishlist((s) => s.toggle);
  const settings = useSettings((s) => s.settings);

  const shippingCfg = useMemo(() => {
    const fallback = { standard: 120, express: 350, freeThreshold: 50000, noteEn: "", noteBn: "" };
    const v = settings?.["shop.shipping"] as Partial<typeof fallback> | undefined;
    return { ...fallback, ...v };
  }, [settings]);

  const [product, setProduct] = useState<ProductDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [reviews, setReviews] = useState<ReviewDTO[]>([]);
  const [related, setRelated] = useState<ProductDTO[]>([]);

  // gallery
  const [activeImg, setActiveImg] = useState(0);
  const [zooming, setZooming] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");

  // variants
  const [selColor, setSelColor] = useState<string | null>(null);
  const [selSize, setSelSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  // review dialog
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  // ── Fetch product ──
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setNotFound(false);
    setProduct(null);
    setReviews([]);
    setRelated([]);
    window.scrollTo({ top: 0, behavior: "auto" });
    api<{ product: ProductDTO }>(`/api/products/${encodeURIComponent(slug)}`, { signal: ctrl.signal })
      .then((res) => {
        if (ctrl.signal.aborted) return;
        setProduct(res.product);
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setNotFound(e instanceof ApiError && e.status === 404);
        setLoading(false);
      });
    return () => ctrl.abort();
  }, [slug]);

  // ── Reset selections when the product changes ──
  useEffect(() => {
    if (!product) return;
    const firstColor = product.variants[0]?.color ?? null;
    setSelColor(firstColor);
    setSelSize(null);
    setQty(1);
    setActiveImg(0);
    setZooming(false);
  }, [product]);

  // ── Reviews ──
  useEffect(() => {
    if (!product) return;
    const ctrl = new AbortController();
    api<{ reviews: ReviewDTO[] }>(
      `/api/reviews?productId=${encodeURIComponent(product.id)}`,
      { signal: ctrl.signal }
    )
      .then((res) => {
        if (!ctrl.signal.aborted) setReviews(res.reviews || []);
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [product]);

  // ── Related pieces ──
  useEffect(() => {
    if (!product?.category?.slug) {
      setRelated([]);
      return;
    }
    const ctrl = new AbortController();
    api<ProductListResult>(
      `/api/products?cat=${encodeURIComponent(product.category.slug)}&pageSize=8`,
      { signal: ctrl.signal }
    )
      .then((res) => {
        if (ctrl.signal.aborted) return;
        setRelated(res.products.filter((p) => p.id !== product.id).slice(0, 4));
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [product]);

  // Prefill reviewer name when dialog opens
  useEffect(() => {
    if (reviewOpen && !reviewName && customer?.name) setReviewName(customer.name);
     
  }, [reviewOpen, customer]);

  const images = useMemo(() => {
    if (!product) return [];
    return [...product.images].sort((a, b) => a.sort - b.sort);
  }, [product]);

  const colors = useMemo(() => {
    if (!product) return [];
    const map = new Map<string, { color: string; colorHex: string | null }>();
    for (const v of product.variants) {
      if (!map.has(v.color)) map.set(v.color, { color: v.color, colorHex: v.colorHex });
    }
    return [...map.values()];
  }, [product]);

  const sizesForColor = useMemo(
    () => (product && selColor ? product.variants.filter((v) => v.color === selColor) : []),
    [product, selColor]
  );

  const selectedVariant = useMemo(
    () =>
      product && selColor && selSize
        ? product.variants.find((v) => v.color === selColor && v.size === selSize) ?? null
        : null,
    [product, selColor, selSize]
  );

  if (!product) {
    if (loading) {
      return (
        <div className="py-32">
          <Spinner />
        </div>
      );
    }
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="text-[11px] tracking-luxe-wide uppercase text-gold">
          {notFound ? "404" : lang === "bn" ? "ত্রুটি" : "Error"}
        </p>
        <h1 className="font-display text-5xl">
          {lang === "bn" ? "এই পণ্যটি খুঁজে পাওয়া যায়নি" : "This piece could not be found"}
        </h1>
        <p className="max-w-md text-sm text-muted-foreground">
          {lang === "bn"
            ? "সংগ্রহটি সম্ভবত সরিয়ে নেওয়া হয়েছে — তবে আরও অনেক কিছু অপেক্ষা করছে।"
            : "It may have left the atelier — but the collections are waiting."}
        </p>
        <button
          type="button"
          onClick={() => navigate("/shop")}
          className="mt-2 border border-foreground/40 px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
        >
          {t("nav_shop_all")}
        </button>
      </div>
    );
  }

  const name = lang === "bn" ? product.nameBn : product.nameEn;
  const shortDesc = lang === "bn" ? product.shortDescBn : product.shortDescEn;
  const desc = lang === "bn" ? product.descBn : product.descEn;
  const material = lang === "bn" ? product.materialBn : product.materialEn;
  const specs = (lang === "bn" ? product.specsBn : product.specsEn) ?? [];

  const price = effectivePrice(product);
  const pct = discountPercent(product);
  const variantDelta = selectedVariant?.priceDelta ?? 0;
  const displayPrice = price + variantDelta;
  const originalDisplay = pct > 0 ? product.price + variantDelta : null;
  const stock = selectedVariant?.stock ?? 0;
  const maxQty = Math.min(10, Math.max(1, stock));
  const totalStock = product.variants.reduce((a, v) => a + v.stock, 0);
  const soldOut = totalStock === 0;

  const mainImage = images[activeImg] ?? images[0];
  const mainSrc = mainImage?.url ?? "";
  const mainAlt = (lang === "bn" ? mainImage?.altBn : mainImage?.altEn) || name;

  const addToBag = async () => {
    if (!product || !selSize || !selColor || adding) return;
    setAdding(true);
    try {
      await addItem({ productId: product.id, size: selSize, color: selColor, qty });
      setCartOpen(true);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t("error_generic"));
    } finally {
      setAdding(false);
    }
  };

  const wish = () => {
    if (!product) return;
    const added = toggleWish(product.id);
    toast.success(added ? t("add_to_wishlist") : t("removed_from_wishlist"), { description: name });
  };

  const submitReview = async () => {
    if (!product) return;
    setReviewError(null);
    if (reviewName.trim().length < 2) {
      setReviewError(t("required_field"));
      return;
    }
    if (reviewRating < 1) {
      setReviewError(t("your_rating"));
      return;
    }
    if (reviewComment.trim().length < 10) {
      setReviewError(
        lang === "bn" ? "অন্তত ১০ অক্ষর লিখুন।" : "Please write at least 10 characters."
      );
      return;
    }
    setSubmittingReview(true);
    try {
      await api("/api/reviews", {
        method: "POST",
        body: {
          productId: product.id,
          authorName: reviewName.trim(),
          rating: reviewRating,
          title: reviewTitle.trim() || undefined,
          comment: reviewComment.trim(),
        },
      });
      toast.success(t("review_submitted"));
      setReviewOpen(false);
      setReviewRating(0);
      setReviewTitle("");
      setReviewComment("");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t("error_generic"));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
      {/* ── Main grid ── */}
      <div className="grid gap-12 pt-8 md:pt-12 lg:grid-cols-2 lg:gap-16 xl:gap-20">
        {/* ── LEFT: gallery ── */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div
            className="relative aspect-[3/4] cursor-zoom-in overflow-hidden bg-muted"
            onMouseEnter={() => setZooming(true)}
            onMouseLeave={() => setZooming(false)}
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - r.left) / r.width) * 100;
              const y = ((e.clientY - r.top) / r.height) * 100;
              setOrigin(`${x}% ${y}%`);
            }}
          >
            <motion.div
              key={activeImg}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="h-full w-full"
            >
              <div
                className="h-full w-full transition-transform duration-300 ease-out"
                style={{
                  transformOrigin: origin,
                  transform: zooming ? "scale(1.5)" : "scale(1)",
                }}
              >
                <LuxImage
                  src={mainSrc}
                  alt={mainAlt}
                  eager
                  wrapperClassName="h-full w-full"
                  className="h-full w-full object-cover"
                />
              </div>
            </motion.div>
            <span className="pointer-events-none absolute right-3 top-3 hidden border border-border/60 bg-background/80 px-3 py-1.5 text-[10px] font-medium tracking-luxe uppercase text-muted-foreground backdrop-blur md:block">
              {t("zoom_hint")}
            </span>
          </div>

          {images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1" role="list">
              {images.map((im, i) => (
                <button
                  key={im.id}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  aria-label={`${name} — ${i + 1}`}
                  aria-current={i === activeImg}
                  className={cn(
                    "w-20 shrink-0 border p-0 transition-all",
                    i === activeImg
                      ? "border-gold opacity-100"
                      : "border-transparent opacity-60 hover:opacity-100"
                  )}
                >
                  <LuxImage
                    src={im.url}
                    alt={(lang === "bn" ? im.altBn : im.altEn) || name}
                    wrapperClassName="aspect-[3/4]"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── RIGHT: details ── */}
        <div>
          {/* breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-[11px] tracking-luxe uppercase text-muted-foreground"
          >
            <Link to="/" className="transition-colors hover:text-gold">
              {t("nav_home")}
            </Link>
            <span aria-hidden>/</span>
            {product.category && (
              <>
                <Link
                  to={`/shop?cat=${encodeURIComponent(product.category.slug)}`}
                  className="transition-colors hover:text-gold"
                >
                  {lang === "bn" ? product.category.nameBn : product.category.nameEn}
                </Link>
                <span aria-hidden>/</span>
              </>
            )}
            <span className="text-foreground/70">{name}</span>
          </nav>

          {/* badges */}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {product.isNew && (
              <span className="border border-gold px-2.5 py-1 text-[10px] font-medium tracking-luxe uppercase text-gold">
                {t("new")}
              </span>
            )}
            {pct > 0 && (
              <span className="bg-gold px-2.5 py-1 text-[10px] font-medium tracking-luxe uppercase text-white">
                −{pct}%
              </span>
            )}
            {product.isLimited && (
              <span className="border border-gold px-2.5 py-1 text-[10px] font-medium tracking-luxe uppercase text-gold">
                {t("limited_edition")}
              </span>
            )}
          </div>

          <h1 className="mt-4 font-display text-4xl leading-tight md:text-5xl">{name}</h1>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Stars rating={product.ratingAvg} />
            <span className="price-num text-[11px] tracking-luxe uppercase text-muted-foreground">
              ({formatNumber(product.ratingCount, lang)})
            </span>
            <span className="price-num text-[11px] tracking-luxe uppercase text-muted-foreground">
              {formatNumber(product.soldCount, lang)}+ {lang === "bn" ? "বিক্রি" : "sold"}
            </span>
          </div>

          {/* price */}
          <div className="mt-6 flex flex-wrap items-baseline gap-4">
            <p className="price-num font-display text-3xl">{formatPrice(displayPrice, lang)}</p>
            {originalDisplay && (
              <>
                <p className="price-num text-base text-muted-foreground line-through">
                  {formatPrice(originalDisplay, lang)}
                </p>
                <span className="bg-gold/15 px-2.5 py-1 text-[10px] font-medium tracking-luxe uppercase text-gold-deep dark:text-gold">
                  {lang === "bn" ? "সাশ্রয়" : "Save"} {formatPrice(product.price - price, lang)}
                </span>
              </>
            )}
          </div>

          {shortDesc && (
            <p className="mt-6 max-w-prose text-sm leading-relaxed text-muted-foreground">
              {shortDesc}
            </p>
          )}

          {/* colour */}
          {colors.length > 0 && (
            <div className="mt-9">
              <p className="mb-3 text-[11px] font-medium tracking-luxe uppercase text-muted-foreground">
                {t("select_color")}
                {selColor && (
                  <span className="ml-2 tracking-normal text-foreground/70 normal-case">{selColor}</span>
                )}
              </p>
              <div className="flex flex-wrap gap-2.5">
                {colors.map((c) => (
                  <button
                    key={c.color}
                    type="button"
                    onClick={() => {
                      setSelColor(c.color);
                      setSelSize(null);
                      setQty(1);
                    }}
                    aria-pressed={selColor === c.color}
                    className={cn(
                      "flex items-center gap-2.5 border px-3.5 py-2.5 transition-all",
                      selColor === c.color
                        ? "border-gold ring-1 ring-gold"
                        : "border-border hover:border-gold/60"
                    )}
                  >
                    <span
                      aria-hidden
                      className="block h-3.5 w-3.5 rounded-full border border-foreground/10"
                      style={{ backgroundColor: c.colorHex || "#c9ab6f" }}
                    />
                    <span className="text-[11px] tracking-luxe uppercase">{c.color}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* size */}
          {sizesForColor.length > 0 && (
            <div className="mt-7">
              <div className="mb-3 flex items-center justify-between gap-4">
                <p className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground">
                  {t("size")}
                </p>
                {!selSize && !soldOut && <p className="text-[11px] text-gold">{t("select_size")}</p>}
              </div>
              <div className="flex flex-wrap gap-2.5">
                {sizesForColor.map((v) => {
                  const out = v.stock === 0;
                  const low = !out && v.stock <= 3;
                  return (
                    <div key={v.id} className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        disabled={out}
                        onClick={() => {
                          setSelSize(v.size);
                          setQty(1);
                        }}
                        aria-pressed={selSize === v.size}
                        className={cn(
                          "min-w-14 border px-4 py-2.5 text-[12px] tracking-wider transition-all",
                          out && "cursor-not-allowed text-muted-foreground/60 line-through",
                          !out && selSize === v.size && "border-gold bg-gold/5 ring-1 ring-gold",
                          !out && selSize !== v.size && "border-border hover:border-gold/60"
                        )}
                      >
                        {v.size}
                      </button>
                      {low && (
                        <span className="text-[10px] tracking-wide text-gold">{t("low_stock")}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* qty + actions */}
          <div className="mt-9 flex flex-wrap items-stretch gap-3">
            <div className="flex items-stretch border border-border">
              <button
                type="button"
                onClick={() => setQty((v) => Math.max(1, v - 1))}
                disabled={qty <= 1}
                aria-label={lang === "bn" ? "কমান" : "Decrease quantity"}
                className="flex h-14 w-12 items-center justify-center transition-colors hover:text-gold disabled:opacity-30"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden />
              </button>
              <span
                className="price-num flex h-14 w-12 items-center justify-center border-x border-border text-sm"
                aria-live="polite"
              >
                {formatNumber(qty, lang)}
              </span>
              <button
                type="button"
                onClick={() => setQty((v) => Math.min(maxQty, v + 1))}
                disabled={qty >= maxQty}
                aria-label={lang === "bn" ? "বাড়ান" : "Increase quantity"}
                className="flex h-14 w-12 items-center justify-center transition-colors hover:text-gold disabled:opacity-30"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>

            <button
              type="button"
              onClick={addToBag}
              disabled={soldOut || !selSize || adding}
              className={cn(
                "min-w-52 flex-1 px-8 py-4 text-[11px] font-medium tracking-luxe uppercase transition-all",
                soldOut || !selSize
                  ? "cursor-not-allowed bg-foreground/10 text-muted-foreground"
                  : "bg-primary text-primary-foreground hover:opacity-90"
              )}
            >
              {soldOut ? t("out_of_stock") : adding ? t("loading") : t("add_to_cart")}
            </button>

            <button
              type="button"
              onClick={wish}
              aria-label={t("add_to_wishlist")}
              className={cn(
                "flex h-14 w-14 items-center justify-center border transition-all hover:border-gold hover:text-gold",
                product && wishlistIds.includes(product.id)
                  ? "border-gold text-gold"
                  : "border-border text-foreground/70"
              )}
            >
              <Heart
                className={cn(
                  "h-4 w-4",
                  product && wishlistIds.includes(product.id) && "fill-gold"
                )}
                aria-hidden
              />
            </button>
          </div>

          {/* info rows */}
          <div className="mt-7 space-y-2 text-[11px] tracking-luxe uppercase text-muted-foreground">
            <p>
              {t("sku_label")}: <span className="text-foreground/70">{product.sku}</span>
            </p>
            {material && (
              <p className="truncate">
                {t("product_material")}:{" "}
                <span className="tracking-normal text-foreground/70 normal-case">{material}</span>
              </p>
            )}
          </div>

          {/* accordions */}
          <Accordion type="multiple" className="mt-10 border-t border-border">
            <AccordionItem value="desc" className="border-b border-border">
              <AccordionTrigger className="py-4 text-[11px] font-medium tracking-luxe uppercase hover:no-underline hover:text-gold data-[state=open]:text-gold">
                {t("product_description")}
              </AccordionTrigger>
              <AccordionContent className="text-sm">
                {(desc || "").split(/\n+/).filter(Boolean).map((p, i) => (
                  <p key={i} className="mb-3 leading-relaxed text-muted-foreground last:mb-0">
                    {p}
                  </p>
                ))}
              </AccordionContent>
            </AccordionItem>

            {material && (
              <AccordionItem value="material" className="border-b border-border">
                <AccordionTrigger className="py-4 text-[11px] font-medium tracking-luxe uppercase hover:no-underline hover:text-gold data-[state=open]:text-gold">
                  {t("product_material")}
                </AccordionTrigger>
                <AccordionContent className="text-sm">
                  <p className="leading-relaxed text-muted-foreground">{material}</p>
                </AccordionContent>
              </AccordionItem>
            )}

            {specs.length > 0 && (
              <AccordionItem value="specs" className="border-b border-border">
                <AccordionTrigger className="py-4 text-[11px] font-medium tracking-luxe uppercase hover:no-underline hover:text-gold data-[state=open]:text-gold">
                  {t("product_specs")}
                </AccordionTrigger>
                <AccordionContent>
                  <dl>
                    {specs.map((s, i) => (
                      <div
                        key={i}
                        className="flex items-baseline justify-between gap-6 border-b border-border/60 py-2.5 last:border-0"
                      >
                        <dt className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                          {s.label}
                        </dt>
                        <dd className="text-right text-sm">{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                </AccordionContent>
              </AccordionItem>
            )}

            <AccordionItem value="shipping" className="border-b border-border">
              <AccordionTrigger className="py-4 text-[11px] font-medium tracking-luxe uppercase hover:no-underline hover:text-gold data-[state=open]:text-gold">
                {t("product_shipping")}
              </AccordionTrigger>
              <AccordionContent className="text-sm">
                <div className="space-y-2.5 text-muted-foreground">
                  <div className="flex items-baseline justify-between gap-6">
                    <span>{t("standard_shipping")}</span>
                    <span className="price-num">{formatPrice(shippingCfg.standard, lang)}</span>
                  </div>
                  <div className="flex items-baseline justify-between gap-6">
                    <span>{t("express_shipping")}</span>
                    <span className="price-num">{formatPrice(shippingCfg.express, lang)}</span>
                  </div>
                  <p>
                    {t("free_shipping_note")} {formatPrice(shippingCfg.freeThreshold, lang)}.
                  </p>
                  {(lang === "bn" ? shippingCfg.noteBn : shippingCfg.noteEn) && (
                    <p>{lang === "bn" ? shippingCfg.noteBn : shippingCfg.noteEn}</p>
                  )}
                  <p>
                    {lang === "bn"
                      ? "১৪ দিনের মধ্যে বিনামূল্যে রিটার্ন সম্ভব। বিস্তারিত: "
                      : "Complimentary 14-day returns. Details: "}
                    <Link to="/returns-policy" className="text-gold underline underline-offset-4">
                      {t("returns_title")}
                    </Link>
                  </p>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      {/* ── Reviews ── */}
      <section className="mt-24 border-t border-border pt-16" id="reviews">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="mb-3 text-[11px] font-medium tracking-luxe-wide uppercase text-gold">
                {t("home_reviews")}
              </p>
              <h2 className="font-display text-4xl md:text-5xl">{t("product_reviews")}</h2>
            </div>
            <button
              type="button"
              onClick={() => setReviewOpen(true)}
              className="border border-foreground/40 px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
            >
              {t("write_review")}
            </button>
          </div>

          <div className="mt-12">
            {reviews.length === 0 ? (
              <p className="py-8 text-sm text-muted-foreground">{t("no_reviews")}</p>
            ) : (
              <ul>
                {reviews.map((r) => (
                  <li key={r.id} className="border-b border-border py-8 first:pt-0">
                    <div className="flex flex-wrap items-center gap-4">
                      <Stars rating={r.rating} />
                      <span className="text-sm font-medium">{r.authorName}</span>
                      <span className="price-num text-[11px] tracking-wide text-muted-foreground">
                        {formatDate(r.createdAt, lang)}
                      </span>
                    </div>
                    {r.title && (
                      <h3 className="mt-3 font-display text-xl leading-snug">{r.title}</h3>
                    )}
                    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                      {r.comment}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Reveal>
      </section>

      {/* ── Related ── */}
      {related.length > 0 && (
        <section className="mt-24 border-t border-border pt-16 pb-24">
          <Reveal>
            <p className="mb-3 text-[11px] font-medium tracking-luxe-wide uppercase text-gold">
              {product.category
                ? lang === "bn"
                  ? product.category.nameBn
                  : product.category.nameEn
                : ""}
            </p>
            <h2 className="font-display text-4xl md:text-5xl">
              {lang === "bn" ? "আপনারও ভালো লাগতে পারে" : "You may also adore"}
            </h2>
            <div className="mt-12 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {/* ── Write review dialog ── */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-none border-border bg-background p-8 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl">{t("write_review")}</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">{name}</DialogDescription>
          </DialogHeader>

          <div className="mt-2 space-y-5">
            <div>
              <Label
                htmlFor="review-name"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("your_name")}
              </Label>
              <Input
                id="review-name"
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                className="mt-2 rounded-none border-border bg-transparent"
              />
            </div>

            <div>
              <p className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground">
                {t("your_rating")}
              </p>
              <div
                className="mt-3 flex items-center gap-1.5"
                role="radiogroup"
                aria-label={t("your_rating")}
              >
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={reviewRating === i}
                    aria-label={`${i}/5`}
                    onClick={() => setReviewRating(i)}
                    className="group p-1.5"
                  >
                    <span
                      className={cn(
                        "block h-3.5 w-3.5 rotate-45 border transition-colors",
                        i <= reviewRating ? "border-gold bg-gold" : "border-border group-hover:border-gold"
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label
                htmlFor="review-title"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("review_title")} ({t("optional")})
              </Label>
              <Input
                id="review-title"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="mt-2 rounded-none border-border bg-transparent"
              />
            </div>

            <div>
              <Label
                htmlFor="review-comment"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("review_comment")}
              </Label>
              <Textarea
                id="review-comment"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                rows={5}
                className="mt-2 rounded-none border-border bg-transparent"
              />
            </div>

            {reviewError && <p className="text-[11px] text-destructive">{reviewError}</p>}
          </div>

          <DialogFooter className="mt-2 flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setReviewOpen(false)}
              className="border border-foreground/40 px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              onClick={submitReview}
              disabled={submittingReview}
              className="bg-primary px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submittingReview ? t("loading") : t("submit")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
