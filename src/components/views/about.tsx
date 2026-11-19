// ─────────────────────────────────────────────────────────────
// LUXEVA — About (the house: hero, manifesto, values, CTA)
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { useLangValue, useT, useSettings } from "@/lib/stores";
import type { AboutContent } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;

const FALLBACK: AboutContent = {
  heroImage:
    "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?q=80&w=2000&auto=format&fit=crop",
  image2:
    "https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=2000&auto=format&fit=crop",
  titleEn: "The House of Quiet Obsession",
  titleBn: "স্থির আবেগের ঘরানা",
  bodyEn:
    "LUXEVA was founded on a single belief: true luxury is not loud — it is lasting. What began as a two-person atelier making hand-finished coats has become an international house of tailoring, leather goods, horology and jewellery, yet every piece still passes through the same hands-on standards: measured twice, cut once, finished until it deserves the name inside the collar.\n\nWe design for decades, not seasons. We choose materials the way one chooses friends — carefully, for character, and for how they age. Our cashmere is Grade-A and traceable. Our leather comes from tanneries we have visited and revisited. Our gold is recycled where it can be, and our silks are woven at a mill that has supplied couture houses for three generations.\n\nThe name LUXEVA carries two promises: luxury, and eva — the evening hour when everything beautiful slows down and is finally seen.",
  bodyBn:
    "লাক্সেভা প্রতিষ্ঠিত হয়েছে একটি বিশ্বাস থেকে: প্রকৃত বিলাসিতা চিৎকার করে না — এটি স্থায়ী হয়। হাতে-সম্পন্ন কোট বানানো দুই ব্যক্তির অ্যাটেলিয়ে থেকে শুরু করে আজ আমরা টেইলরিং, লেদার সামগ্রী, হরোলজি ও জুয়েলারির আন্তর্জাতিক ঘরানা — তবু প্রতিটি নিদর্শন একই হাতে-করা মানদণ্ড পার হয়: দুইবার মাপা, একবার কাটা, কলারের ভিতরের নামটি অর্জনের মতো সম্পন্ন।\n\nআমরা ঋতুর জন্য নয়, দশকের জন্য ডিজাইন করি। উপকরণ বাছি বন্ধু বাছাইয়ের মতো — সতর্কভাবে, চরিত্রের জন্য এবং কীভাবে বয়স বাড়ে তার জন্য। আমাদের ক্যাশমিয়ার গ্রেড-এ ও উৎস-সন্ধানযোগ্য। লেদার আসে এমন ট্যানারি থেকে যেখানে আমরা বারবার গিয়েছি। সোনা যতটা সম্ভব রিসাইকেল, আর সিল্ক বোনা এমন কারখানায় যা তিন প্রজন্ম কাউচার ঘরানাকে সরবরাহ করেছে।\n\nলাক্সেভা নামটি দুটি প্রতিশ্রুতি বহন করে: লাক্স (luxury), এবং এভা — সেই সন্ধ্যার প্রহর যখন সব সুন্দর কিছু ধীর হয়ে অবশেষে দেখা যায়।",
  values: [
    {
      titleEn: "Craft Above Speed",
      titleBn: "দ্রুততার ঊর্ধ্বে কারুকাজ",
      descEn:
        "Twelve hours of handwork in a single handbag. We release fewer pieces, finished properly.",
      descBn:
        "একটি হ্যান্ডব্যাগে বারো ঘণ্টা হাতের কাজ। আমরা কম নিদর্শন বাজারে আনি, সঠিকভাবে সম্পন্ন।",
    },
    {
      titleEn: "Materials With Memory",
      titleBn: "স্মৃতিবাহী উপকরণ",
      descEn:
        "Grade-A cashmere, traceable leather, recycled gold — chosen for how beautifully they age.",
      descBn:
        "গ্রেড-এ ক্যাশমিয়ার, উৎস-সন্ধানযোগ্য লেদার, রিসাইকেল সোনা — নির্বাচিত সুন্দর বয়সের জন্য।",
    },
    {
      titleEn: "Service as Ceremony",
      titleBn: "সেবা যেন অনুষ্ঠান",
      descEn:
        "Every order leaves wrapped by hand with a written note. Our concierge replies within a day.",
      descBn:
        "প্রতিটি অর্ডার হাতে মোড়া, লেখা নোটসহ যাত্রা করে। আমাদের সহায়তা দল একদিনেই উত্তর দেয়।",
    },
    {
      titleEn: "Quiet by Design",
      titleBn: "নকশাতেই স্থিরতা",
      descEn:
        "No shouting logos. Our monogram is blind-embossed — for those who know, that is enough.",
      descBn:
        "চিৎকার করা লোগো নয়। আমাদের মনোগ্রাম ব্লাইন্ড-এমবস — যারা জানেন, তাদের জন্যই এটি।",
    },
  ],
};

export default function AboutView() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);
  const content = settings && "about.content" in settings
    ? (settings["about.content"] as AboutContent)
    : FALLBACK;
  const L = lang === "bn";

  const paragraphs = (L ? content.bodyBn : content.bodyEn)
    .split("\n\n")
    .filter(Boolean);

  return (
    <div className="bg-background">
      {/* Hero */}
      <section aria-label={t("about_title")} className="relative h-[60vh] min-h-[420px] overflow-hidden bg-[#0b0a08]">
        <div className="absolute inset-0">
          <LuxImage
            src={content.heroImage}
            alt={L ? content.titleBn : content.titleEn}
            eager
            wrapperClassName="h-full w-full"
            className="kenburns"
          />
        </div>
        <div className="absolute inset-0 bg-black/45" />
        <div className="absolute inset-x-0 bottom-0">
          <div className="mx-auto max-w-[1600px] px-5 pb-14 md:px-10">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease: EASE }}
            >
              <p className="mb-4 text-[11px] uppercase tracking-luxe-wide text-gold-soft">
                MAISON LUXEVA — EST. MMXIX
              </p>
              <h1 className="max-w-3xl font-display text-5xl leading-[1.02] text-ivory md:text-7xl">
                {L ? content.titleBn : content.titleEn}
              </h1>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Manifesto */}
      <section
        aria-label={L ? "আমাদের গল্প" : "Our story"}
        className="mx-auto max-w-2xl px-5 py-20 md:py-28"
      >
        {paragraphs.map((p, i) => (
          <motion.p
            key={i}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: EASE }}
            className={
              i === 0
                ? "font-display text-xl leading-relaxed md:text-2xl md:leading-relaxed"
                : "mt-8 text-[14px] leading-loose text-muted-foreground md:text-[15px]"
            }
          >
            {p}
          </motion.p>
        ))}
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, ease: EASE }}
          className="mt-10 font-display text-2xl italic text-gold"
        >
          — Maison LUXEVA
        </motion.p>
      </section>

      {/* Values */}
      <section
        aria-label={L ? "আমাদের মূল্যবোধ" : "Our values"}
        className="border-y border-border/70 bg-muted/40 py-16 md:py-24"
      >
        <div className="mx-auto max-w-[1600px] px-5 md:px-10">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: EASE }}
            className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4"
          >
            {content.values.map((v, i) => (
              <div key={i}>
                <p className="text-[11px] tracking-luxe-wide text-gold">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-4 font-display text-2xl leading-snug">
                  {L ? v.titleBn : v.titleEn}
                </h3>
                <p className="mt-3 text-[13px] leading-loose text-muted-foreground">
                  {L ? v.descBn : v.descEn}
                </p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Second image band */}
      <section aria-hidden className="group">
        <LuxImage
          src={content.image2}
          alt=""
          wrapperClassName="h-[50vh] w-full"
          className="img-cinema"
        />
      </section>

      {/* CTA row */}
      <section className="mx-auto flex max-w-[1600px] flex-col items-center gap-4 px-5 py-16 text-center md:flex-row md:justify-center md:gap-6 md:py-24">
        <Link
          to="/shop"
          className="inline-flex items-center bg-gold px-9 py-4 text-[11px] font-medium uppercase tracking-luxe text-white transition-colors hover:bg-gold-deep"
        >
          {t("shop_collection")}
        </Link>
        <Link
          to="/contact"
          className="inline-flex items-center border border-foreground/40 px-9 py-4 text-[11px] uppercase tracking-luxe transition-colors hover:border-gold hover:text-gold"
        >
          {t("nav_contact")}
        </Link>
      </section>
    </div>
  );
}
