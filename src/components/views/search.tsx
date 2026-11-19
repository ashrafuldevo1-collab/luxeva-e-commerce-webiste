// ─────────────────────────────────────────────────────────────
// LUXEVA — Search results view (/search?q=)
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { useLangValue, useT } from "@/lib/stores";
import { api } from "@/lib/api-client";
import { Link, useHashRoute } from "@/components/router";
import { ProductCard } from "@/components/shared/product-card";
import { EmptyState } from "@/components/shared/ui-lux";
import { formatNumber } from "@/lib/format";
import type { ProductListResult } from "@/lib/types";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SUGGESTIONS = ["Ivory", "Cashmere", "Gold", "Watch", "Bag"];

export default function SearchView() {
  const route = useHashRoute();
  const q = (route.query.q || "").trim();
  const t = useT();
  const lang = useLangValue();

  const [data, setData] = useState<ProductListResult | null>(null);
  const [loading, setLoading] = useState(false);

  // Debounced fetch (300ms) — q arrives via the hash query
  useEffect(() => {
    if (!q) {
      setData(null);
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const timer = setTimeout(() => {
      api<ProductListResult>(`/api/products?q=${encodeURIComponent(q)}&pageSize=24`, {
        signal: ctrl.signal,
      })
        .then((res) => {
          if (ctrl.signal.aborted) return;
          setData(res);
          setLoading(false);
        })
        .catch(() => {
          if (!ctrl.signal.aborted) setLoading(false);
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q]);

  const total = data?.total ?? 0;
  const products = data?.products ?? [];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
      {/* ── Header ── */}
      <motion.header
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        className="pt-16 pb-12 text-center md:pt-24"
      >
        <p className="text-[11px] font-medium tracking-luxe-wide uppercase text-gold">
          {t("search_results")}
        </p>
        {q ? (
          <>
            <h1 className="mt-4 font-display text-4xl italic leading-tight md:text-6xl">
              &ldquo;{q}&rdquo;
            </h1>
            {!loading && (
              <p className="price-num mt-5 text-[11px] tracking-luxe uppercase text-muted-foreground">
                {formatNumber(total, lang)} {t("results_for")} &ldquo;{q}&rdquo;
              </p>
            )}
          </>
        ) : (
          <p className="mx-auto mt-6 flex max-w-md items-center justify-center gap-3 text-sm text-muted-foreground">
            <Search className="h-4 w-4 text-gold" aria-hidden />
            {t("search_placeholder")}
          </p>
        )}
      </motion.header>

      {/* ── Results ── */}
      {!q ? (
        <EmptyState
          icon={<Search className="h-10 w-10" aria-hidden />}
          title={t("nav_search")}
          hint={t("search_placeholder")}
        />
      ) : loading ? (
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
        <div className="pb-24">
          <EmptyState
            icon={<Search className="h-10 w-10" aria-hidden />}
            title={t("no_results")}
            hint={
              lang === "bn"
                ? "বানান পরীক্ষা করুন অথবা নিচের পরামর্শগুলো ব্যবহার করুন।"
                : "Check your spelling, or explore a suggestion below."
            }
          />
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            {SUGGESTIONS.map((s) => (
              <Link
                key={s}
                to={`/search?q=${encodeURIComponent(s)}`}
                className="border border-border px-5 py-2.5 text-[11px] font-medium tracking-luxe uppercase text-muted-foreground transition-colors hover:border-gold hover:text-gold"
              >
                {s}
              </Link>
            ))}
          </div>
        </div>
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
