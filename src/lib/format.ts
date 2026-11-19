// ─────────────────────────────────────────────────────────────
// LUXEVA — formatting helpers
// ─────────────────────────────────────────────────────────────
import type { Lang } from "./types";

export function cn(...inputs: Array<string | false | null | undefined>) {
  return inputs.filter(Boolean).join(" ");
}

/** Format price in BDT with Bangla numerals when lang = bn */
export function formatPrice(value: number, lang: Lang = "en"): string {
  const rounded = Math.round(value);
  const digits = "0123456789";
  const bnDigits = "০১২৩৪৫৬৭৮৯";
  const str = rounded.toLocaleString("en-US");
  const out =
    lang === "bn"
      ? str.replace(/[0-9]/g, (d) => bnDigits[Number(d)])
      : str;
  return `${out}৳`;
}

export function formatDate(iso: string | null | undefined, lang: Lang = "en"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatNumber(n: number, lang: Lang = "en"): string {
  const str = n.toLocaleString("en-US");
  if (lang === "bn") {
    const bn = "০১২৩৪৫৬৭৮৯";
    return str.replace(/[0-9]/g, (d) => bn[Number(d)]);
  }
  return str;
}

export function effectivePrice(p: { price: number; salePrice: number | null }): number {
  return p.salePrice && p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price;
}

export function discountPercent(p: { price: number; salePrice: number | null }): number {
  if (!p.salePrice || p.salePrice >= p.price) return 0;
  return Math.round(((p.price - p.salePrice) / p.price) * 100);
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
