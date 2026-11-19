// ─────────────────────────────────────────────────────────────
// LUXEVA — Shopping bag view (/cart)
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Lock, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { toast } from "sonner";
import { useCart, useLangValue, useSettings, useT } from "@/lib/stores";
import { api, ApiError } from "@/lib/api-client";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { EmptyState, Spinner } from "@/components/shared/ui-lux";
import { cn, formatPrice, parseJson } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const COUPON_KEY = "luxeva-coupon";

interface AppliedCoupon {
  code: string;
  discount: number;
}

export default function CartView() {
  const cart = useCart((s) => s.cart);
  const loading = useCart((s) => s.loading);
  const initialized = useCart((s) => s.initialized);
  const refresh = useCart((s) => s.refresh);
  const setQty = useCart((s) => s.setQty);
  const removeLine = useCart((s) => s.removeLine);
  const t = useT();
  const lang = useLangValue();
  const settings = useSettings((s) => s.settings);

  const shippingCfg = useMemo(() => {
    const fallback = { standard: 120, express: 350, freeThreshold: 50000, noteEn: "", noteBn: "" };
    const v = settings?.["shop.shipping"] as Partial<typeof fallback> | undefined;
    return { ...fallback, ...v };
  }, [settings]);

  const [coupon, setCoupon] = useState<AppliedCoupon | null>(() =>
    typeof window === "undefined"
      ? null
      : parseJson<AppliedCoupon | null>(sessionStorage.getItem(COUPON_KEY), null)
  );
  const [promoInput, setPromoInput] = useState("");
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const subtotal = cart?.subtotal ?? 0;
  const threshold = shippingCfg.freeThreshold;
  const progress = Math.min(100, Math.round((subtotal / Math.max(1, threshold)) * 100));

  const applyCoupon = async () => {
    const code = promoInput.trim();
    if (!code || applying) return;
    setApplying(true);
    try {
      const res = await api<{ valid: boolean; code?: string; discount?: number }>(
        "/api/coupons/validate",
        { method: "POST", body: { code, subtotal } }
      );
      if (res.valid && res.code && typeof res.discount === "number") {
        const c = { code: res.code, discount: res.discount };
        sessionStorage.setItem(COUPON_KEY, JSON.stringify(c));
        setCoupon(c);
        setPromoInput("");
        toast.success(t("coupon_applied"), { description: res.code });
      } else {
        toast.error(t("coupon_invalid"));
      }
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t("coupon_invalid"));
    } finally {
      setApplying(false);
    }
  };

  const removeCoupon = () => {
    sessionStorage.removeItem(COUPON_KEY);
    setCoupon(null);
  };

  if (!initialized || (loading && !cart)) {
    return (
      <div className="py-32">
        <Spinner />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
        <EmptyState
          icon={<ShoppingBag className="h-10 w-10" aria-hidden />}
          title={t("cart_empty")}
          hint={t("cart_empty_hint")}
          action={
            <Link
              to="/shop"
              className="mt-2 bg-primary px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase text-primary-foreground transition-opacity hover:opacity-90"
            >
              {t("continue_shopping")}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
      <motion.header
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        className="pt-16 pb-10 text-center md:pt-20"
      >
        <p className="text-[11px] font-medium tracking-luxe-wide uppercase text-gold">
          {lang === "bn" ? "লাক্সেভা" : "LUXEVA"}
        </p>
        <h1 className="mt-4 font-display text-5xl leading-tight md:text-6xl">{t("cart_title")}</h1>
      </motion.header>

      <div className="flex flex-col gap-14 pb-24 lg:flex-row lg:gap-16">
        {/* ── Lines ── */}
        <div className="min-w-0 flex-1">
          <ul>
            {cart.items.map((line) => {
              const name = lang === "bn" ? line.product.nameBn : line.product.nameEn;
              return (
                <li key={line.id} className="flex flex-col gap-5 border-b border-border py-8 first:pt-0 sm:flex-row sm:gap-6">
                  <Link to={`/product/${line.product.slug}`} className="w-24 shrink-0" ariaLabel={name}>
                    <LuxImage
                      src={line.product.images[0]?.url ?? ""}
                      alt={name}
                      wrapperClassName="aspect-[3/4]"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link
                      to={`/product/${line.product.slug}`}
                      className="font-display text-xl leading-snug transition-colors hover:text-gold"
                    >
                      {name}
                    </Link>
                    <p className="mt-1.5 text-[11px] tracking-luxe uppercase text-muted-foreground">
                      {t("size")} {line.size} &middot; {t("color")} {line.color}
                    </p>
                    <p className="price-num mt-1 text-sm text-muted-foreground">
                      {formatPrice(line.unitPrice, lang)}
                    </p>

                    <div className="mt-4 flex items-center gap-5">
                      <div className="flex items-stretch border border-border">
                        <button
                          type="button"
                          onClick={() => setQty(line.id, line.qty - 1)}
                          disabled={loading || line.qty <= 1}
                          aria-label={lang === "bn" ? "কমান" : "Decrease quantity"}
                          className="flex h-9 w-9 items-center justify-center transition-colors hover:text-gold disabled:opacity-30"
                        >
                          <Minus className="h-3 w-3" aria-hidden />
                        </button>
                        <span
                          className="price-num flex h-9 w-10 items-center justify-center border-x border-border text-sm"
                          aria-live="polite"
                        >
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQty(line.id, line.qty + 1)}
                          disabled={loading}
                          aria-label={lang === "bn" ? "বাড়ান" : "Increase quantity"}
                          className="flex h-9 w-9 items-center justify-center transition-colors hover:text-gold disabled:opacity-30"
                        >
                          <Plus className="h-3 w-3" aria-hidden />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeLine(line.id)}
                        disabled={loading}
                        aria-label={t("remove")}
                        className="inline-flex items-center gap-1.5 text-[11px] tracking-luxe uppercase text-muted-foreground transition-colors hover:text-destructive disabled:opacity-30"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden />
                        {t("remove")}
                      </button>
                    </div>
                  </div>

                  <p className="price-num shrink-0 text-right text-base font-medium sm:w-28">
                    {formatPrice(line.lineTotal, lang)}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>

        {/* ── Summary ── */}
        <aside className="lg:w-96 lg:shrink-0">
          <div className="border border-border p-8 lg:sticky lg:top-24">
            <h2 className="font-display text-2xl">{t("order_summary")}</h2>

            <div className="mt-6 space-y-3 border-b border-border pb-5">
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                  {t("subtotal")}
                </span>
                <span className="price-num font-medium">{formatPrice(subtotal, lang)}</span>
              </div>
              {coupon && coupon.discount > 0 && (
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                    {t("discount")} · {coupon.code}
                  </span>
                  <span className="price-num font-medium text-gold">
                    −{formatPrice(coupon.discount, lang)}
                  </span>
                </div>
              )}
              <p className="text-[11px] text-muted-foreground">{t("checkout_note")}</p>
            </div>

            {/* promo */}
            <div className="mt-6">
              <Label
                htmlFor="promo-code"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("coupon_code")}
              </Label>
              <div className="mt-2 flex gap-2">
                <Input
                  id="promo-code"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyCoupon();
                  }}
                  placeholder={lang === "bn" ? "কোড লিখুন" : "Enter code"}
                  className="h-11 rounded-none border-border bg-transparent uppercase tracking-wider"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  disabled={applying || !promoInput.trim()}
                  className="h-11 shrink-0 border border-foreground/40 px-6 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold disabled:opacity-40"
                >
                  {applying ? t("loading") : t("apply")}
                </button>
              </div>
              {coupon && (
                <div className="mt-3 flex items-center justify-between border border-gold/40 bg-gold/5 px-3.5 py-2.5 text-[11px] tracking-luxe uppercase">
                  <span className="text-gold-deep dark:text-gold">{coupon.code}</span>
                  <span className="price-num text-gold">−{formatPrice(coupon.discount, lang)}</span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    aria-label={t("remove")}
                    className="text-muted-foreground transition-colors hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              )}
            </div>

            {/* free shipping progress */}
            <div className="mt-7 border-t border-border pt-6">
              {subtotal < threshold ? (
                <>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {t("free_shipping_note")} {formatPrice(threshold, lang)} —{" "}
                    {lang === "bn"
                      ? `${formatPrice(threshold - subtotal, lang)} বাকি`
                      : `${formatPrice(threshold - subtotal, lang)} to go`}
                  </p>
                  <div
                    className="mt-3 h-1 w-full bg-muted"
                    role="progressbar"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="h-full bg-gold transition-all duration-700" style={{ width: `${progress}%` }} />
                  </div>
                </>
              ) : (
                <p className="text-[11px] tracking-luxe uppercase text-gold">
                  {lang === "bn"
                    ? "অভিনন্দন — বিনামূল্যে শিপিং আনলক হয়েছে।"
                    : "Complimentary shipping unlocked."}
                </p>
              )}
            </div>

            <Link
              to="/checkout"
              className={cn(
                "mt-8 flex items-center justify-center bg-gold px-8 py-4 text-[11px] font-medium tracking-luxe uppercase text-white transition-colors hover:bg-gold-deep"
              )}
            >
              {t("proceed_checkout")}
            </Link>

            <p className="mt-4 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
              <Lock className="h-3.5 w-3.5 text-gold" aria-hidden />
              {t("secure_checkout")}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
