// ─────────────────────────────────────────────────────────────
// LUXEVA — Limited edition (full-width dark band)
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { useLangValue, useT, useSettings } from "@/lib/stores";

const EASE = [0.22, 1, 0.36, 1] as const;

interface Limited {
  image: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  link: string;
}

const FALLBACK: Limited = {
  image:
    "https://images.unsplash.com/photo-1524592094714-0f0654e20314?q=80&w=1800&auto=format&fit=crop",
  titleEn: "Héritage Or — 300 Pieces. No More.",
  titleBn: "হেরিটেজ ওর — ৩০০টি। আর নয়।",
  subtitleEn:
    "A numbered edition of our first automatic watch. When the last piece is sold, the mould is retired.",
  subtitleBn:
    "আমাদের প্রথম অটোমেটিক ঘড়ির সংখ্যাযুক্ত সংস্করণ। শেষ পরিধান বিক্রির পর ছাঁচ অবসরে চলে যাবে।",
  link: "/product/heritage-or-automatic-39",
};

export default function LimitedSection() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);
  const lim = settings && "home.limited" in settings
    ? (settings["home.limited"] as Limited)
    : FALLBACK;
  const L = lang === "bn";

  return (
    <motion.section
      aria-label={t("home_limited")}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE }}
      className="bg-[#0b0a08] text-[#f2ede2]"
    >
      <div className="grid lg:grid-cols-2">
        {/* Image */}
        <div className="group relative overflow-hidden">
          <LuxImage
            src={lim.image}
            alt={L ? lim.titleBn : lim.titleEn}
            wrapperClassName="aspect-video lg:aspect-auto lg:h-full lg:min-h-[520px]"
            className="kenburns"
          />
          <div className="pointer-events-none absolute inset-0 bg-black/10" />
        </div>

        {/* Copy */}
        <div className="flex flex-col justify-center px-6 py-16 md:px-14 md:py-24">
          <p className="mb-4 text-[11px] font-medium uppercase tracking-luxe-wide text-gold">
            {t("home_limited")}
          </p>
          <h2 className="font-display text-4xl leading-[1.05] md:text-5xl">
            {L ? lim.titleBn : lim.titleEn}
          </h2>
          <p className="mt-6 max-w-lg text-[13px] leading-loose text-[#f2ede2]/70 md:text-sm">
            {L ? lim.subtitleBn : lim.subtitleEn}
          </p>
          <p className="mt-4 text-[11px] uppercase tracking-luxe text-gold-soft">
            {L
              ? "৩০০টি সংখ্যাযুক্ত নিদর্শন — সীমিত সংখ্যক একচেটিয়া পণ্য।"
              : "300 numbered pieces — exclusive, produced in limited numbers."}
          </p>
          <div className="mt-9">
            <Link
              to={lim.link}
              className="inline-flex items-center border border-gold px-9 py-4 text-[11px] font-medium uppercase tracking-luxe text-gold transition-colors hover:bg-gold hover:text-[#0b0a08]"
            >
              {t("discover")}
            </Link>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
