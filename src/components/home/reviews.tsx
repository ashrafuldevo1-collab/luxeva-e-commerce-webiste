// ─────────────────────────────────────────────────────────────
// LUXEVA — Reviews (client voices, horizontal quote rail)
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { SectionHead } from "@/components/shared/ui-lux";
import { Stars } from "@/components/shared/product-card";
import { useLangValue, useT } from "@/lib/stores";
import { api } from "@/lib/api-client";
import type { ReviewDTO } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;

function ReviewCard({ review, index }: { review: ReviewDTO; index: number }) {
  const lang = useLangValue();
  const productName = review.product
    ? lang === "bn"
      ? review.product.nameBn
      : review.product.nameEn
    : null;

  return (
    <motion.figure
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, ease: EASE, delay: (index % 3) * 0.08 }}
      className="relative min-w-[320px] max-w-[420px] shrink-0 snap-start border border-border bg-background p-8 md:min-w-[400px]"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -top-7 left-5 select-none font-display text-[110px] leading-none text-gold/15"
      >
        {"\u201C"}
      </span>
      <Stars rating={review.rating} className="relative" />
      <blockquote className="relative mt-5 font-display text-xl italic leading-relaxed">
        {review.comment}
      </blockquote>
      <figcaption className="relative mt-6">
        <p className="text-[11px] font-medium uppercase tracking-luxe">
          {review.authorName}
        </p>
        {productName && (
          <p className="mt-1 text-[11px] uppercase tracking-luxe text-muted-foreground">
            {productName}
          </p>
        )}
      </figcaption>
    </motion.figure>
  );
}

export default function ReviewsSection() {
  const lang = useLangValue();
  const t = useT();
  const [reviews, setReviews] = useState<ReviewDTO[] | null>(null);

  useEffect(() => {
    let alive = true;
    api<{ reviews: ReviewDTO[] }>("/api/reviews?featured=1&limit=8")
      .then((r) => {
        if (alive) setReviews(r.reviews ?? []);
      })
      .catch(() => {
        if (alive) setReviews([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (reviews !== null && reviews.length === 0) return null;

  return (
    <motion.section
      aria-label={t("home_reviews")}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE }}
      className="border-y border-border/70 bg-muted/40 py-16 md:py-24"
    >
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <SectionHead
          overline={lang === "bn" ? "সত্যিকারের কণ্ঠস্বর" : "Client Voices"}
          title={t("home_reviews")}
        />

        <div className="no-scrollbar -mx-5 flex snap-x gap-6 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
          {reviews === null
            ? [1, 2, 3].map((s) => (
                <div
                  key={s}
                  className="min-w-[320px] max-w-[420px] shrink-0 border border-border/60 p-8 md:min-w-[400px]"
                >
                  <div className="shimmer h-3 w-24" />
                  <div className="shimmer mt-6 h-5 w-full" />
                  <div className="shimmer mt-3 h-5 w-4/5" />
                  <div className="shimmer mt-8 h-3 w-1/3" />
                </div>
              ))
            : reviews.map((r, i) => (
                <ReviewCard key={r.id} review={r} index={i} />
              ))}
        </div>
      </div>
    </motion.section>
  );
}
