// ─────────────────────────────────────────────────────────────
// LUXEVA — New Season (asymmetric editorial feature)
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { useLangValue, useT, useSettings } from "@/lib/stores";
import type { Bilingual } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;

const FALLBACK_HEAD = {
  newSeason: { en: "The New Season", bn: "নতুন সিজন" } as Bilingual,
  newSeasonSub: {
    en: "Éclat d'Or — Autumn/Winter 2025",
    bn: "একলা দর — শরৎ/শীত ২০২৫",
  } as Bilingual,
};

const FALLBACK_NEW_SEASON = {
  image:
    "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=1600&auto=format&fit=crop",
  collectionSlug: "eclat-dor",
};

const PARA = {
  en: "Molten gold meets midnight wool. Sculptural outerwear, champagne knits and jewellery forged in numbered editions — cut by hand in our ateliers, finished to outlive the season.",
  bn: "গলিত সোনার সাথে মধ্যরাতের উলের মিলন। ভাস্কর্যখচিত আউটারওয়্যার, শ্যাম্পেন নিট ও সংখ্যাযুক্ত সংস্করণের জুয়েলারি — আমাদের অ্যাটেলিয়েতে হাতে কাটা, ঋতুর অতীতে টিকে থাকার মতো সম্পন্ন।",
};

export default function NewSeasonSection() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);

  const head = settings && "home.sectionHead" in settings
    ? (settings["home.sectionHead"] as typeof FALLBACK_HEAD)
    : FALLBACK_HEAD;
  const ns = settings && "home.newSeason" in settings
    ? (settings["home.newSeason"] as typeof FALLBACK_NEW_SEASON)
    : FALLBACK_NEW_SEASON;

  const L = lang === "bn";

  return (
    <motion.section
      aria-label={t("home_new_season")}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE }}
      className="bg-background py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-0">
          {/* Image — 7/12 */}
          <div className="lg:col-span-7">
            <div className="group">
              <LuxImage
                src={ns.image}
                alt={L ? head.newSeason.bn : head.newSeason.en}
                wrapperClassName="aspect-[4/5] md:aspect-[5/6] lg:aspect-[4/5]"
                className="img-cinema"
              />
            </div>
          </div>

          {/* Text — overlaps image on desktop */}
          <div className="lg:col-span-5">
            <div className="relative z-10 bg-background p-2 sm:p-4 lg:-ml-16 lg:p-10">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-luxe-wide text-gold">
                {t("home_new_season")}
              </p>
              <h2 className="font-display text-5xl leading-[1.02] md:text-6xl">
                {L ? head.newSeason.bn : head.newSeason.en}
              </h2>
              <p className="mt-4 text-[11px] uppercase tracking-luxe text-muted-foreground">
                {L ? head.newSeasonSub.bn : head.newSeasonSub.en}
              </p>
              <p className="mt-6 max-w-md text-[13px] leading-loose text-muted-foreground md:text-sm">
                {PARA[lang]}
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link
                  to={`/collection/${ns.collectionSlug}`}
                  className="inline-flex items-center bg-gold px-8 py-4 text-[11px] font-medium uppercase tracking-luxe text-white transition-colors hover:bg-gold-deep"
                >
                  {t("shop_collection")}
                </Link>
                <Link
                  to="/lookbook"
                  className="inline-flex items-center border border-foreground/40 px-8 py-4 text-[11px] uppercase tracking-luxe transition-colors hover:border-gold hover:text-gold"
                >
                  {t("view_lookbook")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
