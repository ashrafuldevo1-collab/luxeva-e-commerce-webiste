// ─────────────────────────────────────────────────────────────
// LUXEVA — Campaigns (full-width alternating editorial blocks)
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { EmptyState } from "@/components/shared/ui-lux";
import { useLangValue, useT, useSettings } from "@/lib/stores";
import { cn } from "@/lib/format";
import type { CampaignItem } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;

const FALLBACK_ITEMS: CampaignItem[] = [
  {
    slug: "eclat-dor",
    image: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?q=80&w=2000&auto=format&fit=crop",
    titleEn: "Éclat d'Or — The Golden Hour",
    titleBn: "একলা দর — সোনালি প্রহর",
    descEn:
      "Shot in a shuttered theatre in old Dhaka, the AW25 campaign pairs molten gold light with midnight wool. Sculptural coats, champagne knits and the season's defining watch.",
    descBn:
      "পুরান ঢাকার বন্ধ থিয়েটারে ধারণকৃত — শরৎ/শীত ২৫ ক্যাম্পেইন গলিত সোনার আলো ও মধ্যরাতের উলকে জুড়ে দেয়। ভাস্কর্যখচিত কোট, শ্যাম্পেন নিট ও এই মৌসুমের সংজ্ঞাসূচক ঘড়ি।",
    year: "2025",
  },
  {
    slug: "ivory-reverie",
    image: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=2000&auto=format&fit=crop",
    titleEn: "Ivory Reverie — Dawn Studies",
    titleBn: "আইভরি রেভারি — ভোরের পাঠ",
    descEn:
      "Bias-cut silk photographed at first light across the Padma delta. A collection about weightlessness — and the gravity of being adored.",
    descBn:
      "পদ্মা ব-দ্বীপের প্রথম আলোয় ধারণকৃত বায়াস-কাট সিল্ক। ওজনহীনতার সংগ্রহ — এবং প্রশংসিত হওয়ার মহাকর্ষ।",
    year: "2026",
  },
  {
    slug: "noir-atelier",
    image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=2000&auto=format&fit=crop",
    titleEn: "Noir Atelier — After Midnight",
    titleBn: "নোয়া অ্যাটেলিয়ে — মধ্যরাত পরে",
    descEn:
      "Evening dressing for candlelit rooms: liquid pleats, velvet clutches and an onyx-dialled watch. Black, but never simple.",
    descBn:
      "মোমবাতির ঘরের সন্ধ্যার পোশাক: তরল ভাঁজ, ভেলভেট ক্লাচ ও অনিক্স-ডায়াল ঘড়ি। কালো, কিন্তু কখনো সাদামাটা নয়।",
    year: "2025",
  },
  {
    slug: "la-riviera",
    image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=2000&auto=format&fit=crop",
    titleEn: "La Riviera — The Endless Summer",
    titleBn: "লা রিভিয়েরা — অনন্ত গ্রীষ্ম",
    descEn:
      "Linen, salt air and unhurried afternoons on the Cox's Bazar coast. The resort wardrobe for those who never really leave.",
    descBn:
      "কক্সবাজারের উপকূলে লিনেন, লবণ-বাতাস ও অবাধ অপরাহ্ন। যারা সত্যিই চলে যায় না — তাদের রিসোর্ট ওয়ারড্রোব।",
    year: "2026",
  },
];

export default function CampaignsView() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);
  const cms = settings && "campaigns.items" in settings
    ? ((settings["campaigns.items"] as CampaignItem[]) ?? [])
    : [];

  const items = cms.length > 0 ? cms : FALLBACK_ITEMS;
  const L = lang === "bn";

  return (
    <div className="bg-background">
      <header className="mx-auto max-w-[1600px] px-5 pb-12 pt-16 text-center md:px-10 md:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <p className="text-[11px] font-medium uppercase tracking-luxe-wide text-gold">
            {L ? "ছবির প্রহর" : "In Focus"}
          </p>
          <h1 className="mt-4 font-display text-5xl md:text-6xl">
            {t("campaigns_title")}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[13px] leading-relaxed text-muted-foreground md:text-sm">
            {t("campaigns_subtitle")}
          </p>
          <div className="hairline-gold mx-auto mt-10 max-w-[240px]" />
        </motion.div>
      </header>

      <section aria-label={t("campaigns_title")} className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10">
        {items.length === 0 ? (
          <EmptyState
            title={t("campaigns_title")}
            hint={L ? "পরবর্তী ক্যাম্পেইন শীঘ্রই।" : "The next campaign is in production."}
          />
        ) : (
          <div className="flex flex-col gap-20 md:gap-28">
            {items.map((item, i) => {
              const flip = i % 2 === 1;
              return (
                <motion.article
                  key={i}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.8, ease: EASE }}
                  className="grid items-center gap-8 lg:grid-cols-12 lg:gap-14"
                >
                  <div className={cn("group lg:col-span-8", flip && "lg:order-2")}>
                    <LuxImage
                      src={item.image}
                      alt={L ? item.titleBn : item.titleEn}
                      wrapperClassName="aspect-[4/5] md:aspect-auto md:h-[80vh]"
                      className="img-cinema"
                    />
                  </div>
                  <div className={cn("lg:col-span-4", flip && "lg:order-1")}>
                    <span className="inline-block border border-gold px-3 py-1.5 text-[10px] uppercase tracking-luxe text-gold">
                      {item.year}
                    </span>
                    <h2 className="mt-6 font-display text-3xl leading-tight md:text-4xl">
                      {L ? item.titleBn : item.titleEn}
                    </h2>
                    <p className="mt-5 max-w-md text-[13px] leading-loose text-muted-foreground md:text-sm">
                      {L ? item.descBn : item.descEn}
                    </p>
                    {item.slug && (
                      <Link
                        to={`/collection/${item.slug}`}
                        className="link-sweep mt-7 inline-block text-[11px] font-medium uppercase tracking-luxe text-gold"
                      >
                        {t("shop_collection")} →
                      </Link>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
