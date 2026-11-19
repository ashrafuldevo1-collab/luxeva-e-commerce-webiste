// ─────────────────────────────────────────────────────────────
// LUXEVA — Lookbook (editorial masonry with captions)
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { LuxImage } from "@/components/shared/lux-image";
import { EmptyState } from "@/components/shared/ui-lux";
import { useLangValue, useT, useSettings } from "@/lib/stores";
import { cn } from "@/lib/format";
import type { LookbookItem } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;

// cyclic aspect ratios for the masonry rhythm
const ASPECTS = ["aspect-[3/4]", "aspect-[4/5]", "aspect-square", "aspect-[3/4]", "aspect-[4/3]", "aspect-[3/4]"];

const FALLBACK_ITEMS: LookbookItem[] = [
  { image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1200&auto=format&fit=crop", titleEn: "Look 01 — The Arrival", titleBn: "লুক ০১ — আগমন", tagEn: "Éclat d'Or", tagBn: "একলা দর" },
  { image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?q=80&w=1200&auto=format&fit=crop", titleEn: "Look 02 — Champagne Hour", titleBn: "লুক ০২ — শ্যাম্পেন প্রহর", tagEn: "Ivory Reverie", tagBn: "আইভরি রেভারি" },
  { image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=1200&auto=format&fit=crop", titleEn: "Look 03 — Monochrome Study", titleBn: "লুক ০৩ — একরঙা পাঠ", tagEn: "Noir Atelier", tagBn: "নোয়া অ্যাটেলিয়ে" },
  { image: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?q=80&w=1200&auto=format&fit=crop", titleEn: "Look 04 — The Long Weekend", titleBn: "লুক ০৪ — দীর্ঘ ছুটি", tagEn: "La Riviera", tagBn: "লা রিভিয়েরা" },
  { image: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=1200&auto=format&fit=crop", titleEn: "Look 05 — Wool & Gold", titleBn: "লুক ০৫ — উল ও সোনা", tagEn: "Éclat d'Or", tagBn: "একলা দর" },
  { image: "https://images.unsplash.com/photo-1495385794356-15371f348c31?q=80&w=1200&auto=format&fit=crop", titleEn: "Look 06 — First Light", titleBn: "লুক ০৬ — প্রথম আলো", tagEn: "Ivory Reverie", tagBn: "আইভরি রেভারি" },
  { image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=1200&auto=format&fit=crop", titleEn: "Look 07 — The Entrance", titleBn: "লুক ০৭ — প্রবেশ", tagEn: "Noir Atelier", tagBn: "নোয়া অ্যাটেলিয়ে" },
  { image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1200&auto=format&fit=crop", titleEn: "Look 08 — Coastal Silence", titleBn: "লুক ০৮ — উপকূলীয় নীরবতা", tagEn: "La Riviera", tagBn: "লা রিভিয়েরা" },
];

export default function LookbookView() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);
  const cms = settings && "lookbook.items" in settings
    ? ((settings["lookbook.items"] as LookbookItem[]) ?? [])
    : [];

  const items = cms.length > 0 ? cms : FALLBACK_ITEMS;
  const L = lang === "bn";

  return (
    <div className="bg-background">
      <header className="mx-auto max-w-[1600px] px-5 pb-10 pt-16 text-center md:px-10 md:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <p className="text-[11px] font-medium uppercase tracking-luxe-wide text-gold">
            {L ? "অ্যাটেলিয়ে থেকে" : "From the Atelier"}
          </p>
          <h1 className="mt-4 font-display text-5xl md:text-6xl">
            {t("lookbook_title")}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[13px] leading-relaxed text-muted-foreground md:text-sm">
            {t("lookbook_subtitle")}
          </p>
          <div className="hairline-gold mx-auto mt-10 max-w-[240px]" />
        </motion.div>
      </header>

      <section
        aria-label={t("lookbook_title")}
        className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10"
      >
        {items.length === 0 ? (
          <EmptyState
            title={t("lookbook_title")}
            hint={L ? "লুকবুক শীঘ্রই আসছে।" : "The new lookbook is being photographed."}
          />
        ) : (
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
            {items.map((item, i) => (
              <motion.figure
                key={i}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.8, ease: EASE, delay: (i % 3) * 0.06 }}
                className="group break-inside-avoid"
              >
                <LuxImage
                  src={item.image}
                  alt={L ? item.titleBn : item.titleEn}
                  wrapperClassName={cn("w-full", ASPECTS[i % ASPECTS.length])}
                  className="img-cinema"
                />
                <figcaption className="pb-4 pt-4 transition-transform duration-500 group-hover:-translate-y-1">
                  <p className="text-[10px] uppercase tracking-luxe-wide text-gold">
                    {`${L ? "লুক" : "LOOK"} ${String(i + 1).padStart(2, "0")}`}
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl leading-snug transition-colors group-hover:text-gold">
                    {L ? item.titleBn : item.titleEn}
                  </h2>
                  <span className="mt-3 inline-block border border-border px-2.5 py-1 text-[10px] uppercase tracking-luxe text-muted-foreground">
                    {L ? item.tagBn : item.tagEn}
                  </span>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
