"use client";

import type { ReactNode } from "react";
import { Link } from "@/components/router";
import { cn } from "@/lib/format";

export function SectionHead({
  overline,
  title,
  linkHref,
  linkLabel,
  align = "left",
  className,
}: {
  overline?: string;
  title: string;
  linkHref?: string;
  linkLabel?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-10 flex flex-wrap items-end gap-4",
        align === "center" ? "flex-col items-center text-center" : "justify-between",
        className
      )}
    >
      <div>
        {overline && (
          <p className="mb-3 text-[11px] font-medium tracking-luxe-wide text-gold uppercase">
            {overline}
          </p>
        )}
        <h2 className="font-display text-4xl leading-tight md:text-5xl">{title}</h2>
      </div>
      {linkHref && linkLabel && (
        <Link
          to={linkHref}
          className="link-sweep text-[11px] font-medium tracking-luxe uppercase text-muted-foreground hover:text-gold"
        >
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}

export function LuxButton({
  children,
  onClick,
  variant = "solid",
  className,
  type = "button",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "solid" | "outline" | "gold";
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 px-8 py-3.5 text-[11px] font-medium tracking-luxe uppercase transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed",
        variant === "solid" && "bg-primary text-primary-foreground hover:opacity-90",
        variant === "gold" && "bg-gold text-white hover:bg-gold-deep",
        variant === "outline" && "border border-foreground/40 hover:border-gold hover:text-gold",
        className
      )}
    >
      {children}
    </button>
  );
}

export function EmptyState({
  icon,
  title,
  hint,
  action,
}: {
  icon?: ReactNode;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      {icon && <div className="text-gold">{icon}</div>}
      <h3 className="font-display text-3xl">{title}</h3>
      {hint && <p className="max-w-sm text-sm text-muted-foreground">{hint}</p>}
      {action}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center py-16", className)} role="status">
      <span className="h-8 w-8 animate-spin rounded-full border border-border border-t-gold" />
    </div>
  );
}

export function Bilingual({ en, bn, lang }: { en: string; bn: string; lang: "en" | "bn" }) {
  return <>{lang === "bn" ? bn : en}</>;
}
