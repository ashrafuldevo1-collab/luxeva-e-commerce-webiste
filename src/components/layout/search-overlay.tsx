// ─────────────────────────────────────────────────────────────
// LUXEVA — Search overlay (fullscreen, debounced live results)
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { useLangValue, useT, useUI } from "@/lib/stores";
import { api } from "@/lib/api-client";
import { formatPrice } from "@/lib/format";
import type { ProductDTO } from "@/lib/types";

const POPULAR: { to: string; en: string; bn: string }[] = [
  { to: "/new", en: "New Arrivals", bn: "নতুন সংগ্রহ" },
  { to: "/women", en: "Women", bn: "মহিলা" },
  { to: "/men", en: "Men", bn: "পুরুষ" },
  { to: "/shop?cat=watches", en: "Watches", bn: "ঘড়ি" },
  { to: "/shop?cat=bags", en: "Bags", bn: "ব্যাগ" },
];

export default function SearchOverlay() {
  const lang = useLangValue();
  const t = useT();
  const open = useUI((s) => s.searchOpen);
  const setOpen = useUI((s) => s.setSearchOpen);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<ProductDTO[]>([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // autofocus + body scroll lock + reset
  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 80);
      document.body.style.overflow = "hidden";
      return () => {
        window.clearTimeout(id);
        document.body.style.overflow = "";
      };
    }
    setQ("");
    setResults([]);
  }, [open]);

  // debounced live search
  useEffect(() => {
    if (!open) return;
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const id = window.setTimeout(() => {
      api<{ products: ProductDTO[] }>(
        `/api/products?q=${encodeURIComponent(term)}&pageSize=6`
      )
        .then((r) => setResults(r.products ?? []))
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 300);
    return () => window.clearTimeout(id);
  }, [q, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t("nav_search")}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[70] flex flex-col bg-background"
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
        >
          {/* Top: input row */}
          <div className="border-b border-border">
            <div className="mx-auto flex max-w-[1600px] items-center gap-4 px-5 py-6 md:px-10 md:py-8">
              <Search
                className="h-5 w-5 shrink-0 text-gold"
                strokeWidth={1.5}
                aria-hidden
              />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("search_placeholder")}
                aria-label={t("search_placeholder")}
                className="min-w-0 flex-1 bg-transparent font-display text-2xl outline-none placeholder:text-muted-foreground/50 md:text-4xl"
              />
              <button
                onClick={() => setOpen(false)}
                aria-label={t("close")}
                className="flex h-11 w-11 shrink-0 items-center justify-center text-foreground/60 transition-colors hover:text-gold"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-[1600px] px-5 py-8 md:px-10 md:py-12">
              {q.trim().length >= 2 && (
                <p className="mb-6 text-[11px] uppercase tracking-luxe text-muted-foreground">
                  {searching
                    ? t("loading")
                    : `${results.length} ${t("products_count")} · "${q.trim()}"`}
                </p>
              )}

              {q.trim().length < 2 && (
                <div className="mb-10">
                  <p className="mb-4 text-[11px] uppercase tracking-luxe-wide text-gold">
                    {lang === "bn" ? "জনপ্রিয়" : "Popular"}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {POPULAR.map((p) => (
                      <Link
                        key={p.to}
                        to={p.to}
                        onClick={() => setOpen(false)}
                        className="border border-border px-5 py-2.5 text-[11px] uppercase tracking-luxe transition-colors hover:border-gold hover:text-gold"
                      >
                        {lang === "bn" ? p.bn : p.en}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col">
                {results.map((p, i) => {
                  const name = lang === "bn" ? p.nameBn : p.nameEn;
                  const price = p.salePrice ?? p.price;
                  return (
                    <motion.div
                      key={p.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.5,
                        delay: i * 0.04,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <Link
                        to={`/product/${p.slug}`}
                        onClick={() => setOpen(false)}
                        className="group flex items-center gap-5 border-b border-border/60 py-4"
                      >
                        <LuxImage
                          src={p.images[0]?.url ?? ""}
                          alt={name}
                          wrapperClassName="aspect-[3/4] w-14 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-display text-lg transition-colors group-hover:text-gold md:text-xl">
                            {name}
                          </h3>
                          <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                            {lang === "bn"
                              ? p.collection?.nameBn ??
                                p.category?.nameBn ??
                                ""
                              : p.collection?.nameEn ??
                                p.category?.nameEn ??
                                ""}
                          </p>
                        </div>
                        <p className="price-num shrink-0 text-sm">
                          {formatPrice(price, lang)}
                        </p>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-gold"
                          strokeWidth={1.5}
                        />
                      </Link>
                    </motion.div>
                  );
                })}
              </div>

              {q.trim().length >= 2 && !searching && results.length === 0 && (
                <p className="py-8 font-display text-2xl text-muted-foreground">
                  {t("no_results")}
                </p>
              )}

              {q.trim().length >= 2 && results.length > 0 && (
                <Link
                  to={`/search?q=${encodeURIComponent(q.trim())}`}
                  onClick={() => setOpen(false)}
                  className="link-sweep mt-8 inline-block text-[11px] font-medium uppercase tracking-luxe text-gold"
                >
                  {lang === "bn" ? "সব ফলাফল দেখুন" : "See all results"} →
                </Link>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
