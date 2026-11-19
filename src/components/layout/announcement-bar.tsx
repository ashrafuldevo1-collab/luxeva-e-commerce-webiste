// ─────────────────────────────────────────────────────────────
// LUXEVA — Announcement bar (CMS-driven, dismissible)
// Deterministic h-9 (36px) height: header offsets below it.
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useSettings, useLangValue } from "@/lib/stores";
import type { Bilingual } from "@/lib/types";

const DISMISS_KEY = "luxeva-ann-dismissed";

const FALLBACK: { enabled: boolean; text: Bilingual } = {
  enabled: true,
  text: {
    en: "Complimentary nationwide shipping on orders over 50,000৳ — The Éclat d'Or collection has arrived",
    bn: "৫০,০০০৳ এর বেশি অর্ডারে ফ্রি সারাদেশে শিপিং — একলা দর কালেকশন এসে গেছে",
  },
};

export default function AnnouncementBar() {
  const settings = useSettings((s) => s.settings);
  const lang = useLangValue();
  const [mounted, setMounted] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      if (window.localStorage.getItem(DISMISS_KEY) === "1") setDismissed(true);
    } catch {
      /* private mode */
    }
  }, []);

  const ann =
    settings && "site.announcement" in settings
      ? (settings["site.announcement"] as { enabled: boolean; text: Bilingual })
      : FALLBACK;

  const visible = mounted && ann?.enabled !== false && !dismissed;
  const text = ann?.text ? (lang === "bn" ? ann.text.bn : ann.text.en) : "";

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* private mode */
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="announcement"
          role="region"
          aria-label={lang === "bn" ? "ঘোষণা" : "Announcement"}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 36, opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-[45] overflow-hidden bg-gold-deep text-[#f7f1e3]"
        >
          <div className="mx-auto flex h-9 max-w-[1600px] items-center justify-center gap-4 px-10 sm:px-14">
            <p className="truncate text-[11px] uppercase tracking-luxe">
              {text}
            </p>
            <button
              onClick={dismiss}
              aria-label={lang === "bn" ? "বন্ধ করুন" : "Dismiss announcement"}
              className="absolute right-3 flex h-7 w-7 items-center justify-center text-[#f7f1e3]/70 transition-colors hover:text-white"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
