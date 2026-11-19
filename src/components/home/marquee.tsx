// ─────────────────────────────────────────────────────────────
// LUXEVA — Marquee ticker (editorial atelier claims)
// ─────────────────────────────────────────────────────────────
"use client";

import { useLangValue } from "@/lib/stores";

const ITEMS: { en: string; bn: string }[] = [
  { en: "HAND-FINISHED IN OUR ATELIERS", bn: "আমাদের অ্যাটেলিয়েতে হাতে-সম্পন্ন" },
  { en: "GRADE-A CASHMERE", bn: "গ্রেড-এ ক্যাশমিয়ার" },
  {
    en: "COMPLIMENTARY NATIONWIDE SHIPPING OVER 50,000৳",
    bn: "৫০,০০০৳ এর বেশি অর্ডারে ফ্রি সারাদেশে শিপিং",
  },
  { en: "ELEGANCE BEYOND TIME", bn: "কালের অতীত রূপের নিখুঁত প্রতিধ্বনি" },
  { en: "NUMBERED EDITIONS", bn: "সংখ্যাযুক্ত সংস্করণ" },
];

function Row({ ariaHidden = false }: { ariaHidden?: boolean }) {
  const lang = useLangValue();
  return (
    <div className="flex w-max shrink-0 items-center" aria-hidden={ariaHidden}>
      {ITEMS.map((item, i) => (
        <span key={i} className="flex items-center">
          <span className="whitespace-nowrap px-8 text-[11px] uppercase tracking-luxe text-foreground/70">
            {lang === "bn" ? item.bn : item.en}
          </span>
          <span
            className="inline-block h-1.5 w-1.5 rotate-45 bg-gold"
            aria-hidden
          />
        </span>
      ))}
    </div>
  );
}

export default function MarqueeTicker() {
  const lang = useLangValue();
  return (
    <section
      aria-label={lang === "bn" ? "মার্কি" : "House guarantees"}
      className="overflow-hidden border-y border-border/70 bg-background py-4"
    >
      <div className="marquee-track flex w-max">
        <Row />
        <Row ariaHidden />
      </div>
    </section>
  );
}
