// ─────────────────────────────────────────────────────────────
// LUXEVA — Footer (newsletter band, sitemap columns, legal bar)
// ─────────────────────────────────────────────────────────────
"use client";

import { useState } from "react";
import { Instagram, Facebook, Twitter, Youtube } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/components/router";
import { useLangValue, useT, useSettings } from "@/lib/stores";
import { api } from "@/lib/api-client";
import type { Bilingual } from "@/lib/types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const HOUSE_LINKS: { to: string; en: string; bn: string }[] = [
  { to: "/about", en: "About", bn: "আমাদের গল্প" },
  { to: "/collections", en: "Collections", bn: "কালেকশনসমূহ" },
  { to: "/lookbook", en: "Lookbook", bn: "লুকবুক" },
  { to: "/campaigns", en: "Campaigns", bn: "ক্যাম্পেইন" },
  { to: "/campaigns", en: "Journal", bn: "জার্নাল" },
];

const SHOP_LINKS: { to: string; en: string; bn: string }[] = [
  { to: "/women", en: "Women", bn: "মহিলা" },
  { to: "/men", en: "Men", bn: "পুরুষ" },
  { to: "/accessories", en: "Accessories", bn: "এক্সেসরিজ" },
  { to: "/shoes-bags", en: "Shoes & Bags", bn: "জুতো ও ব্যাগ" },
  { to: "/new", en: "New Arrivals", bn: "নতুন সংগ্রহ" },
];

const CARE_LINKS: { to: string; en: string; bn: string }[] = [
  { to: "/contact", en: "Contact", bn: "যোগাযোগ" },
  { to: "/faq", en: "FAQ", bn: "সাধারণ জিজ্ঞাসা" },
  { to: "/track", en: "Track Order", bn: "অর্ডার ট্র্যাক" },
  { to: "/returns-policy", en: "Return Policy", bn: "রিটার্ন নীতি" },
  { to: "/faq", en: "Shipping", bn: "শিপিং" },
];

const LEGAL_LINKS: { to: string; en: string; bn: string }[] = [
  { to: "/privacy", en: "Privacy", bn: "প্রাইভেসি" },
  { to: "/terms", en: "Terms", bn: "শর্তাবলী" },
];

function Col({
  title,
  links,
}: {
  title: string;
  links: { to: string; en: string; bn: string }[];
}) {
  const lang = useLangValue();
  return (
    <div>
      <h3 className="mb-5 text-[11px] font-medium uppercase tracking-luxe-wide text-foreground">
        {title}
      </h3>
      <ul className="flex flex-col gap-2.5">
        {links.map((l, i) => (
          <li key={`${l.en}-${i}`}>
            <Link
              to={l.to}
              className="link-sweep text-[12px] text-muted-foreground transition-colors hover:text-gold"
            >
              {lang === "bn" ? l.bn : l.en}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const newsletter =
    settings && "newsletter.block" in settings
      ? (settings["newsletter.block"] as {
          titleEn: string;
          titleBn: string;
          bodyEn: string;
          bodyBn: string;
        })
      : {
          titleEn: "Join the World of LUXEVA",
          titleBn: "লাক্সেভার জগতে যুক্ত হন",
          bodyEn:
            "Private previews, collection invitations and atelier stories — delivered rarely, always beautifully.",
          bodyBn:
            "ব্যক্তিগত প্রিভিউ, কালেকশনের আমন্ত্রণ ও অ্যাটেলিয়ের গল্প — বিরল, সর্বদা নিখুঁতভাবে।",
        };

  const about =
    settings && "footer.about" in settings
      ? (settings["footer.about"] as Bilingual)
      : undefined;

  const social =
    settings && "social.links" in settings
      ? (settings["social.links"] as Record<string, string>)
      : {};

  const label = (en: string, bn: string) => (lang === "bn" ? bn : en);

  const subscribe = async () => {
    if (!EMAIL_RE.test(email)) {
      toast.error(t("invalid_email"));
      return;
    }
    setBusy(true);
    try {
      await api("/api/newsletter", { method: "POST", body: { email } });
      toast.success(t("subscribed"));
      setEmail("");
    } catch {
      toast.error(t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  const year = new Date().getFullYear();

  const socials = [
    { key: "instagram", Icon: Instagram, href: social.instagram },
    { key: "facebook", Icon: Facebook, href: social.facebook },
    { key: "x", Icon: Twitter, href: social.x },
    { key: "youtube", Icon: Youtube, href: social.youtube },
  ].filter((s) => !!s.href);

  return (
    <footer
      className="mt-auto border-t border-border bg-background pb-[env(safe-area-inset-bottom)]"
      aria-label={lang === "bn" ? "ফুটার" : "Footer"}
    >
      <div className="hairline-gold mx-auto max-w-[1600px]" />

      {/* Newsletter compact band */}
      <div className="mx-auto max-w-[1600px] px-5 py-12 md:px-10">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-md">
            <h2 className="font-display text-3xl">
              {label(newsletter.titleEn, newsletter.titleBn)}
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
              {label(newsletter.bodyEn, newsletter.bodyBn)}
            </p>
          </div>
          <form
            className="flex w-full max-w-md"
            onSubmit={(e) => {
              e.preventDefault();
              subscribe();
            }}
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("email_placeholder")}
              aria-label={t("email_placeholder")}
              className="h-12 min-w-0 flex-1 border border-border bg-transparent px-4 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-gold"
            />
            <button
              type="submit"
              disabled={busy}
              className="h-12 shrink-0 bg-foreground px-7 text-[11px] font-medium uppercase tracking-luxe text-background transition-colors hover:bg-gold hover:text-white disabled:opacity-50"
            >
              {busy ? t("loading") : t("subscribe")}
            </button>
          </form>
        </div>
      </div>

      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <div className="border-t border-border py-14">
          <div className="grid grid-cols-2 gap-x-8 gap-y-12 md:grid-cols-12">
            {/* Brand + social */}
            <div className="col-span-2 md:col-span-4">
              <p className="font-display text-2xl tracking-[0.35em]">LUXEVA</p>
              <p className="mt-4 max-w-xs text-[12px] leading-relaxed text-muted-foreground">
                {about
                  ? label(about.en, about.bn)
                  : label(
                      "An international house of quiet luxury — tailoring, leather goods, horology and jewellery made to outlive seasons.",
                      "আন্তর্জাতিক স্থির-বিলাসিতার ঘরানা — টেইলরিং, লেদার সামগ্রী, হরোলজি ও জুয়েলারি, ঋতুর অতীতে টিকে থাকার জন্য গড়া।"
                    )}
              </p>
              <h3 className="mb-4 mt-8 text-[11px] font-medium uppercase tracking-luxe-wide">
                {t("footer_follow")}
              </h3>
              <div className="flex items-center gap-2">
                {socials.length === 0
                  ? null
                  : socials.map(({ key, Icon, href }) => (
                      <a
                        key={key}
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`LUXEVA on ${key}`}
                        className="flex h-10 w-10 items-center justify-center border border-border text-muted-foreground transition-colors hover:border-gold hover:text-gold"
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.5} />
                      </a>
                    ))}
              </div>
            </div>

            <div className="md:col-span-2">
              <Col title={t("footer_house")} links={HOUSE_LINKS} />
            </div>
            <div className="md:col-span-2">
              <Col title={t("nav_shop_all")} links={SHOP_LINKS} />
            </div>
            <div className="md:col-span-2">
              <Col title={t("footer_client_care")} links={CARE_LINKS} />
            </div>
            <div className="md:col-span-2">
              <Col title={t("footer_legal")} links={LEGAL_LINKS} />
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col items-center justify-between gap-5 border-t border-border py-7 md:flex-row">
          <p className="text-[11px] tracking-luxe text-muted-foreground">
            © {year} LUXEVA — {t("footer_copyright")}
          </p>

          <div className="flex items-center gap-2">
            <span className="mr-1 text-[10px] uppercase tracking-luxe text-muted-foreground">
              {t("footer_payment")}
            </span>
            {["bKash", "COD", "Visa", "SSLCommerz"].map((m) => (
              <span
                key={m}
                className="border border-border px-2 py-1 text-[9px] uppercase tracking-luxe text-muted-foreground"
              >
                {m}
              </span>
            ))}
          </div>

          <p className="text-[11px] tracking-luxe text-muted-foreground">
            {t("crafted_by")}
          </p>
        </div>
      </div>
    </footer>
  );
}
