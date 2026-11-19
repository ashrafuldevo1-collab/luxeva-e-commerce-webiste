// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin collections (card grid)
// GET/POST/PATCH/DELETE /api/admin/collections
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { slugify } from "@/lib/format";
import type { CollectionDTO } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ConfirmButton,
  Field,
  GOLD_BTN,
  errMsg,
} from "./admin-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { UploadButton } from "./image-upload";

interface ColForm {
  nameEn: string;
  nameBn: string;
  slug: string;
  subtitleEn: string;
  subtitleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  coverImage: string;
  year: string;
  season: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: string;
}

const EMPTY: ColForm = {
  nameEn: "",
  nameBn: "",
  slug: "",
  subtitleEn: "",
  subtitleBn: "",
  descriptionEn: "",
  descriptionBn: "",
  coverImage: "",
  year: "",
  season: "",
  isFeatured: false,
  isActive: true,
  sortOrder: "0",
};

function toForm(c: CollectionDTO): ColForm {
  return {
    nameEn: c.nameEn,
    nameBn: c.nameBn,
    slug: c.slug,
    subtitleEn: c.subtitleEn ?? "",
    subtitleBn: c.subtitleBn ?? "",
    descriptionEn: c.descriptionEn ?? "",
    descriptionBn: c.descriptionBn ?? "",
    coverImage: c.coverImage ?? "",
    year: c.year ?? "",
    season: c.season ?? "",
    isFeatured: c.isFeatured,
    isActive: c.isActive,
    sortOrder: String(c.sortOrder ?? 0),
  };
}

export default function AdminCollections() {
  const t = useT();
  const lang = useLangValue();
  const [cols, setCols] = useState<CollectionDTO[] | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CollectionDTO | null>(null);
  const [form, setForm] = useState<ColForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  function load() {
    api<{ collections: CollectionDTO[] }>("/api/admin/collections")
      .then((r) => setCols(r.collections))
      .catch((e) => {
        setCols([]);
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

  function openEdit(c: CollectionDTO) {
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
      subtitleEn: form.subtitleEn || null,
      subtitleBn: form.subtitleBn || null,
      descriptionEn: form.descriptionEn || null,
      descriptionBn: form.descriptionBn || null,
      coverImage: form.coverImage || null,
      year: form.year.trim() || null,
      season: form.season.trim() || null,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder) || 0,
    };
    try {
      if (editing) {
        await api<{ collection: CollectionDTO }>(`/api/admin/collections/${editing.id}`, {
          method: "PATCH",
          body: payload,
        });
        toast.success(lang === "bn" ? "হালনাগাদ হয়েছে" : "Collection updated");
      } else {
        await api<{ collection: CollectionDTO }>("/api/admin/collections", {
          method: "POST",
          body: payload,
        });
        toast.success(lang === "bn" ? "কালেকশন তৈরি হয়েছে" : "Collection created");
      }
      setDialogOpen(false);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  async function toggleFeatured(c: CollectionDTO, v: boolean) {
    try {
      await api<{ collection: CollectionDTO }>(`/api/admin/collections/${c.id}`, {
        method: "PATCH",
        body: { isFeatured: v },
      });
      setCols((prev) => (prev ?? []).map((x) => (x.id === c.id ? { ...x, isFeatured: v } : x)));
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  async function remove(c: CollectionDTO) {
    try {
      await api(`/api/admin/collections/${c.id}`, { method: "DELETE" });
      toast.success(lang === "bn" ? "মুছে ফেলা হয়েছে" : "Collection deleted");
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {lang === "bn" ? "মৌসুমি কালেকশন — কার্ড ভিউ" : "Seasonal collections — card view"}
        </p>
        <Button className={`h-10 rounded-sm ${GOLD_BTN}`} onClick={openNew}>
          <Plus className="size-4" />
          {lang === "bn" ? "নতুন কালেকশন" : "New Collection"}
        </Button>
      </div>

      {!cols ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-sm" />
          ))}
        </div>
      ) : cols.length === 0 ? (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          {lang === "bn" ? "কোনো কালেকশন নেই" : "No collections yet"}
        </p>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cols.map((c) => (
            <div key={c.id} className="overflow-hidden rounded-sm border border-border bg-card">
              <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                {c.coverImage ? (
                  <img
                    src={c.coverImage}
                    alt={c.nameEn}
                    className="size-full object-cover"
                  />
                ) : null}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-xl">
                      {lang === "bn" ? c.nameBn : c.nameEn}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {lang === "bn" ? c.subtitleBn || c.nameBn : c.subtitleEn || c.nameEn}
                    </p>
                  </div>
                  <Switch
                    checked={c.isFeatured}
                    onCheckedChange={(v) => void toggleFeatured(c, v)}
                    aria-label={`Toggle featured for ${c.nameEn}`}
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {c.year ? (
                    <Badge variant="outline" className="text-[10px] uppercase tracking-wide">
                      {c.year}
                    </Badge>
                  ) : null}
                  {c.season ? (
                    <Badge variant="outline" className="text-[10px] uppercase tracking-wide">
                      {c.season}
                    </Badge>
                  ) : null}
                  <Badge
                    variant="outline"
                    className={`text-[10px] uppercase tracking-wide ${
                      c.isActive ? "border-gold/60 text-gold-deep" : "border-border text-muted-foreground"
                    }`}
                  >
                    {c.isActive
                      ? lang === "bn"
                        ? "সক্রিয়"
                        : "Active"
                      : lang === "bn"
                        ? "লুকানো"
                        : "Hidden"}
                  </Badge>
                  <span className="ml-auto text-[11px] text-muted-foreground">
                    {c.productCount ?? 0} {lang === "bn" ? "পণ্য" : "products"}
                  </span>
                </div>
                <div className="mt-3 flex justify-end gap-1 border-t border-border pt-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-10 text-muted-foreground hover:text-foreground"
                    onClick={() => openEdit(c)}
                    aria-label={`Edit ${c.nameEn}`}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <ConfirmButton
                    destructive
                    title={lang === "bn" ? "কালেকশন মুছবেন?" : "Delete collection?"}
                    description={`${c.nameEn} — ${lang === "bn" ? "এটি পুনরুদ্ধার করা যাবে না।" : "this cannot be undone."}`}
                    confirmLabel={t("delete")}
                    onConfirm={() => void remove(c)}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-10 text-muted-foreground hover:text-destructive"
                      aria-label={`Delete ${c.nameEn}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </ConfirmButton>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={(v) => (v ? undefined : setDialogOpen(false))}>
        <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto rounded-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editing
                ? lang === "bn"
                  ? "কালেকশন সম্পাদনা"
                  : "Edit Collection"
                : lang === "bn"
                  ? "নতুন কালেকশন"
                  : "New Collection"}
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
            <Field label="Year">
              <Input
                className="h-10 rounded-sm"
                placeholder="2025"
                value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
              />
            </Field>
            <Field label="Subtitle (EN)">
              <Input
                className="h-10 rounded-sm"
                value={form.subtitleEn}
                onChange={(e) => setForm((f) => ({ ...f, subtitleEn: e.target.value }))}
              />
            </Field>
            <Field label="Subtitle (BN)">
              <Input
                className="h-10 rounded-sm"
                value={form.subtitleBn}
                onChange={(e) => setForm((f) => ({ ...f, subtitleBn: e.target.value }))}
              />
            </Field>
            <Field label="Season">
              <Input
                className="h-10 rounded-sm"
                placeholder="Autumn / Winter"
                value={form.season}
                onChange={(e) => setForm((f) => ({ ...f, season: e.target.value }))}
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
            <Field label="Description (EN)" className="md:col-span-2">
              <Textarea
                rows={3}
                className="rounded-sm"
                value={form.descriptionEn}
                onChange={(e) => setForm((f) => ({ ...f, descriptionEn: e.target.value }))}
              />
            </Field>
            <Field label="Description (BN)" className="md:col-span-2">
              <Textarea
                rows={3}
                className="rounded-sm"
                value={form.descriptionBn}
                onChange={(e) => setForm((f) => ({ ...f, descriptionBn: e.target.value }))}
              />
            </Field>

            <div className="md:col-span-2">
              <p className="mb-1.5 text-[11px] uppercase tracking-luxe text-muted-foreground">
                Cover image
              </p>
              <div className="flex items-start gap-3">
                <div className="size-16 shrink-0 overflow-hidden rounded-sm border border-border bg-muted">
                  {form.coverImage ? (
                    <img src={form.coverImage} alt="Cover" className="size-full object-cover" />
                  ) : null}
                </div>
                <div className="flex-1 space-y-2">
                  <UploadButton onUploaded={(u) => setForm((f) => ({ ...f, coverImage: u }))}>
                    {lang === "bn" ? "আপলোড" : "Upload"}
                  </UploadButton>
                  <Input
                    className="h-9 rounded-sm text-xs"
                    placeholder="/api/media/… or https://…"
                    value={form.coverImage}
                    onChange={(e) => setForm((f) => ({ ...f, coverImage: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <label className="flex h-10 items-center justify-between rounded-sm border border-border px-3 text-sm">
              <span>{lang === "bn" ? "হোমপেজে ফিচার্ড" : "Featured on home"}</span>
              <Switch
                checked={form.isFeatured}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isFeatured: v }))}
                aria-label="Featured"
              />
            </label>
            <label className="flex h-10 items-center justify-between rounded-sm border border-border px-3 text-sm">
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
