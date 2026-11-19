// ─────────────────────────────────────────────────────────────
// LUXEVA — Account view (/account)
// Orders · Profile · Address book
// ─────────────────────────────────────────────────────────────
"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { useAuth, useLangValue, useT } from "@/lib/stores";
import { api, ApiError } from "@/lib/api-client";
import { Link, navigate } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { EmptyState, Spinner } from "@/components/shared/ui-lux";
import { cn, formatDate, formatPrice } from "@/lib/format";
import type { OrderDTO, OrderStatus, PaymentStatus, PublicCustomerDTO } from "@/lib/types";
import type { TKey } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface Address {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string | null;
  isDefault: boolean;
}

const PAY_KEY: Record<PaymentStatus, TKey> = {
  PENDING: "payment_status_pending",
  AWAITING_VERIFICATION: "payment_status_awaiting",
  PAID: "payment_status_paid",
  FAILED: "payment_status_failed",
  REFUNDED: "payment_status_refunded",
};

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
      {t(`status_${status.toLowerCase()}` as TKey)}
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

const TAB_TRIGGER =
  "rounded-none border-0 border-b-2 border-transparent bg-transparent px-0 pb-3 pt-0 text-[11px] font-medium tracking-luxe uppercase text-muted-foreground shadow-none transition-colors hover:text-foreground data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:text-gold data-[state=active]:shadow-none";

export default function AccountView() {
  const customer = useAuth((s) => s.customer);
  const ready = useAuth((s) => s.ready);
  const setCustomer = useAuth((s) => s.setCustomer);
  const logout = useAuth((s) => s.logout);
  const setOpenAuth = useAuth((s) => s.setOpenAuth);
  const t = useT();
  const lang = useLangValue();

  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const [profile, setProfile] = useState({ name: "", phone: "" });
  const [profileSaving, setProfileSaving] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addrLoading, setAddrLoading] = useState(false);
  const [addrDialog, setAddrDialog] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: "",
    fullName: "",
    phone: "",
    addressLine: "",
    city: "",
    postalCode: "",
    isDefault: false,
  });
  const [addrSaving, setAddrSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Keep profile form in sync with the customer
  useEffect(() => {
    if (!customer) return;
    setProfile({ name: customer.name, phone: customer.phone ?? "" });
  }, [customer]);

  const loadOrders = useCallback(
    (signal?: AbortSignal) => {
      setOrdersLoading(true);
      api<{ orders: OrderDTO[] }>("/api/orders", { signal })
        .then((res) => setOrders(res.orders || []))
        .catch(() => undefined)
        .finally(() => setOrdersLoading(false));
    },
    []
  );

  const loadAddresses = useCallback(
    (signal?: AbortSignal) => {
      setAddrLoading(true);
      api<{ addresses: Address[] }>("/api/account/address", { signal })
        .then((res) => setAddresses(res.addresses || []))
        .catch(() => undefined)
        .finally(() => setAddrLoading(false));
    },
    []
  );

  useEffect(() => {
    if (tab !== "orders" || !customer) return;
    const ctrl = new AbortController();
    loadOrders(ctrl.signal);
    return () => ctrl.abort();
  }, [tab, customer, loadOrders]);

  useEffect(() => {
    if (tab !== "addresses" || !customer) return;
    const ctrl = new AbortController();
    loadAddresses(ctrl.signal);
    return () => ctrl.abort();
  }, [tab, customer, loadAddresses]);

  if (!ready) {
    return (
      <div className="py-32">
        <Spinner />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
        <EmptyState
          icon={<User className="h-10 w-10" aria-hidden />}
          title={t("my_account")}
          hint={t("welcome_member")}
          action={
            <div className="mt-2 flex flex-col items-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setOpenAuth("login")}
                className="bg-primary px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase text-primary-foreground transition-opacity hover:opacity-90"
              >
                {t("sign_in")}
              </button>
              <button
                type="button"
                onClick={() => setOpenAuth("register")}
                className="border border-foreground/40 px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
              >
                {t("register")}
              </button>
            </div>
          }
        />
      </div>
    );
  }

  const firstName = customer.name.split(" ")[0] || customer.name;

  const signOut = async () => {
    await logout();
    toast.success(t("signed_out"));
    navigate("/");
  };

  const saveProfile = async () => {
    if (profile.name.trim().length < 2) {
      toast.error(t("required_field"));
      return;
    }
    setProfileSaving(true);
    try {
      const res = await api<{ customer: PublicCustomerDTO }>("/api/account/profile", {
        method: "PATCH",
        body: {
          name: profile.name.trim(),
          phone: profile.phone.trim() || undefined,
        },
      });
      setCustomer(res.customer);
      toast.success(t("saved"));
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t("error_generic"));
    } finally {
      setProfileSaving(false);
    }
  };

  const addAddress = async () => {
    if (
      !addrForm.fullName.trim() ||
      !addrForm.phone.trim() ||
      addrForm.addressLine.trim().length < 6 ||
      !addrForm.city.trim()
    ) {
      toast.error(t("required_field"));
      return;
    }
    setAddrSaving(true);
    try {
      await api<{ address: Address }>("/api/account/address", {
        method: "POST",
        body: {
          label: addrForm.label.trim() || undefined,
          fullName: addrForm.fullName.trim(),
          phone: addrForm.phone.trim(),
          addressLine: addrForm.addressLine.trim(),
          city: addrForm.city.trim(),
          postalCode: addrForm.postalCode.trim() || undefined,
          isDefault: addrForm.isDefault,
        },
      });
      toast.success(lang === "bn" ? "ঠিকানা যোগ হয়েছে" : "Address added");
      setAddrDialog(false);
      setAddrForm({ label: "", fullName: "", phone: "", addressLine: "", city: "", postalCode: "", isDefault: false });
      loadAddresses();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t("error_generic"));
    } finally {
      setAddrSaving(false);
    }
  };

  const setDefaultAddress = async (id: string) => {
    try {
      await api<{ address: Address }>(`/api/account/address/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: { isDefault: true },
      });
      loadAddresses();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t("error_generic"));
    }
  };

  const deleteAddress = async (id: string) => {
    try {
      await api(`/api/account/address/${encodeURIComponent(id)}`, { method: "DELETE" });
      setDeleteId(null);
      loadAddresses();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t("error_generic"));
    }
  };

  const nameOf = (o: { nameEn: string; nameBn: string }) => (lang === "bn" ? o.nameBn : o.nameEn);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
      {/* ── Header ── */}
      <motion.header
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        className="flex flex-wrap items-end justify-between gap-6 pb-8 pt-16 md:pt-20"
      >
        <div>
          <p className="text-[11px] font-medium tracking-luxe-wide uppercase text-gold">
            {t("my_account")}
          </p>
          <h1 className="mt-3 font-display text-3xl leading-tight md:text-4xl">
            {t("welcome_back")}, {firstName}
          </h1>
          <p className="price-num mt-2.5 text-[11px] tracking-luxe uppercase text-muted-foreground">
            {t("member_since")} {formatDate(customer.createdAt, lang)}
          </p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="border border-foreground/40 px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-destructive hover:text-destructive"
        >
          {t("sign_out")}
        </button>
      </motion.header>

      {/* ── Tabs ── */}
      <Tabs value={tab} onValueChange={setTab} className="pb-24">
        <TabsList className="h-auto w-full justify-start gap-8 overflow-x-auto rounded-none border-b border-border bg-transparent p-0">
          <TabsTrigger value="orders" className={TAB_TRIGGER}>
            {t("my_orders")}
          </TabsTrigger>
          <TabsTrigger value="profile" className={TAB_TRIGGER}>
            {t("profile")}
          </TabsTrigger>
          <TabsTrigger value="addresses" className={TAB_TRIGGER}>
            {t("my_addresses")}
          </TabsTrigger>
        </TabsList>

        {/* ── Orders ── */}
        <TabsContent value="orders" className="mt-10">
          {ordersLoading ? (
            <Spinner />
          ) : orders.length === 0 ? (
            <EmptyState
              icon={<User className="h-10 w-10" aria-hidden />}
              title={t("orders_empty")}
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
          ) : (
            <ul className="space-y-6">
              {orders.map((o) => (
                <li key={o.id} className="border border-border p-6 md:p-8">
                  <div className="flex flex-wrap items-baseline justify-between gap-4">
                    <div>
                      <p className="price-num font-display text-xl tracking-wide">{o.orderNumber}</p>
                      <p className="price-num mt-1 text-[11px] tracking-luxe uppercase text-muted-foreground">
                        {formatDate(o.createdAt, lang)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusBadge status={o.status} t={t} />
                      <PaymentBadge status={o.paymentStatus} t={t} />
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    {o.items.slice(0, 5).map((it) => (
                      <LuxImage
                        key={it.id}
                        src={it.image ?? ""}
                        alt={nameOf(it)}
                        wrapperClassName="aspect-[3/4] w-12 shrink-0"
                      />
                    ))}
                    {o.items.length > 5 && (
                      <span className="price-num text-[11px] text-muted-foreground">
                        +{formatNumberBn(o.items.length - 5, lang)}
                      </span>
                    )}
                    <span className="price-num ml-auto text-sm font-medium">
                      {formatPrice(o.total, lang)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpanded(expanded === o.id ? null : o.id)}
                    aria-expanded={expanded === o.id}
                    className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium tracking-luxe uppercase text-muted-foreground transition-colors hover:text-gold"
                  >
                    {expanded === o.id ? t("close") : t("view_details")}
                    <ChevronDown
                      className={cn("h-3.5 w-3.5 transition-transform", expanded === o.id && "rotate-180")}
                      aria-hidden
                    />
                  </button>

                  {expanded === o.id && (
                    <div className="mt-5 border-t border-border pt-5">
                      <ul className="space-y-4">
                        {o.items.map((it) => (
                          <li key={it.id} className="flex items-center gap-4 text-sm">
                            <LuxImage
                              src={it.image ?? ""}
                              alt={nameOf(it)}
                              wrapperClassName="aspect-[3/4] w-10 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-display text-base">{nameOf(it)}</p>
                              <p className="mt-0.5 text-[11px] tracking-luxe uppercase text-muted-foreground">
                                {it.size} &middot; {it.color} &middot; {t("qty")} {it.qty}
                              </p>
                            </div>
                            <p className="price-num shrink-0">
                              {formatPrice(it.price * it.qty, lang)}
                            </p>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4 text-sm">
                        <div className="text-muted-foreground">
                          <p>
                            {o.addressLine}, {o.city}
                            {o.postalCode ? ` ${o.postalCode}` : ""}
                          </p>
                          <p className="price-num mt-1 text-[11px] tracking-luxe uppercase">
                            {t(PAY_KEY[o.paymentStatus])}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/track?order=${encodeURIComponent(o.orderNumber)}&phone=${encodeURIComponent(o.phone)}`)}
                          className="border border-foreground/40 px-6 py-3 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
                        >
                          {t("nav_track")}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        {/* ── Profile ── */}
        <TabsContent value="profile" className="mt-10">
          <div className="max-w-xl space-y-6">
            <div>
              <Label
                htmlFor="acc-email"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("email")}
              </Label>
              <Input
                id="acc-email"
                value={customer.email}
                disabled
                className="mt-2 h-11 rounded-none border-border bg-muted/40 text-muted-foreground"
              />
            </div>
            <div>
              <Label
                htmlFor="acc-name"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("full_name")}
              </Label>
              <Input
                id="acc-name"
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                className="mt-2 h-11 rounded-none border-border bg-transparent"
              />
            </div>
            <div>
              <Label
                htmlFor="acc-phone"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("phone")}
              </Label>
              <Input
                id="acc-phone"
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                className="mt-2 h-11 rounded-none border-border bg-transparent"
              />
            </div>
            <button
              type="button"
              onClick={saveProfile}
              disabled={profileSaving}
              className="bg-primary px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {profileSaving ? t("loading") : t("save")}
            </button>
          </div>
        </TabsContent>

        {/* ── Addresses ── */}
        <TabsContent value="addresses" className="mt-10">
          <div className="mb-8 flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl">{t("my_addresses")}</h2>
            <button
              type="button"
              onClick={() => setAddrDialog(true)}
              className="border border-foreground/40 px-6 py-3 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
            >
              {t("add_address")}
            </button>
          </div>

          {addrLoading ? (
            <Spinner />
          ) : addresses.length === 0 ? (
            <p className="py-8 text-sm text-muted-foreground">
              {lang === "bn" ? "কোনো ঠিকানা সংরক্ষিত নেই।" : "No saved addresses yet."}
            </p>
          ) : (
            <ul className="space-y-5">
              {addresses.map((a) => (
                <li key={a.id} className="border border-border p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {a.label && (
                          <span className="border border-border px-2 py-0.5 text-[10px] tracking-luxe uppercase text-muted-foreground">
                            {a.label}
                          </span>
                        )}
                        {a.isDefault && (
                          <span className="bg-gold px-2 py-0.5 text-[10px] font-medium tracking-luxe uppercase text-white">
                            {t("default")}
                          </span>
                        )}
                      </div>
                      <p className="mt-3 font-display text-lg leading-snug">{a.fullName}</p>
                      <p className="price-num mt-1 text-[11px] tracking-wide text-muted-foreground">{a.phone}</p>
                      <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
                        {a.addressLine}, {a.city}
                        {a.postalCode ? ` ${a.postalCode}` : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2.5">
                      {!a.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDefaultAddress(a.id)}
                          className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground transition-colors hover:text-gold"
                        >
                          {t("set_default")}
                        </button>
                      )}
                      {deleteId === a.id ? (
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => deleteAddress(a.id)}
                            className="text-[11px] font-medium tracking-luxe uppercase text-destructive"
                          >
                            {t("confirm")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(null)}
                            className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
                          >
                            {t("cancel")}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteId(a.id)}
                          aria-label={t("delete")}
                          className="text-muted-foreground transition-colors hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>

      {/* ── Add address dialog ── */}
      <Dialog open={addrDialog} onOpenChange={setAddrDialog}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-none border-border bg-background p-8 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl">{t("add_address")}</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {t("my_addresses")}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-2 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <Label
                htmlFor="addr-label"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {lang === "bn" ? "লেবেল" : "Label"} ({t("optional")})
              </Label>
              <Input
                id="addr-label"
                value={addrForm.label}
                onChange={(e) => setAddrForm((f) => ({ ...f, label: e.target.value }))}
                placeholder={lang === "bn" ? "যেমন: বাসা, অফিস" : "e.g. Home, Office"}
                className="mt-2 h-11 rounded-none border-border bg-transparent"
              />
            </div>
            <div>
              <Label
                htmlFor="addr-name"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("full_name")}
              </Label>
              <Input
                id="addr-name"
                value={addrForm.fullName}
                onChange={(e) => setAddrForm((f) => ({ ...f, fullName: e.target.value }))}
                className="mt-2 h-11 rounded-none border-border bg-transparent"
              />
            </div>
            <div>
              <Label
                htmlFor="addr-phone"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("phone")}
              </Label>
              <Input
                id="addr-phone"
                type="tel"
                value={addrForm.phone}
                onChange={(e) => setAddrForm((f) => ({ ...f, phone: e.target.value }))}
                className="mt-2 h-11 rounded-none border-border bg-transparent"
              />
            </div>
            <div className="md:col-span-2">
              <Label
                htmlFor="addr-line"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("address")}
              </Label>
              <Input
                id="addr-line"
                value={addrForm.addressLine}
                onChange={(e) => setAddrForm((f) => ({ ...f, addressLine: e.target.value }))}
                className="mt-2 h-11 rounded-none border-border bg-transparent"
              />
            </div>
            <div>
              <Label
                htmlFor="addr-city"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("city")}
              </Label>
              <Input
                id="addr-city"
                value={addrForm.city}
                onChange={(e) => setAddrForm((f) => ({ ...f, city: e.target.value }))}
                className="mt-2 h-11 rounded-none border-border bg-transparent"
              />
            </div>
            <div>
              <Label
                htmlFor="addr-postal"
                className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground"
              >
                {t("postal_code")} ({t("optional")})
              </Label>
              <Input
                id="addr-postal"
                value={addrForm.postalCode}
                onChange={(e) => setAddrForm((f) => ({ ...f, postalCode: e.target.value }))}
                className="mt-2 h-11 rounded-none border-border bg-transparent"
              />
            </div>
            <div className="flex items-center gap-3 md:col-span-2">
              <Switch
                id="addr-default"
                checked={addrForm.isDefault}
                onCheckedChange={(v) => setAddrForm((f) => ({ ...f, isDefault: v }))}
              />
              <Label htmlFor="addr-default" className="text-[11px] font-medium tracking-luxe uppercase text-muted-foreground">
                {t("set_default")}
              </Label>
            </div>
          </div>

          <DialogFooter className="mt-2 flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setAddrDialog(false)}
              className="border border-foreground/40 px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              onClick={addAddress}
              disabled={addrSaving}
              className="bg-primary px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {addrSaving ? t("loading") : t("save")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Local numeral helper (Bangla digits when lang = bn)
function formatNumberBn(n: number, lang: "en" | "bn") {
  const str = String(n);
  if (lang !== "bn") return str;
  const bn = "০১২৩৪৫৬৭৮৯";
  return str.replace(/[0-9]/g, (d) => bn[Number(d)]);
}
