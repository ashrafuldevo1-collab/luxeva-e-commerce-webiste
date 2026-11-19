// ─────────────────────────────────────────────────────────────
// LUXEVA — Cart drawer (right Sheet, free-shipping progress)
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect } from "react";
import { Minus, Plus, ShoppingBag, X } from "lucide-react";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useLangValue, useT, useCart } from "@/lib/stores";
import { formatPrice } from "@/lib/format";
import type { CartLineDTO } from "@/lib/types";

const FREE_SHIPPING_THRESHOLD = 50000;

function LineSkeleton() {
  return (
    <div className="flex gap-4 py-5">
      <div className="shimmer aspect-[3/4] w-20 shrink-0" />
      <div className="flex-1 space-y-3 py-1">
        <div className="shimmer h-4 w-3/4" />
        <div className="shimmer h-3 w-1/3" />
        <div className="shimmer h-8 w-28" />
      </div>
    </div>
  );
}

function CartLine({ line }: { line: CartLineDTO }) {
  const lang = useLangValue();
  const t = useT();
  const setQty = useCart((s) => s.setQty);
  const removeLine = useCart((s) => s.removeLine);
  const name = lang === "bn" ? line.product.nameBn : line.product.nameEn;
  const img = line.product.images[0]?.url ?? "";

  return (
    <div className="flex gap-4 border-b border-border/60 py-5">
      <Link
        to={`/product/${line.product.slug}`}
        className="block shrink-0"
        ariaLabel={name}
      >
        <LuxImage
          src={img}
          alt={name}
          wrapperClassName="aspect-[3/4] w-20"
          className="img-cinema"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-lg leading-tight">
              {name}
            </h3>
            <p className="mt-1 text-[11px] uppercase tracking-luxe text-muted-foreground">
              {t("size")} {line.size} · {t("color")} {line.color}
            </p>
          </div>
          <button
            onClick={() => removeLine(line.id)}
            aria-label={`${t("remove")} — ${name}`}
            className="flex h-8 w-8 items-center justify-center text-muted-foreground transition-colors hover:text-gold"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="mt-auto flex items-end justify-between pt-3">
          <div className="flex items-center border border-border">
            <button
              onClick={() => setQty(line.id, Math.max(1, line.qty - 1))}
              disabled={line.qty <= 1}
              aria-label={lang === "bn" ? "কমান" : "Decrease quantity"}
              className="flex h-9 w-9 items-center justify-center transition-colors hover:text-gold disabled:opacity-30"
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
            <span className="price-num w-8 text-center text-[13px]">
              {line.qty}
            </span>
            <button
              onClick={() => setQty(line.id, line.qty + 1)}
              aria-label={lang === "bn" ? "বাড়ান" : "Increase quantity"}
              className="flex h-9 w-9 items-center justify-center transition-colors hover:text-gold"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
          <p className="price-num text-sm font-medium">
            {formatPrice(line.lineTotal, lang)}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function CartDrawer() {
  const lang = useLangValue();
  const t = useT();
  const open = useCart((s) => s.open);
  const setOpen = useCart((s) => s.setOpen);
  const cart = useCart((s) => s.cart);
  const loading = useCart((s) => s.loading);
  const refresh = useCart((s) => s.refresh);

  useEffect(() => {
    if (open) refresh().catch(() => undefined);
  }, [open, refresh]);

  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const pct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 sm:max-w-md"
      >
        <SheetTitle className="border-b border-border px-6 py-5 font-display text-2xl font-normal tracking-wide">
          {t("cart_title")}
          {cart && items.length > 0 && (
            <span className="ml-3 align-middle text-[11px] tracking-luxe text-gold">
              ({cart.count})
            </span>
          )}
        </SheetTitle>

        {open && cart === null && loading ? (
          <div className="flex-1 overflow-y-auto px-6">
            <LineSkeleton />
            <LineSkeleton />
            <LineSkeleton />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <ShoppingBag className="h-10 w-10 text-gold/60" strokeWidth={1} />
            <h3 className="font-display text-3xl">{t("cart_empty")}</h3>
            <p className="max-w-xs text-sm text-muted-foreground">
              {t("cart_empty_hint")}
            </p>
            <Link
              to="/new"
              onClick={() => setOpen(false)}
              className="mt-2 bg-gold px-8 py-3.5 text-[11px] font-medium uppercase tracking-luxe text-white transition-colors hover:bg-gold-deep"
            >
              {t("nav_new")}
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 pb-6">
              {items.map((line) => (
                <CartLine key={line.id} line={line} />
              ))}
            </div>

            <div className="border-t border-border px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
              <div className="mb-4">
                <p className="mb-2 text-[11px] tracking-luxe text-muted-foreground">
                  {remaining > 0 ? (
                    <>
                      {lang === "bn" ? (
                        <>
                          ফ্রি শিপিংয়ের জন্য আরও{" "}
                          <span className="text-gold">
                            {formatPrice(remaining, lang)}
                          </span>{" "}
                          যোগ করুন
                        </>
                      ) : (
                        <>
                          Add{" "}
                          <span className="text-gold">
                            {formatPrice(remaining, lang)}
                          </span>{" "}
                          more for complimentary shipping
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      {lang === "bn"
                        ? "অভিনন্দন — ফ্রি শিপিং আনলক হয়েছে"
                        : "Complimentary shipping unlocked"}
                    </>
                  )}
                </p>
                <div className="h-px w-full bg-border">
                  <div
                    className="h-px bg-gold transition-all duration-700"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-baseline justify-between">
                <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                  {t("subtotal")}
                </p>
                <p className="price-num font-display text-2xl">
                  {formatPrice(subtotal, lang)}
                </p>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {t("checkout_note")}
              </p>

              <Link
                to="/checkout"
                onClick={() => setOpen(false)}
                className="mt-4 flex w-full items-center justify-center bg-gold px-8 py-4 text-[11px] font-medium uppercase tracking-luxe text-white transition-colors hover:bg-gold-deep"
              >
                {t("proceed_checkout")}
              </Link>
              <button
                onClick={() => setOpen(false)}
                className="link-sweep mt-3 w-full text-center text-[11px] uppercase tracking-luxe text-muted-foreground hover:text-gold"
              >
                {t("continue_shopping")}
              </button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
