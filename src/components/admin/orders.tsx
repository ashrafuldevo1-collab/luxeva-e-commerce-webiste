// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin orders
// GET /api/admin/orders, GET /api/admin/orders/{id},
// PATCH /api/admin/orders/{id}, PATCH /api/admin/returns/{id}
// ─────────────────────────────────────────────────────────────
"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { formatPrice } from "@/lib/format";
import type { OrderDTO, OrderStatus, PaymentStatus, ReturnRequestDTO } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import {
  GOLD_BTN,
  MethodChip,
  Pagination,
  SearchInput,
  StatusBadge,
  TableSkeleton,
  Td,
  Th,
  useDebouncedValue,
  errMsg,
} from "./admin-ui";

const PAGE_SIZE = 12;
const FLOW: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];
const PAYMENT_STATUSES: PaymentStatus[] = [
  "PENDING",
  "AWAITING_VERIFICATION",
  "PAID",
  "FAILED",
  "REFUNDED",
];

function statusLabel(s: OrderStatus, lang: "en" | "bn"): string {
  const map: Record<OrderStatus, { en: string; bn: string }> = {
    PENDING: { en: "Pending", bn: "অপেক্ষমাণ" },
    CONFIRMED: { en: "Confirmed", bn: "নিশ্চিত" },
    PROCESSING: { en: "Processing", bn: "প্রক্রিয়াধীন" },
    SHIPPED: { en: "Shipped", bn: "প্রেরিত" },
    DELIVERED: { en: "Delivered", bn: "ডেলিভারড" },
    CANCELLED: { en: "Cancelled", bn: "বাতিল" },
  };
  return lang === "bn" ? map[s].bn : map[s].en;
}

// ─── Cancel order button (AlertDialog with reason) ───

function CancelOrderButton({ onConfirm }: { onConfirm: (reason: string) => void }) {
  const t = useT();
  const lang = useLangValue();
  const [reason, setReason] = useState("");
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="h-10 rounded-sm border-destructive/50 text-destructive hover:bg-destructive/10">
          {t("admin_cancel_order")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-sm rounded-sm">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-xl">{t("admin_cancel_order")}</AlertDialogTitle>
          <AlertDialogDescription className="text-sm">
            {lang === "bn"
              ? "অর্ডার বাতিলের কারণ লিখুন — কাস্টমার এটি দেখতে পাবেন।"
              : "Enter the cancellation reason — the customer will see it."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input
          className="h-10 rounded-sm"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={lang === "bn" ? "কারণ" : "Reason"}
          aria-label="Cancellation reason"
        />
        <AlertDialogFooter>
          <AlertDialogCancel className="h-10 rounded-sm">{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction
            className="h-10 rounded-sm bg-destructive text-white hover:bg-destructive/90"
            disabled={!reason.trim()}
            onClick={() => {
              onConfirm(reason.trim());
              setReason("");
            }}
          >
            {t("confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── Return action card inside order detail ───

function ReturnActions({ ret, onDone }: { ret: ReturnRequestDTO; onDone: () => void }) {
  const lang = useLangValue();
  const [note, setNote] = useState(ret.adminNote ?? "");
  const [refund, setRefund] = useState(ret.refundAmount ? String(ret.refundAmount) : "");
  const [busy, setBusy] = useState(false);

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    try {
      await api<{ returnRequest: ReturnRequestDTO }>(`/api/admin/returns/${ret.id}`, {
        method: "PATCH",
        body,
      });
      toast.success(lang === "bn" ? "রিটার্ন হালনাগাদ হয়েছে" : "Return updated");
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  if (ret.status === "REQUESTED") {
    return (
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          className={`h-9 rounded-sm ${GOLD_BTN}`}
          disabled={busy}
          onClick={() => void patch({ status: "APPROVED" })}
        >
          {lang === "bn" ? "অনুমোদন" : "Approve"}
        </Button>
        <Button
          variant="outline"
          className="h-9 rounded-sm border-destructive/50 text-destructive"
          disabled={busy}
          onClick={() => void patch({ status: "REJECTED" })}
        >
          {lang === "bn" ? "প্রত্যাখ্যান" : "Reject"}
        </Button>
      </div>
    );
  }

  if (ret.status === "APPROVED") {
    return (
      <div className="mt-2 space-y-2 rounded-sm border border-border bg-muted/30 p-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            className="h-9 rounded-sm text-xs"
            placeholder={lang === "bn" ? "অ্যাডমিন নোট" : "Admin note"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Input
            type="number"
            min={0}
            className="h-9 rounded-sm text-xs"
            placeholder={lang === "bn" ? "রিফান্ডের পরিমাণ" : "Refund amount"}
            value={refund}
            onChange={(e) => setRefund(e.target.value)}
          />
        </div>
        <Button
          className={`h-9 rounded-sm ${GOLD_BTN}`}
          disabled={busy}
          onClick={() =>
            void patch({
              status: "COMPLETED",
              adminNote: note || null,
              refundAmount: refund ? Number(refund) : null,
            })
          }
        >
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : null}
          {lang === "bn" ? "সম্পন্ন করুন" : "Complete return"}
        </Button>
      </div>
    );
  }

  if (ret.adminNote || ret.refundAmount != null) {
    return (
      <p className="mt-2 text-[11px] text-muted-foreground">
        {ret.adminNote ? `${lang === "bn" ? "নোট" : "Note"}: ${ret.adminNote} ` : ""}
        {ret.refundAmount != null
          ? `· ${lang === "bn" ? "রিফান্ড" : "Refund"}: ${formatPrice(ret.refundAmount, lang)}`
          : ""}
      </p>
    );
  }
  return null;
}

// ─── Order detail dialog ───

function OrderDetailDialog({
  orderId,
  onClose,
  onChanged,
}: {
  orderId: string | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const t = useT();
  const lang = useLangValue();
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [track, setTrack] = useState("");
  const [txn, setTxn] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    try {
      const r = await api<{ order: OrderDTO }>(`/api/admin/orders/${orderId}`);
      setOrder(r.order);
      setTrack(r.order.trackingNote ?? "");
      setTxn(r.order.payments?.[0]?.transactionId ?? "");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (orderId) void load();
  }, [orderId, load]);

  async function patch(body: Record<string, unknown>) {
    if (!orderId) return;
    setBusy(true);
    try {
      const r = await api<{ order: OrderDTO }>(`/api/admin/orders/${orderId}`, { method: "PATCH", body });
      setOrder(r.order);
      setTrack(r.order.trackingNote ?? "");
      toast.success(lang === "bn" ? "হালনাগাদ হয়েছে" : "Updated");
      onChanged();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function refreshAfterReturn() {
    onChanged();
    await load();
  }

  return (
    <Dialog open={orderId !== null} onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto rounded-sm">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {order ? order.orderNumber : t("loading")}
          </DialogTitle>
          {order ? (
            <p className="text-xs text-muted-foreground">
              {order.createdAt.slice(0, 10)} · {order.shippingMethod}
              {order.couponCode ? ` · ${order.couponCode}` : ""}
            </p>
          ) : null}
        </DialogHeader>

        {loading && !order ? (
          <TableSkeleton rows={6} />
        ) : order ? (
          <div className="space-y-6">
            {/* Payment verification alert */}
            {order.paymentStatus === "AWAITING_VERIFICATION" ? (
              <div className="rounded-sm border border-amber-500/50 bg-amber-500/10 p-3">
                <p className="text-xs font-medium text-amber-600">
                  {lang === "bn"
                    ? `${order.payments?.[0]?.provider ?? "প্রোভাইডার"}-এর মাধ্যমে প্রাপ্ত পেমেন্ট যাচাই করুন`
                    : `Verify payment received via ${order.payments?.[0]?.provider ?? "provider"}`}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Input
                    className="h-9 w-56 rounded-sm font-mono text-xs"
                    placeholder={t("transaction_id")}
                    value={txn}
                    onChange={(e) => setTxn(e.target.value)}
                    aria-label="Transaction ID override"
                  />
                  <Button
                    className={`h-9 rounded-sm ${GOLD_BTN}`}
                    disabled={busy}
                    onClick={() =>
                      void patch({
                        paymentStatus: "PAID",
                        transactionId: txn.trim() || undefined,
                      })
                    }
                  >
                    {busy ? <Loader2 className="size-3.5 animate-spin" /> : null}
                    {t("admin_verify_payment")}
                  </Button>
                  <Button
                    variant="outline"
                    className="h-9 rounded-sm border-destructive/50 text-destructive"
                    disabled={busy}
                    onClick={() => void patch({ paymentStatus: "FAILED" })}
                  >
                    {lang === "bn" ? "বাতিল (FAILED)" : "Reject (FAILED)"}
                  </Button>
                </div>
              </div>
            ) : null}

            {/* Customer block */}
            <section className="rounded-sm border border-border p-4">
              <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                {lang === "bn" ? "কাস্টমার ও ঠিকানা" : "Customer & address"}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm md:grid-cols-2">
                <p>
                  <span className="text-muted-foreground">{t("full_name")}: </span>
                  {order.fullName}
                </p>
                <p className="truncate">
                  <span className="text-muted-foreground">{t("email")}: </span>
                  <a className="text-gold-deep hover:underline" href={`mailto:${order.email}`}>
                    {order.email}
                  </a>
                </p>
                <p>
                  <span className="text-muted-foreground">{t("phone")}: </span>
                  <span className="font-mono text-[13px]">{order.phone}</span>
                </p>
                <p>
                  <span className="text-muted-foreground">
                    {t("address")}:{" "}
                  </span>
                  {order.addressLine}, {order.city}
                  {order.postalCode ? ` — ${order.postalCode}` : ""}
                </p>
                {order.notes ? (
                  <p className="md:col-span-2">
                    <span className="text-muted-foreground">{t("order_notes")}: </span>
                    {order.notes}
                  </p>
                ) : null}
              </div>
            </section>

            {/* Items */}
            <section>
              <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                {lang === "bn" ? "আইটেমসমূহ" : "Items"}
              </p>
              <div className="mt-2 overflow-x-auto rounded-sm border border-border">
                <Table className="min-w-[480px]">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <Th>{lang === "bn" ? "পণ্য" : "Item"}</Th>
                      <Th>{t("size")} / {t("color")}</Th>
                      <Th>{t("qty")}</Th>
                      <Th>Price</Th>
                      <Th className="text-right">{t("total")}</Th>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {order.items.map((it) => (
                      <TableRow key={it.id}>
                        <Td>
                          <div className="flex items-center gap-2">
                            {it.image ? (
                              <img
                                src={it.image}
                                alt={it.nameEn}
                                className="size-9 rounded-sm border border-border object-cover"
                              />
                            ) : null}
                            <span className="max-w-44 truncate text-sm">
                              {lang === "bn" ? it.nameBn : it.nameEn}
                            </span>
                          </div>
                        </Td>
                        <Td className="text-xs text-muted-foreground">
                          {it.size} · {it.color}
                        </Td>
                        <Td>{it.qty}</Td>
                        <Td>{formatPrice(it.price, lang)}</Td>
                        <Td className="text-right">{formatPrice(it.price * it.qty, lang)}</Td>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Totals */}
              <div className="mt-3 ml-auto max-w-xs space-y-1 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>{t("subtotal")}</span>
                  <span>{formatPrice(order.subtotal, lang)}</span>
                </div>
                {order.discount > 0 ? (
                  <div className="flex justify-between text-gold-deep">
                    <span>{t("discount")}</span>
                    <span>−{formatPrice(order.discount, lang)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-muted-foreground">
                  <span>{t("shipping")}</span>
                  <span>{formatPrice(order.shippingCost, lang)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>{t("tax")}</span>
                  <span>{formatPrice(order.tax, lang)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-1.5 font-medium">
                  <span>{t("total")}</span>
                  <span className="font-display text-lg">{formatPrice(order.total, lang)}</span>
                </div>
              </div>
            </section>

            {/* Payment block */}
            <section className="rounded-sm border border-border p-4">
              <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                {t("payment_method")}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <MethodChip method={order.paymentMethod} />
                {order.payments?.[0]?.provider ? (
                  <span className="rounded-sm border border-border px-2 py-1 text-[11px] text-muted-foreground">
                    {order.payments[0].provider}
                  </span>
                ) : null}
                {order.payments?.[0]?.transactionId ? (
                  <span className="rounded-sm border border-border bg-muted/40 px-2 py-1 font-mono text-[11px]">
                    {order.payments[0].transactionId}
                  </span>
                ) : null}
                {order.payments?.[0]?.senderNumber ? (
                  <span className="rounded-sm border border-border bg-muted/40 px-2 py-1 font-mono text-[11px]">
                    {t("sender_number")}: {order.payments[0].senderNumber}
                  </span>
                ) : null}
                <span className="font-medium">{formatPrice(order.total, lang)}</span>
                <StatusBadge status={order.paymentStatus} />
              </div>

              {order.paymentStatus !== "AWAITING_VERIFICATION" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {PAYMENT_STATUSES.filter((s) => s !== order.paymentStatus).map((s) => (
                    <Button
                      key={s}
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-sm text-[11px] uppercase tracking-wide"
                      disabled={busy}
                      onClick={() => void patch({ paymentStatus: s })}
                    >
                      {s === "PAID" ? "Mark paid" : s === "FAILED" ? "Mark failed" : s === "REFUNDED" ? "Mark refunded" : s === "PENDING" ? "Reset pending" : "Awaiting verification"}
                    </Button>
                  ))}
                </div>
              ) : null}
            </section>

            {/* Returns block */}
            {order.returns && order.returns.length > 0 ? (
              <section className="rounded-sm border border-border p-4">
                <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                  {t("admin_returns")}
                </p>
                <div className="mt-3 space-y-3">
                  {order.returns.map((r) => (
                    <div key={r.id} className="rounded-sm border border-border p-3">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={r.status} />
                        <span className="text-sm font-medium">{r.reason}</span>
                        <span className="ml-auto text-[11px] text-muted-foreground">
                          {r.createdAt.slice(0, 10)}
                        </span>
                      </div>
                      {r.details ? (
                        <p className="mt-1.5 text-xs whitespace-pre-wrap text-muted-foreground">
                          {r.details}
                        </p>
                      ) : null}
                      <ReturnActions ret={r} onDone={() => void refreshAfterReturn()} />
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Status controls */}
            <section className="rounded-sm border border-border p-4">
              <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                {lang === "bn" ? "অর্ডার স্টেটাস" : "Order status"}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Select
                  value={order.status}
                  onValueChange={(v) => {
                    if (v !== order.status) void patch({ status: v });
                  }}
                >
                  <SelectTrigger className="h-10 w-44 rounded-sm" aria-label="Order status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FLOW.map((s) => (
                      <SelectItem key={s} value={s}>
                        {statusLabel(s, lang)}
                      </SelectItem>
                    ))}
                    {order.status === "CANCELLED" ? (
                      <SelectItem value="CANCELLED" disabled>
                        {statusLabel("CANCELLED", lang)}
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
                {order.status !== "CANCELLED" ? (
                  <CancelOrderButton
                    onConfirm={(reason) => void patch({ status: "CANCELLED", cancelReason: reason })}
                  />
                ) : null}
                {order.status === "CANCELLED" && order.cancelReason ? (
                  <span className="text-xs text-destructive">
                    {lang === "bn" ? "কারণ" : "Reason"}: {order.cancelReason}
                  </span>
                ) : null}
              </div>

              <div className="mt-4">
                <p className="mb-1.5 text-[11px] uppercase tracking-luxe text-muted-foreground">
                  {lang === "bn" ? "ট্র্যাকিং নোট" : "Tracking note"}
                </p>
                <Textarea
                  rows={2}
                  className="rounded-sm"
                  value={track}
                  onChange={(e) => setTrack(e.target.value)}
                  placeholder={
                    lang === "bn" ? "কুরিয়ার, কনসাইনমেন্ট আইডি…" : "Courier, consignment ID…"
                  }
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 h-9 rounded-sm"
                  disabled={busy || track === (order.trackingNote ?? "")}
                  onClick={() => void patch({ trackingNote: track })}
                >
                  {t("save")}
                </Button>
              </div>
            </section>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

// ─── Main list ───

interface OrderListResult {
  orders: OrderDTO[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export default function AdminOrders() {
  const t = useT();
  const lang = useLangValue();
  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search, 400);
  const [status, setStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<OrderListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailId, setDetailId] = useState<string | null>(null);

  function load() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page) });
    if (q.trim()) params.set("q", q.trim());
    if (status !== "all") params.set("status", status);
    if (paymentStatus !== "all") params.set("paymentStatus", paymentStatus);
    api<OrderListResult>(`/api/admin/orders?${params.toString()}`)
      .then((r) => setData(r))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
     
  }, [q, status, paymentStatus, page]);

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder={t("admin_search_orders")}
          className="w-full max-w-sm"
        />
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-10 w-40 rounded-sm" aria-label="Status filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{lang === "bn" ? "সব স্টেটাস" : "All status"}</SelectItem>
            {FLOW.map((s) => (
              <SelectItem key={s} value={s}>
                {statusLabel(s, lang)}
              </SelectItem>
            ))}
            <SelectItem value="CANCELLED">{statusLabel("CANCELLED", lang)}</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={paymentStatus}
          onValueChange={(v) => {
            setPaymentStatus(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-10 w-44 rounded-sm" aria-label="Payment status filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{lang === "bn" ? "সব পেমেন্ট" : "All payments"}</SelectItem>
            {PAYMENT_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s === "PENDING"
                  ? lang === "bn"
                    ? "পেমেন্ট বাকি"
                    : "Payment pending"
                  : s === "AWAITING_VERIFICATION"
                    ? lang === "bn"
                      ? "যাচাইয়ের অপেক্ষায়"
                      : "Awaiting verification"
                    : s === "PAID"
                      ? lang === "bn"
                        ? "পরিশোধিত"
                        : "Paid"
                      : s === "FAILED"
                        ? lang === "bn"
                          ? "ব্যর্থ"
                          : "Failed"
                        : lang === "bn"
                          ? "ফেরত প্রদান"
                          : "Refunded"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="mt-4 rounded-sm border border-border bg-card">
        {loading && !data ? (
          <TableSkeleton rows={8} />
        ) : (
          <Table className="min-w-[860px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <Th>Order</Th>
                <Th>{lang === "bn" ? "কাস্টমার" : "Customer"}</Th>
                <Th>{lang === "bn" ? "আইটেম" : "Items"}</Th>
                <Th>{t("total")}</Th>
                <Th>Method</Th>
                <Th>Payment</Th>
                <Th>Status</Th>
                <Th>Date</Th>
                <Th className="text-right"> </Th>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.orders ?? []).map((o) => (
                <TableRow
                  key={o.id}
                  className="cursor-pointer"
                  onClick={() => setDetailId(o.id)}
                >
                  <Td className="font-mono text-[11px]">{o.orderNumber}</Td>
                  <Td>
                    <div>
                      <p className="text-sm">{o.fullName}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{o.phone}</p>
                    </div>
                  </Td>
                  <Td>{o.items.length}</Td>
                  <Td>{formatPrice(o.total, lang)}</Td>
                  <Td>
                    <MethodChip method={o.paymentMethod} />
                  </Td>
                  <Td>
                    <StatusBadge status={o.paymentStatus} />
                  </Td>
                  <Td>
                    <StatusBadge status={o.status} />
                  </Td>
                  <Td className="text-xs text-muted-foreground">{o.createdAt.slice(0, 10)}</Td>
                  <Td className="text-right">
                    <ChevronRight className="ml-auto size-4 text-muted-foreground" />
                  </Td>
                </TableRow>
              ))}
              {!loading && (data?.orders ?? []).length === 0 ? (
                <TableRow>
                  <Td colSpan={9} className="py-10 text-center text-sm text-muted-foreground">
                    {t("no_results")}
                  </Td>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        )}
      </div>

      {data ? (
        <Pagination page={data.page} pages={data.pages} onChange={(p) => setPage(p)} />
      ) : null}

      <OrderDetailDialog
        orderId={detailId}
        onClose={() => setDetailId(null)}
        onChanged={load}
      />
    </div>
  );
}
