// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin image upload (dropzone + compact button)
// POST /api/admin/upload (FormData field "file") → { url }
// ─────────────────────────────────────────────────────────────
"use client";

import { useRef, useState, type ReactNode } from "react";
import { Check, Copy, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/format";

async function uploadFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file");
  }
  const fd = new FormData();
  fd.append("file", file);
  const res = await api<{ url: string }>("/api/admin/upload", { method: "POST", formData: fd });
  return res.url;
}

/** Drop zone / click-to-pick uploader with preview + copy URL. */
export default function ImageUpload({
  onUploaded,
  label = "Upload image",
  className,
}: {
  onUploaded: (url: string) => void;
  label?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handle(file: File | undefined | null) {
    if (!file || busy) return;
    setBusy(true);
    try {
      const u = await uploadFile(file);
      setUrl(u);
      onUploaded(u);
      toast.success("Image uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function copy(u: string) {
    try {
      await navigator.clipboard.writeText(u);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Copy failed");
    }
  }

  return (
    <div className={className}>
      <div
        role="button"
        tabIndex={0}
        aria-label={label}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void handle(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-sm border border-dashed border-border px-4 py-6 text-center transition-colors hover:border-gold",
          drag && "border-gold bg-gold/5"
        )}
      >
        {busy ? (
          <Loader2 className="size-5 animate-spin text-gold" />
        ) : (
          <Upload className="size-5 text-muted-foreground" />
        )}
        <span className="text-[11px] uppercase tracking-luxe text-muted-foreground">
          {busy ? "Uploading…" : label}
        </span>
        <span className="text-[10px] text-muted-foreground/70">JPG · PNG · WEBP — drop or click</span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void handle(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {url ? (
        <div className="mt-2 flex items-center gap-2 rounded-sm border border-border bg-card px-3 py-2">
          <img src={url} alt="Uploaded" className="size-8 rounded-sm border border-border object-cover" />
          <code className="flex-1 truncate text-[11px] text-muted-foreground">{url}</code>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Copy URL"
            onClick={() => void copy(url)}
          >
            {copied ? <Check className="size-3.5 text-gold" /> : <Copy className="size-3.5" />}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** Compact upload button used inside CMS panes and dialogs. */
export function UploadButton({
  onUploaded,
  children,
}: {
  onUploaded: (url: string) => void;
  children?: ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handle(file: File | undefined | null) {
    if (!file || busy) return;
    setBusy(true);
    try {
      const u = await uploadFile(file);
      onUploaded(u);
      toast.success("Image uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-9 rounded-sm"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Upload className="size-3.5" />
        )}
        {children ?? "Upload"}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </>
  );
}
