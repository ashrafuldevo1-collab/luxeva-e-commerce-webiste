// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin categories (tree table)
// GET/POST/PATCH/DELETE /api/admin/categories
// ─────────────────────────────────────────────────────────────
"use client";

import { Fragment, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { cn, slugify } from "@/lib/format";
import type { CategoryDTO } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { UploadButton } from "./image-upload";
import {
  ConfirmButton,
  Field,
  GOLD_BTN,
  TableSkeleton,
  Td,
  Th,
  errMsg,
} from "./admin-ui";

interface CatForm {
  nameEn: string;
  nameBn: string;
  slug: string;
  descriptionEn: string;
  descriptionBn: string;
  image: string;
  parentId: string;
  sortOrder: string;
  isActive: boolean;
}

const EMPTY: CatForm = {
  nameEn: "",
  nameBn: "",
  slug: "",
  descriptionEn: "",
  descriptionBn: "",
  image: "",
  parentId: "",
  sortOrder: "0",
  isActive: true,
};

function toForm(c: CategoryDTO): CatForm {
  return {
    nameEn: c.nameEn,
    nameBn: c.nameBn,
    slug: c.slug,
    descriptionEn: c.descriptionEn ?? "",
    descriptionBn: c.descriptionBn ?? "",
    image: c.image ?? "",
    parentId: c.parentId ?? "",
    sortOrder: String(c.sortOrder ?? 0),
    isActive: c.isActive,
  };
}

export default function AdminCategories() {
  const t = useT();
  const lang = useLangValue();
  const [cats, setCats] = useState<CategoryDTO[] | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryDTO | null>(null);
  const [form, setForm] = useState<CatForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  function load() {
    api<{ categories: CategoryDTO[] }>("/api/admin/categories")
      .then((r) => setCats(r.categories))
      .catch((e) => {
        setCats([]);
        toast.error(errMsg(e));
      });
  }

  useEffect(() => {
    load();
  }, []);

  // Normalize into nested tree (handles flat or nested payloads)
  const roots = (() => {
    const list = cats ?? [];
    if (list.some((c) => c.children && c.children.length > 0)) {
      return list.filter((c) => !c.parentId);
    }
    const byParent = new Map<string, CategoryDTO[]>();
    for (const c of list) {
      if (!c.parentId) continue;
      const arr = byParent.get(c.parentId) ?? [];
      arr.push(c);
      byParent.set(c.parentId, arr);
    }
    return list
      .filter((c) => !c.parentId)
      .map((r) => ({ ...r, children: byParent.get(r.id) ?? [] }));
  })();

  function openNew() {
    setEditing(null);
    setForm(EMPTY);
    setDialogOpen(true);
  }

  function openEdit(c: CategoryDTO) {
    setEditing(c);
    setForm(toForm(c));
    setDialogOpen(true);
  }

  async function save() {
    if (!form.nameEn.trim() || !form.nameBn.trim()) {
      toast.error(lang === "bn" ? "নাম (EN ও BN) আবশ্যক" : "Name (EN & BN) are required");
      return;
    }
    setSaving(true);
    const payload = {
      nameEn: form.nameEn.trim(),
      nameBn: form.nameBn.trim(),
      slug: form.slug.trim() || slugify(form.nameEn),
      descriptionEn: form.descriptionEn || null,
      descriptionBn: form.descriptionBn || null,
      image: form.image || null,
      parentId: form.parentId || null,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
    };
    try {
      if (editing) {
        await api<{ category: CategoryDTO }>(`/api/admin/categories/${editing.id}`, {
          method: "PATCH",
          body: payload,
        });
        toast.success(lang === "bn" ? "হালনাগাদ হয়েছে" : "Category updated");
      } else {
        await api<{ category: CategoryDTO }>("/api/admin/categories", {
          method: "POST",
          body: payload,
        });
        toast.success(lang === "bn" ? "ক্যাটাগরি তৈরি হয়েছে" : "Category created");
      }
      setDialogOpen(false);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(c: CategoryDTO, v: boolean) {
    try {
      await api<{ category: CategoryDTO }>(`/api/admin/categories/${c.id}`, {
        method: "PATCH",
        body: { isActive: v },
      });
      setCats((prev) =>
        (prev ?? []).map((x) => (x.id === c.id ? { ...x, isActive: v } : x))
      );
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  async function remove(c: CategoryDTO) {
    try {
      await api(`/api/admin/categories/${c.id}`, { method: "DELETE" });
      toast.success(lang === "bn" ? "মুছে ফেলা হয়েছে" : "Category deleted");
      load();
    } catch (e) {
      // Server returns 409 when the category still has products — surface it.
      toast.error(errMsg(e));
    }
  }

  const rootOptions = roots.filter((r) => r.id !== editing?.id);

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {lang === "bn"
            ? "প্যারেন্ট ও চাইল্ড ক্যাটাগরি — ট্রি ভিউ"
            : "Parent and child categories — tree view"}
        </p>
        <Button className={`h-10 rounded-sm ${GOLD_BTN}`} onClick={openNew}>
          <Plus className="size-4" />
          {lang === "bn" ? "নতুন ক্যাটাগরি" : "New Category"}
        </Button>
      </div>

      <div className="mt-4 rounded-sm border border-border bg-card">
        {!cats ? (
          <TableSkeleton rows={6} />
        ) : (
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <Th>{lang === "bn" ? "নাম" : "Name"}</Th>
                <Th>Slug</Th>
                <Th>{lang === "bn" ? "পণ্য" : "Products"}</Th>
                <Th>{lang === "bn" ? "ক্রম" : "Sort"}</Th>
                <Th>{lang === "bn" ? "সক্রিয়" : "Active"}</Th>
                <Th className="text-right"> </Th>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roots.map((r) => (
                <Fragment key={r.id}>
                  <TableRow>
                    <Td className="font-medium">{lang === "bn" ? r.nameBn : r.nameEn}</Td>
                    <Td className="font-mono text-[11px] text-muted-foreground">{r.slug}</Td>
                    <Td>{r.productCount ?? 0}</Td>
                    <Td>{r.sortOrder}</Td>
                    <Td>
                      <Switch
                        checked={r.isActive}
                        onCheckedChange={(v) => void toggleActive(r, v)}
                        aria-label={`Toggle ${r.nameEn}`}
                      />
                    </Td>
                    <Td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-10 text-muted-foreground hover:text-foreground"
                          onClick={() => openEdit(r)}
                          aria-label={`Edit ${r.nameEn}`}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <ConfirmButton
                          destructive
                          title={lang === "bn" ? "ক্যাটাগরি মুছবেন?" : "Delete category?"}
                          description={
                            lang === "bn"
                              ? "পণ্য থাকলে সার্ভার আটকাবে।"
                              : "If this category still has products, the server will refuse."
                          }
                          confirmLabel={t("delete")}
                          onConfirm={() => void remove(r)}
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-10 text-muted-foreground hover:text-destructive"
                            aria-label={`Delete ${r.nameEn}`}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </ConfirmButton>
                      </div>
                    </Td>
                  </TableRow>
                  {(r.children ?? []).map((ch) => (
                    <TableRow key={ch.id}>
                      <Td>
                        <div className="flex items-center gap-2 pl-4">
                          <span className="inline-block h-4 w-3 rounded-bl border-b border-l border-border" aria-hidden />
                          <span>{lang === "bn" ? ch.nameBn : ch.nameEn}</span>
                        </div>
                      </Td>
                      <Td className="font-mono text-[11px] text-muted-foreground">{ch.slug}</Td>
                      <Td>{ch.productCount ?? 0}</Td>
                      <Td>{ch.sortOrder}</Td>
                      <Td>
                        <Switch
                          checked={ch.isActive}
                          onCheckedChange={(v) => void toggleActive(ch, v)}
                          aria-label={`Toggle ${ch.nameEn}`}
                        />
                      </Td>
                      <Td className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-10 text-muted-foreground hover:text-foreground"
                            onClick={() => openEdit(ch)}
                            aria-label={`Edit ${ch.nameEn}`}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <ConfirmButton
                            destructive
                            title={lang === "bn" ? "ক্যাটাগরি মুছবেন?" : "Delete category?"}
                            description={
                              lang === "bn"
                                ? "পণ্য থাকলে সার্ভার আটকাবে।"
                                : "If this category still has products, the server will refuse."
                            }
                            confirmLabel={t("delete")}
                            onConfirm={() => void remove(ch)}
                          >
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-10 text-muted-foreground hover:text-destructive"
                              aria-label={`Delete ${ch.nameEn}`}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </ConfirmButton>
                        </div>
                      </Td>
                    </TableRow>
                  ))}
                </Fragment>
              ))}
              {roots.length === 0 ? (
                <TableRow>
                  <Td colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                    {lang === "bn" ? "কোনো ক্যাটাগরি নেই" : "No categories yet"}
                  </Td>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={(v) => (v ? undefined : setDialogOpen(false))}>
        <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto rounded-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editing
                ? lang === "bn"
                  ? "ক্যাটাগরি সম্পাদনা"
                  : "Edit Category"
                : lang === "bn"
                  ? "নতুন ক্যাটাগরি"
                  : "New Category"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Name (EN)">
              <Input
                className="h-10 rounded-sm"
                value={form.nameEn}
                onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))}
              />
            </Field>
            <Field label="Name (BN)">
              <Input
                className="h-10 rounded-sm"
                value={form.nameBn}
                onChange={(e) => setForm((f) => ({ ...f, nameBn: e.target.value }))}
              />
            </Field>
            <Field
              label="Slug"
              hint={form.slug.trim() ? undefined : `${lang === "bn" ? "অটো" : "Auto"}: ${slugify(form.nameEn) || "—"}`}
            >
              <Input
                className="h-10 rounded-sm"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              />
            </Field>
            <Field label={lang === "bn" ? "প্যারেন্ট" : "Parent"}>
              <Select
                value={form.parentId || "none"}
                onValueChange={(v) => setForm((f) => ({ ...f, parentId: v === "none" ? "" : v }))}
              >
                <SelectTrigger className="h-10 w-full rounded-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{lang === "bn" ? "রুট ক্যাটাগরি" : "Root (no parent)"}</SelectItem>
                  {rootOptions.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {lang === "bn" ? r.nameBn : r.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Description (EN)">
              <Textarea
                rows={2}
                className="rounded-sm"
                value={form.descriptionEn}
                onChange={(e) => setForm((f) => ({ ...f, descriptionEn: e.target.value }))}
              />
            </Field>
            <Field label="Description (BN)">
              <Textarea
                rows={2}
                className="rounded-sm"
                value={form.descriptionBn}
                onChange={(e) => setForm((f) => ({ ...f, descriptionBn: e.target.value }))}
              />
            </Field>
            <Field label={lang === "bn" ? "ক্রম" : "Sort order"}>
              <Input
                type="number"
                className="h-10 rounded-sm"
                value={form.sortOrder}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
              />
            </Field>
            <Field label={lang === "bn" ? "সক্রিয়" : "Active"}>
              <label className="flex h-10 items-center gap-3 text-sm">
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
                  aria-label="Active"
                />
                {form.isActive ? (lang === "bn" ? "সাইটে দৃশ্যমান" : "Visible on site") : lang === "bn" ? "লুকানো" : "Hidden"}
              </label>
            </Field>
            <div className="md:col-span-2">
              <p className="mb-1.5 text-[11px] uppercase tracking-luxe text-muted-foreground">
                {lang === "bn" ? "ছবি" : "Image"}
              </p>
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "size-16 shrink-0 overflow-hidden rounded-sm border border-border bg-muted",
                    !form.image && "flex items-center justify-center"
                  )}
                >
                  {form.image ? (
                    <img src={form.image} alt="Category" className="size-full object-cover" />
                  ) : null}
                </div>
                <div className="flex-1 space-y-2">
                  <UploadButton onUploaded={(u) => setForm((f) => ({ ...f, image: u }))}>
                    {lang === "bn" ? "আপলোড" : "Upload"}
                  </UploadButton>
                  <Input
                    className="h-9 rounded-sm text-xs"
                    placeholder="/api/media/… or https://…"
                    value={form.image}
                    onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                  />
                </div>
              </div>
            </div>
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
