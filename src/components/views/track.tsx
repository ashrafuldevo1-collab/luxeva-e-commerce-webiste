// ─────────────────────────────────────────────────────────────
// LUXEVA — Track order view (/track?order=&phone=)
// Guest order tracking with status timeline and returns.
// ─────────────────────────────────────────────────────────────
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PackageSearch } from "lucide-react";
import { toast } from "sonner";
import { useLangValue, useT } from "@/lib/stores";
import { api, ApiError } from "@/lib/api-client";
import { useHashRoute } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { Spinner } from "@/components/shared/ui-lux";
import { cn, formatDate, formatPrice } from "@/lib/format";
import type { OrderDTO, OrderStatus, PaymentStatus, ReturnRequestDTO } from "@/lib/types";
import type { TKey } from "@/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const STEPS: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

const PAY_KEY: Record<PaymentStatus, TKey> = {
  PENDING: "payment_status_pending",
  AWAITING_VERIFICATION: "payment_status_awaiting",
  PAID: "payment_status_paid",
  FAILED: "payment_status_failed",
  REFUNDED: "payment_status_refunded",
};

const REASONS = [
  { en: "Wrong size", bn: "সাইজ ভিন্ন ছিল" },
  { en: "Not as described", bn: "বর্ণনার সাথে মেলেনি" },
  { en: "Changed my mind", bn: "মন বদলেছে" },
  { en: "Arrived damaged", bn: "ক্ষতিগ্রস্ত অবস্থায় এসেছে" },
];

function statusLabel(status: OrderStatus, t: (k: TKey) => string) {
  return t(`status_${status.toLowerCase()}` as TKey);
}

function StatusBadge({ status, t }: { status: OrderStatus; t: (k: TKey) => string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-1 text-[10px] font-medium tracking-luxe uppercase",
        status === "PENDING" && "bg-muted text-muted-foreground",
        (status === "CONFIRMED" || status === "PROCESSING") &&
          "border border-gold/40 bg-gold/15 text-gold-deep dark:text-gold",
        status === "SHIPPED" && "bg-foreground text-background",
        status === "DELIVERED" && "bg-gold text-white",
        status === "CANCELLED" && "border border-destructive/40 bg-destructive/10 text-destructive"
      )}
    >
      {statusLabel(status, t)}
    </span>
  );
}

function PaymentBadge({ status, t }: { status: PaymentStatus; t: (k: TKey) => string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center border px-2.5 py-1 text-[10px] font-medium tracking-luxe uppercase",
        status === "PAID" && "border-gold/40 bg-gold/15 text-gold-deep dark:text-gold",
        status === "AWAITING_VERIFICATION" && "border-gold/40 bg-gold/5 text-gold-deep dark:text-gold",
        status === "PENDING" && "border-border text-muted-foreground",
        status === "FAILED" && "border-destructive/40 bg-destructive/10 text-destructive",
        status === "REFUNDED" && "border-border text-muted-foreground"
      )}
    >
      {t(PAY_KEY[status])}
    </span>
  );
}

function ReturnChip({ status, t }: { status: ReturnRequestDTO["status"]; t: (k: TKey) => string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-1 text-[10px] font-medium tracking-luxe uppercase",
        status === "REQUESTED" && "border border-gold/40 bg-gold/15 text-gold-deep dark:text-gold",
        status === "APPROVED" && "bg-gold text-white",
        status === "REJECTED" && "border border-destructive/40 bg-destructive/10 text-destructive",
        status === "COMPLETED" && "bg-foreground text-background"
      )}
    >
      {t(`return_status_${status.toLowerCase()}` as TKey)}
    </span>
  );
}

function Timeline({
  status,
  cancelReason,
  t,
}: {
  status: OrderStatus;
  cancelReason: string | null;
  t: (k: TKey) => string;
}) {
  const cancelled = status === "CANCELLED";
  const currentIdx = STEPS.indexOf(status);
  return (
    <div>
      <div className="relative flex justify-between">
        <div
          aria-hidden
          className={cn("absolute left-0 right-0 top-[7px] h-px", cancelled ? "bg-destructive/40" : "bg-border")}
        />
        {STEPS.map((s, i) => {
          const reached = !cancelled && i <= currentIdx;
          return (
            <div key={s} className="relative z-10 flex flex-1 flex-col items-center gap-3 bg-background">
              <span
                aria-hidden
                className={cn(
                  "block h-3.5 w-3.5 rotate-45 border-2",
                  cancelled
                    ? "border-border bg-background"
                    : reached
                      ? "border-gold bg-gold"
                      : "border-border bg-background"
                )}
              />
              <span
                className={cn(
                  "px-1 text-center text-[10px] leading-tight tracking-luxe uppercase",
                  reached && !cancelled ? "text-gold-deep dark:text-gold" : "text-muted-foreground"
                )}
              >
                {statusLabel(s, t)}
              </span>
            </div>
          );
        })}
      </div>
      {cancelled && (
        <p className="mt-5 border-t border-destructive/30 pt-4 text-[11px] italic text-destructive">
          {t("status_cancelled")}
          {cancelReason ? ` — ${cancelReason}` : ""}
        </p>
      )}
    </div>
  );
}

function payMethodLabel(m: OrderDTO["paymentMethod"], t: (k: TKey) => string) {
  if (m === "COD") return t("cod");
  if (m === "ONLINE_BKASH") return t("bkash");
  if (m === "ONLINE_SSLCOMMERZ") return t("sslcommerz");
  return t("bank");
}

export default function TrackView() {
  const route = useHashRoute();
  const t = useT();
  const lang = useLangValue();

  const [orderNumber, setOrderNumber] = useState(route.query.order || "");
  const [phone, setPhone] = useState(route.query.phone || "");
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [returns, setReturns] = useState<ReturnRequestDTO[]>([]);
  const [searching, setSearching] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [attempted, setAttempted] = useState(false);

  // returns dialog
  const [returnOpen, setReturnOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [returnErr, setReturnErr] = useState<string | null>(null);
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const doTrack = useCallback(async (on: string, ph: string) => {
    if (!on.trim() || !ph.trim()) return;
    setSearching(true);
    setNotFound(false);
    setAttempted(true);
    try {
      const res = await api<{ order: OrderDTO }>("/api/orders/track", {
        method: "POST",
        body: { orderNumber: on.trim(), phone: ph.trim() },
      });
      setOrder(res.order);
      setReturns(res.order.returns ?? []);
    } catch (e) {
      setOrder(null);
      setReturns([]);
      setNotFound(true);
      void e;
    } finally {
      setSearching(false);
    }
  }, []);

  // Autofill + auto-submit when arriving from the account page
  const autoKeyRef = useRef<string | null>(null);
  const qOrder = route.query.order || "";
  const qPhone = route.query.phone || "";
  useEffect(() => {
    if (!qOrder || !qPhone) return;
    const key = `${qOrder}|${qPhone}`;
    if (autoKeyRef.current === key) return;
    autoKeyRef.current = key;
    setOrderNumber(qOrder);
    setPhone(qPhone);
    void doTrack(qOrder, qPhone);
  }, [qOrder, qPhone, doTrack]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void doTrack(orderNumber, phone);
  };

  const submitReturn = async () => {
    if (!order) return;
    setReturnErr(null);
    if (!reason) {
      setReturnErr(t("return_reason"));
      return;
    }
    setSubmittingReturn(true);
    try {
      await api("/api/returns", {
        method: "POST",
        body: {
          orderNumber: order.orderNumber,
          phone: order.phone,
          reason,
          details: details.trim() || undefined,
        },
      });
      toast.success(t("return_requested"));
      setReturnOpen(false);
      setReason("");
      setDetails("");
      // Refetch the order so return chips reflect server state
      void doTrack(order.orderNumber, order.phone);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t("error_generic"));
    } finally {
      setSubmittingReturn(false);
    }
  };

  const nameOf = (o: { nameEn: string; nameBn: string }) => (lang === "bn" ? o.nameBn : o.nameEn);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
      {/* ── Form card ── */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        className="mx-auto max-w-lg pt-16 md:pt-24"
      >
        <div className="border border-border p-8 md:p-10">
          <div className="text-center">
            <PackageSearch className="mx-auto h-7 w-7 text-gold" aria-hidden />
            <h1 className="mt-5 font-display text-4xl">{t("track_title")}</h1>
            <p className="mt-3 text-sm text-muted-foreground">{t("track_hint")}</p>
          </div>

          <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
            <div>
              <Label
                htmlFor="track-order-number"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("order_number")}
              </Label>
              <Input
                id="track-order-number"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                autoComplete="off"
                className="mt-2 h-11 rounded-none border-border bg-transparent tracking-wider"
              />
            </div>
            <div>
              <Label
                htmlFor="track-phone"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("phone")}
              </Label>
              <Input
                id="track-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                placeholder="01XXXXXXXXX"
                className="mt-2 h-11 rounded-none border-border bg-transparent"
              />
            </div>
            <button
              type="submit"
              disabled={searching || !orderNumber.trim() || !phone.trim()}
              className="w-full bg-primary px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {searching ? t("loading") : t("nav_track")}
            </button>
          </form>

          {notFound && attempted && (
            <p
              role="alert"
              className="mt-6 border border-gold/40 bg-gold/5 p-4 text-center text-sm text-gold-deep dark:text-gold"
            >
              {t("order_not_found")}
            </p>
          )}
        </div>
      </motion.section>

      {searching && !order && (
        <div className="py-16">
          <Spinner />
        </div>
      )}

      {/* ── Result panel ── */}
      {order && (
        <motion.section
          key={order.orderNumber}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="mx-auto max-w-4xl border border-border p-6 mt-12 md:p-10"
          aria-live="polite"
        >
          {/* header */}
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="price-num font-display text-2xl tracking-wide md:text-3xl">
              {order.orderNumber}
            </h2>
            <p className="price-num text-[11px] tracking-luxe uppercase text-muted-foreground">
              {formatDate(order.createdAt, lang)}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <StatusBadge status={order.status} t={t} />
            <PaymentBadge status={order.paymentStatus} t={t} />
            <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
              {payMethodLabel(order.paymentMethod, t)}
            </span>
          </div>

          {/* timeline */}
          <div className="mt-12">
            <Timeline status={order.status} cancelReason={order.cancelReason} t={t} />
            {order.trackingNote && (
              <p className="mt-5 text-[11px] italic text-muted-foreground">{order.trackingNote}</p>
            )}
          </div>

          {/* items */}
          <ul className="mt-10 space-y-5 border-t border-border pt-8">
            {order.items.map((it) => (
              <li key={it.id} className="flex gap-4">
                <LuxImage src={it.image ?? ""} alt={nameOf(it)} wrapperClassName="aspect-[3/4] w-14 shrink-0" />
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

          {/* totals */}
          <div className="mt-7 space-y-2.5 border-t border-border pt-6 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">{t("subtotal")}</span>
              <span className="price-num">{formatPrice(order.subtotal, lang)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">{t("discount")}</span>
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
              <span className="price-num font-display text-xl">{formatPrice(order.total, lang)}</span>
            </div>
          </div>

          {/* payment info */}
          <div className="mt-7 border-t border-border pt-6 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
              <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                {t("payment_method")}
              </span>
              <span>{payMethodLabel(order.paymentMethod, t)}</span>
            </div>
            {order.payments?.[0]?.transactionId && (
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
                <span className="text-[11px] tracking-luxe uppercase text-muted-foreground">
                  {t("transaction_id")}
                </span>
                <span className="price-num">{order.payments[0].transactionId}</span>
              </div>
            )}
          </div>

          {/* returns */}
          {(order.status === "DELIVERED" || returns.length > 0) && (
            <div className="mt-8 border-t border-border pt-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  {returns.map((r) => (
                    <ReturnChip key={r.id} status={r.status} t={t} />
                  ))}
                </div>
                {order.status === "DELIVERED" && (
                  <button
                    type="button"
                    onClick={() => setReturnOpen(true)}
                    className="border border-foreground/40 px-6 py-3 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
                  >
                    {t("request_return")}
                  </button>
                )}
              </div>
            </div>
          )}
        </motion.section>
      )}

      {/* ── Return dialog ── */}
      <Dialog open={returnOpen} onOpenChange={setReturnOpen}>
        <DialogContent className="rounded-none border-border bg-background p-8 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl">{t("request_return")}</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {order ? `${t("order_number")} — ${order.orderNumber}` : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-2 space-y-5">
            <div>
              <p className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground">
                {t("return_reason")}
              </p>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger aria-label={t("return_reason")} className="mt-2 w-full rounded-none border-border bg-transparent text-sm">
                  <SelectValue placeholder={t("return_reason")} />
                </SelectTrigger>
                <SelectContent className="rounded-none border-border">
                  {REASONS.map((r) => (
                    <SelectItem key={r.en} value={r.en}>
                      {lang === "bn" ? r.bn : r.en}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label
                htmlFor="return-details"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("message")} ({t("optional")})
              </Label>
              <Textarea
                id="return-details"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={4}
                className="mt-2 rounded-none border-border bg-transparent"
              />
            </div>
            {returnErr && <p className="text-[11px] text-destructive">{returnErr}</p>}
          </div>

          <DialogFooter className="mt-2 flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setReturnOpen(false)}
              className="border border-foreground/40 px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              onClick={submitReturn}
              disabled={submittingReturn}
              className="bg-primary px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submittingReturn ? t("loading") : t("submit")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
