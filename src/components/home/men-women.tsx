// ─────────────────────────────────────────────────────────────
// LUXEVA — Men / Women twin campaign banners
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { useLangValue, useT, useSettings } from "@/lib/stores";

const EASE = [0.22, 1, 0.36, 1] as const;

interface Banner {
  image: string;
  titleEn: string;
  titleBn: string;
  subEn: string;
  subBn: string;
  link: string;
}

const FALLBACK_MEN: Banner = {
  image:
    "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=1600&auto=format&fit=crop",
  titleEn: "The Gentleman's Code",
  titleBn: "ভদ্রলোকের সংকেত",
  subEn: "Sovereign suits, cashmere overcoats, hand-sewn shoes.",
  subBn: "সভরিন স্যুট, ক্যাশমিয়ার ওভারকোট, হাতে-সেলাই জুতো।",
  link: "/men",
};

const FALLBACK_WOMEN: Banner = {
  image:
    "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=1600&auto=format&fit=crop",
  titleEn: "The Modern Muse",
  titleBn: "আধুনিক মিউজ",
  subEn: "Bias-cut silk, sculpted knits, evening drama.",
  subBn: "বায়াস-কাট সিল্ক, ভাস্কর্যখচিত নিট, সন্ধ্যার নাটকীয়তা।",
  link: "/women",
};

function Tile({
  banner,
  cta,
  delay,
}: {
  banner: Banner;
  cta: string;
  delay: number;
}) {
  const lang = useLangValue();
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE, delay }}
      className="min-w-0"
    >
      <Link
        to={banner.link}
        ariaLabel={lang === "bn" ? banner.titleBn : banner.titleEn}
        className="group relative block overflow-hidden"
      >
        <LuxImage
          src={banner.image}
          alt={lang === "bn" ? banner.titleBn : banner.titleEn}
          wrapperClassName="aspect-[3/4] md:aspect-auto md:h-[70vh]"
          className="img-cinema"
        />
        {/* legibility gradient */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-7 md:p-10">
          <h3 className="font-display text-4xl leading-tight text-ivory md:text-5xl">
            {lang === "bn" ? banner.titleBn : banner.titleEn}
          </h3>
          <p className="mt-2 text-[11px] uppercase tracking-luxe text-ivory/70">
            {lang === "bn" ? banner.subBn : banner.subEn}
          </p>
          <span className="mt-5 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-luxe text-gold-soft transition-colors group-hover:text-gold">
            {cta}
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1.5"
              strokeWidth={1.5}
            />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

export default function MenWomenSection() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);

  const men = settings && "home.menBanner" in settings
    ? (settings["home.menBanner"] as Banner)
    : FALLBACK_MEN;
  const women = settings && "home.womenBanner" in settings
    ? (settings["home.womenBanner"] as Banner)
    : FALLBACK_WOMEN;

  return (
    <section
      aria-label={
        lang === "bn" ? "পুরুষ ও মহিলাদের কালেকশন" : "Men and women collections"
      }
      className="bg-background pb-4"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Tile banner={women} cta={t("shop_women")} delay={0} />
        <Tile banner={men} cta={t("shop_men")} delay={0.12} />
      </div>
    </section>
  );
}
