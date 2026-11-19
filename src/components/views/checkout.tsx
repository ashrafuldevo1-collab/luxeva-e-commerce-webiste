// ─────────────────────────────────────────────────────────────
// LUXEVA — Checkout view (/checkout)
// 01 Shipping details · 02 Shipping method · 03 Payment · 04 Promo
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Banknote,
  CreditCard,
  Landmark,
  Lock,
  Smartphone,
  ShoppingBag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth, useCart, useLangValue, useSettings, useT } from "@/lib/stores";
import { api, ApiError } from "@/lib/api-client";
import { Link, navigate } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { EmptyState, Spinner } from "@/components/shared/ui-lux";
import { cn, formatPrice, parseJson } from "@/lib/format";
import type { OrderDTO, PaymentMethod } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const COUPON_KEY = "luxeva-coupon";

interface AppliedCoupon {
  code: string;
  discount: number;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(\+?880|0)?1[3-9]\d{8}$/;

// ─── Small building blocks ───

function SectionNum({ n, title }: { n: string; title: string }) {
  return (
    <div className="flex items-baseline gap-4">
      <span className="price-num font-display text-2xl leading-none text-gold">{n}</span>
      <h2 className="text-[11px] font-medium tracking-luxe uppercase">{title}</h2>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label
        htmlFor={htmlFor}
        className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
      >
        {label}
      </Label>
      <div className="mt-2">{children}</div>
      {error && <p className="mt-1.5 text-[11px] text-destructive">{error}</p>}
    </div>
  );
}

function RadioCard({
  selected,
  onSelect,
  icon,
  title,
  desc,
  price,
  note,
}: {
  selected: boolean;
  onSelect: () => void;
  icon?: React.ReactNode;
  title: string;
  desc?: string;
  price?: string;
  note?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex w-full cursor-pointer gap-3 border p-4 text-left transition-colors",
        selected ? "border-gold bg-gold/5" : "border-border hover:border-gold/60"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
          selected ? "border-gold" : "border-foreground/40"
        )}
      >
        {selected && <span className="h-2 w-2 rounded-full bg-gold" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <span className="flex items-center gap-2.5 text-sm font-medium">
            {icon}
            {title}
          </span>
          {price && <span className="price-num text-sm">{price}</span>}
        </span>
        {desc && <span className="mt-1 block text-[12px] leading-relaxed text-muted-foreground">{desc}</span>}
        {note && <span className="mt-1 block text-[11px] italic text-muted-foreground/80">{note}</span>}
      </span>
    </button>
  );
}

// ─── Main view ───

export default function CheckoutView() {
  const cart = useCart((s) => s.cart);
  const loading = useCart((s) => s.loading);
  const initialized = useCart((s) => s.initialized);
  const refresh = useCart((s) => s.refresh);
  const customer = useAuth((s) => s.customer);
  const setOpenAuth = useAuth((s) => s.setOpenAuth);
  const t = useT();
  const lang = useLangValue();
  const settings = useSettings((s) => s.settings);

  const { shippingCfg, taxRate, payCfg } = useMemo(() => {
    const shipFallback = { standard: 120, express: 350, freeThreshold: 50000, noteEn: "", noteBn: "" };
    const ship = { ...shipFallback, ...(settings?.["shop.shipping"] as Partial<typeof shipFallback> | undefined) };
    const tax = (settings?.["shop.tax"] as { rate?: number } | undefined) ?? { rate: 5 };
    const payFallback = {
      codEnabled: true,
      onlineEnabled: true,
      bkashNumber: "",
      bankInfo: "",
      instructionsEn: "",
      instructionsBn: "",
    };
    const pay = { ...payFallback, ...(settings?.["payment.config"] as Partial<typeof payFallback> | undefined) };
    return { shippingCfg: ship, taxRate: tax.rate ?? 5, payCfg: pay };
  }, [settings]);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    addressLine: "",
    city: "",
    postalCode: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [shipMethod, setShipMethod] = useState<"STANDARD" | "EXPRESS">("STANDARD");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("COD");
  const [transactionId, setTransactionId] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [applying, setApplying] = useState(false);
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [placing, setPlacing] = useState(false);
  const placedRef = useRef(false);
  const prefilledRef = useRef(false);

  // Load coupon from bag session
  useEffect(() => {
    setCoupon(parseJson<AppliedCoupon | null>(sessionStorage.getItem(COUPON_KEY), null));
  }, []);

  // Prefill from account (once)
  useEffect(() => {
    if (prefilledRef.current || !customer) return;
    prefilledRef.current = true;
    const addr = customer.addresses?.find((a) => a.isDefault) ?? customer.addresses?.[0];
    setForm((f) => ({
      ...f,
      fullName: f.fullName || customer.name || "",
      email: f.email || customer.email || "",
      phone: f.phone || customer.phone || "",
      addressLine: f.addressLine || addr?.addressLine || "",
      city: f.city || addr?.city || "",
      postalCode: f.postalCode || addr?.postalCode || "",
    }));
  }, [customer]);

  const availableMethods = useMemo<PaymentMethod[]>(() => {
    const list: PaymentMethod[] = [];
    if (payCfg.codEnabled) list.push("COD");
    if (payCfg.onlineEnabled) list.push("ONLINE_BKASH", "ONLINE_SSLCOMMERZ", "BANK_TRANSFER");
    return list;
  }, [payCfg]);

  useEffect(() => {
    if (availableMethods.length > 0 && !availableMethods.includes(payMethod)) {
      setPayMethod(availableMethods[0]);
    }
  }, [availableMethods, payMethod]);

  const subtotal = cart?.subtotal ?? 0;
  const discount = coupon?.discount ?? 0;
  const shippingBase = shipMethod === "EXPRESS" ? shippingCfg.express : shippingCfg.standard;
  const freeShipping = subtotal - discount >= shippingCfg.freeThreshold;
  const shippingCost = freeShipping ? 0 : shippingBase;
  const tax = Math.round(((subtotal - discount) * taxRate) / 100);
  const total = Math.max(0, subtotal - discount + shippingCost + tax);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (form.fullName.trim().length < 2) e.fullName = t("required_field");
    if (!EMAIL_RE.test(form.email.trim())) e.email = t("invalid_email");
    if (!PHONE_RE.test(form.phone.trim())) e.phone = t("invalid_phone");
    if (form.addressLine.trim().length < 6) e.addressLine = t("required_field");
    if (form.city.trim().length < 2) e.city = t("required_field");
    if (payMethod === "ONLINE_BKASH") {
      if (!transactionId.trim()) e.transactionId = t("required_field");
      if (senderNumber.trim() && !PHONE_RE.test(senderNumber.trim())) e.senderNumber = t("invalid_phone");
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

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
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("coupon_invalid"));
    } finally {
      setApplying(false);
    }
  };

  const removeCoupon = () => {
    sessionStorage.removeItem(COUPON_KEY);
    setCoupon(null);
  };

  const placeOrder = async () => {
    if (!cart || placing) return;
    if (!validate()) {
      toast.error(t("required_field"));
      return;
    }
    setPlacing(true);
    try {
      const res = await api<{ order: OrderDTO }>("/api/checkout", {
        method: "POST",
        body: {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          addressLine: form.addressLine.trim(),
          city: form.city.trim(),
          postalCode: form.postalCode.trim() || undefined,
          notes: form.notes.trim() || undefined,
          couponCode: coupon?.code || undefined,
          paymentMethod: payMethod,
          shippingMethod: shipMethod,
          transactionId: payMethod === "ONLINE_BKASH" ? transactionId.trim() || undefined : undefined,
          senderNumber:
            payMethod === "ONLINE_BKASH" && senderNumber.trim() ? senderNumber.trim() : undefined,
        },
      });
      const order = res.order;
      placedRef.current = true;
      try {
        sessionStorage.setItem("luxeva_last_order", JSON.stringify(order));
        sessionStorage.removeItem(COUPON_KEY);
      } catch {
        // storage unavailable — continue
      }
      await refresh();
      navigate(`/order-confirmation/${order.orderNumber}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("error_generic");
      toast.error(msg);
      if (/stock/i.test(msg)) {
        await refresh();
        toast(t("cart_changed"));
      }
    } finally {
      setPlacing(false);
    }
  };

  // ── Guards ──
  if (!initialized || (loading && !cart)) {
    return (
      <div className="py-32">
        <Spinner />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    if (placedRef.current) {
      return (
        <div className="py-32">
          <Spinner />
        </div>
      );
    }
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

  const payLabel = (m: PaymentMethod) =>
    m === "COD" ? t("cod") : m === "ONLINE_BKASH" ? t("bkash") : m === "ONLINE_SSLCOMMERZ" ? t("sslcommerz") : t("bank");

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
      <motion.header
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        className="pt-16 pb-12 text-center md:pt-20"
      >
        <p className="text-[11px] font-medium tracking-luxe-wide uppercase text-gold">
          {lang === "bn" ? "নিশ্চিত করুন ও সম্পন্ন করুন" : "Review & Complete"}
        </p>
        <h1 className="mt-4 font-display text-5xl leading-tight md:text-6xl">{t("checkout")}</h1>
      </motion.header>

      <div className="grid gap-14 pb-24 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
        {/* ── LEFT: form sections ── */}
        <div className="min-w-0">
          {/* 01 shipping details */}
          <section className="border-b border-border pb-12">
            <SectionNum n="01" title={t("shipping_details")} />
            <div className="mt-7 grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              <Field label={t("full_name")} htmlFor="co-name" error={errors.fullName}>
                <Input
                  id="co-name"
                  value={form.fullName}
                  onChange={set("fullName")}
                  autoComplete="name"
                  className="h-11 rounded-none border-border bg-transparent"
                />
              </Field>
              <Field label={t("email")} htmlFor="co-email" error={errors.email}>
                <Input
                  id="co-email"
                  type="email"
                  value={form.email}
                  onChange={set("email")}
                  autoComplete="email"
                  className="h-11 rounded-none border-border bg-transparent"
                />
              </Field>
              <Field label={t("phone")} htmlFor="co-phone" error={errors.phone}>
                <Input
                  id="co-phone"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={set("phone")}
                  autoComplete="tel"
                  placeholder="01XXXXXXXXX"
                  className="h-11 rounded-none border-border bg-transparent"
                />
              </Field>
              <Field label={t("city")} htmlFor="co-city" error={errors.city}>
                <Input
                  id="co-city"
                  value={form.city}
                  onChange={set("city")}
                  autoComplete="address-level2"
                  className="h-11 rounded-none border-border bg-transparent"
                />
              </Field>
              <Field label={t("address")} htmlFor="co-address" error={errors.addressLine} className="md:col-span-2">
                <Input
                  id="co-address"
                  value={form.addressLine}
                  onChange={set("addressLine")}
                  autoComplete="street-address"
                  className="h-11 rounded-none border-border bg-transparent"
                />
              </Field>
              <Field label={`${t("postal_code")} (${t("optional")})`} htmlFor="co-postal">
                <Input
                  id="co-postal"
                  value={form.postalCode}
                  onChange={set("postalCode")}
                  autoComplete="postal-code"
                  className="h-11 rounded-none border-border bg-transparent"
                />
              </Field>
              <Field label={`${t("order_notes")} (${t("optional")})`} htmlFor="co-notes" className="md:col-span-2">
                <Textarea
                  id="co-notes"
                  value={form.notes}
                  onChange={set("notes")}
                  rows={3}
                  placeholder={t("order_notes_ph")}
                  className="rounded-none border-border bg-transparent"
                />
              </Field>
            </div>
          </section>

          {/* 02 shipping method */}
          <section className="border-b border-border py-12">
            <SectionNum n="02" title={t("shipping_method")} />
            <div className="mt-7 grid gap-3" role="radiogroup" aria-label={t("shipping_method")}>
              <RadioCard
                selected={shipMethod === "STANDARD"}
                onSelect={() => setShipMethod("STANDARD")}
                title={t("standard_shipping")}
                price={freeShipping ? t("free") : formatPrice(shippingCfg.standard, lang)}
                desc={
                  (lang === "bn" ? shippingCfg.noteBn : shippingCfg.noteEn) ||
                  (lang === "bn" ? "৩–৫ কর্মদিবস" : "3–5 business days")
                }
              />
              <RadioCard
                selected={shipMethod === "EXPRESS"}
                onSelect={() => setShipMethod("EXPRESS")}
                title={t("express_shipping")}
                price={freeShipping ? t("free") : formatPrice(shippingCfg.express, lang)}
                desc={lang === "bn" ? "২৪–৪৮ ঘণ্টা" : "24–48 hours"}
              />
            </div>
            {freeShipping && (
              <p className="mt-4 inline-flex items-center gap-2 border border-gold/40 bg-gold/5 px-3.5 py-2 text-[11px] font-medium tracking-luxe uppercase text-gold-deep dark:text-gold">
                {t("free")} — {t("free_shipping_note")} {formatPrice(shippingCfg.freeThreshold, lang)}
              </p>
            )}
          </section>

          {/* 03 payment method */}
          <section className="border-b border-border py-12">
            <SectionNum n="03" title={t("payment_method")} />
            <div className="mt-7 grid gap-3" role="radiogroup" aria-label={t("payment_method")}>
              {availableMethods.includes("COD") && (
                <RadioCard
                  selected={payMethod === "COD"}
                  onSelect={() => setPayMethod("COD")}
                  icon={<Banknote className="h-4 w-4 text-gold" aria-hidden />}
                  title={t("cod")}
                  desc={t("cod_desc")}
                />
              )}
              {availableMethods.includes("ONLINE_BKASH") && (
                <RadioCard
                  selected={payMethod === "ONLINE_BKASH"}
                  onSelect={() => setPayMethod("ONLINE_BKASH")}
                  icon={<Smartphone className="h-4 w-4 text-gold" aria-hidden />}
                  title={t("bkash")}
                  desc={t("bkash_desc")}
                />
              )}
              {availableMethods.includes("ONLINE_SSLCOMMERZ") && (
                <RadioCard
                  selected={payMethod === "ONLINE_SSLCOMMERZ"}
                  onSelect={() => setPayMethod("ONLINE_SSLCOMMERZ")}
                  icon={<CreditCard className="h-4 w-4 text-gold" aria-hidden />}
                  title={t("sslcommerz")}
                  desc={t("sslcommerz_desc")}
                />
              )}
              {availableMethods.includes("BANK_TRANSFER") && (
                <RadioCard
                  selected={payMethod === "BANK_TRANSFER"}
                  onSelect={() => setPayMethod("BANK_TRANSFER")}
                  icon={<Landmark className="h-4 w-4 text-gold" aria-hidden />}
                  title={t("bank")}
                  desc={t("bank_desc")}
                />
              )}
            </div>

            {payMethod === "ONLINE_BKASH" && (
              <div className="mt-6 space-y-5 border border-gold/40 bg-gold/5 p-5">
                <p className="text-[11px] font-medium tracking-luxe uppercase text-gold-deep dark:text-gold">
                  {t("payment_instructions")}
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {lang === "bn" ? payCfg.instructionsBn : payCfg.instructionsEn}
                </p>
                {payCfg.bkashNumber && (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                      {t("bkash")}
                    </span>
                    <span className="price-num border border-gold/50 bg-background px-3.5 py-1.5 text-[13px]">
                      {payCfg.bkashNumber}
                    </span>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
                  <Field label={t("transaction_id")} htmlFor="co-txn" error={errors.transactionId}>
                    <Input
                      id="co-txn"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      className="h-11 rounded-none border-border bg-transparent"
                    />
                  </Field>
                  <Field
                    label={`${t("sender_number")} (${t("optional")})`}
                    htmlFor="co-sender"
                    error={errors.senderNumber}
                  >
                    <Input
                      id="co-sender"
                      type="tel"
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      className="h-11 rounded-none border-border bg-transparent"
                    />
                  </Field>
                </div>
              </div>
            )}

            {payMethod === "ONLINE_SSLCOMMERZ" && (
              <p className="mt-5 border border-border bg-muted/40 p-4 text-sm leading-relaxed text-muted-foreground">
                {lang === "bn"
                  ? "অর্ডার নিশ্চিত হওয়ার পর এসএসএলকমার্জ গেটওয়ের মাধ্যমে পেমেন্ট সম্পন্ন হবে (integration-ready)।"
                  : "After order confirmation, payment is completed through the SSLCommerz gateway (integration-ready)."}
              </p>
            )}

            {payMethod === "BANK_TRANSFER" && (
              <p className="mt-5 border border-border bg-muted/40 p-4 text-sm leading-relaxed text-muted-foreground">
                {payCfg.bankInfo ||
                  (lang === "bn"
                    ? "অর্ডার নিশ্চিত হওয়ার পর ইমেইলে ব্যাংক অ্যাকাউন্টের তথ্য পাঠানো হবে।"
                    : "Bank account details will be shared in your confirmation email.")}
              </p>
            )}
          </section>

          {/* 04 promo */}
          <section className="pt-12">
            <SectionNum n="04" title={t("coupon_code")} />
            <div className="mt-6 flex max-w-md gap-2">
              <Input
                id="co-promo"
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
              <div className="mt-3 flex max-w-md items-center justify-between border border-gold/40 bg-gold/5 px-3.5 py-2.5 text-[11px] tracking-luxe uppercase">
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
          </section>
        </div>

        {/* ── RIGHT: summary ── */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="border border-border p-7">
            <h2 className="font-display text-2xl">{t("order_summary")}</h2>

            <ul className="mt-6 space-y-5">
              {cart.items.map((line) => {
                const name = lang === "bn" ? line.product.nameBn : line.product.nameEn;
                return (
                  <li key={line.id} className="flex gap-4">
                    <LuxImage
                      src={line.product.images[0]?.url ?? ""}
                      alt={name}
                      wrapperClassName="aspect-[3/4] w-16 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-base leading-snug">{name}</p>
                      <p className="mt-1 text-[11px] tracking-luxe uppercase text-muted-foreground">
                        {line.size} &middot; {line.color} &middot; {t("qty")} {line.qty}
                      </p>
                    </div>
                    <p className="price-num shrink-0 text-sm">{formatPrice(line.lineTotal, lang)}</p>
                  </li>
                );
              })}
            </ul>

            <div className="mt-7 space-y-3 border-t border-border pt-5 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                  {t("subtotal")}
                </span>
                <span className="price-num">{formatPrice(subtotal, lang)}</span>
              </div>
              {discount > 0 && (
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                    {t("discount")}
                  </span>
                  <span className="price-num text-gold">−{formatPrice(discount, lang)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                  {t("shipping")} · {shipMethod === "EXPRESS" ? t("express_shipping") : t("standard_shipping")}
                </span>
                <span className={cn("price-num", shippingCost === 0 && "text-gold")}>
                  {shippingCost === 0 ? t("free") : formatPrice(shippingCost, lang)}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                  {t("tax")} ({taxRate}%)
                </span>
                <span className="price-num">{formatPrice(tax, lang)}</span>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4">
                <span className="text-[11px] font-medium tracking-luxe uppercase">{t("total")}</span>
                <span className="price-num font-display text-2xl">{formatPrice(total, lang)}</span>
              </div>
            </div>

            <p className="mt-4 text-[11px] text-muted-foreground">{t("guest_checkout_note")}</p>
            {!customer && (
              <button
                type="button"
                onClick={() => setOpenAuth("login")}
                className="mt-2 text-[11px] tracking-luxe uppercase text-muted-foreground underline underline-offset-4 transition-colors hover:text-gold"
              >
                {t("login_to_checkout")}
              </button>
            )}

            <button
              type="button"
              onClick={placeOrder}
              disabled={placing}
              className="mt-7 flex w-full items-center justify-center gap-3 bg-gold px-8 py-4 text-[11px] font-medium tracking-luxe uppercase text-white transition-colors hover:bg-gold-deep disabled:cursor-not-allowed disabled:opacity-60"
            >
              {placing ? (
                <>
                  <span
                    className="h-3.5 w-3.5 animate-spin rounded-full border border-white/40 border-t-white"
                    aria-hidden
                  />
                  {t("placing_order")}
                </>
              ) : (
                t("place_order")
              )}
            </button>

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
