// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin customers
// GET /api/admin/customers, PATCH /api/admin/customers/{id}
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { formatDate, formatNumber, formatPrice } from "@/lib/format";
import type { OrderDTO, PublicCustomerDTO } from "@/lib/types";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import {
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

type CustomerRow = PublicCustomerDTO & { orderCount?: number; totalSpent?: number };
type CustomerDetail = CustomerRow & { orders?: OrderDTO[] };

function CustomerDetailDialog({
  customerId,
  onClose,
  onChanged,
}: {
  customerId: string | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const t = useT();
  const lang = useLangValue();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!customerId) return;
    let alive = true;
    setLoading(true);
    setCustomer(null);
    api<{ customer: CustomerDetail }>(`/api/admin/customers/${customerId}`)
      .then((r) => alive && setCustomer(r.customer))
      .catch((e) => alive && toast.error(errMsg(e)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [customerId]);

  async function setStatus(status: "ACTIVE" | "BLOCKED") {
    if (!customerId) return;
    setBusy(true);
    try {
      const r = await api<{ customer: CustomerDetail }>(`/api/admin/customers/${customerId}`, {
        method: "PATCH",
        body: { status },
      });
      setCustomer(r.customer);
      toast.success(status === "BLOCKED" ? (lang === "bn" ? "অবরুদ্ধ করা হয়েছে" : "Customer blocked") : lang === "bn" ? "পুনরায় সক্রিয়" : "Customer unblocked");
      onChanged();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
      setConfirmOpen(false);
    }
  }

  const blocked = customer?.status === "BLOCKED";

  return (
    <Dialog open={customerId !== null} onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-sm">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {customer?.name ?? t("loading")}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <TableSkeleton rows={4} />
        ) : customer ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 rounded-sm border border-border p-4 text-sm sm:grid-cols-2">
              <p>
                <span className="text-muted-foreground">{t("email")}: </span>
                <a className="text-gold-deep hover:underline" href={`mailto:${customer.email}`}>
                  {customer.email}
                </a>
              </p>
              <p>
                <span className="text-muted-foreground">{t("phone")}: </span>
                <span className="font-mono text-[13px]">{customer.phone ?? "—"}</span>
              </p>
              <p>
                <span className="text-muted-foreground">{t("my_orders")}: </span>
                {formatNumber(customer.orderCount ?? 0, lang)}
              </p>
              <p>
                <span className="text-muted-foreground">{lang === "bn" ? "মোট বিক্রয়" : "Total spent"}: </span>
                {formatPrice(customer.totalSpent ?? 0, lang)}
              </p>
              <p>
                <span className="text-muted-foreground">{t("member_since")}: </span>
                {formatDate(customer.createdAt, lang)}
              </p>
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground">{lang === "bn" ? "স্টেটাস" : "Status"}:</span>
                <StatusBadge status={customer.status} />
                <Switch
                  checked={!blocked}
                  disabled={busy}
                  onCheckedChange={() => setConfirmOpen(true)}
                  aria-label={blocked ? "Unblock customer" : "Block customer"}
                />
              </div>
            </div>

            {/* Addresses */}
            {customer.addresses && customer.addresses.length > 0 ? (
              <div className="rounded-sm border border-border p-4">
                <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                  {t("my_addresses")}
                </p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {customer.addresses.map((a) => (
                    <li key={a.id} className="flex items-center gap-2">
                      {a.isDefault ? (
                        <span className="rounded-sm border border-gold/60 px-1.5 text-[9px] uppercase tracking-wide text-gold-deep">
                          {t("default")}
                        </span>
                      ) : null}
                      <span className="text-muted-foreground">
                        {a.fullName} · {a.phone} · {a.addressLine}, {a.city}
                        {a.postalCode ? ` ${a.postalCode}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Orders */}
            <div>
              <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                {t("my_orders")}
              </p>
              <div className="mt-2 overflow-x-auto rounded-sm border border-border">
                <Table className="min-w-[420px]">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <Th>Order</Th>
                      <Th>Status</Th>
                      <Th>{t("total")}</Th>
                      <Th>Date</Th>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(customer.orders ?? []).map((o) => (
                      <TableRow key={o.id}>
                        <Td className="font-mono text-[11px]">{o.orderNumber}</Td>
                        <Td>
                          <StatusBadge status={o.status} />
                        </Td>
                        <Td>{formatPrice(o.total, lang)}</Td>
                        <Td className="text-xs text-muted-foreground">{o.createdAt.slice(0, 10)}</Td>
                      </TableRow>
                    ))}
                    {(customer.orders ?? []).length === 0 ? (
                      <TableRow>
                        <Td colSpan={4} className="py-6 text-center text-xs text-muted-foreground">
                          {t("orders_empty")}
                        </Td>
                      </TableRow>
                    ) : null}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        ) : null}

        {/* Block/unblock confirmation */}
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent className="max-w-sm rounded-sm">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display text-xl">
                {blocked
                  ? lang === "bn"
                    ? "পুনরায় সক্রিয় করবেন?"
                    : "Unblock this customer?"
                  : lang === "bn"
                    ? "অবরুদ্ধ করবেন?"
                    : "Block this customer?"}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm">
                {blocked
                  ? lang === "bn"
                    ? "কাস্টমার আবার অর্ডার করতে পারবেন।"
                    : "The customer will be able to sign in and order again."
                  : lang === "bn"
                    ? "কাস্টমার সাইন ইন বা অর্ডার করতে পারবেন না।"
                    : "The customer will no longer be able to sign in or place orders."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="h-10 rounded-sm">{t("cancel")}</AlertDialogCancel>
              <AlertDialogAction
                className={`h-10 rounded-sm ${
                  blocked
                    ? "bg-gold text-[#14110b] hover:bg-gold-deep hover:text-[#f2ede2]"
                    : "bg-destructive text-white hover:bg-destructive/90"
                }`}
                onClick={() => void setStatus(blocked ? "ACTIVE" : "BLOCKED")}
              >
                {t("confirm")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminCustomers() {
  const t = useT();
  const lang = useLangValue();
  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search, 400);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{
    customers: CustomerRow[];
    total: number;
    page: number;
    pageSize: number;
    pages: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailId, setDetailId] = useState<string | null>(null);

  function load() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page) });
    if (q.trim()) params.set("q", q.trim());
    api<{ customers: CustomerRow[]; total: number; page: number; pageSize: number; pages: number }>(
      `/api/admin/customers?${params.toString()}`
    )
      .then((r) => setData(r))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
     
  }, [q, page]);

  return (
    <div>
      <SearchInput
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder={lang === "bn" ? "নাম, ইমেইল বা ফোন খুঁজুন" : "Search name, email or phone"}
        className="w-full max-w-sm"
      />

      <div className="mt-4 rounded-sm border border-border bg-card">
        {loading && !data ? (
          <TableSkeleton rows={8} />
        ) : (
          <Table className="min-w-[720px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <Th>{lang === "bn" ? "নাম" : "Name"}</Th>
                <Th>{t("email")}</Th>
                <Th>{t("phone")}</Th>
                <Th>{t("my_orders")}</Th>
                <Th>{lang === "bn" ? "মোট বিক্রয়" : "Total spent"}</Th>
                <Th>Status</Th>
                <Th>{t("member_since")}</Th>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.customers ?? []).map((c) => (
                <TableRow
                  key={c.id}
                  className="cursor-pointer"
                  onClick={() => setDetailId(c.id)}
                >
                  <Td className="font-medium">
                    <span className="flex items-center gap-2">
                      {c.name}
                      {c.status === "BLOCKED" ? (
                        <StatusBadge status="BLOCKED" />
                      ) : null}
                    </span>
                  </Td>
                  <Td className="text-muted-foreground">{c.email}</Td>
                  <Td className="font-mono text-[11px] text-muted-foreground">{c.phone ?? "—"}</Td>
                  <Td>{formatNumber(c.orderCount ?? 0, lang)}</Td>
                  <Td>{formatPrice(c.totalSpent ?? 0, lang)}</Td>
                  <Td>
                    <StatusBadge status={c.status} />
                  </Td>
                  <Td className="text-xs text-muted-foreground">{formatDate(c.createdAt, lang)}</Td>
                </TableRow>
              ))}
              {!loading && (data?.customers ?? []).length === 0 ? (
                <TableRow>
                  <Td colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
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

      <CustomerDetailDialog
        customerId={detailId}
        onClose={() => setDetailId(null)}
        onChanged={load}
      />
    </div>
  );
}
