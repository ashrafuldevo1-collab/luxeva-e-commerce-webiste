// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin website CMS
// GET /api/admin/settings, PUT /api/admin/settings (partial)
// Each section saves independently via PUT { settings: { key: value } }
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { cn } from "@/lib/format";
import type {
  AboutContent,
  Bilingual,
  CampaignItem,
  FAQItem,
  HeroSlide,
  LookbookItem,
  PolicyContent,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { GOLD_BTN, errMsg } from "./admin-ui";
import { UploadButton } from "./image-upload";

// ─── Sections ───

type SectionId =
  | "announcement"
  | "hero"
  | "banners"
  | "limited"
  | "lookbook"
  | "campaigns"
  | "about"
  | "contact"
  | "newsletterBlock"
  | "footer"
  | "seo"
  | "shipping"
  | "payment"
  | "faq"
  | "policies";

const SECTIONS: { id: SectionId; en: string; bn: string }[] = [
  { id: "announcement", en: "Announcement", bn: "ঘোষণা" },
  { id: "hero", en: "Hero Slides", bn: "হিরো স্লাইড" },
  { id: "banners", en: "Home Banners", bn: "হোম ব্যানার" },
  { id: "limited", en: "Limited & Story", bn: "লিমিটেড ও গল্প" },
  { id: "lookbook", en: "Lookbook", bn: "লুকবুক" },
  { id: "campaigns", en: "Campaigns", bn: "ক্যাম্পেইন" },
  { id: "about", en: "About Page", bn: "আমাদের গল্প" },
  { id: "contact", en: "Contact Info", bn: "যোগাযোগ" },
  { id: "newsletterBlock", en: "Newsletter Block", bn: "নিউজলেটার ব্লক" },
  { id: "footer", en: "Footer & Social", bn: "ফুটার ও সোশ্যাল" },
  { id: "seo", en: "SEO", bn: "এসইও" },
  { id: "shipping", en: "Shipping & Tax", bn: "শিপিং ও ভ্যাট" },
  { id: "payment", en: "Payment", bn: "পেমেন্ট" },
  { id: "faq", en: "FAQ", bn: "সাধারণ জিজ্ঞাসা" },
  { id: "policies", en: "Policies", bn: "পলিসি" },
];

const KEYS: Record<SectionId, string[]> = {
  announcement: ["site.announcement"],
  hero: ["hero.slides"],
  banners: ["home.newSeason", "home.menBanner", "home.womenBanner", "home.sectionHead"],
  limited: ["home.limited", "home.story"],
  lookbook: ["lookbook.items"],
  campaigns: ["campaigns.items"],
  about: ["about.content"],
  contact: ["contact.info"],
  newsletterBlock: ["newsletter.block"],
  footer: ["footer.about", "social.links"],
  seo: ["seo.meta"],
  shipping: ["shop.shipping", "shop.tax"],
  payment: ["payment.config"],
  faq: ["faq.items"],
  policies: ["policies.privacy", "policies.terms", "policies.returns"],
};

// ─── Defaults ───

const FOUR_VALUES = Array.from({ length: 4 }, () => ({
  titleEn: "",
  titleBn: "",
  descEn: "",
  descBn: "",
}));

const D: Record<string, unknown> = {
  "site.announcement": { enabled: false, text: { en: "", bn: "" } },
  "hero.slides": [] as HeroSlide[],
  "home.sectionHead": { newSeason: { en: "", bn: "" }, newSeasonSub: { en: "", bn: "" } },
  "home.newSeason": { image: "", collectionSlug: "" },
  "home.menBanner": { image: "", titleEn: "", titleBn: "", subEn: "", subBn: "", link: "" },
  "home.womenBanner": { image: "", titleEn: "", titleBn: "", subEn: "", subBn: "", link: "" },
  "home.limited": { image: "", titleEn: "", titleBn: "", subtitleEn: "", subtitleBn: "", link: "" },
  "home.story": { titleEn: "", titleBn: "", bodyEn: "", bodyBn: "", image: "" },
  "lookbook.items": [] as LookbookItem[],
  "campaigns.items": [] as CampaignItem[],
  "about.content": {
    heroImage: "",
    image2: "",
    titleEn: "",
    titleBn: "",
    bodyEn: "",
    bodyBn: "",
    values: FOUR_VALUES,
  } as AboutContent,
  "contact.info": { addressEn: "", addressBn: "", phone: "", email: "", hoursEn: "", hoursBn: "" },
  "footer.about": { en: "", bn: "" } as Bilingual,
  "social.links": {},
  "seo.meta": { titleEn: "", titleBn: "", descriptionEn: "", descriptionBn: "" },
  "shop.shipping": { standard: 60, express: 120, freeThreshold: 5000, noteEn: "", noteBn: "" },
  "shop.tax": { rate: 0 },
  "payment.config": {
    codEnabled: true,
    onlineEnabled: true,
    bkashNumber: "",
    bankInfo: "",
    instructionsEn: "",
    instructionsBn: "",
  },
  "newsletter.block": { titleEn: "", titleBn: "", bodyEn: "", bodyBn: "" },
  "faq.items": [] as FAQItem[],
  "policies.privacy": { bodyEn: "", bodyBn: "" } as PolicyContent,
  "policies.terms": { bodyEn: "", bodyBn: "" } as PolicyContent,
  "policies.returns": { bodyEn: "", bodyBn: "" } as PolicyContent,
};

function buildDrafts(settings: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(D)) {
    const v = settings[key];
    out[key] = v === undefined || v === null ? D[key] : v;
  }
  return out;
}

function moveItem<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const copy = [...arr];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

// ─── Small editors ───

function Bi({
  label,
  value,
  onChange,
  textarea,
  rows,
}: {
  label: string;
  value?: Bilingual;
  onChange: (v: Bilingual) => void;
  textarea?: boolean;
  rows?: number;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] uppercase tracking-luxe text-muted-foreground">{label}</p>
      <div className="grid gap-2 md:grid-cols-2">
        {textarea ? (
          <>
            <Textarea
              rows={rows ?? 3}
              placeholder="English"
              value={value?.en ?? ""}
              onChange={(e) => onChange({ en: e.target.value, bn: value?.bn ?? "" })}
            />
            <Textarea
              rows={rows ?? 3}
              placeholder="বাংলা"
              value={value?.bn ?? ""}
              onChange={(e) => onChange({ en: value?.en ?? "", bn: e.target.value })}
            />
          </>
        ) : (
          <>
            <Input
              className="h-10 rounded-sm"
              placeholder="English"
              value={value?.en ?? ""}
              onChange={(e) => onChange({ en: e.target.value, bn: value?.bn ?? "" })}
            />
            <Input
              className="h-10 rounded-sm"
              placeholder="বাংলা"
              value={value?.bn ?? ""}
              onChange={(e) => onChange({ en: value?.en ?? "", bn: e.target.value })}
            />
          </>
        )}
      </div>
    </div>
  );
}

function Pair({
  label,
  en,
  bn,
  onEn,
  onBn,
  textarea,
  rows,
}: {
  label: string;
  en: string;
  bn: string;
  onEn: (v: string) => void;
  onBn: (v: string) => void;
  textarea?: boolean;
  rows?: number;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] uppercase tracking-luxe text-muted-foreground">{label}</p>
      <div className="grid gap-2 md:grid-cols-2">
        {textarea ? (
          <>
            <Textarea rows={rows ?? 3} placeholder="English" value={en} onChange={(e) => onEn(e.target.value)} />
            <Textarea rows={rows ?? 3} placeholder="বাংলা" value={bn} onChange={(e) => onBn(e.target.value)} />
          </>
        ) : (
          <>
            <Input className="h-10 rounded-sm" placeholder="English" value={en} onChange={(e) => onEn(e.target.value)} />
            <Input className="h-10 rounded-sm" placeholder="বাংলা" value={bn} onChange={(e) => onBn(e.target.value)} />
          </>
        )}
      </div>
    </div>
  );
}

function Str({
  label,
  value,
  onChange,
  placeholder,
  textarea,
  rows,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  textarea?: boolean;
  rows?: number;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] uppercase tracking-luxe text-muted-foreground">{label}</p>
      {textarea ? (
        <Textarea
          rows={rows ?? 3}
          className="rounded-sm"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          className="h-10 rounded-sm"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}

function NumF({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] uppercase tracking-luxe text-muted-foreground">{label}</p>
      <Input
        type="number"
        className="h-10 rounded-sm"
        value={String(value)}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
      />
    </div>
  );
}

function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex h-10 items-center justify-between rounded-sm border border-border px-3 text-sm">
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  );
}

function ImgField({
  label,
  url,
  onChange,
}: {
  label: string;
  url: string;
  onChange: (u: string) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] uppercase tracking-luxe text-muted-foreground">{label}</p>
      <div className="flex items-start gap-3">
        <div className="size-16 shrink-0 overflow-hidden rounded-sm border border-border bg-muted">
          {url ? <img src={url} alt={label} className="size-full object-cover" /> : null}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <UploadButton onUploaded={onChange}>Upload</UploadButton>
          <Input
            className="h-9 rounded-sm text-xs"
            placeholder="/api/media/… or https://…"
            value={url}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Array panes ───

function HeroPane({
  slides,
  onChange,
}: {
  slides: HeroSlide[];
  onChange: (s: HeroSlide[]) => void;
}) {
  const lang = useLangValue();
  return (
    <div className="space-y-4">
      {slides.map((s, i) => (
        <div key={i} className="rounded-sm border border-border p-4">
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-luxe text-muted-foreground">
              Slide {i + 1}
            </span>
            <div className="ml-auto flex gap-1">
              <Button
                variant="outline"
                size="icon"
                className="size-9 rounded-sm"
                disabled={i === 0}
                onClick={() => onChange(moveItem(slides, i, -1))}
                aria-label="Move up"
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-9 rounded-sm"
                disabled={i === slides.length - 1}
                onClick={() => onChange(moveItem(slides, i, 1))}
                aria-label="Move down"
              >
                <ArrowDown className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-9 rounded-sm text-destructive"
                onClick={() => onChange(slides.filter((_, j) => j !== i))}
                aria-label="Remove slide"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <ImgField label={lang === "bn" ? "ছবি" : "Image"} url={s.image ?? ""} onChange={(u) => onChange(slides.map((x, j) => (j === i ? { ...x, image: u } : x)))} />
            <Str
              label="Link"
              value={s.link ?? ""}
              placeholder="/shop"
              onChange={(v) => onChange(slides.map((x, j) => (j === i ? { ...x, link: v } : x)))}
            />
            <Pair
              label="Title"
              en={s.titleEn ?? ""}
              bn={s.titleBn ?? ""}
              onEn={(v) => onChange(slides.map((x, j) => (j === i ? { ...x, titleEn: v } : x)))}
              onBn={(v) => onChange(slides.map((x, j) => (j === i ? { ...x, titleBn: v } : x)))}
            />
            <Pair
              label="Subtitle"
              en={s.subtitleEn ?? ""}
              bn={s.subtitleBn ?? ""}
              onEn={(v) => onChange(slides.map((x, j) => (j === i ? { ...x, subtitleEn: v } : x)))}
              onBn={(v) => onChange(slides.map((x, j) => (j === i ? { ...x, subtitleBn: v } : x)))}
            />
            <Pair
              label="CTA"
              en={s.ctaEn ?? ""}
              bn={s.ctaBn ?? ""}
              onEn={(v) => onChange(slides.map((x, j) => (j === i ? { ...x, ctaEn: v } : x)))}
              onBn={(v) => onChange(slides.map((x, j) => (j === i ? { ...x, ctaBn: v } : x)))}
            />
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        className="h-10 rounded-sm"
        onClick={() =>
          onChange([
            ...slides,
            {
              image: "",
              titleEn: "",
              titleBn: "",
              subtitleEn: "",
              subtitleBn: "",
              ctaEn: "",
              ctaBn: "",
              link: "/shop",
            },
          ])
        }
      >
        <Plus className="size-4" />
        {lang === "bn" ? "স্লাইড যোগ করুন" : "Add slide"}
      </Button>
    </div>
  );
}

function LookbookPane({
  items,
  onChange,
}: {
  items: LookbookItem[];
  onChange: (items: LookbookItem[]) => void;
}) {
  const lang = useLangValue();
  return (
    <div className="space-y-4">
      {items.map((it, i) => (
        <div key={i} className="rounded-sm border border-border p-4">
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-luxe text-muted-foreground">
              Look {i + 1}
            </span>
            <div className="ml-auto flex gap-1">
              <Button
                variant="outline"
                size="icon"
                className="size-9 rounded-sm"
                disabled={i === 0}
                onClick={() => onChange(moveItem(items, i, -1))}
                aria-label="Move up"
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-9 rounded-sm"
                disabled={i === items.length - 1}
                onClick={() => onChange(moveItem(items, i, 1))}
                aria-label="Move down"
              >
                <ArrowDown className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-9 rounded-sm text-destructive"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                aria-label="Remove look"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <ImgField
              label={lang === "bn" ? "ছবি" : "Image"}
              url={it.image ?? ""}
              onChange={(u) => onChange(items.map((x, j) => (j === i ? { ...x, image: u } : x)))}
            />
            <div className="space-y-4">
              <Pair
                label="Title"
                en={it.titleEn ?? ""}
                bn={it.titleBn ?? ""}
                onEn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, titleEn: v } : x)))}
                onBn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, titleBn: v } : x)))}
              />
              <Pair
                label="Tag"
                en={it.tagEn ?? ""}
                bn={it.tagBn ?? ""}
                onEn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, tagEn: v } : x)))}
                onBn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, tagBn: v } : x)))}
              />
            </div>
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        className="h-10 rounded-sm"
        onClick={() =>
          onChange([...items, { image: "", titleEn: "", titleBn: "", tagEn: "", tagBn: "" }])
        }
      >
        <Plus className="size-4" />
        {lang === "bn" ? "লুক যোগ করুন" : "Add look"}
      </Button>
    </div>
  );
}

function CampaignsPane({
  items,
  onChange,
}: {
  items: CampaignItem[];
  onChange: (items: CampaignItem[]) => void;
}) {
  const lang = useLangValue();
  return (
    <div className="space-y-4">
      {items.map((it, i) => (
        <div key={i} className="rounded-sm border border-border p-4">
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-luxe text-muted-foreground">
              Campaign {i + 1}
            </span>
            <div className="ml-auto flex gap-1">
              <Button
                variant="outline"
                size="icon"
                className="size-9 rounded-sm"
                disabled={i === 0}
                onClick={() => onChange(moveItem(items, i, -1))}
                aria-label="Move up"
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-9 rounded-sm"
                disabled={i === items.length - 1}
                onClick={() => onChange(moveItem(items, i, 1))}
                aria-label="Move down"
              >
                <ArrowDown className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-9 rounded-sm text-destructive"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                aria-label="Remove campaign"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <ImgField
              label={lang === "bn" ? "ছবি" : "Image"}
              url={it.image ?? ""}
              onChange={(u) => onChange(items.map((x, j) => (j === i ? { ...x, image: u } : x)))}
            />
            <div className="space-y-4">
              <Str
                label="Slug"
                value={it.slug ?? ""}
                placeholder="monsoon-edit-25"
                onChange={(v) => onChange(items.map((x, j) => (j === i ? { ...x, slug: v } : x)))}
              />
              <Str
                label="Year"
                value={it.year ?? ""}
                placeholder="2025"
                onChange={(v) => onChange(items.map((x, j) => (j === i ? { ...x, year: v } : x)))}
              />
            </div>
            <Pair
              label="Title"
              en={it.titleEn ?? ""}
              bn={it.titleBn ?? ""}
              onEn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, titleEn: v } : x)))}
              onBn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, titleBn: v } : x)))}
            />
            <Pair
              label="Description"
              en={it.descEn ?? ""}
              bn={it.descBn ?? ""}
              textarea
              rows={3}
              onEn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, descEn: v } : x)))}
              onBn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, descBn: v } : x)))}
            />
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        className="h-10 rounded-sm"
        onClick={() =>
          onChange([
            ...items,
            { slug: "", image: "", titleEn: "", titleBn: "", descEn: "", descBn: "", year: "" },
          ])
        }
      >
        <Plus className="size-4" />
        {lang === "bn" ? "ক্যাম্পেইন যোগ করুন" : "Add campaign"}
      </Button>
    </div>
  );
}

function FaqPane({ items, onChange }: { items: FAQItem[]; onChange: (items: FAQItem[]) => void }) {
  const lang = useLangValue();
  return (
    <div className="space-y-4">
      {items.map((it, i) => (
        <div key={i} className="rounded-sm border border-border p-4">
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-luxe text-muted-foreground">
              Q{i + 1}
            </span>
            <div className="ml-auto flex gap-1">
              <Button
                variant="outline"
                size="icon"
                className="size-9 rounded-sm"
                disabled={i === 0}
                onClick={() => onChange(moveItem(items, i, -1))}
                aria-label="Move up"
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-9 rounded-sm"
                disabled={i === items.length - 1}
                onClick={() => onChange(moveItem(items, i, 1))}
                aria-label="Move down"
              >
                <ArrowDown className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-9 rounded-sm text-destructive"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                aria-label="Remove question"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <Pair
              label="Question"
              en={it.qEn ?? ""}
              bn={it.qBn ?? ""}
              onEn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, qEn: v } : x)))}
              onBn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, qBn: v } : x)))}
            />
            <Pair
              label="Answer"
              en={it.aEn ?? ""}
              bn={it.aBn ?? ""}
              textarea
              rows={3}
              onEn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, aEn: v } : x)))}
              onBn={(v) => onChange(items.map((x, j) => (j === i ? { ...x, aBn: v } : x)))}
            />
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        className="h-10 rounded-sm"
        onClick={() => onChange([...items, { qEn: "", qBn: "", aEn: "", aBn: "" }])}
      >
        <Plus className="size-4" />
        {lang === "bn" ? "প্রশ্ন যোগ করুন" : "Add question"}
      </Button>
    </div>
  );
}

// ─── Main ───

export default function AdminCMS() {
  const t = useT();
  const lang = useLangValue();
  const [settings, setSettings] = useState<Record<string, unknown> | null>(null);
  const [drafts, setDrafts] = useState<Record<string, unknown> | null>(null);
  const [active, setActive] = useState<SectionId>("announcement");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    api<{ settings: Record<string, unknown> }>("/api/admin/settings")
      .then((r) => {
        if (!alive) return;
        setSettings(r.settings ?? {});
        setDrafts(buildDrafts(r.settings ?? {}));
      })
      .catch((e) => {
        if (!alive) return;
        setSettings({});
        setDrafts(buildDrafts({}));
        toast.error(errMsg(e));
      });
    return () => {
      alive = false;
    };
  }, []);

  function pick<T>(key: string): T {
    const v = drafts?.[key];
    return (v === undefined ? D[key] : v) as T;
  }

  function setKey(key: string, value: unknown) {
    setDrafts((d) => ({ ...(d ?? {}), [key]: value }));
  }

  const dirty = useMemo(() => {
    if (!settings || !drafts) return false;
    const pristine = buildDrafts(settings);
    return KEYS[active].some(
      (k) => JSON.stringify(drafts[k] ?? D[k]) !== JSON.stringify(pristine[k])
    );
  }, [settings, drafts, active]);

  async function saveSection() {
    if (!drafts) return;
    setSaving(true);
    const subset: Record<string, unknown> = {};
    for (const k of KEYS[active]) subset[k] = drafts[k];
    try {
      await api<{ settings: Record<string, unknown> }>("/api/admin/settings", {
        method: "PUT",
        body: { settings: subset },
      });
      setSettings((prev) => ({ ...(prev ?? {}), ...subset }));
      toast.success(t("saved"));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  if (!settings || !drafts) {
    return (
      <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
        <Skeleton className="h-96 rounded-sm" />
        <Skeleton className="h-96 rounded-sm" />
      </div>
    );
  }

  const sectionMeta = SECTIONS.find((s) => s.id === active);
  const announcement = pick<{ enabled: boolean; text: Bilingual }>("site.announcement");
  const slides = pick<HeroSlide[]>("hero.slides");
  const ns = pick<{ image: string; collectionSlug: string }>("home.newSeason");
  const men = pick<{ image: string; titleEn: string; titleBn: string; subEn: string; subBn: string; link: string }>("home.menBanner");
  const women = pick<{ image: string; titleEn: string; titleBn: string; subEn: string; subBn: string; link: string }>("home.womenBanner");
  const sectionHead = pick<{ newSeason: Bilingual; newSeasonSub: Bilingual }>("home.sectionHead");
  const limited = pick<{ image: string; titleEn: string; titleBn: string; subtitleEn: string; subtitleBn: string; link: string }>("home.limited");
  const story = pick<{ titleEn: string; titleBn: string; bodyEn: string; bodyBn: string; image: string }>("home.story");
  const lookbook = pick<LookbookItem[]>("lookbook.items");
  const campaigns = pick<CampaignItem[]>("campaigns.items");
  const about = pick<AboutContent>("about.content");
  const contact = pick<{ addressEn: string; addressBn: string; phone: string; email: string; hoursEn: string; hoursBn: string }>("contact.info");
  const newsletterBlock = pick<{ titleEn: string; titleBn: string; bodyEn: string; bodyBn: string }>("newsletter.block");
  const footerAbout = pick<Bilingual>("footer.about");
  const social = pick<Partial<Record<"instagram" | "facebook" | "x" | "youtube" | "pinterest" | "whatsapp", string>>>("social.links");
  const seo = pick<{ titleEn: string; titleBn: string; descriptionEn: string; descriptionBn: string }>("seo.meta");
  const shipping = pick<{ standard: number; express: number; freeThreshold: number; noteEn: string; noteBn: string }>("shop.shipping");
  const tax = pick<{ rate: number }>("shop.tax");
  const payment = pick<{ codEnabled: boolean; onlineEnabled: boolean; bkashNumber: string; bankInfo: string; instructionsEn: string; instructionsBn: string }>("payment.config");
  const faq = pick<FAQItem[]>("faq.items");
  const privacy = pick<PolicyContent>("policies.privacy");
  const terms = pick<PolicyContent>("policies.terms");
  const returnsPolicy = pick<PolicyContent>("policies.returns");

  const aboutValues =
    about.values && about.values.length >= 1
      ? about.values
      : (D["about.content"] as AboutContent).values;

  return (
    <div className="grid gap-6 lg:grid-cols-[210px_1fr]">
      {/* Section rail */}
      <nav
        aria-label="CMS sections"
        className="lux-scroll flex gap-1 overflow-x-auto rounded-sm border border-border bg-card p-2 lg:max-h-[70vh] lg:flex-col lg:overflow-y-auto"
      >
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActive(s.id)}
            aria-current={active === s.id ? "true" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center gap-2 rounded-sm px-3 text-[11px] uppercase tracking-luxe transition-colors",
              active === s.id
                ? "bg-gold/15 text-gold-deep"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {lang === "bn" ? s.bn : s.en}
          </button>
        ))}
      </nav>

      {/* Pane */}
      <div className="min-w-0">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">
              {sectionMeta ? (lang === "bn" ? sectionMeta.bn : sectionMeta.en) : ""}
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {dirty
                ? lang === "bn"
                  ? "অসংরক্ষিত পরিবর্তন আছে"
                  : "Unsaved changes"
                : lang === "bn"
                  ? "সংরক্ষিত"
                  : "All changes saved"}
            </p>
          </div>
          <Button
            className={`h-10 rounded-sm ${GOLD_BTN}`}
            disabled={saving || !dirty}
            onClick={() => void saveSection()}
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {lang === "bn" ? "সেকশন সংরক্ষণ" : "Save Section"}
          </Button>
        </div>

        <div className="space-y-8 rounded-sm border border-border bg-card p-5">
          {active === "announcement" ? (
            <>
              <SwitchRow
                label={lang === "bn" ? "ঘোষণা বার দেখান" : "Show announcement bar"}
                checked={announcement.enabled}
                onChange={(v) => setKey("site.announcement", { ...announcement, enabled: v })}
              />
              <Bi
                label={lang === "bn" ? "ঘোষণার লেখা" : "Announcement text"}
                value={announcement.text}
                onChange={(v) => setKey("site.announcement", { ...announcement, text: v })}
              />
            </>
          ) : null}

          {active === "hero" ? (
            <HeroPane slides={slides} onChange={(s) => setKey("hero.slides", s)} />
          ) : null}

          {active === "banners" ? (
            <>
              <section className="space-y-4">
                <p className="text-[11px] uppercase tracking-luxe text-gold-deep">
                  {lang === "bn" ? "নতুন সিজন ব্লক" : "New season block"}
                </p>
                <ImgField
                  label={lang === "bn" ? "ছবি" : "Image"}
                  url={ns.image}
                  onChange={(u) => setKey("home.newSeason", { ...ns, image: u })}
                />
                <Str
                  label="Collection slug"
                  value={ns.collectionSlug}
                  placeholder="autumn-25"
                  onChange={(v) => setKey("home.newSeason", { ...ns, collectionSlug: v })}
                />
              </section>
              <section className="space-y-4 border-t border-border pt-6">
                <p className="text-[11px] uppercase tracking-luxe text-gold-deep">
                  {lang === "bn" ? "পুরুষদের ব্যানার" : "Men banner"}
                </p>
                <ImgField label={lang === "bn" ? "ছবি" : "Image"} url={men.image} onChange={(u) => setKey("home.menBanner", { ...men, image: u })} />
                <Pair label="Title" en={men.titleEn} bn={men.titleBn} onEn={(v) => setKey("home.menBanner", { ...men, titleEn: v })} onBn={(v) => setKey("home.menBanner", { ...men, titleBn: v })} />
                <Pair label="Sub" en={men.subEn} bn={men.subBn} onEn={(v) => setKey("home.menBanner", { ...men, subEn: v })} onBn={(v) => setKey("home.menBanner", { ...men, subBn: v })} />
                <Str label="Link" value={men.link} placeholder="/shop/men" onChange={(v) => setKey("home.menBanner", { ...men, link: v })} />
              </section>
              <section className="space-y-4 border-t border-border pt-6">
                <p className="text-[11px] uppercase tracking-luxe text-gold-deep">
                  {lang === "bn" ? "মহিলাদের ব্যানার" : "Women banner"}
                </p>
                <ImgField label={lang === "bn" ? "ছবি" : "Image"} url={women.image} onChange={(u) => setKey("home.womenBanner", { ...women, image: u })} />
                <Pair label="Title" en={women.titleEn} bn={women.titleBn} onEn={(v) => setKey("home.womenBanner", { ...women, titleEn: v })} onBn={(v) => setKey("home.womenBanner", { ...women, titleBn: v })} />
                <Pair label="Sub" en={women.subEn} bn={women.subBn} onEn={(v) => setKey("home.womenBanner", { ...women, subEn: v })} onBn={(v) => setKey("home.womenBanner", { ...women, subBn: v })} />
                <Str label="Link" value={women.link} placeholder="/shop/women" onChange={(v) => setKey("home.womenBanner", { ...women, link: v })} />
              </section>
              <section className="space-y-4 border-t border-border pt-6">
                <p className="text-[11px] uppercase tracking-luxe text-gold-deep">
                  {lang === "bn" ? "সেকশন হেডিং" : "Section headings"}
                </p>
                <Bi label="New season heading" value={sectionHead.newSeason} onChange={(v) => setKey("home.sectionHead", { ...sectionHead, newSeason: v })} />
                <Bi label="New season subheading" value={sectionHead.newSeasonSub} onChange={(v) => setKey("home.sectionHead", { ...sectionHead, newSeasonSub: v })} />
              </section>
            </>
          ) : null}

          {active === "limited" ? (
            <>
              <section className="space-y-4">
                <p className="text-[11px] uppercase tracking-luxe text-gold-deep">
                  {lang === "bn" ? "লিমিটেড এডিশন ব্লক" : "Limited edition block"}
                </p>
                <ImgField label={lang === "bn" ? "ছবি" : "Image"} url={limited.image} onChange={(u) => setKey("home.limited", { ...limited, image: u })} />
                <Pair label="Title" en={limited.titleEn} bn={limited.titleBn} onEn={(v) => setKey("home.limited", { ...limited, titleEn: v })} onBn={(v) => setKey("home.limited", { ...limited, titleBn: v })} />
                <Pair label="Subtitle" en={limited.subtitleEn} bn={limited.subtitleBn} onEn={(v) => setKey("home.limited", { ...limited, subtitleEn: v })} onBn={(v) => setKey("home.limited", { ...limited, subtitleBn: v })} />
                <Str label="Link" value={limited.link} placeholder="/shop" onChange={(v) => setKey("home.limited", { ...limited, link: v })} />
              </section>
              <section className="space-y-4 border-t border-border pt-6">
                <p className="text-[11px] uppercase tracking-luxe text-gold-deep">
                  {lang === "bn" ? "গল্প ব্লক" : "Story block"}
                </p>
                <ImgField label={lang === "bn" ? "ছবি" : "Image"} url={story.image} onChange={(u) => setKey("home.story", { ...story, image: u })} />
                <Pair label="Title" en={story.titleEn} bn={story.titleBn} onEn={(v) => setKey("home.story", { ...story, titleEn: v })} onBn={(v) => setKey("home.story", { ...story, titleBn: v })} />
                <Pair label="Body" en={story.bodyEn} bn={story.bodyBn} textarea rows={6} onEn={(v) => setKey("home.story", { ...story, bodyEn: v })} onBn={(v) => setKey("home.story", { ...story, bodyBn: v })} />
              </section>
            </>
          ) : null}

          {active === "lookbook" ? (
            <LookbookPane items={lookbook} onChange={(items) => setKey("lookbook.items", items)} />
          ) : null}

          {active === "campaigns" ? (
            <CampaignsPane items={campaigns} onChange={(items) => setKey("campaigns.items", items)} />
          ) : null}

          {active === "about" ? (
            <>
              <div className="grid gap-6 md:grid-cols-2">
                <ImgField label="Hero image" url={about.heroImage ?? ""} onChange={(u) => setKey("about.content", { ...about, heroImage: u })} />
                <ImgField label="Second image" url={about.image2 ?? ""} onChange={(u) => setKey("about.content", { ...about, image2: u })} />
              </div>
              <Bi label="Title" value={{ en: about.titleEn ?? "", bn: about.titleBn ?? "" }} onChange={(v) => setKey("about.content", { ...about, titleEn: v.en, titleBn: v.bn })} />
              <Pair label="Body" en={about.bodyEn ?? ""} bn={about.bodyBn ?? ""} textarea rows={8} onEn={(v) => setKey("about.content", { ...about, bodyEn: v })} onBn={(v) => setKey("about.content", { ...about, bodyBn: v })} />
              <div className="space-y-4 border-t border-border pt-6">
                <p className="text-[11px] uppercase tracking-luxe text-gold-deep">
                  {lang === "bn" ? "মূল্যবোধ — ৪টি সারি" : "Values — 4 rows"}
                </p>
                {aboutValues.slice(0, 4).map((row, i) => (
                  <div key={i} className="rounded-sm border border-border p-3">
                    <p className="mb-3 text-[11px] uppercase tracking-luxe text-muted-foreground">
                      {lang === "bn" ? `মূল্যবোধ ${i + 1}` : `Value ${i + 1}`}
                    </p>
                    <div className="space-y-4">
                      <Pair
                        label="Title"
                        en={row.titleEn ?? ""}
                        bn={row.titleBn ?? ""}
                        onEn={(v) =>
                          setKey("about.content", {
                            ...about,
                            values: aboutValues.map((x, j) => (j === i ? { ...x, titleEn: v } : x)),
                          })
                        }
                        onBn={(v) =>
                          setKey("about.content", {
                            ...about,
                            values: aboutValues.map((x, j) => (j === i ? { ...x, titleBn: v } : x)),
                          })
                        }
                      />
                      <Pair
                        label="Description"
                        en={row.descEn ?? ""}
                        bn={row.descBn ?? ""}
                        textarea
                        rows={2}
                        onEn={(v) =>
                          setKey("about.content", {
                            ...about,
                            values: aboutValues.map((x, j) => (j === i ? { ...x, descEn: v } : x)),
                          })
                        }
                        onBn={(v) =>
                          setKey("about.content", {
                            ...about,
                            values: aboutValues.map((x, j) => (j === i ? { ...x, descBn: v } : x)),
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}

          {active === "contact" ? (
            <div className="grid gap-6 md:grid-cols-2">
              <Pair label="Address" en={contact.addressEn} bn={contact.addressBn} onEn={(v) => setKey("contact.info", { ...contact, addressEn: v })} onBn={(v) => setKey("contact.info", { ...contact, addressBn: v })} />
              <Str label="Phone" value={contact.phone} onChange={(v) => setKey("contact.info", { ...contact, phone: v })} />
              <Str label="Email" value={contact.email} onChange={(v) => setKey("contact.info", { ...contact, email: v })} />
              <Pair label="Hours" en={contact.hoursEn} bn={contact.hoursBn} onEn={(v) => setKey("contact.info", { ...contact, hoursEn: v })} onBn={(v) => setKey("contact.info", { ...contact, hoursBn: v })} />
            </div>
          ) : null}

          {active === "newsletterBlock" ? (
            <>
              <Pair label="Title" en={newsletterBlock.titleEn} bn={newsletterBlock.titleBn} onEn={(v) => setKey("newsletter.block", { ...newsletterBlock, titleEn: v })} onBn={(v) => setKey("newsletter.block", { ...newsletterBlock, titleBn: v })} />
              <Pair label="Body" en={newsletterBlock.bodyEn} bn={newsletterBlock.bodyBn} textarea rows={3} onEn={(v) => setKey("newsletter.block", { ...newsletterBlock, bodyEn: v })} onBn={(v) => setKey("newsletter.block", { ...newsletterBlock, bodyBn: v })} />
            </>
          ) : null}

          {active === "footer" ? (
            <>
              <Bi label={lang === "bn" ? "ফুটার পরিচিতি" : "Footer about"} value={footerAbout} textarea rows={4} onChange={(v) => setKey("footer.about", v)} />
              <div className="space-y-4 border-t border-border pt-6">
                <p className="text-[11px] uppercase tracking-luxe text-gold-deep">
                  {lang === "bn" ? "সোশ্যাল লিংক" : "Social links"}
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  {(
                    [
                      ["instagram", "Instagram"],
                      ["facebook", "Facebook"],
                      ["x", "X (Twitter)"],
                      ["youtube", "YouTube"],
                      ["pinterest", "Pinterest"],
                      ["whatsapp", "WhatsApp"],
                    ] as const
                  ).map(([k, label]) => (
                    <Str
                      key={k}
                      label={label}
                      value={social[k] ?? ""}
                      placeholder="https://…"
                      onChange={(v) => setKey("social.links", { ...social, [k]: v })}
                    />
                  ))}
                </div>
              </div>
            </>
          ) : null}

          {active === "seo" ? (
            <>
              <Pair label="Meta title" en={seo.titleEn} bn={seo.titleBn} onEn={(v) => setKey("seo.meta", { ...seo, titleEn: v })} onBn={(v) => setKey("seo.meta", { ...seo, titleBn: v })} />
              <Pair label="Meta description" en={seo.descriptionEn} bn={seo.descriptionBn} textarea rows={3} onEn={(v) => setKey("seo.meta", { ...seo, descriptionEn: v })} onBn={(v) => setKey("seo.meta", { ...seo, descriptionBn: v })} />
            </>
          ) : null}

          {active === "shipping" ? (
            <>
              <div className="grid gap-6 md:grid-cols-3">
                <NumF label={lang === "bn" ? "স্ট্যান্ডার্ড (৳)" : "Standard (৳)"} value={shipping.standard} onChange={(v) => setKey("shop.shipping", { ...shipping, standard: v })} />
                <NumF label={lang === "bn" ? "এক্সপ্রেস (৳)" : "Express (৳)"} value={shipping.express} onChange={(v) => setKey("shop.shipping", { ...shipping, express: v })} />
                <NumF label={lang === "bn" ? "ফ্রি শিপিং থ্রেশহোল্ড (৳)" : "Free threshold (৳)"} value={shipping.freeThreshold} onChange={(v) => setKey("shop.shipping", { ...shipping, freeThreshold: v })} />
              </div>
              <Pair label="Shipping note" en={shipping.noteEn} bn={shipping.noteBn} onEn={(v) => setKey("shop.shipping", { ...shipping, noteEn: v })} onBn={(v) => setKey("shop.shipping", { ...shipping, noteBn: v })} />
              <div className="border-t border-border pt-6">
                <NumF label={lang === "bn" ? "ভ্যাট রেট (%)" : "Tax rate (%)"} value={tax.rate} onChange={(v) => setKey("shop.tax", { rate: v })} />
              </div>
            </>
          ) : null}

          {active === "payment" ? (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <SwitchRow
                  label={lang === "bn" ? "ক্যাশ অন ডেলিভারি চালু" : "Cash on delivery enabled"}
                  checked={payment.codEnabled}
                  onChange={(v) => setKey("payment.config", { ...payment, codEnabled: v })}
                />
                <SwitchRow
                  label={lang === "bn" ? "অনলাইন পেমেন্ট চালু" : "Online payment enabled"}
                  checked={payment.onlineEnabled}
                  onChange={(v) => setKey("payment.config", { ...payment, onlineEnabled: v })}
                />
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <Str label="bKash number" value={payment.bkashNumber} placeholder="01XXXXXXXXX" onChange={(v) => setKey("payment.config", { ...payment, bkashNumber: v })} />
                <Str label="Bank info" value={payment.bankInfo} placeholder="Bank · A/C · Branch" onChange={(v) => setKey("payment.config", { ...payment, bankInfo: v })} />
              </div>
              <Pair label="Instructions" en={payment.instructionsEn} bn={payment.instructionsBn} textarea rows={4} onEn={(v) => setKey("payment.config", { ...payment, instructionsEn: v })} onBn={(v) => setKey("payment.config", { ...payment, instructionsBn: v })} />
            </>
          ) : null}

          {active === "faq" ? (
            <FaqPane items={faq} onChange={(items) => setKey("faq.items", items)} />
          ) : null}

          {active === "policies" ? (
            <>
              {(
                [
                  ["policies.privacy", privacy, "Privacy policy"],
                  ["policies.terms", terms, "Terms & conditions"],
                  ["policies.returns", returnsPolicy, "Return & refund policy"],
                ] as const
              ).map(([key, value, label]) => (
                <section key={key} className="space-y-4 border-t border-border pt-6 first:border-t-0 first:pt-0">
                  <p className="text-[11px] uppercase tracking-luxe text-gold-deep">{label}</p>
                  <Pair
                    label={lang === "bn" ? "মূল লেখা" : "Body"}
                    en={value.bodyEn ?? ""}
                    bn={value.bodyBn ?? ""}
                    textarea
                    rows={10}
                    onEn={(v) => setKey(key, { ...value, bodyEn: v })}
                    onBn={(v) => setKey(key, { ...value, bodyBn: v })}
                  />
                  <p className="text-[11px] text-muted-foreground/80">
                    {lang === "bn"
                      ? "ফাঁকা লাইন দিয়ে প্যারাগ্রাফ আলাদা করুন; বড় হাতের লাইন সাইটে উপশিরোনাম হবে।"
                      : "Separate paragraphs with blank lines; ALL-CAPS lines become subheads on the site."}
                  </p>
                </section>
              ))}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
