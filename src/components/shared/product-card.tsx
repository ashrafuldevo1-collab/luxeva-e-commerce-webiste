"use client";

import { Heart, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import { useLang, useCart, useWishlist } from "@/lib/stores";
import { effectivePrice, discountPercent, formatPrice, cn } from "@/lib/format";
import type { ProductDTO } from "@/lib/types";

export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${rating}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={cn(
            "inline-block h-2.5 w-2.5 rotate-45 border",
            i <= Math.round(rating) ? "border-gold bg-gold" : "border-border"
          )}
        />
      ))}
    </span>
  );
}

/**
 * Editorial product card.
 * — image swap on hover, badges, wishlist heart, quick add (first variant)
 */
export function ProductCard({ product, priority = false }: { product: ProductDTO; priority?: boolean }) {
  const lang = useLang((s) => s.lang);
  const t = useLang((s) => s.t);
  const addItem = useCart((s) => s.addItem);
  const setCartOpen = useCart((s) => s.setOpen);
  const wishlistIds = useWishlist((s) => s.ids);
  const toggleWish = useWishlist((s) => s.toggle);

  const price = effectivePrice(product);
  const pct = discountPercent(product);
  const wished = wishlistIds.includes(product.id);
  const img1 = product.images[0]?.url ?? "";
  const img2 = product.images[1]?.url ?? img1;
  const name = lang === "bn" ? product.nameBn : product.nameEn;
  const totalStock = product.variants.reduce((a, v) => a + v.stock, 0);
  const soldOut = totalStock === 0;
  const firstVariant = product.variants[0];

  const quickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firstVariant || soldOut) return;
    try {
      await addItem({ productId: product.id, size: firstVariant.size, color: firstVariant.color, qty: 1 });
      setCartOpen(true);
    } catch {
      toast.error(t("error_generic"));
    }
  };

  const wish = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWish(product.id);
    toast.success(added ? t("add_to_wishlist") : t("removed_from_wishlist"), { description: name });
  };

  return (
    <div className="group relative">
      <Link to={`/product/${product.slug}`} className="block" ariaLabel={name}>
        <div className="relative">
          <LuxImage
            src={img1}
            alt={name}
            eager={priority}
            wrapperClassName="aspect-[3/4]"
            className="img-cinema group-hover:opacity-0"
          />
          {img2 && (
            <LuxImage
              src={img2}
              alt={name}
              wrapperClassName="aspect-[3/4] absolute inset-0"
              className="opacity-0 transition-opacity duration-700 group-hover:opacity-100"
            />
          )}

          <div className="absolute left-0 top-4 z-10 flex flex-col gap-1.5 items-start px-4">
            {pct > 0 && (
              <span className="bg-gold px-2.5 py-1 text-[10px] font-medium tracking-luxe text-white uppercase">
                −{pct}%
              </span>
            )}
            {product.isNew && pct === 0 && (
              <span className="bg-foreground px-2.5 py-1 text-[10px] font-medium tracking-luxe text-background uppercase">
                {t("new")}
              </span>
            )}
            {product.isLimited && (
              <span className="border border-gold bg-background/80 px-2.5 py-1 text-[10px] font-medium tracking-luxe text-gold uppercase backdrop-blur">
                {t("limited_edition")}
              </span>
            )}
            {product.isBestSeller && !product.isNew && pct === 0 && (
              <span className="border border-border bg-background/80 px-2.5 py-1 text-[10px] font-medium tracking-luxe uppercase backdrop-blur">
                {t("best_seller")}
              </span>
            )}
          </div>

          {soldOut && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/55 backdrop-blur-[1.5px]">
              <span className="border border-foreground/30 px-4 py-2 text-[11px] tracking-luxe uppercase">
                {t("out_of_stock")}
              </span>
            </div>
          )}

          <div className="absolute inset-x-0 bottom-0 z-10 flex translate-y-2 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
            <button
              onClick={quickAdd}
              disabled={soldOut}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 bg-background/90 py-3 text-[11px] tracking-luxe uppercase backdrop-blur transition-colors",
                soldOut ? "cursor-not-allowed text-muted-foreground" : "hover:bg-gold hover:text-white"
              )}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {soldOut ? t("out_of_stock") : t("add_to_cart")}
            </button>
          </div>
        </div>

        <div className="flex items-start justify-between gap-2 pt-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-lg leading-tight" title={name}>
              {name}
            </h3>
            <p className="mt-0.5 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              {lang === "bn"
                ? product.collection?.nameBn ?? product.category?.nameBn ?? ""
                : product.collection?.nameEn ?? product.category?.nameEn ?? ""}
            </p>
          </div>
          <div className="text-right">
            <p className="price-num text-sm font-medium">{formatPrice(price, lang)}</p>
            {pct > 0 && (
              <p className="price-num text-xs text-muted-foreground line-through">
                {formatPrice(product.price, lang)}
              </p>
            )}
          </div>
        </div>
        {product.ratingCount > 0 && (
          <div className="mt-1 flex items-center gap-2">
            <Stars rating={product.ratingAvg} />
            <span className="text-[11px] text-muted-foreground">({product.ratingCount})</span>
          </div>
        )}
      </Link>

      <button
        onClick={wish}
        aria-label={t("add_to_wishlist")}
        className={cn(
          "absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-background/80 backdrop-blur transition-all hover:scale-110",
          wished ? "text-gold" : "text-foreground/70"
        )}
      >
        <Heart className={cn("h-4 w-4", wished && "fill-gold")} />
      </button>
    </div>
  );
}
