// ─────────────────────────────────────────────────────────────
// LUXEVA — Collections index + collection detail (editorial)
// Routes: /collections, /collection/{slug}
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Link, useHashRoute } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { ProductCard } from "@/components/shared/product-card";
import { EmptyState, Spinner } from "@/components/shared/ui-lux";
import { useLangValue, useT } from "@/lib/stores";
import { api } from "@/lib/api-client";
import type { CollectionDTO, ProductDTO, ProductListResult } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;

function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ─── Index: all collections ───
function CollectionsIndex() {
  const lang = useLangValue();
  const t = useT();
  const [collections, setCollections] = useState<CollectionDTO[] | null>(null);

  useEffect(() => {
    let alive = true;
    api<{ collections: CollectionDTO[] }>("/api/collections")
      .then((r) => alive && setCollections(r.collections ?? []))
      .catch(() => alive && setCollections([]));
    return () => {
      alive = false;
    };
  }, []);

  const L = lang === "bn";

  return (
    <div className="bg-background">
      <header className="mx-auto max-w-[1600px] px-5 pb-6 pt-16 text-center md:px-10 md:pt-24">
        <Reveal>
          <p className="text-[11px] font-medium uppercase tracking-luxe-wide text-gold">
            {L ? "মৌসুমি গল্প" : "Seasonal Stories"}
          </p>
          <h1 className="mt-4 font-display text-5xl md:text-6xl">
            {t("collections_title")}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[13px] leading-relaxed text-muted-foreground md:text-sm">
            {t("collections_subtitle")}
          </p>
          <div className="hairline-gold mx-auto mt-10 max-w-[240px]" />
        </Reveal>
      </header>

      <section aria-label={t("collections_title")} className="mx-auto max-w-[1600px] px-5 pb-24 pt-10 md:px-10">
        {collections === null ? (
          <Spinner />
        ) : collections.length === 0 ? (
          <EmptyState
            title={t("collections_title")}
            hint={L ? "শীঘ্রই আসছে।" : "New collections are being composed."}
          />
        ) : (
          <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((c, i) => {
              const name = L ? c.nameBn : c.nameEn;
              const sub = L ? c.subtitleBn : c.subtitleEn;
              const chip = [c.season, c.year].filter(Boolean).join(" · ");
              return (
                <Reveal key={c.id} delay={(i % 3) * 0.08}>
                  <Link
                    to={`/collection/${c.slug}`}
                    ariaLabel={name}
                    className="group block"
                  >
                    <LuxImage
                      src={c.coverImage ?? ""}
                      alt={name}
                      wrapperClassName="aspect-[4/5]"
                      className="img-cinema"
                    />
                    <div className="flex items-start justify-between gap-3 pt-5">
                      <div>
                        <h2 className="font-display text-2xl leading-tight transition-colors group-hover:text-gold md:text-3xl">
                          {name}
                        </h2>
                        {sub && (
                          <p className="mt-1 text-[12px] text-muted-foreground">
                            {sub}
                          </p>
                        )}
                      </div>
                      {chip && (
                        <span className="shrink-0 border border-border px-2.5 py-1 text-[10px] uppercase tracking-luxe text-muted-foreground transition-colors group-hover:border-gold group-hover:text-gold">
                          {chip}
                        </span>
                      )}
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

// ─── Detail: one collection + its products ───
function CollectionDetail({ slug }: { slug: string }) {
  const lang = useLangValue();
  const t = useT();
  const [collection, setCollection] = useState<CollectionDTO | null | undefined>(undefined);
  const [products, setProducts] = useState<ProductDTO[] | null>(null);
  const { scrollY } = useScroll();
  const parallaxY = useTransform(scrollY, [0, 600], [0, 110]);

  useEffect(() => {
    let alive = true;
    api<{ collections: CollectionDTO[] }>("/api/collections")
      .then((r) => {
        if (!alive) return;
        const found = (r.collections ?? []).find((c) => c.slug === slug) ?? null;
        setCollection(found);
      })
      .catch(() => alive && setCollection(null));
    api<ProductListResult>(`/api/products?col=${encodeURIComponent(slug)}&pageSize=48`)
      .then((r) => alive && setProducts(r.products ?? []))
      .catch(() => alive && setProducts([]));
    return () => {
      alive = false;
    };
  }, [slug]);

  const L = lang === "bn";
  const meta = useMemo(() => {
    if (!collection) return "";
    return [collection.season, collection.year].filter(Boolean).join(" · ");
  }, [collection]);

  if (collection === undefined) return <Spinner className="min-h-[60vh]" />;

  if (collection === null) {
    return (
      <EmptyState
        title={L ? "কালেকশন পাওয়া যায়নি" : "Collection not found"}
        hint={L ? "এই গল্পটি হয়তো অন্য নামে আছে।" : "This story may live under another name."}
        action={
          <Link
            to="/collections"
            className="border border-foreground/40 px-8 py-3.5 text-[11px] uppercase tracking-luxe transition-colors hover:border-gold hover:text-gold"
          >
            {t("nav_collections")}
          </Link>
        }
      />
    );
  }

  const name = L ? collection.nameBn : collection.nameEn;
  const sub = L ? collection.subtitleBn : collection.subtitleEn;
  const desc = L ? collection.descriptionBn : collection.descriptionEn;

  return (
    <div className="bg-background">
      {/* Hero cover — parallax-lite */}
      <section aria-label={name} className="relative h-[50vh] min-h-[380px] overflow-hidden bg-[#0b0a08]">
        <motion.div style={{ y: parallaxY }} className="absolute inset-x-0 -top-[110px] bottom-[-110px]">
          <div className="h-full w-full">
            <LuxImage
              src={collection.coverImage ?? ""}
              alt={name}
              eager
              wrapperClassName="h-full w-full"
              className="object-cover"
            />
          </div>
        </motion.div>
        <div className="absolute inset-0 bg-black/45" />
        <div className="absolute inset-x-0 bottom-0">
          <div className="mx-auto max-w-[1600px] px-5 pb-12 md:px-10">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease: EASE }}
            >
              {meta && (
                <p className="mb-3 text-[11px] uppercase tracking-luxe-wide text-gold-soft">
                  {meta}
                </p>
              )}
              <h1 className="font-display text-5xl leading-none text-ivory md:text-7xl">
                {name}
              </h1>
              {sub && (
                <p className="mt-3 max-w-xl text-[12px] uppercase tracking-luxe text-ivory/70">
                  {sub}
                </p>
              )}
              {desc && (
                <p className="mt-5 max-w-xl text-[13px] leading-loose text-ivory/80">
                  {desc}
                </p>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Products */}
      <section
        aria-label={t("shop_collection")}
        className="mx-auto max-w-[1600px] px-5 py-16 md:px-10 md:py-24"
      >
        {products === null ? (
          <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <div key={s} className="shimmer aspect-[3/4]" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            title={L ? "এই কালেকশনে এখনো নিদর্শন নেই" : "No pieces in this collection yet"}
            hint={L ? "নতুন সংগ্রহ শীঘ্রই আসছে।" : "The atelier is still at work on this story."}
            action={
              <Link
                to="/shop"
                className="border border-foreground/40 px-8 py-3.5 text-[11px] uppercase tracking-luxe transition-colors hover:border-gold hover:text-gold"
              >
                {t("nav_shop_all")}
              </Link>
            }
          />
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: EASE }}
            className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-4"
          >
            {products.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 4} />
            ))}
          </motion.div>
        )}
      </section>
    </div>
  );
}

export default function CollectionsView() {
  const route = useHashRoute();
  if (route.segments[0] === "collection" && route.segments[1]) {
    return <CollectionDetail slug={route.segments[1]} />;
  }
  return <CollectionsIndex />;
}
