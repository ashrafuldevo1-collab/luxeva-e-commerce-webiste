// ─────────────────────────────────────────────────────────────
// LUXEVA — Lookbook preview (asymmetric editorial grid)
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { SectionHead } from "@/components/shared/ui-lux";
import { useLangValue, useT, useSettings } from "@/lib/stores";
import { cn } from "@/lib/format";
import type { LookbookItem } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;

const FALLBACK_ITEMS: LookbookItem[] = [
  {
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1200&auto=format&fit=crop",
    titleEn: "Look 01 — The Arrival",
    titleBn: "লুক ০১ — আগমন",
    tagEn: "Éclat d'Or",
    tagBn: "একলা দর",
  },
  {
    image:
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?q=80&w=1200&auto=format&fit=crop",
    titleEn: "Look 02 — Champagne Hour",
    titleBn: "লুক ০২ — শ্যাম্পেন প্রহর",
    tagEn: "Ivory Reverie",
    tagBn: "আইভরি রেভারি",
  },
  {
    image:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=1200&auto=format&fit=crop",
    titleEn: "Look 03 — Monochrome Study",
    titleBn: "লুক ০৩ — একরঙা পাঠ",
    tagEn: "Noir Atelier",
    tagBn: "নোয়া অ্যাটেলিয়ে",
  },
  {
    image:
      "https://images.unsplash.com/photo-1469334031218-e382a71b716b?q=80&w=1200&auto=format&fit=crop",
    titleEn: "Look 04 — The Long Weekend",
    titleBn: "লুক ০৪ — দীর্ঘ ছুটি",
    tagEn: "La Riviera",
    tagBn: "লা রিভিয়েরা",
  },
  {
    image:
      "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=1200&auto=format&fit=crop",
    titleEn: "Look 05 — Wool & Gold",
    titleBn: "লুক ০৫ — উল ও সোনা",
    tagEn: "Éclat d'Or",
    tagBn: "একলা দর",
  },
  {
    image:
      "https://images.unsplash.com/photo-1495385794356-15371f348c31?q=80&w=1200&auto=format&fit=crop",
    titleEn: "Look 06 — First Light",
    titleBn: "লুক ০৬ — প্রথম আলো",
    tagEn: "Ivory Reverie",
    tagBn: "আইভরি রেভারি",
  },
];

// asymmetric column spans + aspect ratios per tile
const SPANS = ["lg:col-span-7", "lg:col-span-5", "lg:col-span-4", "lg:col-span-8", "lg:col-span-6", "lg:col-span-6"];
const ASPECTS = ["aspect-[16/11]", "aspect-[3/4]", "aspect-[3/4]", "aspect-[16/11]", "aspect-[4/5]", "aspect-[4/5]"];

export default function LookbookPreview() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);
  const items = settings && "lookbook.items" in settings
    ? ((settings["lookbook.items"] as LookbookItem[]) ?? []).slice(0, 6)
    : FALLBACK_ITEMS;

  if (items.length === 0) return null;
  const L = lang === "bn";

  return (
    <motion.section
      aria-label={t("home_lookbook")}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE }}
      className="bg-background py-16 md:py-24"
    >
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <SectionHead
          overline={L ? "অ্যাটেলিয়ে সম্পাদনা" : "Atelier Editorial"}
          title={t("home_lookbook")}
          linkHref="/lookbook"
          linkLabel={t("view_all")}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {items.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.8, ease: EASE, delay: (i % 3) * 0.08 }}
              className={cn(
                "col-span-1 sm:col-span-1",
                SPANS[i % SPANS.length]
              )}
            >
              <Link
                to="/lookbook"
                ariaLabel={L ? item.titleBn : item.titleEn}
                className="group relative block overflow-hidden"
              >
                <LuxImage
                  src={item.image}
                  alt={L ? item.titleBn : item.titleEn}
                  wrapperClassName={cn(ASPECTS[i % ASPECTS.length])}
                  className="img-cinema"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-3 bg-gradient-to-t from-black/65 to-transparent p-6 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                  <p className="text-[10px] uppercase tracking-luxe-wide text-gold-soft">
                    {L ? item.tagBn : item.tagEn}
                  </p>
                  <p className="mt-1 font-display text-2xl text-ivory">
                    {L ? item.titleBn : item.titleEn}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
