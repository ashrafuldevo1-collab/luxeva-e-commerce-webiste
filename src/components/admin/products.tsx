// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin products
// GET/POST/PATCH/DELETE /api/admin/products
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { cn, formatNumber, formatPrice, slugify } from "@/lib/format";
import type {
  CategoryDTO,
  CollectionDTO,
  ProductDTO,
  ProductListResult,
  SpecItem,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import ImageUpload from "./image-upload";
import {
  ConfirmButton,
  Field,
  GOLD_BTN,
  Pagination,
  SearchInput,
  TableSkeleton,
  Td,
  Th,
  useDebouncedValue,
  errMsg,
} from "./admin-ui";

const PAGE_SIZE = 10;

// ─── Category helpers ───

function flattenCats(list: CategoryDTO[]): CategoryDTO[] {
  const out: CategoryDTO[] = [];
  for (const c of list) {
    out.push(c);
    for (const ch of c.children ?? []) out.push(ch);
  }
  return out;
}

function buildTree(list: CategoryDTO[]): CategoryDTO[] {
  const nested = list.some((c) => c.children && c.children.length > 0);
  if (nested) return list.filter((c) => !c.parentId);
  const roots = list.filter((c) => !c.parentId);
  const byParent = new Map<string, CategoryDTO[]>();
  for (const c of list) {
    if (!c.parentId) continue;
    const arr = byParent.get(c.parentId) ?? [];
    arr.push(c);
    byParent.set(c.parentId, arr);
  }
  return roots.map((r) => ({ ...r, children: byParent.get(r.id) ?? [] }));
}

// ─── Product form state ───

interface VSize {
  size: string;
  stock: string;
}
interface VColor {
  color: string;
  colorHex: string;
  sizes: VSize[];
}
interface ProductForm {
  nameEn: string;
  nameBn: string;
  slug: string;
  sku: string;
  shortDescEn: string;
  shortDescBn: string;
  descEn: string;
  descBn: string;
  materialEn: string;
  materialBn: string;
  price: string;
  salePrice: string;
  categoryId: string;
  collectionId: string;
  images: { url: string; altEn: string; altBn: string }[];
  variants: VColor[];
  specsEn: SpecItem[];
  specsBn: SpecItem[];
  featured: boolean;
  isNew: boolean;
  isBestSeller: boolean;
  isLimited: boolean;
  isActive: boolean;
}

const EMPTY_FORM: ProductForm = {
  nameEn: "",
  nameBn: "",
  slug: "",
  sku: "",
  shortDescEn: "",
  shortDescBn: "",
  descEn: "",
  descBn: "",
  materialEn: "",
  materialBn: "",
  price: "",
  salePrice: "",
  categoryId: "",
  collectionId: "",
  images: [],
  variants: [],
  specsEn: [],
  specsBn: [],
  featured: false,
  isNew: true,
  isBestSeller: false,
  isLimited: false,
  isActive: true,
};

function toForm(p: ProductDTO): ProductForm {
  const grouped = new Map<string, VColor>();
  for (const v of p.variants) {
    const row = grouped.get(v.color) ?? {
      color: v.color,
      colorHex: v.colorHex ?? "",
      sizes: [],
    };
    row.sizes.push({ size: v.size, stock: String(v.stock) });
    grouped.set(v.color, row);
  }
  return {
    nameEn: p.nameEn,
    nameBn: p.nameBn,
    slug: p.slug,
    sku: p.sku ?? "",
    shortDescEn: p.shortDescEn ?? "",
    shortDescBn: p.shortDescBn ?? "",
    descEn: p.descEn ?? "",
    descBn: p.descBn ?? "",
    materialEn: p.materialEn ?? "",
    materialBn: p.materialBn ?? "",
    price: String(p.price),
    salePrice: p.salePrice ? String(p.salePrice) : "",
    categoryId: p.categoryId,
    collectionId: p.collectionId ?? "",
    images: [...p.images]
      .sort((a, b) => a.sort - b.sort)
      .map((i) => ({ url: i.url, altEn: i.altEn ?? "", altBn: i.altBn ?? "" })),
    variants: Array.from(grouped.values()),
    specsEn: p.specsEn ? p.specsEn.map((s) => ({ ...s })) : [],
    specsBn: p.specsBn ? p.specsBn.map((s) => ({ ...s })) : [],
    featured: p.featured,
    isNew: p.isNew,
    isBestSeller: p.isBestSeller,
    isLimited: p.isLimited,
    isActive: p.isActive,
  };
}

const SIZE_PRESETS: { label: string; sizes: string[] }[] = [
  { label: "Clothing — XS, S, M, L, XL", sizes: ["XS", "S", "M", "L", "XL"] },
  { label: "Shoes (EU) — 36–44", sizes: ["36", "37", "38", "39", "40", "41", "42", "43", "44"] },
  { label: "One Size", sizes: ["One Size"] },
];

// ─── Variant color row ───

function VColorRow({
  row,
  onChange,
  onRemove,
}: {
  row: VColor;
  onChange: (r: VColor) => void;
  onRemove: () => void;
}) {
  const [newSize, setNewSize] = useState("");

  function addSize() {
    const s = newSize.trim();
    if (!s) return;
    if (row.sizes.some((x) => x.size.toLowerCase() === s.toLowerCase())) {
      toast.error("Size already exists in this colour");
      return;
    }
    onChange({ ...row, sizes: [...row.sizes, { size: s, stock: "0" }] });
    setNewSize("");
  }

  return (
    <div className="rounded-sm border border-border p-3">
      <div className="flex items-center gap-2">
        <span
          className="size-6 shrink-0 rounded-sm border border-border"
          style={{ backgroundColor: row.colorHex || "#e4ddcf" }}
          aria-hidden
        />
        <span className="text-sm font-medium">{row.color || "Unnamed colour"}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="ml-auto size-9 text-destructive"
          onClick={onRemove}
          aria-label="Remove colour"
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {row.sizes.map((s, i) => (
          <div
            key={s.size + i}
            className="flex items-center gap-1 rounded-sm border border-border bg-muted/40 px-2 py-1"
          >
            <span className="text-[11px] font-medium uppercase">{s.size}</span>
            <input
              type="number"
              min={0}
              value={s.stock}
              aria-label={`Stock for ${row.color} ${s.size}`}
              onChange={(e) => {
                const sizes = row.sizes.map((x, j) =>
                  j === i ? { ...x, stock: e.target.value } : x
                );
                onChange({ ...row, sizes });
              }}
              className="h-7 w-14 rounded-sm border border-border bg-card px-1 text-center text-[11px]"
            />
            <button
              type="button"
              onClick={() => onChange({ ...row, sizes: row.sizes.filter((_, j) => j !== i) })}
              className="flex size-6 items-center justify-center text-muted-foreground hover:text-destructive"
              aria-label={`Remove size ${s.size}`}
            >
              <X className="size-3" />
            </button>
          </div>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <Input
          className="h-9 w-28 text-xs"
          placeholder="Add size"
          value={newSize}
          onChange={(e) => setNewSize(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addSize();
            }
          }}
        />
        <Button type="button" variant="outline" size="sm" className="h-9" onClick={addSize}>
          <Plus className="size-3.5" /> Size
        </Button>
      </div>
    </div>
  );
}

// ─── Spec rows editor ───

function SpecRows({ rows, onChange }: { rows: SpecItem[]; onChange: (r: SpecItem[]) => void }) {
  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={i} className="flex gap-2">
          <Input
            className="h-9 flex-1 rounded-sm"
            placeholder="Label"
            value={r.label}
            onChange={(e) =>
              onChange(rows.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))
            }
          />
          <Input
            className="h-9 flex-[2] rounded-sm"
            placeholder="Value"
            value={r.value}
            onChange={(e) =>
              onChange(rows.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))
            }
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 text-destructive"
            onClick={() => onChange(rows.filter((_, j) => j !== i))}
            aria-label="Remove spec row"
          >
            <X className="size-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-9 rounded-sm"
        onClick={() => onChange([...rows, { label: "", value: "" }])}
      >
        <Plus className="size-3.5" /> Add row
      </Button>
    </div>
  );
}

// ─── Product form dialog ───

function ProductFormDialog({
  open,
  onClose,
  product,
  cats,
  cols,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  product: ProductDTO | null;
  cats: CategoryDTO[];
  cols: CollectionDTO[];
  onSaved: () => void;
}) {
  const t = useT();
  const lang = useLangValue();
  const [tab, setTab] = useState("content");
  const [f, setF] = useState<ProductForm>(EMPTY_FORM);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [newColor, setNewColor] = useState({ name: "", hex: "#a98a4e" });

  useEffect(() => {
    if (!open) return;
    setF(product ? toForm(product) : EMPTY_FORM);
    setErrs({});
    setTab("content");
    setNewColor({ name: "", hex: "#a98a4e" });
  }, [open, product]);

  function set<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    setF((s) => ({ ...s, [key]: value }));
  }

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (!f.nameEn.trim()) e.nameEn = lang === "bn" ? "আবশ্যক" : "Required";
    if (!f.nameBn.trim()) e.nameBn = lang === "bn" ? "আবশ্যক" : "Required";
    if (!f.price || Number(f.price) <= 0) e.price = lang === "bn" ? "সঠিক মূল্য দিন" : "Enter a valid price";
    if (f.salePrice && Number(f.salePrice) >= Number(f.price))
      e.salePrice = lang === "bn" ? "সেল মূল্য কম হতে হবে" : "Sale price must be lower than price";
    if (!f.categoryId) e.categoryId = lang === "bn" ? "আবশ্যক" : "Required";
    if (f.images.length === 0) e.images = lang === "bn" ? "অন্তত একটি ছবি" : "At least one image is required";
    const variantCount = f.variants.reduce((n, c) => n + c.sizes.length, 0);
    if (variantCount === 0)
      e.variants = lang === "bn" ? "অন্তত একটি ভ্যারিয়েন্ট" : "At least one variant (colour + size) is required";
    return e;
  }

  async function save() {
    const e = validate();
    setErrs(e);
    if (Object.keys(e).length > 0) {
      if (e.images || e.variants) setTab(e.images ? "media" : "variants");
      return;
    }
    setSaving(true);
    const payload = {
      nameEn: f.nameEn.trim(),
      nameBn: f.nameBn.trim(),
      slug: f.slug.trim() || slugify(f.nameEn),
      sku: f.sku.trim() || undefined,
      shortDescEn: f.shortDescEn || null,
      shortDescBn: f.shortDescBn || null,
      descEn: f.descEn || null,
      descBn: f.descBn || null,
      materialEn: f.materialEn || null,
      materialBn: f.materialBn || null,
      specsEn: f.specsEn.filter((s) => s.label.trim() || s.value.trim()),
      specsBn: f.specsBn.filter((s) => s.label.trim() || s.value.trim()),
      price: Number(f.price),
      salePrice: f.salePrice ? Number(f.salePrice) : null,
      categoryId: f.categoryId,
      collectionId: f.collectionId || null,
      images: f.images.map((im) => ({ url: im.url, altEn: im.altEn || null, altBn: im.altBn || null })),
      variants: f.variants.flatMap((c) =>
        c.sizes.map((s) => ({
          size: s.size.trim(),
          color: c.color.trim(),
          colorHex: c.colorHex || null,
          stock: Number(s.stock) || 0,
        }))
      ),
      featured: f.featured,
      isNew: f.isNew,
      isBestSeller: f.isBestSeller,
      isLimited: f.isLimited,
      isActive: f.isActive,
    };
    try {
      if (product) {
        await api<{ product: ProductDTO }>(`/api/admin/products/${product.id}`, {
          method: "PATCH",
          body: payload,
        });
        toast.success(lang === "bn" ? "পণ্য হালনাগাদ হয়েছে" : "Product updated");
      } else {
        await api<{ product: ProductDTO }>("/api/admin/products", { method: "POST", body: payload });
        toast.success(lang === "bn" ? "পণ্য তৈরি হয়েছে" : "Product created");
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  }

  const parents = buildTree(cats);
  const totalStock = f.variants.reduce(
    (n, c) => n + c.sizes.reduce((m, s) => m + (Number(s.stock) || 0), 0),
    0
  );

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto rounded-sm lg:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {product ? t("admin_edit_product") : t("admin_new_product")}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full justify-start rounded-sm sm:w-auto">
            <TabsTrigger value="content" className="rounded-sm">
              {lang === "bn" ? "কনটেন্ট" : "Content"}
            </TabsTrigger>
            <TabsTrigger value="media" className="rounded-sm">
              {lang === "bn" ? "মিডিয়া" : "Media"}
            </TabsTrigger>
            <TabsTrigger value="variants" className="rounded-sm">
              {lang === "bn" ? "ভ্যারিয়েন্ট" : "Variants"}
            </TabsTrigger>
            <TabsTrigger value="specs" className="rounded-sm">
              {lang === "bn" ? "স্পেক ও ফ্ল্যাগ" : "Specs & Flags"}
            </TabsTrigger>
          </TabsList>

          {/* ── Content ── */}
          <TabsContent value="content" className="pt-2">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label={`Name (EN)`} error={errs.nameEn}>
                <Input className="h-10 rounded-sm" value={f.nameEn} onChange={(e) => set("nameEn", e.target.value)} />
              </Field>
              <Field label={`Name (BN)`} error={errs.nameBn}>
                <Input className="h-10 rounded-sm" value={f.nameBn} onChange={(e) => set("nameBn", e.target.value)} />
              </Field>
              <Field
                label="Slug"
                hint={f.slug.trim() ? undefined : `${lang === "bn" ? "অটো" : "Auto"}: ${slugify(f.nameEn) || "—"}`}
              >
                <Input className="h-10 rounded-sm" value={f.slug} onChange={(e) => set("slug", e.target.value)} placeholder="silk-wrap-dress" />
              </Field>
              <Field label="SKU">
                <Input className="h-10 rounded-sm" value={f.sku} onChange={(e) => set("sku", e.target.value)} placeholder="LXV-0000" />
              </Field>

              <Field label="Category" error={errs.categoryId}>
                <Select
                  value={f.categoryId || undefined}
                  onValueChange={(v) => set("categoryId", v)}
                >
                  <SelectTrigger className="h-10 w-full rounded-sm">
                    <SelectValue placeholder={lang === "bn" ? "ক্যাটাগরি নির্বাচন" : "Select category"} />
                  </SelectTrigger>
                  <SelectContent>
                    {parents.map((p) => (
                      <SelectGroup key={p.id}>
                        <SelectLabel>{lang === "bn" ? p.nameBn : p.nameEn}</SelectLabel>
                        <SelectItem value={p.id}>{lang === "bn" ? p.nameBn : p.nameEn}</SelectItem>
                        {(p.children ?? []).map((ch) => (
                          <SelectItem key={ch.id} value={ch.id}>
                            — {lang === "bn" ? ch.nameBn : ch.nameEn}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Collection">
                <Select
                  value={f.collectionId || "none"}
                  onValueChange={(v) => set("collectionId", v === "none" ? "" : v)}
                >
                  <SelectTrigger className="h-10 w-full rounded-sm">
                    <SelectValue placeholder={lang === "bn" ? "কালেকশন" : "Collection"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{lang === "bn" ? "নেই" : "None"}</SelectItem>
                    {cols.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {lang === "bn" ? c.nameBn : c.nameEn}
                        {c.year ? ` — ${c.year}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label={`Price (৳)`} error={errs.price}>
                <Input type="number" min={0} className="h-10 rounded-sm" value={f.price} onChange={(e) => set("price", e.target.value)} />
              </Field>
              <Field label={`Sale price (৳)`} error={errs.salePrice} hint={lang === "bn" ? "ঐচ্ছিক" : "Optional"}>
                <Input type="number" min={0} className="h-10 rounded-sm" value={f.salePrice} onChange={(e) => set("salePrice", e.target.value)} />
              </Field>

              <Field label="Short description (EN)" className="md:col-span-2">
                <Textarea rows={2} className="rounded-sm" value={f.shortDescEn} onChange={(e) => set("shortDescEn", e.target.value)} />
              </Field>
              <Field label="Short description (BN)" className="md:col-span-2">
                <Textarea rows={2} className="rounded-sm" value={f.shortDescBn} onChange={(e) => set("shortDescBn", e.target.value)} />
              </Field>
              <Field label="Description (EN)" className="md:col-span-2">
                <Textarea rows={5} className="rounded-sm" value={f.descEn} onChange={(e) => set("descEn", e.target.value)} />
              </Field>
              <Field label="Description (BN)" className="md:col-span-2">
                <Textarea rows={5} className="rounded-sm" value={f.descBn} onChange={(e) => set("descBn", e.target.value)} />
              </Field>
              <Field label="Material & care (EN)">
                <Textarea rows={2} className="rounded-sm" value={f.materialEn} onChange={(e) => set("materialEn", e.target.value)} />
              </Field>
              <Field label="Material & care (BN)">
                <Textarea rows={2} className="rounded-sm" value={f.materialBn} onChange={(e) => set("materialBn", e.target.value)} />
              </Field>
            </div>
          </TabsContent>

          {/* ── Media ── */}
          <TabsContent value="media" className="pt-2">
            {errs.images ? <p className="mb-3 text-[11px] text-destructive">{errs.images}</p> : null}
            <ImageUpload
              onUploaded={(url) => setF((s) => ({ ...s, images: [...s.images, { url, altEn: "", altBn: "" }] }))}
              label={lang === "bn" ? "গ্যালারিতে যোগ করুন" : "Add to gallery"}
            />
            {f.images.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {f.images.map((im, i) => (
                  <div key={`${im.url}-${i}`} className="rounded-sm border border-border p-2">
                    <img
                      src={im.url}
                      alt={im.altEn || "Product image"}
                      className="h-28 w-full rounded-sm border border-border object-cover"
                    />
                    <div className="mt-2 flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8 rounded-sm"
                        disabled={i === 0}
                        onClick={() =>
                          setF((s) => {
                            const arr = [...s.images];
                            [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
                            return { ...s, images: arr };
                          })
                        }
                        aria-label="Move earlier"
                      >
                        <ArrowLeft className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8 rounded-sm"
                        disabled={i === f.images.length - 1}
                        onClick={() =>
                          setF((s) => {
                            const arr = [...s.images];
                            [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
                            return { ...s, images: arr };
                          })
                        }
                        aria-label="Move later"
                      >
                        <ArrowRight className="size-3.5" />
                      </Button>
                      <span className="ml-auto text-[10px] text-muted-foreground">#{i + 1}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-sm text-destructive"
                        onClick={() => setF((s) => ({ ...s, images: s.images.filter((_, j) => j !== i) }))}
                        aria-label="Remove image"
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                    <Input
                      className="mt-2 h-8 rounded-sm text-xs"
                      placeholder="Alt (EN)"
                      value={im.altEn}
                      onChange={(e) =>
                        setF((s) => ({
                          ...s,
                          images: s.images.map((x, j) => (j === i ? { ...x, altEn: e.target.value } : x)),
                        }))
                      }
                    />
                    <Input
                      className="mt-1 h-8 rounded-sm text-xs"
                      placeholder="Alt (BN)"
                      value={im.altBn}
                      onChange={(e) =>
                        setF((s) => ({
                          ...s,
                          images: s.images.map((x, j) => (j === i ? { ...x, altBn: e.target.value } : x)),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </TabsContent>

          {/* ── Variants ── */}
          <TabsContent value="variants" className="pt-2">
            {errs.variants ? <p className="mb-3 text-[11px] text-destructive">{errs.variants}</p> : null}

            <div className="rounded-sm border border-border p-3">
              <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                {lang === "bn" ? "রঙ যোগ করুন" : "Add colour"}
              </p>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <div className="w-40">
                  <Input
                    className="h-9 rounded-sm text-xs"
                    placeholder="Colour name"
                    value={newColor.name}
                    onChange={(e) => setNewColor((c) => ({ ...c, name: e.target.value }))}
                  />
                </div>
                <input
                  type="color"
                  value={newColor.hex}
                  onChange={(e) => setNewColor((c) => ({ ...c, hex: e.target.value }))}
                  aria-label="Colour swatch"
                  className="h-9 w-12 cursor-pointer rounded-sm border border-border bg-card p-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-sm"
                  onClick={() => {
                    const name = newColor.name.trim();
                    if (!name) {
                      toast.error(lang === "bn" ? "রঙের নাম দিন" : "Enter a colour name");
                      return;
                    }
                    if (f.variants.some((c) => c.color.toLowerCase() === name.toLowerCase())) {
                      toast.error(lang === "bn" ? "রঙটি আছে" : "Colour already exists");
                      return;
                    }
                    set("variants", [...f.variants, { color: name, colorHex: newColor.hex, sizes: [] }]);
                    setNewColor({ name: "", hex: "#a98a4e" });
                  }}
                >
                  <Plus className="size-3.5" /> {lang === "bn" ? "যোগ" : "Add"}
                </Button>
              </div>
            </div>

            {f.variants.length > 0 ? (
              <div className="mt-3">
                <p className="mb-2 text-[11px] uppercase tracking-luxe text-muted-foreground">
                  {lang === "bn" ? "সাইজ প্রিসেট" : "Size presets"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {SIZE_PRESETS.map((p) => (
                    <Button
                      key={p.label}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-sm text-[11px]"
                      onClick={() => {
                        setF((s) => ({
                          ...s,
                          variants: s.variants.map((c) => {
                            const have = new Set(c.sizes.map((x) => x.size.toLowerCase()));
                            const add = p.sizes
                              .filter((sz) => !have.has(sz.toLowerCase()))
                              .map((sz) => ({ size: sz, stock: "0" }));
                            return { ...c, sizes: [...c.sizes, ...add] };
                          }),
                        }));
                      }}
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-3 space-y-3">
              {f.variants.map((c, i) => (
                <VColorRow
                  key={c.color + i}
                  row={c}
                  onChange={(r) => setF((s) => ({ ...s, variants: s.variants.map((x, j) => (j === i ? r : x)) }))}
                  onRemove={() => setF((s) => ({ ...s, variants: s.variants.filter((_, j) => j !== i) }))}
                />
              ))}
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              {lang === "bn" ? "মোট স্টক" : "Total stock"}:{" "}
              <span className={cn("font-medium", totalStock === 0 && "text-destructive")}>
                {formatNumber(totalStock, lang)}
              </span>
            </p>
          </TabsContent>

          {/* ── Specs & Flags ── */}
          <TabsContent value="specs" className="pt-2">
            <div className="space-y-6">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                    Specifications (EN)
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-sm text-[11px]"
                    onClick={() => set("specsBn", f.specsEn.map((s) => ({ ...s })))}
                  >
                    {lang === "bn" ? "EN → BN কপি" : "Copy EN → BN"}
                  </Button>
                </div>
                <SpecRows rows={f.specsEn} onChange={(r) => set("specsEn", r)} />
              </div>
              <Field label="Specifications (BN)">
                <SpecRows rows={f.specsBn} onChange={(r) => set("specsBn", r)} />
              </Field>

              <div>
                <p className="mb-3 text-[11px] uppercase tracking-luxe text-muted-foreground">
                  {lang === "bn" ? "ফ্ল্যাগ" : "Flags"}
                </p>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {(
                    [
                      { key: "featured", en: "Featured", bn: "বৈশিষ্ট্যযুক্ত" },
                      { key: "isNew", en: "New arrival", bn: "নতুন" },
                      { key: "isBestSeller", en: "Best seller", bn: "সেরা বিক্রেতা" },
                      { key: "isLimited", en: "Limited edition", bn: "লিমিটেড এডিশন" },
                      { key: "isActive", en: "Active (visible on site)", bn: "সক্রিয় (সাইটে দৃশ্যমান)" },
                    ] as const
                  ).map((fl) => (
                    <label
                      key={fl.key}
                      className="flex h-11 items-center justify-between rounded-sm border border-border px-3 text-sm"
                    >
                      <span>{lang === "bn" ? fl.bn : fl.en}</span>
                      <Switch
                        checked={f[fl.key]}
                        onCheckedChange={(v) => set(fl.key, v)}
                        aria-label={fl.en}
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <div className="mt-4 flex items-center justify-end gap-3 border-t border-border pt-4">
          {Object.keys(errs).length > 0 ? (
            <p className="mr-auto text-[11px] text-destructive">
              {lang === "bn" ? "ফর্মে ভুল আছে" : "Please fix the highlighted fields"}
            </p>
          ) : null}
          <Button variant="outline" className="h-10 rounded-sm" onClick={onClose} type="button">
            {t("cancel")}
          </Button>
          <Button className={`h-10 rounded-sm ${GOLD_BTN}`} onClick={() => void save()} disabled={saving} type="button">
            {saving ? <Loader2 className="size-4 animate-spin" /> : null}
            {t("save")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main list ───

export default function AdminProducts({
  categories,
  collections,
}: {
  categories?: CategoryDTO[];
  collections?: CollectionDTO[];
}) {
  const t = useT();
  const lang = useLangValue();

  const [cats, setCats] = useState<CategoryDTO[]>(categories ?? []);
  const [cols, setCols] = useState<CollectionDTO[]>(collections ?? []);
  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search, 400);
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [categoryId, setCategoryId] = useState("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ProductListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProductDTO | null>(null);

  useEffect(() => {
    if (categories) {
      setCats(categories);
      return;
    }
    let alive = true;
    api<{ categories: CategoryDTO[] }>("/api/admin/categories")
      .then((r) => alive && setCats(r.categories))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [categories]);

  useEffect(() => {
    if (collections) {
      setCols(collections);
      return;
    }
    let alive = true;
    api<{ collections: CollectionDTO[] }>("/api/admin/collections")
      .then((r) => alive && setCols(r.collections))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [collections]);

  function load() {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(PAGE_SIZE),
      status,
    });
    if (q.trim()) params.set("q", q.trim());
    if (categoryId !== "all") params.set("categoryId", categoryId);
    api<ProductListResult>(`/api/admin/products?${params.toString()}`)
      .then((r) => setData(r))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
     
  }, [q, status, categoryId, page]);

  async function toggleActive(p: ProductDTO, v: boolean) {
    try {
      await api<{ product: ProductDTO }>(`/api/admin/products/${p.id}`, {
        method: "PATCH",
        body: { isActive: v },
      });
      setData((d) =>
        d ? { ...d, products: d.products.map((x) => (x.id === p.id ? { ...x, isActive: v } : x)) } : d
      );
      toast.success(v ? (lang === "bn" ? "সক্রিয় করা হয়েছে" : "Activated") : lang === "bn" ? "নিষ্ক্রিয় করা হয়েছে" : "Deactivated");
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  async function remove(p: ProductDTO) {
    try {
      await api(`/api/admin/products/${p.id}`, { method: "DELETE" });
      toast.success(lang === "bn" ? "পণ্য মুছে ফেলা হয়েছে" : "Product deleted");
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  const flat = flattenCats(cats);

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder={lang === "bn" ? "নাম বা SKU খুঁজুন" : "Search name or SKU"}
            className="w-full max-w-xs"
          />
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v as "all" | "active" | "inactive");
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 w-36 rounded-sm" aria-label="Status filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{lang === "bn" ? "সব স্টেটাস" : "All status"}</SelectItem>
              <SelectItem value="active">{lang === "bn" ? "সক্রিয়" : "Active"}</SelectItem>
              <SelectItem value="inactive">{lang === "bn" ? "নিষ্ক্রিয়" : "Inactive"}</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={categoryId}
            onValueChange={(v) => {
              setCategoryId(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 w-44 rounded-sm" aria-label="Category filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{lang === "bn" ? "সব ক্যাটাগরি" : "All categories"}</SelectItem>
              {flat.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.parentId ? "— " : ""}
                  {lang === "bn" ? c.nameBn : c.nameEn}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          className={`h-10 rounded-sm ${GOLD_BTN}`}
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="size-4" />
          {t("admin_new_product")}
        </Button>
      </div>

      {/* Table */}
      <div className="mt-4 rounded-sm border border-border bg-card">
        {loading && !data ? (
          <TableSkeleton rows={PAGE_SIZE} />
        ) : (
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <Th>{lang === "bn" ? "পণ্য" : "Product"}</Th>
                <Th>SKU</Th>
                <Th>Price</Th>
                <Th>Stock</Th>
                <Th>Flags</Th>
                <Th>{lang === "bn" ? "সক্রিয়" : "Active"}</Th>
                <Th className="text-right"> </Th>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.products ?? []).map((p) => {
                const stock = p.variants.reduce((n, v) => n + v.stock, 0);
                return (
                  <TableRow key={p.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        {p.images[0] ? (
                          <img
                            src={p.images[0].url}
                            alt={p.images[0].altEn ?? p.nameEn}
                            className="size-11 rounded-sm border border-border object-cover"
                          />
                        ) : (
                          <div className="size-11 rounded-sm border border-border bg-muted" aria-hidden />
                        )}
                        <div className="min-w-0">
                          <p className="max-w-56 truncate text-sm font-medium">
                            {lang === "bn" ? p.nameBn : p.nameEn}
                          </p>
                          <p className="max-w-56 truncate text-[10px] text-muted-foreground">{p.nameBn}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="font-mono text-[11px] text-muted-foreground">{p.sku}</Td>
                    <Td>
                      {p.salePrice && p.salePrice < p.price ? (
                        <div>
                          <span className="text-sm">{formatPrice(p.salePrice, lang)}</span>
                          <span className="ml-1.5 text-[11px] text-muted-foreground line-through">
                            {formatPrice(p.price, lang)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm">{formatPrice(p.price, lang)}</span>
                      )}
                    </Td>
                    <Td>
                      <span
                        className={cn(
                          "text-sm",
                          stock <= 2 ? "text-destructive" : stock <= 4 ? "text-amber-600" : ""
                        )}
                      >
                        {formatNumber(stock, lang)}
                      </span>
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {p.featured ? (
                          <Badge variant="outline" className="px-1.5 text-[9px] uppercase tracking-wide">
                            {t("featured")}
                          </Badge>
                        ) : null}
                        {p.isNew ? (
                          <Badge variant="outline" className="px-1.5 text-[9px] uppercase tracking-wide">
                            {t("new")}
                          </Badge>
                        ) : null}
                        {p.isBestSeller ? (
                          <Badge variant="outline" className="px-1.5 text-[9px] uppercase tracking-wide">
                            {t("best_seller")}
                          </Badge>
                        ) : null}
                        {p.isLimited ? (
                          <Badge variant="outline" className="px-1.5 text-[9px] uppercase tracking-wide">
                            {t("limited_edition")}
                          </Badge>
                        ) : null}
                      </div>
                    </Td>
                    <Td>
                      <Switch
                        checked={p.isActive}
                        onCheckedChange={(v) => void toggleActive(p, v)}
                        aria-label={`Toggle active for ${p.nameEn}`}
                      />
                    </Td>
                    <Td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-10 text-muted-foreground hover:text-foreground"
                          onClick={() => {
                            setEditing(p);
                            setFormOpen(true);
                          }}
                          aria-label={`Edit ${p.nameEn}`}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <ConfirmButton
                          destructive
                          title={lang === "bn" ? "পণ্য মুছবেন?" : "Delete product?"}
                          description={
                            lang === "bn"
                              ? "এটি পুনরুদ্ধার করা যাবে না।"
                              : `“${p.nameEn}” will be permanently removed. This cannot be undone.`
                          }
                          confirmLabel={t("delete")}
                          onConfirm={() => void remove(p)}
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-10 text-muted-foreground hover:text-destructive"
                            aria-label={`Delete ${p.nameEn}`}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </ConfirmButton>
                      </div>
                    </Td>
                  </TableRow>
                );
              })}
              {!loading && (data?.products ?? []).length === 0 ? (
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

      <ProductFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        product={editing}
        cats={cats}
        cols={cols}
        onSaved={load}
      />
    </div>
  );
}
