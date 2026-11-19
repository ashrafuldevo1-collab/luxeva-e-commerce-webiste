// ─────────────────────────────────────────────────────────────
// LUXEVA — Wishlist view (/wishlist)
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useLangValue, useT, useWishlist } from "@/lib/stores";
import { api } from "@/lib/api-client";
import { Link } from "@/components/router";
import { ProductCard } from "@/components/shared/product-card";
import { EmptyState } from "@/components/shared/ui-lux";
import { formatNumber } from "@/lib/format";
import type { ProductDTO, ProductListResult } from "@/lib/types";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function WishlistView() {
  const ids = useWishlist((s) => s.ids);
  const t = useT();
  const lang = useLangValue();

  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(false);

  const idsKey = ids.join(",");

  useEffect(() => {
    if (!idsKey) {
      setProducts([]);
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    api<ProductListResult>(`/api/products?ids=${encodeURIComponent(idsKey)}&pageSize=48`, {
      signal: ctrl.signal,
    })
      .then((res) => {
        if (ctrl.signal.aborted) return;
        setProducts(res.products || []);
        setLoading(false);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [idsKey]);

  if (ids.length === 0) {
    return (
      <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
        <EmptyState
          icon={<Heart className="h-10 w-10" aria-hidden />}
          title={t("wishlist_empty")}
          hint={t("wishlist_empty_hint")}
          action={
            <Link
              to="/shop"
              className="mt-2 bg-primary px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase text-primary-foreground transition-opacity hover:opacity-90"
            >
              {t("continue_shopping")}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
      <motion.header
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        className="pt-16 pb-12 text-center md:pt-20"
      >
        <p className="text-[11px] font-medium tracking-luxe-wide uppercase text-gold">
          {lang === "bn" ? "সংরক্ষিত পছন্দ" : "Saved Pieces"}
        </p>
        <h1 className="price-num mt-4 font-display text-5xl leading-tight md:text-6xl">
          {formatNumber(ids.length, lang)} {t("nav_wishlist")}
        </h1>
      </motion.header>

      {loading ? (
        <div
          className="grid grid-cols-2 gap-x-6 gap-y-12 pb-24 md:grid-cols-3 xl:grid-cols-4"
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
          icon={<Heart className="h-10 w-10" aria-hidden />}
          title={t("no_results")}
          hint={t("wishlist_empty_hint")}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: EASE }}
          className="grid grid-cols-2 gap-x-6 gap-y-12 pb-24 md:grid-cols-3 xl:grid-cols-4"
        >
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 4} />
          ))}
        </motion.div>
      )}
    </div>
  );
}
