// ─────────────────────────────────────────────────────────────
// LUXEVA — Story (the house, gold-framed editorial split)
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { useLangValue, useT, useSettings } from "@/lib/stores";

const EASE = [0.22, 1, 0.36, 1] as const;

interface Story {
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  image: string;
}

const FALLBACK: Story = {
  titleEn: "Founded on a Single Belief",
  titleBn: "একটি বিশ্বাসে প্রতিষ্ঠিত",
  bodyEn:
    "LUXEVA was born in a small atelier with one conviction: that true luxury is not loud, it is lasting. Every piece we make is designed to outlive seasons and trends — cut by hand, finished by hand, and made to be worn for decades.\n\nFrom our first atelier to the world, we remain a house of quiet obsessions.",
  bodyBn:
    "লাক্সেভা জন্মেছে একটি ক্ষুদ্র অ্যাটেলিয়েতে একটি বিশ্বাস থেকে: প্রকৃত বিলাসিতা চিৎকার করে না, এটি স্থায়ী হয়। আমরা প্রতিটি নিদর্শন ঋতু ও প্রবণতার অতীতে টিকে থাকার জন্য গড়ি — হাতে কাটা, হাতে সম্পন্ন।\n\nআমাদের প্রথম অ্যাটেলিয়ে থেকে বিশ্বজুড়ে — আমরা স্থির আবেগের ঘরানা।",
  image:
    "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?q=80&w=1600&auto=format&fit=crop",
};

export default function StorySection() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);
  const story = settings && "home.story" in settings
    ? (settings["home.story"] as Story)
    : FALLBACK;
  const L = lang === "bn";

  const paragraphs = (L ? story.bodyBn : story.bodyEn)
    .split("\n\n")
    .filter(Boolean);

  return (
    <motion.section
      aria-label={t("home_story")}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE }}
      className="bg-background py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
          {/* Image with offset gold frame */}
          <div className="relative order-2 lg:order-1">
            <div
              aria-hidden
              className="absolute -bottom-5 -left-5 right-10 top-10 border border-gold/40 md:-bottom-7 md:-left-7 md:right-14 md:top-14"
            />
            <div className="group relative">
              <LuxImage
                src={story.image}
                alt={L ? story.titleBn : story.titleEn}
                wrapperClassName="aspect-[3/4] md:aspect-[4/5]"
                className="img-cinema"
              />
            </div>
          </div>

          {/* Copy */}
          <div className="order-1 lg:order-2">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-luxe-wide text-gold">
              {t("home_story")}
            </p>
            <h2 className="font-display text-4xl leading-tight md:text-5xl">
              {L ? story.titleBn : story.titleEn}
            </h2>
            <div className="mt-7 flex max-w-xl flex-col gap-5">
              {paragraphs.map((p, i) => (
                <p
                  key={i}
                  className="text-[13px] leading-loose text-muted-foreground md:text-sm"
                >
                  {p}
                </p>
              ))}
            </div>
            <p className="mt-7 font-display text-xl italic text-foreground/70">
              — Maison LUXEVA
            </p>
            <div className="mt-8">
              <Link
                to="/about"
                className="inline-flex items-center border border-foreground/40 px-8 py-4 text-[11px] uppercase tracking-luxe transition-colors hover:border-gold hover:text-gold"
              >
                {t("read_story")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
