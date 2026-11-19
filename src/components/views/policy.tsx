// ─────────────────────────────────────────────────────────────
// LUXEVA — Policy view (/privacy, /terms, /returns-policy)
// Measured editorial column with gold overline subheads.
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { useHashRoute } from "@/components/router";
import { EmptyState } from "@/components/shared/ui-lux";
import { useLangValue, useT, useSettings } from "@/lib/stores";
import type { PolicyContent } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;

const FALLBACK_PRIVACY: PolicyContent = {
  bodyEn:
    "Your privacy is treated with the same care as your wardrobe.\n\nWHAT WE COLLECT — We collect only what is needed to serve you: your name, contact details, shipping address, order history and — if you create an account — your email and a securely hashed password. Payment transaction IDs are stored solely for verification. We never store card numbers.\n\nHOW WE USE IT — Your data is used to fulfil orders, provide client care, prevent fraud and — with your consent — send rare editorial emails. We do not sell or rent your data to anyone, ever.\n\nSECURITY — Passwords are hashed with bcrypt and never readable by our staff. Sessions use HTTP-only cookies. Admin access is role-based and every administrative action is written to an audit log.\n\nCOOKIES — We use a minimal set: one for your session, one for your shopping bag, one for your theme and language preference, and privacy-friendly analytics.\n\nYOUR RIGHTS — You may request a copy or deletion of your data at any time by writing to concierge@luxeva.com. We respond within 7 days.\n\nThis policy was last updated in January 2025.",
  bodyBn:
    "আপনার প্রাইভেসি সম্পর্কে আমরা ঠিক আপনার ওয়ারড্রোবের মতোই যত্নশীল।\n\nযা সংগ্রহ করি — আমরা কেবল সেবার প্রয়োজনীয় তথ্য নি: আপনার নাম, যোগাযোগ বিবরণ, শিপিং ঠিকানা, অর্ডার ইতিহাস এবং অ্যাকাউন্ট খুললে ইমেইল ও নিরাপদে হ্যাশ করা পাসওয়ার্ড। পেমেন্ট ট্রানজেকশন আইডি কেবল যাচাইয়ের জন্য সংরক্ষিত। আমরা কখনো কার্ড নম্বর সংরক্ষণ করি না।\n\nযেভাবে ব্যবহার করি — আপনার তথ্য অর্ডার সম্পাদন, ক্লায়েন্ট সেবা, জালিয়াতি প্রতিরোধ এবং আপনার সম্মতিক্রমে বিরল সম্পাদকীয় ইমেইলে ব্যবহৃত হয়। আপনার তথ্য কখনো বিক্রি বা ভাড়া দেওয়া হয় না।\n\nনিরাপত্তা — পাসওয়ার্ড bcrypt দিয়ে হ্যাশ করা, কর্মীরা পড়তে পারেন না। সেশন HTTP-only কুকি ব্যবহার করে। অ্যাডমিন প্রবেশ ভূমিকা-ভিত্তিক এবং প্রতিটি অ্যাডমিন কার্যক্রম অডিট লগে লেখা হয়।\n\nকুকি — আমরা সর্বনিম্ন সেট ব্যবহার করি: সেশন, শপিং ব্যাগ, থিম ও ভাষা পছন্দ এবং প্রাইভেসি-বান্ধব বিশ্লেষণ।\n\nআপনার অধিকার — concierge@luxeva.com এ লিখে যেকোনো সময় আপনার তথ্যের প্রতিলিপি বা মুছে ফেলার অনুরোধ করতে পারেন। আমরা ৭ দিনের মধ্যে সাড়া দিই।\n\nএই নীতি সর্বশেষ হালনাগাদ জানুয়ারি ২০২৫।",
};

const FALLBACK_TERMS: PolicyContent = {
  bodyEn:
    "Welcome to LUXEVA. By using this website and placing an order you agree to these terms.\n\nORDERS — All orders are subject to availability and confirmation. We reserve the right to decline or cancel any order (with a full refund of any verified payment) if a piece becomes unavailable, if shipping restrictions apply, or if the order appears fraudulent.\n\nPRICING — Prices are listed in Bangladeshi Taka (৳) and include product cost but not shipping or VAT, which are calculated at checkout. Prices and promotions may change without notice; the price confirmed at checkout is the price you pay.\n\nPAYMENT — We accept Cash on Delivery, bKash and bank transfer. Online payments are provisional until verified by our team (within 24 hours). An order is only dispatched after payment verification or COD confirmation.\n\nSHIPPING & RISK — Title and risk pass to you on delivery. Please inspect parcels in front of the courier; report transit damage within 48 hours for a full resolution.\n\nRETURNS — Unworn pieces in original packaging may be returned within 14 days of delivery (see Return & Refund Policy). Fragrance, engraved and made-to-order pieces are final sale.\n\nINTELLECTUAL PROPERTY — All content on this site — photography, text, design and the LUXEVA marks — belongs to LUXEVA Ltd. and may not be reproduced without written permission.\n\nLIABILITY — To the extent permitted by law, LUXEVA's liability for any claim relating to an order is limited to the amount paid for that order.\n\nGOVERNING LAW — These terms are governed by the laws of the People's Republic of Bangladesh.\n\nLast updated: January 2025.",
  bodyBn:
    "লাক্সেভায় স্বাগতম। এই ওয়েবসাইট ব্যবহার ও অর্ডার প্রদানের মাধ্যমে আপনি এই শর্তগুলো মানছেন।\n\nঅর্ডার — সকল অর্ডার প্রাপ্যতা ও নিশ্চিতকরণের অধীন। নিদর্শন অনুপলব্ধ হলে, শিপিং বিধিনিষেধ থাকলে বা অর্ডার জালিয়াতি বলে মনে হলে যেকোনো অর্ডার প্রত্যাখ্যান বা বাতিলের (যাচাইকৃত পেমেন্ট সম্পূর্ণ ফেরতসহ) অধিকার আমরা সংরক্ষণ করি।\n\nমূল্যনির্ধারণ — মূল্য বাংলাদেশি টাকায় (৳) তালিকাভুক্ত; পণ্যের মূল্য অন্তর্ভুক্ত কিন্তু শিপিং ও ভ্যাট বাদ — চেকআউটে গণনা হয়। মূল্য ও প্রচার বিজ্ঞপ্তি ছাড়া পরিবর্তন হতে পারে; চেকআউটে নিশ্চিত মূল্যই চূড়ান্ত।\n\nপেমেন্ট — আমরা ক্যাশ অন ডেলিভারি, বিকাশ ও ব্যাংক ট্রান্সফার গ্রহণ করি। অনলাইন পেমেন্ট আমাদের দল যাচাই করা পর্যন্ত (২৪ ঘণ্টার মধ্যে) সাময়িক। পেমেন্ট যাচাই বা সিওডি নিশ্চিতকরণের পরেই অর্ডার প্রেরিত হয়।\n\nশিপিং ও ঝুঁকি — ডেলিভারির পর স্বত্ব ও ঝুঁকি আপনার। কুরিয়ারের সামনে পার্সেল পরীক্ষা করুন; পরিবহনজনিত ক্ষতি ৪৮ ঘণ্টার মধ্যে জানালে পূর্ণ সমাধান প্রদান করা হয়।\n\nরিটার্ন — অব্যবহৃত নিদর্শন মূল প্যাকেজিংসহ ডেলিভারির ১৪ দিনের মধ্যে ফেরত দেওয়া যায় (রিটার্ন ও রিফান্ড নীতি দেখুন)। সুগন্ধ, খোদাইকৃত ও অর্ডার-নির্মিত নিদর্শন ফেরতযোগ্য নয়।\n\nমেধাস্বত্ব — এই সাইটের সব বিষয়বস্তু — আলোকচিত্র, লেখা, নকশা ও লাক্সেভা চিহ্ন — লাক্সেভা লিমিটেডের সম্পত্তি; লিখিত অনুমতি ছাড়া পুনরুৎপাদন নিষিদ্ধ।\n\nদায় — আইনের অনুমোদিত পরিসরে, অর্ডার সংক্রান্ত যেকোনো দাবিতে লাক্সেভার দায় সেই অর্ডারের পরিশোধিত অঙ্কে সীমিত।\n\nআইনি শাসন — এই শর্তাবলী গণপ্রজাতন্ত্রী বাংলাদেশের আইন দ্বারা শাসিত।\n\nসর্বশেষ হালনাগাদ: জানুয়ারি ২০২৫।",
};

const FALLBACK_RETURNS: PolicyContent = {
  bodyEn:
    "We accept returns because we are confident in what we make.\n\nWINDOW — Unworn, unwashed pieces in their original packaging (dust bags, boxes, certificates included) may be returned within 14 days of delivery.\n\nHOW TO RETURN — 1) Open the tracking page, enter your order number and phone, and press Request Return; or apply from your account's order history. 2) Describe the reason. 3) Our concierge confirms within 24 hours and arranges free pickup inside Dhaka; outside Dhaka, courier to our Banani atelier with the receipt.\n\nREFUNDS — Once the piece passes inspection (1–2 days after arrival), refunds are issued to your bKash number or bank account within 5 business days. COD orders are refunded via bKash or bank transfer. Shipping fees are refunded when the return is due to our error or transit damage.\n\nEXCEPTIONS — Fragrance, engraved jewellery and made-to-order pieces are final sale. Sale items may be exchanged or credited, not refunded.\n\nDAMAGED ITEMS — If a piece arrives damaged, photograph the parcel before opening and contact us within 48 hours — we will replace or refund in full, including shipping.\n\nEXCHANGES — Prefer a different size or colour? Choose 'exchange' as your return reason and we will hold the replacement for you.",
  bodyBn:
    "আমরা নিজেদের তৈরিতে আত্মবিশ্বাসী বলেই রিটার্ন গ্রহণ করি।\n\nসময়সীমা — অব্যবহৃত, অধৌত নিদর্শন মূল প্যাকেজিংসহ (ডাস্ট ব্যাগ, বাক্স, সনদপত্র অন্তর্ভুক্ত) ডেলিভারির ১৪ দিনের মধ্যে ফেরত দেওয়া যায়।\n\nরিটার্নের পদ্ধতি — ১) ট্র্যাকিং পেজে অর্ডার নম্বর ও ফোন দিয়ে 'রিটার্নের আবেদন' চাপুন; অথবা অ্যাকাউন্টের অর্ডার ইতিহাস থেকে আবেদন করুন। ২) কারণ লিখুন। ৩) আমাদের সহায়তা দল ২৪ ঘণ্টার মধ্যে নিশ্চিত করে ঢাকার ভিতরে ফ্রি পিকআপ আয়োজন করবে; ঢাকার বাইরে রশিদসহ বনানীর অ্যাটেলিয়েতে কুরিয়ার করুন।\n\nরিফান্ড — নিদর্শন পরীক্ষা পার হলে (আগমনের ১–২ দিন পরে) আপনার বিকাশ নম্বর বা ব্যাংক অ্যাকাউন্টে ৫ কর্মদিবসের মধ্যে রিফান্ড প্রদান করা হয়। সিওডি অর্ডার বিকাশ বা ব্যাংক ট্রান্সফারে ফেরত দেওয়া হয়। আমাদের ভুল বা পরিবহনজনিত ক্ষতিতে শিপিং ফি-ও ফেরত দেওয়া হয়।\n\nব্যতিক্রম — সুগন্ধ, খোদাইকৃত জুয়েলারি ও অর্ডার-নির্মিত নিদর্শন ফেরতযোগ্য নয়। অফারের আইটেম বিনিময় বা ক্রেডিট হয়, রিফান্ড নয়।\n\nক্ষতিগ্রস্ত আইটেম — ক্ষতিগ্রস্ত অবস্থায় পৌঁছালে খোলার আগে পার্সেলের ছবি তুলে ৪৮ ঘণ্টার মধ্যে জানান — শিপিংসহ সম্পূর্ণ বিনিময় বা রিফান্ড করব।\n\nবিনিময় — ভিন্ন সাইজ বা রঙ চান? রিটার্নের কারণে 'বিনিময়' নির্বাচন করুন, আমরা প্রতিস্থাপন আপনার জন্য সংরক্ষণ করব।",
};

const isAllCaps = (s: string) => /[A-Z]/.test(s) && s === s.toUpperCase();

function Paragraph({
  text,
  lang,
  lead = false,
}: {
  text: string;
  lang: "en" | "bn";
  lead?: boolean;
}) {
  const trimmed = text.trim();
  if (!trimmed) return null;

  // Last-updated line → muted small
  if (/last updated|হালনাগাদ/i.test(trimmed)) {
    return (
      <p className="mt-10 border-t border-border/70 pt-6 text-[11px] italic tracking-luxe text-muted-foreground">
        {trimmed}
      </p>
    );
  }

  // Standalone ALL-CAPS short line → gold overline
  if (lang === "en" && trimmed.length <= 40 && isAllCaps(trimmed)) {
    return (
      <h2 className="mt-10 text-[11px] font-medium uppercase tracking-luxe-wide text-gold">
        {trimmed}
      </h2>
    );
  }

  // Inline "SUBHEAD — body" pattern → gold overline + body
  const dashIdx = trimmed.indexOf(" — ");
  if (dashIdx > 0 && dashIdx <= 40) {
    const prefix = trimmed.slice(0, dashIdx);
    const rest = trimmed.slice(dashIdx + 3);
    if (lang === "en" ? isAllCaps(prefix) : prefix.length <= 40) {
      return (
        <>
          <h2 className="mt-10 text-[11px] font-medium uppercase tracking-luxe-wide text-gold">
            {prefix}
          </h2>
          <p className="mt-3 text-[13px] leading-loose text-muted-foreground md:text-sm">
            {rest}
          </p>
        </>
      );
    }
  }

  // Lead paragraph → display serif; the rest → body text
  return (
    <p
      className={
        lead
          ? "font-display text-xl leading-relaxed md:text-2xl"
          : "mt-6 text-[13px] leading-loose text-muted-foreground md:text-sm"
      }
    >
      {trimmed}
    </p>
  );
}

export default function PolicyView() {
  const route = useHashRoute();
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);

  const seg = route.segments[0];
  const config =
    seg === "terms"
      ? { title: t("terms_title"), key: "policies.terms" as const, fb: FALLBACK_TERMS }
      : seg === "returns-policy"
        ? { title: t("returns_title"), key: "policies.returns" as const, fb: FALLBACK_RETURNS }
        : { title: t("privacy_title"), key: "policies.privacy" as const, fb: FALLBACK_PRIVACY };

  const content = settings && config.key in settings
    ? (settings[config.key] as PolicyContent)
    : config.fb;

  const paragraphs = (lang === "bn" ? content.bodyBn : content.bodyEn)
    .split("\n\n")
    .filter(Boolean);

  if (seg !== "privacy" && seg !== "terms" && seg !== "returns-policy") {
    return <EmptyState title="404" hint={t("error_generic")} />;
  }

  return (
    <div className="bg-background">
      <header className="mx-auto max-w-3xl px-5 pb-6 pt-16 text-center md:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <p className="text-[11px] font-medium uppercase tracking-luxe-wide text-gold">
            {lang === "bn" ? "আইনি নীতি" : "House Policy"}
          </p>
          <h1 className="mt-4 font-display text-5xl md:text-6xl">
            {config.title}
          </h1>
          <div className="hairline-gold mx-auto mt-10 max-w-[240px]" />
        </motion.div>
      </header>

      <section
        aria-label={config.title}
        className="mx-auto max-w-3xl px-5 pb-24 md:px-10"
      >
        {paragraphs.map((p, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            <Paragraph text={p} lang={lang} lead={i === 0} />
          </motion.div>
        ))}
      </section>
    </div>
  );
}
