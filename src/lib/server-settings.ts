// ─────────────────────────────────────────────────────────────
// LUXEVA — Server-side settings reader (WebsiteSettings helper)
// Only shared helper allowed by spec. Used by checkout & admin routes.
// ─────────────────────────────────────────────────────────────
import { db } from "@/lib/db";
import { parseJson } from "@/lib/format";

export interface PaymentConfig {
  codEnabled: boolean;
  onlineEnabled: boolean;
  bkashNumber: string;
  bankInfo: string;
  instructionsEn: string;
  instructionsBn: string;
}

export interface ShopConfig {
  taxRate: number;
  shippingStandard: number;
  shippingExpress: number;
  freeThreshold: number;
  paymentConfig: PaymentConfig;
}

/** Read one WebsiteSettings row and parse its JSON value. */
export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  try {
    const row = await db.websiteSettings.findUnique({ where: { key } });
    if (!row) return fallback;
    return parseJson<T>(row.value, fallback);
  } catch {
    return fallback;
  }
}

/** Shop money config with safe fallbacks (tax 5%, shipping 120/350, free over 50000). */
export async function getShopConfig(): Promise<ShopConfig> {
  const shipping = await getSetting<{ standard: number; express: number; freeThreshold: number }>(
    "shop.shipping",
    { standard: 120, express: 350, freeThreshold: 50000 }
  );
  const tax = await getSetting<{ rate: number }>("shop.tax", { rate: 5 });
  const paymentConfig = await getSetting<PaymentConfig>("payment.config", {
    codEnabled: true,
    onlineEnabled: false,
    bkashNumber: "",
    bankInfo: "",
    instructionsEn: "",
    instructionsBn: "",
  });

  return {
    taxRate: typeof tax?.rate === "number" && tax.rate >= 0 ? tax.rate : 5,
    shippingStandard:
      typeof shipping?.standard === "number" && shipping.standard >= 0 ? shipping.standard : 120,
    shippingExpress:
      typeof shipping?.express === "number" && shipping.express >= 0 ? shipping.express : 350,
    freeThreshold:
      typeof shipping?.freeThreshold === "number" && shipping.freeThreshold >= 0
        ? shipping.freeThreshold
        : 50000,
    paymentConfig,
  };
}
