// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin shared UI primitives
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { TableHead, TableCell } from "@/components/ui/table";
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
import { useLangValue } from "@/lib/stores";
import { cn } from "@/lib/format";

// ─── Types shared across the admin ───

export type AdminTab =
  | "overview"
  | "products"
  | "categories"
  | "collections"
  | "orders"
  | "returns"
  | "coupons"
  | "customers"
  | "reviews"
  | "messages"
  | "newsletter"
  | "cms"
  | "activity";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

/** Shared gold CTA styling — quiet luxury gold, small radius. */
export const GOLD_BTN =
  "bg-gold text-[#14110b] hover:bg-gold-deep hover:text-[#f2ede2]";

/** Extract a readable message from a thrown value (ApiError included). */
export function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : "Request failed";
}

// ─── Debounce ───

export function useDebouncedValue<T>(value: T, delay = 400): T {
  const [v, setV] = useState<T>(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return v;
}

// ─── Page head ───

export function AdminPageHead({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-3xl leading-tight md:text-4xl">{title}</h1>
        {subtitle ? (
          <p className="mt-1 text-xs tracking-wide text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

// ─── Stat card ───

export function StatCard({
  label,
  value,
  icon,
  hint,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="relative rounded-sm border border-border bg-card p-4">
      <p className="pr-8 text-[11px] uppercase tracking-luxe text-muted-foreground">{label}</p>
      <div className="mt-2 font-display text-3xl leading-none">{value}</div>
      {hint ? <div className="mt-2 text-[11px] text-muted-foreground">{hint}</div> : null}
      {icon ? <div className="absolute top-4 right-4 text-gold">{icon}</div> : null}
    </div>
  );
}

// ─── Status badge (orders / payments / returns / customers) ───

const STATUS_META: Record<string, { en: string; bn: string; cls: string }> = {
  // order status
  PENDING: { en: "Pending", bn: "অপেক্ষমাণ", cls: "bg-muted text-muted-foreground border-transparent" },
  CONFIRMED: { en: "Confirmed", bn: "নিশ্চিত", cls: "border-gold/60 bg-transparent text-gold-deep" },
  PROCESSING: { en: "Processing", bn: "প্রক্রিয়াধীন", cls: "border-gold/60 bg-transparent text-gold-deep" },
  SHIPPED: { en: "Shipped", bn: "প্রেরিত", cls: "border-transparent bg-foreground text-background" },
  DELIVERED: { en: "Delivered", bn: "ডেলিভারড", cls: "border-transparent bg-gold text-[#14110b]" },
  CANCELLED: { en: "Cancelled", bn: "বাতিল", cls: "border-destructive/50 bg-transparent text-destructive" },
  // payment status
  AWAITING_VERIFICATION: { en: "Awaiting verification", bn: "যাচাইয়ের অপেক্ষায়", cls: "border-amber-500/60 bg-transparent text-amber-600" },
  PAID: { en: "Paid", bn: "পরিশোধিত", cls: "border-transparent bg-gold text-[#14110b]" },
  FAILED: { en: "Failed", bn: "ব্যর্থ", cls: "border-destructive/50 bg-transparent text-destructive" },
  REFUNDED: { en: "Refunded", bn: "ফেরত প্রদান", cls: "border-border bg-transparent text-muted-foreground" },
  // return status
  REQUESTED: { en: "Requested", bn: "আবেদনকৃত", cls: "border-amber-500/60 bg-transparent text-amber-600" },
  APPROVED: { en: "Approved", bn: "অনুমোদিত", cls: "border-gold/60 bg-transparent text-gold-deep" },
  REJECTED: { en: "Rejected", bn: "প্রত্যাখ্যাত", cls: "border-destructive/50 bg-transparent text-destructive" },
  COMPLETED: { en: "Completed", bn: "সম্পন্ন", cls: "border-transparent bg-gold text-[#14110b]" },
  // customer status
  ACTIVE: { en: "Active", bn: "সক্রিয়", cls: "border-gold/60 bg-transparent text-gold-deep" },
  BLOCKED: { en: "Blocked", bn: "অবরুদ্ধ", cls: "border-destructive/50 bg-transparent text-destructive" },
};

export function StatusBadge({ status }: { status: string }) {
  const lang = useLangValue();
  const meta = STATUS_META[status];
  const label = meta ? (lang === "bn" ? meta.bn : meta.en) : status;
  return (
    <Badge variant="outline" className={cn("text-[10px] uppercase tracking-wide", meta?.cls ?? "border-border text-muted-foreground")}>
      {label}
    </Badge>
  );
}

// ─── Payment method chip ───

const METHOD_META: Record<string, { code: string; en: string; bn: string }> = {
  COD: { code: "COD", en: "Cash on Delivery", bn: "ক্যাশ অন ডেলিভারি" },
  ONLINE_BKASH: { code: "BKASH", en: "bKash", bn: "বিকাশ" },
  ONLINE_SSLCOMMERZ: { code: "SSL", en: "Card · SSLCommerz", bn: "কার্ড" },
  BANK_TRANSFER: { code: "BANK", en: "Bank Transfer", bn: "ব্যাংক" },
};

export function MethodChip({ method }: { method: string }) {
  const lang = useLangValue();
  const m = METHOD_META[method] ?? { code: method.toUpperCase(), en: method, bn: method };
  return (
    <span
      title={lang === "bn" ? m.bn : m.en}
      className="inline-flex items-center rounded-sm border border-border px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground"
    >
      {m.code}
    </span>
  );
}

// ─── Confirm button (AlertDialog wrapper — no window.confirm) ───

export function ConfirmButton({
  onConfirm,
  children,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  triggerClassName,
}: {
  onConfirm: () => void;
  children: ReactNode;
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
  triggerClassName?: string;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <span className={triggerClassName}>{children}</span>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-sm rounded-sm">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-xl">{title}</AlertDialogTitle>
          {description ? (
            <AlertDialogDescription className="text-sm">{description}</AlertDialogDescription>
          ) : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-10 rounded-sm">Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className={cn(
              "h-10 rounded-sm",
              destructive ? "bg-destructive text-white hover:bg-destructive/90" : GOLD_BTN
            )}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── Field (label + control + hint/error) ───

export function Field({
  label,
  children,
  hint,
  error,
  className,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  error?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">{label}</p>
      {children}
      {error ? (
        <p className="text-[11px] text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-muted-foreground/80">{hint}</p>
      ) : null}
    </div>
  );
}

// ─── Table cells ───

export function Th({ className, ...props }: ComponentProps<typeof TableHead>) {
  return (
    <TableHead
      className={cn("bg-card text-[10px] font-medium uppercase tracking-luxe text-muted-foreground", className)}
      {...props}
    />
  );
}

export function Td({ className, ...props }: ComponentProps<typeof TableCell>) {
  return <TableCell className={cn("text-sm", className)} {...props} />;
}

// ─── Pagination ───

export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (p: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between gap-3">
      <Button
        variant="outline"
        size="sm"
        className="h-10 rounded-sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft className="size-4" />
        <span className="hidden sm:inline">Prev</span>
      </Button>
      <span className="text-[11px] uppercase tracking-luxe text-muted-foreground">
        Page {page} of {pages}
      </span>
      <Button
        variant="outline"
        size="sm"
        className="h-10 rounded-sm"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}

// ─── Search input ───

export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        className="h-10 rounded-sm pl-9"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder ?? "Search"}
      />
    </div>
  );
}

// ─── Skeleton rows for loading tables ───

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full rounded-sm" />
      ))}
    </div>
  );
}
