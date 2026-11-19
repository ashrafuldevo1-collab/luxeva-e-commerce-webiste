// ─────────────────────────────────────────────────────────────
// LUXEVA — FAQ (elegant accordion + concierge CTA band)
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { Link } from "@/components/router";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useLangValue, useT, useSettings } from "@/lib/stores";
import type { FAQItem } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;

const FALLBACK_ITEMS: FAQItem[] = [
  {
    qEn: "Do I need an account to order?",
    qBn: "অর্ডার করতে কি অ্যাকাউন্ট লাগবে?",
    aEn: "No — you can checkout as a guest. Creating an account simply saves your orders and lets you track them faster.",
    aBn: "না — গেস্ট হিসেবে চেকআউট করা যায়। অ্যাকাউন্ট খুললে অর্ডার সংরক্ষিত থাকে ও দ্রুত ট্র্যাক করা যায়।",
  },
  {
    qEn: "How long does delivery take?",
    qBn: "ডেলিভারিতে কত সময় লাগে?",
    aEn: "Standard delivery is 3–5 business days nationwide; Express delivery reaches Dhaka the next day.",
    aBn: "স্ট্যান্ডার্ড ডেলিভারি সারাদেশে ৩–৫ কর্মদিবস; এক্সপ্রেস ডেলিভারি ঢাকায় পরদিন পৌঁছায়।",
  },
  {
    qEn: "Is Cash on Delivery available?",
    qBn: "ক্যাশ অন ডেলিভারি আছে?",
    aEn: "Yes — pay in cash when your order arrives. High-value orders may require a small advance via bKash.",
    aBn: "হ্যাঁ — অর্ডার পৌঁছালে নগদে পরিশোধ করুন। উচ্চ-মূল্যের অর্ডারে বিকাশে অগ্রিম চাওয়া হতে পারে।",
  },
  {
    qEn: "Can I return a piece?",
    qBn: "কি রিটার্ন করা যাবে?",
    aEn: "Unworn pieces in original packaging can be returned within 14 days of delivery. Fragrance and engraved jewellery are final sale.",
    aBn: "অব্যবহৃত নিদর্শন মূল প্যাকেজিংসহ ডেলিভারির ১৪ দিনের মধ্যে ফেরত দেওয়া যায়। সুগন্ধ ও খোদাইকৃত জুয়েলারি ফেরতযোগ্য নয়।",
  },
  {
    qEn: "How do I care for cashmere and silk?",
    qBn: "ক্যাশমিয়ার ও সিল্কের যত্ন কীভাবে নেব?",
    aEn: "Cashmere: hand wash cold, dry flat. Silk: dry clean only. Each product page includes exact care instructions.",
    aBn: "ক্যাশমিয়ার: ঠান্ডা পানিতে হাতে ধুয়ে সমতলে শুকান। সিল্ক: শুধু ড্রাই ক্লিন। প্রতিটি পণ্যের পাতায় যত্নের নির্দেশনা আছে।",
  },
  {
    qEn: "Are your products authentic?",
    qBn: "আপনাদের পণ্য কি খাঁটি?",
    aEn: "Every LUXEVA piece is made by our own ateliers and carries a serial-numbered certificate of authenticity.",
    aBn: "প্রতিটি লাক্সেভা নিদর্শন আমাদের নিজস্ব অ্যাটেলিয়েতে তৈরি ও সিরিয়াল-নম্বরযুক্ত খাঁটিত্বের সনদপত্র বহন করে।",
  },
];

export default function FaqView() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);
  const items = settings && "faq.items" in settings
    ? ((settings["faq.items"] as FAQItem[]) ?? [])
    : FALLBACK_ITEMS;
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
            {L ? "সহায়তা" : "Client Care"}
          </p>
          <h1 className="mt-4 font-display text-5xl md:text-6xl">
            {t("faq_title")}
          </h1>
          <div className="hairline-gold mx-auto mt-10 max-w-[240px]" />
        </motion.div>
      </header>

      <section
        aria-label={t("faq_title")}
        className="mx-auto max-w-3xl px-5 pb-16 md:px-10"
      >
        {items.length === 0 ? (
          <p className="py-8 text-center font-display text-2xl text-muted-foreground">
            {t("no_results")}
          </p>
        ) : (
          <Accordion type="single" collapsible>
            {items.map((item, i) => (
              <AccordionItem
                key={i}
                value={`faq-${i}`}
                className="border-border/70"
              >
                <AccordionTrigger className="gap-6 py-6 font-display text-xl font-medium leading-snug hover:no-underline hover:text-gold">
                  <span className="flex items-baseline gap-4 text-left">
                    <span className="text-[11px] tracking-luxe text-gold">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {L ? item.qBn : item.qEn}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-7 pl-9 text-[13px] leading-loose text-muted-foreground md:text-sm">
                  {L ? item.aBn : item.aEn}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </section>

      {/* Concierge CTA band */}
      <section
        aria-label={L ? "যোগাযোগ" : "Contact"}
        className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10"
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, ease: EASE }}
          className="border-t border-border pt-12"
        >
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-[11px] uppercase tracking-luxe-wide text-gold">
                {L ? "এখনো প্রশ্ন আছে?" : "Still curious?"}
              </p>
              <h2 className="mt-3 font-display text-3xl md:text-4xl">
                {L
                  ? "আমাদের প্রতিনিধি আপনার সেবায় প্রস্তুত"
                  : "Our concierge is at your disposal"}
              </h2>
            </div>
            <Link
              to="/contact"
              className="inline-flex shrink-0 items-center bg-gold px-9 py-4 text-[11px] font-medium uppercase tracking-luxe text-white transition-colors hover:bg-gold-deep"
            >
              {t("nav_contact")}
            </Link>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
