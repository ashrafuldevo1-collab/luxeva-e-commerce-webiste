// ─────────────────────────────────────────────────────────────
// LUXEVA — Newsletter (dark editorial band with gold form)
// ─────────────────────────────────────────────────────────────
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Link } from "@/components/router";
import { useLangValue, useT, useSettings } from "@/lib/stores";
import { api } from "@/lib/api-client";

const EASE = [0.22, 1, 0.36, 1] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FALLBACK: { titleEn: string; titleBn: string; bodyEn: string; bodyBn: string } = {
  titleEn: "Join the World of LUXEVA",
  titleBn: "লাক্সেভার জগতে যুক্ত হন",
  bodyEn:
    "Private previews, collection invitations and atelier stories — delivered rarely, always beautifully.",
  bodyBn:
    "ব্যক্তিগত প্রিভিউ, কালেকশনের আমন্ত্রণ ও অ্যাটেলিয়ের গল্প — বিরল, সর্বদা নিখুঁতভাবে।",
};

export default function NewsletterSection() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);
  const block = settings && "newsletter.block" in settings
    ? (settings["newsletter.block"] as typeof FALLBACK)
    : FALLBACK;
  const L = lang === "bn";

  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!EMAIL_RE.test(email)) {
      setError(t("invalid_email"));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await api("/api/newsletter", { method: "POST", body: { email } });
      setDone(true);
    } catch {
      setError(t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.section
      aria-label={t("newsletter_join")}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE }}
      className="bg-[#141210] text-[#f2ede2]"
    >
      <div className="mx-auto max-w-2xl px-5 py-20 text-center md:py-28">
        <p className="text-[11px] font-medium uppercase tracking-luxe-wide text-gold">
          {L ? "ব্যক্তিগত আমন্ত্রণ" : "Private Invitations"}
        </p>
        <h2 className="mt-4 font-display text-4xl leading-tight md:text-5xl">
          {L ? block.titleBn : block.titleEn}
        </h2>
        <p className="mx-auto mt-5 max-w-md text-[13px] leading-loose text-[#f2ede2]/70 md:text-sm">
          {L ? block.bodyBn : block.bodyEn}
        </p>

        {done ? (
          <div className="mx-auto mt-10 flex max-w-md flex-col items-center gap-3 border border-gold/40 px-8 py-8">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold text-gold">
              <Check className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <p className="font-display text-2xl">{t("subscribed")}</p>
          </div>
        ) : (
          <form
            className="mx-auto mt-10 flex max-w-md"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("email_placeholder")}
              aria-label={t("email_placeholder")}
              className="h-12 min-w-0 flex-1 border border-[#f2ede2]/30 bg-transparent px-4 text-sm text-[#f2ede2] outline-none transition-colors placeholder:text-[#f2ede2]/40 focus:border-gold"
            />
            <button
              type="submit"
              disabled={busy}
              className="h-12 shrink-0 bg-gold px-7 text-[11px] font-medium uppercase tracking-luxe text-white transition-colors hover:bg-gold-deep disabled:opacity-50"
            >
              {busy ? t("loading") : t("subscribe")}
            </button>
          </form>
        )}

        {error && (
          <p className="mt-3 text-[11px] text-red-300" role="alert">
            {error}
          </p>
        )}

        <p className="mt-5 text-[11px] leading-relaxed text-[#f2ede2]/45">
          {L ? (
            <>
              সাবস্ক্রাইব করলে আপনি আমাদের{" "}
              <Link to="/privacy" className="underline underline-offset-2 hover:text-gold">
                প্রাইভেসি পলিসি
              </Link>{" "}
              এ সম্মত হচ্ছেন।
            </>
          ) : (
            <>
              By subscribing you agree to our{" "}
              <Link to="/privacy" className="underline underline-offset-2 hover:text-gold">
                Privacy Policy
              </Link>
              .
            </>
          )}
        </p>
      </div>
    </motion.section>
  );
}
