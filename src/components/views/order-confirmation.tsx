// ─────────────────────────────────────────────────────────────
// LUXEVA — Order confirmation (/order-confirmation/{orderNumber})
// Ceremonial confirmation with full summary.
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { useAuth, useLangValue, useSettings, useT } from "@/lib/stores";
import { api } from "@/lib/api-client";
import { Link, useHashRoute } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { Spinner } from "@/components/shared/ui-lux";
import { cn, formatDate, formatPrice, parseJson } from "@/lib/format";
import type { OrderDTO, PaymentMethod, PaymentStatus } from "@/lib/types";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const PAY_KEY: Record<PaymentStatus, "payment_status_pending" | "payment_status_awaiting" | "payment_status_paid" | "payment_status_failed" | "payment_status_refunded"> = {
  PENDING: "payment_status_pending",
  AWAITING_VERIFICATION: "payment_status_awaiting",
  PAID: "payment_status_paid",
  FAILED: "payment_status_failed",
  REFUNDED: "payment_status_refunded",
};

function payMethodLabel(m: PaymentMethod, t: (k: Parameters<ReturnType<typeof useT>>[0]) => string) {
  if (m === "COD") return t("cod");
  if (m === "ONLINE_BKASH") return t("bkash");
  if (m === "ONLINE_SSLCOMMERZ") return t("sslcommerz");
  return t("bank");
}

export default function OrderConfirmationView() {
  const route = useHashRoute();
  const orderNumber = route.segments[1] || "";

  const t = useT();
  const lang = useLangValue();
  const customer = useAuth((s) => s.customer);
  const ready = useAuth((s) => s.ready);
  const settings = useSettings((s) => s.settings);

  const payCfg = (() => {
    const fallback = { codEnabled: true, onlineEnabled: true, bkashNumber: "", bankInfo: "", instructionsEn: "", instructionsBn: "" };
    return { ...fallback, ...(settings?.["payment.config"] as Partial<typeof fallback> | undefined) };
  })();

  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [phase, setPhase] = useState<"loading" | "found" | "unavailable">("loading");

  useEffect(() => {
    const ctrl = new AbortController();
    setOrder(null);
    setPhase("loading");

    // 1) Fresh order straight from the checkout session
    const cached = parseJson<OrderDTO | null>(sessionStorage.getItem("luxeva_last_order"), null);
    if (cached && cached.orderNumber === orderNumber) {
      setOrder(cached);
      setPhase("found");
      return;
    }
    // 2) Auth fallback via account orders
    if (!ready) return;
    if (!customer) {
      setPhase("unavailable");
      return;
    }
    api<{ order: OrderDTO }>(`/api/orders/${encodeURIComponent(orderNumber)}`, { signal: ctrl.signal })
      .then((res) => {
        if (ctrl.signal.aborted) return;
        setOrder(res.order);
        setPhase("found");
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setPhase("unavailable");
      });
    return () => ctrl.abort();
  }, [orderNumber, customer, ready]);

  const copyNumber = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      toast.success(lang === "bn" ? "কপি হয়েছে" : "Copied to clipboard");
    } catch {
      // clipboard unavailable — ignore
    }
  };

  // ── Unavailable: invite to track ──
  if (phase === "unavailable" || (phase === "found" && !order)) {
    return (
      <div className="mx-auto flex min-h-[60vh] w-full max-w-[1440px] flex-col items-center justify-center gap-6 px-6 text-center">
        <span aria-hidden className="block h-10 w-10 rotate-45 border border-gold/60" />
        <h1 className="font-display text-4xl">{t("order_number")}: {orderNumber}</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          {lang === "bn"
            ? "সরাসরি এই অর্ডার খুলতে পারা যায়নি। অর্ডার নম্বর ও ফোন নম্বর দিয়ে ট্র্যাক করুন।"
            : "We could not open this order directly. Track it with your order number and phone."}
        </p>
        <Link
          to={`/track?order=${encodeURIComponent(orderNumber)}`}
          className="border border-foreground/40 px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
        >
          {t("nav_track")}
        </Link>
      </div>
    );
  }

  if (phase === "loading" || !order) {
    return (
      <div className="py-32">
        <Spinner />
      </div>
    );
  }

  const nameOf = (o: { nameEn: string; nameBn: string }) => (lang === "bn" ? o.nameBn : o.nameEn);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
      <div className="mx-auto max-w-2xl pb-24 pt-16 text-center md:pt-24">
        {/* ceremonial diamond */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
          className="mx-auto flex h-16 w-16 rotate-45 items-center justify-center border border-gold bg-gold/10"
        >
          <Check className="h-6 w-6 -rotate-45 text-gold" aria-hidden />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.25 }}
        >
          <h1 className="mt-10 font-display text-4xl leading-tight md:text-5xl">
            {t("order_confirmed")}
          </h1>

          <button
            type="button"
            onClick={copyNumber}
            title={lang === "bn" ? "কপি করতে ক্লিক করুন" : "Click to copy"}
            className="price-num mt-6 inline-flex items-center gap-3 border border-gold/50 bg-gold/5 px-6 py-3 text-[12px] font-medium tracking-luxe uppercase text-gold-deep transition-colors hover:border-gold dark:text-gold"
            aria-label={`${t("order_number")}: ${order.orderNumber}`}
          >
            {order.orderNumber}
          </button>
          <p className="mt-2 text-[10px] tracking-luxe uppercase text-muted-foreground">
            {t("order_number")}
          </p>

          <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-muted-foreground">
            {t("order_confirmation_msg")}
          </p>
        </motion.div>

        {/* payment notices */}
        {order.paymentStatus === "AWAITING_VERIFICATION" && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: EASE }}
            className="mt-10 border border-gold/40 bg-gold/5 p-6 text-left"
          >
            <p className="text-[11px] font-medium tracking-luxe uppercase text-gold-deep dark:text-gold">
              {t("payment_pending_verify")}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {lang === "bn" ? payCfg.instructionsBn : payCfg.instructionsEn}
            </p>
            {payCfg.bkashNumber && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                  {t("bkash")}
                </span>
                <span className="price-num border border-gold/50 bg-background px-3.5 py-1.5 text-[13px]">
                  {payCfg.bkashNumber}
                </span>
              </div>
            )}
          </motion.div>
        )}

        {order.paymentMethod === "COD" && (
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: EASE }}
            className="mt-8 border border-border bg-muted/40 p-4 text-sm text-muted-foreground"
          >
            {lang === "bn"
              ? `ডেলিভারির সময় ${formatPrice(order.total, lang)} নগদে পরিশোধ করুন।`
              : `Pay ${formatPrice(order.total, lang)} in cash on delivery.`}
          </motion.p>
        )}

        {/* summary card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: EASE }}
          className="mt-12 border border-border p-6 text-left md:p-8"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl">{t("order_summary")}</h2>
            <p className="price-num text-[11px] tracking-luxe uppercase text-muted-foreground">
              {formatDate(order.createdAt, lang)}
            </p>
          </div>

          <ul className="mt-6 space-y-5 border-b border-border pb-6">
            {order.items.map((it) => (
              <li key={it.id} className="flex gap-4">
                <LuxImage
                  src={it.image ?? ""}
                  alt={nameOf(it)}
                  wrapperClassName="aspect-[3/4] w-14 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base leading-snug">{nameOf(it)}</p>
                  <p className="mt-1 text-[11px] tracking-luxe uppercase text-muted-foreground">
                    {it.size} &middot; {it.color} &middot; {t("qty")} {it.qty}
                  </p>
                </div>
                <p className="price-num shrink-0 text-sm">{formatPrice(it.price * it.qty, lang)}</p>
              </li>
            ))}
          </ul>

          <div className="mt-6 space-y-2.5 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">{t("subtotal")}</span>
              <span className="price-num">{formatPrice(order.subtotal, lang)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                  {t("discount")}{order.couponCode ? ` · ${order.couponCode}` : ""}
                </span>
                <span className="price-num text-gold">−{formatPrice(order.discount, lang)}</span>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">{t("shipping")}</span>
              <span className={cn("price-num", order.shippingCost === 0 && "text-gold")}>
                {order.shippingCost === 0 ? t("free") : formatPrice(order.shippingCost, lang)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">{t("tax")}</span>
              <span className="price-num">{formatPrice(order.tax, lang)}</span>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4">
              <span className="text-[11px] font-medium tracking-luxe uppercase">{t("total")}</span>
              <span className="price-num font-display text-2xl">{formatPrice(order.total, lang)}</span>
            </div>
          </div>

          <div className="mt-7 grid gap-5 border-t border-border pt-6 text-sm sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground">
                {t("shipping_details")}
              </p>
              <p className="mt-2 leading-relaxed">{order.fullName}</p>
              <p className="text-muted-foreground">{order.phone}</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {order.addressLine}, {order.city}
                {order.postalCode ? ` ${order.postalCode}` : ""}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground">
                {t("payment_method")}
              </p>
              <p className="mt-2">{payMethodLabel(order.paymentMethod, t)}</p>
              <p className="mt-1 text-muted-foreground">
                {order.shippingMethod === "EXPRESS" ? t("express_shipping") : t("standard_shipping")}
                {" · "}
                {t(PAY_KEY[order.paymentStatus])}
              </p>
            </div>
          </div>
        </motion.div>

        {/* actions */}
        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            to="/track"
            className="w-full border border-foreground/40 px-8 py-3.5 text-center text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold sm:w-auto"
          >
            {t("nav_track")}
          </Link>
          <Link
            to="/shop"
            className="w-full bg-primary px-8 py-3.5 text-center text-[11px] font-medium tracking-luxe uppercase text-primary-foreground transition-opacity hover:opacity-90 sm:w-auto"
          >
            {t("continue_shopping")}
          </Link>
        </div>
      </div>
    </div>
  );
}
