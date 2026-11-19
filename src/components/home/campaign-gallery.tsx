// ─────────────────────────────────────────────────────────────
// LUXEVA — Campaign gallery (alternating editorial rows)
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { SectionHead } from "@/components/shared/ui-lux";
import { useLangValue, useT, useSettings } from "@/lib/stores";
import { cn } from "@/lib/format";
import type { CampaignItem } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;

const FALLBACK_ITEMS: CampaignItem[] = [
  {
    slug: "eclat-dor",
    image:
      "https://images.unsplash.com/photo-1469334031218-e382a71b716b?q=80&w=1600&auto=format&fit=crop",
    titleEn: "Éclat d'Or — The Golden Hour",
    titleBn: "একলা দর — সোনালি প্রহর",
    descEn:
      "Shot in a shuttered theatre in old Dhaka, the AW25 campaign pairs molten gold light with midnight wool.",
    descBn:
      "পুরান ঢাকার বন্ধ থিয়েটারে ধারণকৃত — শরৎ/শীত ২৫ ক্যাম্পেইন গলিত সোনার আলো ও মধ্যরাতের উলকে জুড়ে দেয়।",
    year: "2025",
  },
  {
    slug: "ivory-reverie",
    image:
      "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=1600&auto=format&fit=crop",
    titleEn: "Ivory Reverie — Dawn Studies",
    titleBn: "আইভরি রেভারি — ভোরের পাঠ",
    descEn:
      "Bias-cut silk photographed at first light across the Padma delta. A collection about weightlessness.",
    descBn:
      "পদ্মা ব-দ্বীপের প্রথম আলোয় ধারণকৃত বায়াস-কাট সিল্ক। ওজনহীনতার সংগ্রহ।",
    year: "2026",
  },
];

function Row({ item, flip }: { item: CampaignItem; flip: boolean }) {
  const lang = useLangValue();
  const t = useT();
  const L = lang === "bn";
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE }}
      className="grid items-center gap-8 lg:grid-cols-12 lg:gap-14"
    >
      <div
        className={cn(
          "group lg:col-span-8",
          flip && "lg:order-2"
        )}
      >
        <LuxImage
          src={item.image}
          alt={L ? item.titleBn : item.titleEn}
          wrapperClassName="aspect-[4/3] md:aspect-[16/10]"
          className="img-cinema"
        />
      </div>
      <div className={cn("lg:col-span-4", flip && "lg:order-1")}>
        <span className="inline-block border border-gold px-3 py-1.5 text-[10px] uppercase tracking-luxe text-gold">
          {item.year}
        </span>
        <h3 className="mt-5 font-display text-3xl leading-tight md:text-4xl">
          {L ? item.titleBn : item.titleEn}
        </h3>
        <p className="mt-4 max-w-md text-[13px] leading-loose text-muted-foreground md:text-sm">
          {L ? item.descBn : item.descEn}
        </p>
        <Link
          to="/campaigns"
          className="link-sweep mt-6 inline-block text-[11px] font-medium uppercase tracking-luxe text-foreground hover:text-gold"
        >
          {t("explore")} →
        </Link>
      </div>
    </motion.div>
  );
}

export default function CampaignGallery() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);
  const items = settings && "campaigns.items" in settings
    ? ((settings["campaigns.items"] as CampaignItem[]) ?? []).slice(0, 4)
    : FALLBACK_ITEMS;

  if (items.length === 0) return null;

  return (
    <motion.section
      aria-label={t("home_campaigns")}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE }}
      className="bg-background py-16 md:py-24"
    >
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <SectionHead
          overline={lang === "bn" ? "দৃশ্যমান জগৎ" : "The Visual World"}
          title={t("home_campaigns")}
          linkHref="/campaigns"
          linkLabel={t("all_campaigns")}
        />
        <div className="flex flex-col gap-16 md:gap-24">
          {items.map((item, i) => (
            <Row key={i} item={item} flip={i % 2 === 1} />
          ))}
        </div>
      </div>
    </motion.section>
  );
}
