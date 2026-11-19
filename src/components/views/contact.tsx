// ─────────────────────────────────────────────────────────────
// LUXEVA — Contact (concierge info + elegant form)
// ─────────────────────────────────────────────────────────────
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Clock, Mail, MapPin, Phone } from "lucide-react";
import { Instagram, Facebook, Twitter, Youtube } from "lucide-react";
import { useLangValue, useT, useSettings } from "@/lib/stores";
import { api } from "@/lib/api-client";
import type { ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ContactInfo {
  addressEn: string;
  addressBn: string;
  phone: string;
  email: string;
  hoursEn: string;
  hoursBn: string;
}

const FALLBACK: ContactInfo = {
  addressEn: "Maison LUXEVA, House 27, Road 11, Banani, Dhaka 1213, Bangladesh",
  addressBn: "মেজন লাক্সেভা, বাড়ি ২৭, রোড ১১, বনানী, ঢাকা ১২১৩, বাংলাদেশ",
  phone: "+880 1711-000000",
  email: "concierge@luxeva.com",
  hoursEn: "Client concierge: Sat–Thu, 10:00–20:00 (GMT+6)",
  hoursBn: "ক্লায়েন্ট সহায়তা: শনি–বৃহস্পতি, ১০:০০–২০:০০ (জিএমটি+৬)",
};

const inputCls =
  "w-full rounded-none border border-border bg-transparent px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-gold";

function InfoBlock({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-4">
      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center border border-border text-gold">
        {icon}
      </span>
      <div>
        <p className="text-[10px] uppercase tracking-luxe-wide text-muted-foreground">
          {label}
        </p>
        <div className="mt-1.5 text-[13px] leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

export default function ContactView() {
  const lang = useLangValue();
  const t = useT();
  const settings = useSettings((s) => s.settings);
  const info = settings && "contact.info" in settings
    ? (settings["contact.info"] as ContactInfo)
    : FALLBACK;
  const social = settings && "social.links" in settings
    ? (settings["social.links"] as Record<string, string>)
    : {};

  const L = lang === "bn";
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (k: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = t("required_field");
    if (!EMAIL_RE.test(form.email)) errs.email = t("invalid_email");
    if (!form.message.trim()) errs.message = t("required_field");
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await api("/api/contact", {
        method: "POST",
        body: {
          name: form.name,
          email: form.email,
          subject: form.subject || undefined,
          message: form.message,
        },
      });
      setSent(true);
    } catch {
      setErrors({ _server: t("error_generic") });
    } finally {
      setBusy(false);
    }
  };

  const socials = [
    { key: "instagram", Icon: Instagram, href: social.instagram },
    { key: "facebook", Icon: Facebook, href: social.facebook },
    { key: "x", Icon: Twitter, href: social.x },
    { key: "youtube", Icon: Youtube, href: social.youtube },
  ].filter((s) => !!s.href);

  return (
    <div className="bg-background">
      <header className="mx-auto max-w-[1600px] px-5 pb-10 pt-16 md:px-10 md:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="max-w-2xl"
        >
          <p className="text-[11px] font-medium uppercase tracking-luxe-wide text-gold">
            {L ? "আমরা শুনছি" : "At Your Service"}
          </p>
          <h1 className="mt-4 font-display text-5xl md:text-6xl">
            {t("contact_title")}
          </h1>
          <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground md:text-sm">
            {t("contact_hint")}
          </p>
          <div className="hairline-gold mt-10 max-w-[240px]" />
        </motion.div>
      </header>

      <section
        aria-label={t("contact_title")}
        className="mx-auto grid max-w-[1600px] gap-14 px-5 pb-24 md:px-10 lg:grid-cols-2 lg:gap-20"
      >
        {/* Left: concierge info */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, ease: EASE }}
          className="flex flex-col gap-8"
        >
          <InfoBlock
            icon={<MapPin className="h-4 w-4" strokeWidth={1.5} />}
            label={L ? "মেজন" : "The Maison"}
          >
            {L ? info.addressBn : info.addressEn}
          </InfoBlock>
          <InfoBlock
            icon={<Phone className="h-4 w-4" strokeWidth={1.5} />}
            label={t("phone")}
          >
            <a
              href={`tel:${info.phone.replace(/\s/g, "")}`}
              className="link-sweep hover:text-gold"
            >
              {info.phone}
            </a>
          </InfoBlock>
          <InfoBlock
            icon={<Mail className="h-4 w-4" strokeWidth={1.5} />}
            label={t("email")}
          >
            <a
              href={`mailto:${info.email}`}
              className="link-sweep hover:text-gold"
            >
              {info.email}
            </a>
          </InfoBlock>
          <InfoBlock
            icon={<Clock className="h-4 w-4" strokeWidth={1.5} />}
            label={L ? "সময়" : "Hours"}
          >
            {L ? info.hoursBn : info.hoursEn}
          </InfoBlock>

          {socials.length > 0 && (
            <div>
              <p className="mb-4 text-[10px] uppercase tracking-luxe-wide text-muted-foreground">
                {t("footer_follow")}
              </p>
              <div className="flex items-center gap-2">
                {socials.map(({ key, Icon, href }) => (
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
          )}
        </motion.div>

        {/* Right: form */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
        >
          {sent ? (
            <div className="flex h-full flex-col items-center justify-center border border-gold/40 px-8 py-16 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold text-gold">
                <Check className="h-7 w-7" strokeWidth={1.5} />
              </span>
              <h2 className="mt-6 font-display text-3xl">{t("message_sent")}</h2>
              <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
                {L
                  ? "আমাদের প্রতিনিধি এক কর্মদিবসের মধ্যে উত্তর দেবেন।"
                  : "Our concierge will reply within one business day."}
              </p>
            </div>
          ) : (
            <form
              className="flex flex-col gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <div>
                <input
                  value={form.name}
                  onChange={set("name")}
                  placeholder={t("full_name")}
                  aria-label={t("full_name")}
                  className={inputCls}
                />
                {errors.name && (
                  <p className="mt-1.5 text-[11px] text-red-600">{errors.name}</p>
                )}
              </div>
              <div>
                <input
                  type="email"
                  value={form.email}
                  onChange={set("email")}
                  placeholder={t("email")}
                  aria-label={t("email")}
                  className={inputCls}
                />
                {errors.email && (
                  <p className="mt-1.5 text-[11px] text-red-600">{errors.email}</p>
                )}
              </div>
              <div>
                <input
                  value={form.subject}
                  onChange={set("subject")}
                  placeholder={`${t("subject")} (${t("optional")})`}
                  aria-label={t("subject")}
                  className={inputCls}
                />
              </div>
              <div>
                <textarea
                  value={form.message}
                  onChange={set("message")}
                  placeholder={t("message")}
                  aria-label={t("message")}
                  rows={7}
                  className={`${inputCls} resize-none`}
                />
                {errors.message && (
                  <p className="mt-1.5 text-[11px] text-red-600">
                    {errors.message}
                  </p>
                )}
              </div>

              {errors._server && (
                <p className="text-[11px] text-red-600" role="alert">
                  {errors._server}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex h-12 items-center justify-center bg-gold text-[11px] font-medium uppercase tracking-luxe text-white transition-colors hover:bg-gold-deep disabled:opacity-50"
              >
                {busy ? t("loading") : t("submit")}
              </button>
            </form>
          )}
        </motion.div>
      </section>
    </div>
  );
}
