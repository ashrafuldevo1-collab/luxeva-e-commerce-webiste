// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin coupons
// GET/POST/PATCH/DELETE /api/admin/coupons
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { formatDate, formatPrice } from "@/lib/format";
import type { CouponDTO } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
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
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import {
  ConfirmButton,
  Field,
  GOLD_BTN,
  TableSkeleton,
  Td,
  Th,
  errMsg,
} from "./admin-ui";

interface CouponForm {
  code: string;
  type: "PERCENT" | "FIXED";
  value: string;
  minOrder: string;
  maxUses: string;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
}

const EMPTY: CouponForm = {
  code: "",
  type: "PERCENT",
  value: "10",
  minOrder: "0",
  maxUses: "0",
  startsAt: "",
  expiresAt: "",
  isActive: true,
};

function toForm(c: CouponDTO): CouponForm {
  return {
    code: c.code,
    type: c.type,
    value: String(c.value),
    minOrder: String(c.minOrder ?? 0),
    maxUses: String(c.maxUses ?? 0),
    startsAt: c.startsAt ? c.startsAt.slice(0, 10) : "",
    expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : "",
    isActive: c.isActive,
  };
}

export default function AdminCoupons() {
  const t = useT();
  const lang = useLangValue();
  const [coupons, setCoupons] = useState<CouponDTO[] | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CouponDTO | null>(null);
  const [form, setForm] = useState<CouponForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  function load() {
    api<{ coupons: CouponDTO[] }>("/api/admin/coupons")
      .then((r) => setCoupons(r.coupons))
      .catch((e) => {
        setCoupons([]);
        toast.error(errMsg(e));
      });
  }

  useEffect(() => {
    load();
  }, []);

  function openNew() {
    setEditing(null);
    setForm(EMPTY);
    setDialogOpen(true);
  }

  function openEdit(c: CouponDTO) {
    setEditing(c);
    setForm(toForm(c));
    setDialogOpen(true);
  }

  async function save() {
    const code = form.code.trim().toUpperCase();
    if (!code) {
      toast.error(lang === "bn" ? "কোড আবশ্যক" : "Code is required");
      return;
    }
    if (!form.value || Number(form.value) <= 0) {
      toast.error(lang === "bn" ? "সঠিক মান দিন" : "Enter a valid value");
      return;
    }
    if (form.type === "PERCENT" && Number(form.value) > 100) {
      toast.error(lang === "bn" ? "শতাংশ ১০০-এর কম হতে হবে" : "Percent must be ≤ 100");
      return;
    }
    setSaving(true);
    const payload = {
      code,
      type: form.type,
      value: Number(form.value),
      minOrder: Number(form.minOrder) || 0,
      maxUses: Number(form.maxUses) || 0,
      startsAt: form.startsAt || null,
      expiresAt: form.expiresAt || null,
      isActive: form.isActive,
    };
    try {
      if (editing) {
        await api<{ coupon: CouponDTO }>(`/api/admin/coupons/${editing.id}`, {
          method: "PATCH",
          body: payload,
        });
        toast.success(lang === "bn" ? "হালনাগাদ হয়েছে" : "Coupon updated");
      } else {
        await api<{ coupon: CouponDTO }>("/api/admin/coupons", { method: "POST", body: payload });
        toast.success(lang === "bn" ? "কুপন তৈরি হয়েছে" : "Coupon created");
      }
      setDialogOpen(false);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(c: CouponDTO, v: boolean) {
    try {
      await api<{ coupon: CouponDTO }>(`/api/admin/coupons/${c.id}`, {
        method: "PATCH",
        body: { isActive: v },
      });
      setCoupons((prev) => (prev ?? []).map((x) => (x.id === c.id ? { ...x, isActive: v } : x)));
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  async function remove(c: CouponDTO) {
    try {
      await api(`/api/admin/coupons/${c.id}`, { method: "DELETE" });
      toast.success(lang === "bn" ? "মুছে ফেলা হয়েছে" : "Coupon deleted");
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  function valueLabel(c: CouponDTO): string {
    return c.type === "PERCENT" ? `${c.value}%` : formatPrice(c.value, lang);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {lang === "bn" ? "প্রোমো কোড ও ডিসকাউন্ট" : "Promo codes and discounts"}
        </p>
        <Button className={`h-10 rounded-sm ${GOLD_BTN}`} onClick={openNew}>
          <Plus className="size-4" />
          {lang === "bn" ? "নতুন কুপন" : "New Coupon"}
        </Button>
      </div>

      <div className="mt-4 rounded-sm border border-border bg-card">
        {!coupons ? (
          <TableSkeleton rows={5} />
        ) : (
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <Th>Code</Th>
                <Th>Type</Th>
                <Th>Value</Th>
                <Th>Min order</Th>
                <Th>Usage</Th>
                <Th>Window</Th>
                <Th>{lang === "bn" ? "সক্রিয়" : "Active"}</Th>
                <Th className="text-right"> </Th>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coupons.map((c) => (
                <TableRow key={c.id}>
                  <Td className="font-mono text-[12px] font-medium tracking-wide">{c.code}</Td>
                  <Td>
                    <Badge
                      variant="outline"
                      className="text-[10px] uppercase tracking-wide text-muted-foreground"
                    >
                      {c.type === "PERCENT" ? (lang === "bn" ? "শতাংশ" : "Percent") : lang === "bn" ? "নির্দিষ্ট" : "Fixed"}
                    </Badge>
                  </Td>
                  <Td>{valueLabel(c)}</Td>
                  <Td className="text-muted-foreground">{formatPrice(c.minOrder, lang)}</Td>
                  <Td>
                    {c.maxUses > 0 ? (
                      <span>
                        {c.usedCount}/{c.maxUses}
                      </span>
                    ) : (
                      <span title="Unlimited">∞</span>
                    )}
                  </Td>
                  <Td className="text-xs text-muted-foreground">
                    {formatDate(c.startsAt, lang)} — {formatDate(c.expiresAt, lang)}
                  </Td>
                  <Td>
                    <Switch
                      checked={c.isActive}
                      onCheckedChange={(v) => void toggleActive(c, v)}
                      aria-label={`Toggle ${c.code}`}
                    />
                  </Td>
                  <Td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-10 text-muted-foreground hover:text-foreground"
                        onClick={() => openEdit(c)}
                        aria-label={`Edit ${c.code}`}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <ConfirmButton
                        destructive
                        title={lang === "bn" ? "কুপন মুছবেন?" : "Delete coupon?"}
                        description={`${c.code} — ${lang === "bn" ? "এটি পুনরুদ্ধার করা যাবে না।" : "this cannot be undone."}`}
                        confirmLabel={t("delete")}
                        onConfirm={() => void remove(c)}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-10 text-muted-foreground hover:text-destructive"
                          aria-label={`Delete ${c.code}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </ConfirmButton>
                    </div>
                  </Td>
                </TableRow>
              ))}
              {coupons.length === 0 ? (
                <TableRow>
                  <Td colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                    {lang === "bn" ? "কোনো কুপন নেই" : "No coupons yet"}
                  </Td>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={(v) => (v ? undefined : setDialogOpen(false))}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto rounded-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editing
                ? lang === "bn"
                  ? "কুপন সম্পাদনা"
                  : "Edit Coupon"
                : lang === "bn"
                  ? "নতুন কুপন"
                  : "New Coupon"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Code">
              <Input
                className="h-10 rounded-sm font-mono uppercase"
                placeholder="LUXEVA10"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
              />
            </Field>
            <Field label="Type">
              <Select
                value={form.type}
                onValueChange={(v) => setForm((f) => ({ ...f, type: v as "PERCENT" | "FIXED" }))}
              >
                <SelectTrigger className="h-10 w-full rounded-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENT">{lang === "bn" ? "শতাংশ (%)" : "Percent (%)"}</SelectItem>
                  <SelectItem value="FIXED">{lang === "bn" ? "নির্দিষ্ট (৳)" : "Fixed (৳)"}</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field
              label={form.type === "PERCENT" ? "Value (%)" : "Value (৳)"}
            >
              <Input
                type="number"
                min={0}
                className="h-10 rounded-sm"
                value={form.value}
                onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
              />
            </Field>
            <Field label="Min order (৳)">
              <Input
                type="number"
                min={0}
                className="h-10 rounded-sm"
                value={form.minOrder}
                onChange={(e) => setForm((f) => ({ ...f, minOrder: e.target.value }))}
              />
            </Field>
            <Field
              label="Max uses"
              hint={lang === "bn" ? "০ = আনলিমিটেড" : "0 = unlimited"}
            >
              <Input
                type="number"
                min={0}
                className="h-10 rounded-sm"
                value={form.maxUses}
                onChange={(e) => setForm((f) => ({ ...f, maxUses: e.target.value }))}
              />
            </Field>
            <div className="hidden md:block" />
            <Field label={lang === "bn" ? "শুরু" : "Starts at"}>
              <Input
                type="date"
                className="h-10 rounded-sm"
                value={form.startsAt}
                onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
              />
            </Field>
            <Field label={lang === "bn" ? "শেষ" : "Expires at"}>
              <Input
                type="date"
                className="h-10 rounded-sm"
                value={form.expiresAt}
                onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
              />
            </Field>
            <label className="flex h-10 items-center justify-between rounded-sm border border-border px-3 text-sm md:col-span-2">
              <span>{lang === "bn" ? "সক্রিয়" : "Active"}</span>
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
                aria-label="Active"
              />
            </label>
          </div>
          <div className="mt-4 flex justify-end gap-3 border-t border-border pt-4">
            <Button variant="outline" className="h-10 rounded-sm" onClick={() => setDialogOpen(false)}>
              {t("cancel")}
            </Button>
            <Button className={`h-10 rounded-sm ${GOLD_BTN}`} disabled={saving} onClick={() => void save()}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : null}
              {t("save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
