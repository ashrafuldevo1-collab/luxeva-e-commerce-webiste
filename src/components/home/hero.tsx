// ─────────────────────────────────────────────────────────────
// LUXEVA — Hero slider (full viewport, Ken Burns, gold CTAs)
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { useLangValue, useSettings } from "@/lib/stores";
import { cn } from "@/lib/format";
import type { HeroSlide } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;
const DURATION = 6500;

const FALLBACK_SLIDES: HeroSlide[] = [
  {
    image:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=2000&auto=format&fit=crop",
    titleEn: "Éclat d'Or",
    titleBn: "একলা দর",
    subtitleEn: "Autumn/Winter 2025 — molten gold meets midnight wool.",
    subtitleBn: "শরৎ/শীত ২০২৫ — গলিত সোনার সাথে মধ্যরাতের উলের মিলন।",
    ctaEn: "Shop the Collection",
    ctaBn: "কালেকশন কিনুন",
    link: "/collection/eclat-dor",
  },
  {
    image:
      "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=2000&auto=format&fit=crop",
    titleEn: "The Art of Tailoring",
    titleBn: "টেইলরিংয়ের শিল্প",
    subtitleEn: "Sovereign tailoring for the contemporary gentleman.",
    subtitleBn: "সমসাময়িক ভদ্রলোকের জন্য সভরিন টেইলরিং।",
    ctaEn: "Discover Men",
    ctaBn: "পুরুষদের দেখুন",
    link: "/men",
  },
  {
    image:
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=2000&auto=format&fit=crop",
    titleEn: "Ivory Reverie",
    titleBn: "আইভরি রেভারি",
    subtitleEn: "Weightless silk in every shade of dawn.",
    subtitleBn: "ভোরের প্রতিটি রঙে ওজনহীন সিল্ক।",
    ctaEn: "Discover Women",
    ctaBn: "মহিলাদের দেখুন",
    link: "/women",
  },
];

export default function HeroSection() {
  const lang = useLangValue();
  const settings = useSettings((s) => s.settings);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const slides = settings
    ? ((settings["hero.slides"] as HeroSlide[] | undefined) ?? FALLBACK_SLIDES)
    : FALLBACK_SLIDES;
  const list = slides.length ? slides : FALLBACK_SLIDES;
  const slide = list[index % list.length];

  // auto-advance (paused on hover)
  useEffect(() => {
    if (paused || list.length <= 1) return;
    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % list.length),
      DURATION
    );
    return () => window.clearInterval(id);
  }, [paused, list.length]);

  const L = lang === "bn";

  return (
    <section
      aria-label={L ? "হিরো" : "Featured collections"}
      className="relative h-[100svh] min-h-[600px] w-full overflow-hidden bg-[#0b0a08]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Slides — crossfade + Ken Burns */}
      <AnimatePresence initial={false}>
        <motion.div
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: "easeInOut" }}
          className="absolute inset-0"
        >
          <div className="h-full w-full">
            <LuxImage
              src={slide.image}
              alt={L ? slide.titleBn : slide.titleEn}
              eager={index === 0}
              wrapperClassName="h-full w-full"
              className="kenburns"
            />
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Cinematic overlay */}
      <div className="pointer-events-none absolute inset-0 bg-black/20" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/30" />

      {/* Content — bottom left */}
      <div className="absolute inset-x-0 bottom-0">
        <div className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10 md:pb-28">
          <AnimatePresence mode="wait">
            <motion.div
              key={`text-${index}`}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.9, ease: EASE }}
            >
              <p className="mb-4 text-[11px] font-medium uppercase tracking-luxe-wide text-gold-soft">
                {`COLLECTION ${String((index % list.length) + 1).padStart(2, "0")}`}
              </p>
              <h1 className="max-w-3xl font-display text-6xl leading-[0.95] text-ivory md:text-8xl">
                {L ? slide.titleBn : slide.titleEn}
              </h1>
              <p className="mt-5 max-w-md text-[13px] leading-relaxed text-ivory/80 md:text-sm">
                {L ? slide.subtitleBn : slide.subtitleEn}
              </p>
              <Link
                to={slide.link}
                className="mt-8 inline-flex items-center bg-gold px-9 py-4 text-[11px] font-medium uppercase tracking-luxe text-white transition-colors hover:bg-gold-deep"
              >
                {L ? slide.ctaBn : slide.ctaEn}
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Slide indicators — bottom right */}
      {list.length > 1 && (
        <div className="absolute bottom-8 right-5 flex items-center gap-2.5 md:right-10">
          {list.map((s, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`${L ? "স্লাইড" : "Slide"} ${i + 1}`}
              aria-current={i === index}
              className="group py-3"
            >
              <span
                className={cn(
                  "block h-[2px] transition-all duration-500",
                  i === index ? "w-14 bg-gold" : "w-8 bg-ivory/35 group-hover:bg-ivory/70"
                )}
              />
            </button>
          ))}
        </div>
      )}

      {/* Scroll indicator */}
      <motion.div
        aria-hidden
        className="absolute bottom-24 left-1/2 hidden -translate-x-1/2 md:block"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <ChevronDown className="h-5 w-5 text-ivory/60" strokeWidth={1.5} />
      </motion.div>
    </section>
  );
}
