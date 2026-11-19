// ─────────────────────────────────────────────────────────────
// LUXEVA — Header (3-zone editorial nav, transparent-over-hero)
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  Search,
  Heart,
  User,
  ShoppingBag,
  Menu,
  Sun,
  Moon,
  ChevronDown,
  LogOut,
  Package,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Link, useHashRoute } from "@/components/router";
import { LuxImage } from "@/components/shared/lux-image";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useLang,
  useLangValue,
  useT,
  useCart,
  useAuth,
  useUI,
  useWishlist,
  useSettings,
} from "@/lib/stores";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/format";
import type { CategoryDTO, HeroSlide } from "@/lib/types";

const ANN_H = 36;

const FALLBACK_SLIDES: HeroSlide[] = [
  {
    image:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1600&auto=format&fit=crop",
    titleEn: "Éclat d'Or",
    titleBn: "একলা দর",
    subtitleEn: "Autumn/Winter 2025 — molten gold meets midnight wool.",
    subtitleBn: "শরৎ/শীত ২০২৫ — গলিত সোনার সাথে মধ্যরাতের উলের মিলন।",
    ctaEn: "Shop the Collection",
    ctaBn: "কালেকশন কিনুন",
    link: "/collection/eclat-dor",
  },
  {
    image:
      "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=1600&auto=format&fit=crop",
    titleEn: "The Art of Tailoring",
    titleBn: "টেইলরিংয়ের শিল্প",
    subtitleEn: "Sovereign tailoring for the contemporary gentleman.",
    subtitleBn: "সমসাময়িক ভদ্রলোকের জন্য সভরিন টেইলরিং।",
    ctaEn: "Discover Men",
    ctaBn: "পুরুষদের দেখুন",
    link: "/men",
  },
  {
    image:
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1600&auto=format&fit=crop",
    titleEn: "Ivory Reverie",
    titleBn: "আইভরি রেভারি",
    subtitleEn: "Weightless silk in every shade of dawn.",
    subtitleBn: "ভোরের প্রতিটি রঙে ওজনহীন সিল্ক।",
    ctaEn: "Discover Women",
    ctaBn: "মহিলাদের দেখুন",
    link: "/women",
  },
];

function useCategoryTree() {
  const [cats, setCats] = useState<CategoryDTO[]>([]);
  useEffect(() => {
    let alive = true;
    api<{ categories: CategoryDTO[] }>("/api/categories")
      .then((r) => {
        if (alive) setCats(r.categories ?? []);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  const childrenOf = (slug: string) =>
    cats.find((c) => c.slug === slug)?.children ?? [];
  return { childrenOf };
}

function NavTrigger({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="link-sweep px-4 py-2 text-[11px] font-medium uppercase tracking-luxe"
    >
      {label}
    </Link>
  );
}

function MegaPanel({
  children,
  wide = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="pointer-events-none absolute left-0 top-full z-50 translate-y-2 opacity-0 transition-all duration-300 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
      <div className="h-4 w-full" aria-hidden />
      <div
        className={cn(
          "border border-border bg-background text-foreground shadow-[0_40px_80px_-30px_rgba(10,8,4,0.35)]",
          wide ? "w-[560px]" : "w-[420px]"
        )}
      >
        {children}
      </div>
    </div>
  );
}

function CollectionPanel({
  to,
  allLabel,
  items,
  featureImage,
  featureLabel,
  featureLink,
}: {
  to: string;
  allLabel: string;
  items: { slug: string; name: string }[];
  featureImage: string;
  featureLabel: string;
  featureLink: string;
}) {
  return (
    <MegaPanel wide>
      <div className="grid grid-cols-[1fr_200px] gap-8 p-8">
        <div className="flex flex-col">
          <Link
            to={to}
            className="link-sweep py-2 text-[11px] font-semibold uppercase tracking-luxe text-gold"
          >
            {allLabel}
          </Link>
          <div className="my-3 h-px w-full bg-border" />
          <div className="grid grid-cols-2 gap-x-6">
            {items.map((c) => (
              <Link
                key={c.slug}
                to={`/shop?cat=${c.slug}`}
                className="link-sweep py-2 text-[12px] tracking-wide text-foreground/80 hover:text-foreground"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
        <Link to={featureLink} className="group/img block">
          <LuxImage
            src={featureImage}
            alt={featureLabel}
            wrapperClassName="aspect-[3/4]"
            className="img-cinema"
          />
          <p className="pt-3 text-[10px] uppercase tracking-luxe text-muted-foreground">
            {featureLabel}
          </p>
        </Link>
      </div>
    </MegaPanel>
  );
}

function ListPanel({
  to,
  allLabel,
  items,
}: {
  to: string;
  allLabel: string;
  items: { slug: string; name: string }[];
}) {
  return (
    <MegaPanel>
      <div className="p-8">
        <Link
          to={to}
          className="link-sweep py-2 text-[11px] font-semibold uppercase tracking-luxe text-gold"
        >
          {allLabel}
        </Link>
        <div className="my-3 h-px w-full bg-border" />
        <div className="flex flex-col">
          {items.map((c) => (
            <Link
              key={c.slug}
              to={`/shop?cat=${c.slug}`}
              className="link-sweep py-2 text-[12px] tracking-wide text-foreground/80 hover:text-foreground"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </div>
    </MegaPanel>
  );
}

function IconBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center bg-gold px-1 text-[9px] font-medium leading-none text-white">
      {count}
    </span>
  );
}

export default function Header() {
  const route = useHashRoute();
  const lang = useLangValue();
  const t = useT();
  const toggleLang = useLang((s) => s.toggle);

  const settings = useSettings((s) => s.settings);
  const cart = useCart((s) => s.cart);
  const setCartOpen = useCart((s) => s.setOpen);
  const wishlistCount = useWishlist((s) => s.ids.length);
  const customer = useAuth((s) => s.customer);
  const logout = useAuth((s) => s.logout);
  const setOpenAuth = useAuth((s) => s.setOpenAuth);
  const setSearchOpen = useUI((s) => s.setSearchOpen);
  const setMobileOpen = useUI((s) => s.setMobileMenuOpen);

  const { childrenOf } = useCategoryTree();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [annDismissed, setAnnDismissed] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      if (window.localStorage.getItem("luxeva-ann-dismissed") === "1")
        setAnnDismissed(true);
    } catch {
      /* private mode */
    }
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isHome = route.segments.length === 0;
  const slides = settings
    ? ((settings["hero.slides"] as HeroSlide[] | undefined) ?? FALLBACK_SLIDES)
    : FALLBACK_SLIDES;
  const feature = slides[0] ?? FALLBACK_SLIDES[0];

  // Announcement visibility must mirror announcement-bar.tsx for the offset
  const ann = settings
    ? (settings["site.announcement"] as { enabled?: boolean } | undefined)
    : undefined;
  const annVisible = ann ? ann.enabled !== false : true;
  const annH = mounted && annVisible && !annDismissed ? ANN_H : 0;

  const solid = !isHome || scrolled;
  const cartCount = cart?.count ?? 0;
  const catName = (c: CategoryDTO) => (lang === "bn" ? c.nameBn : c.nameEn);

  const womenChildren = childrenOf("women").map((c) => ({
    slug: c.slug,
    name: catName(c),
  }));
  const menChildren = childrenOf("men").map((c) => ({
    slug: c.slug,
    name: catName(c),
  }));
  const accChildren = childrenOf("accessories").map((c) => ({
    slug: c.slug,
    name: catName(c),
  }));
  const sbChildren = [...childrenOf("bags"), ...childrenOf("shoes")].map(
    (c) => ({ slug: c.slug, name: catName(c) })
  );

  const doLogout = async () => {
    await logout();
    toast.success(t("signed_out"));
  };

  return (
    <header
      className={cn(
        "z-40 w-full transition-[background-color,color,top,border-color] duration-500",
        isHome ? "fixed inset-x-0" : "sticky top-0",
        solid
          ? "border-b border-border bg-background/95 text-foreground backdrop-blur-md"
          : "border-b border-transparent text-ivory"
      )}
      style={isHome ? { top: scrolled ? 0 : annH } : undefined}
    >
      <div
        className={cn(
          "mx-auto grid h-16 max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center px-5 md:h-[72px] md:px-10",
          route.segments[0] === "admin" && "hidden"
        )}
      >
        {/* ── Left: hamburger (mobile) + nav (desktop) ── */}
        <div className="flex items-center">
          <button
            onClick={() => setMobileOpen(true)}
            aria-label={lang === "bn" ? "মেনু খুলুন" : "Open menu"}
            className="-ml-2 flex h-11 w-11 items-center justify-center lg:hidden"
          >
            <Menu className="h-5 w-5" strokeWidth={1.5} />
          </button>

          <nav
            aria-label={lang === "bn" ? "প্রধান মেনু" : "Primary"}
            className="hidden items-center lg:flex"
          >
            <NavTrigger to="/shop" label={t("nav_shop_all")} />

            <div className="group relative">
              <NavTrigger to="/women" label={t("nav_women")} />
              <CollectionPanel
                to="/women"
                allLabel={lang === "bn" ? "সব মহিলা" : "All Women"}
                items={womenChildren}
                featureImage={feature.image}
                featureLabel={lang === "bn" ? feature.titleBn : feature.titleEn}
                featureLink={feature.link}
              />
            </div>

            <div className="group relative">
              <NavTrigger to="/men" label={t("nav_men")} />
              <CollectionPanel
                to="/men"
                allLabel={lang === "bn" ? "সব পুরুষ" : "All Men"}
                items={menChildren}
                featureImage={feature.image}
                featureLabel={lang === "bn" ? feature.titleBn : feature.titleEn}
                featureLink={feature.link}
              />
            </div>

            <div className="group relative">
              <NavTrigger to="/accessories" label={t("nav_accessories")} />
              <ListPanel
                to="/accessories"
                allLabel={lang === "bn" ? "সব এক্সেসরিজ" : "All Accessories"}
                items={accChildren}
              />
            </div>

            <div className="group relative">
              <span className="flex cursor-default items-center gap-1 px-4 py-2 text-[11px] font-medium uppercase tracking-luxe">
                {t("nav_shoes_bags")}
                <ChevronDown className="h-3 w-3 opacity-60" strokeWidth={1.5} />
              </span>
              <ListPanel
                to="/shoes-bags"
                allLabel={lang === "bn" ? "সব জুতো ও ব্যাগ" : "All Shoes & Bags"}
                items={sbChildren}
              />
            </div>
          </nav>
        </div>

        {/* ── Center: wordmark ── */}
        <Link to="/" ariaLabel="LUXEVA — Home" className="group px-2 text-center">
          <span className="block font-display text-2xl leading-none tracking-[0.35em] transition-opacity group-hover:opacity-70 md:text-[26px]">
            LUXEVA
          </span>
          <span className="mt-1.5 hidden text-[8px] uppercase tracking-[0.3em] opacity-60 sm:block">
            EST. MMXIX — DHAKA · PARIS
          </span>
        </Link>

        {/* ── Right: icons ── */}
        <div className="flex items-center justify-end gap-0.5 md:gap-1">
          <button
            onClick={() => setSearchOpen(true)}
            aria-label={t("nav_search")}
            className="flex h-11 w-11 items-center justify-center transition-opacity hover:opacity-60"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </button>

          <Link
            to="/wishlist"
            ariaLabel={t("nav_wishlist")}
            className="relative hidden h-11 w-11 items-center justify-center transition-opacity hover:opacity-60 sm:flex"
          >
            <Heart className="h-[18px] w-[18px]" strokeWidth={1.5} />
            {mounted && <IconBadge count={wishlistCount} />}
          </Link>

          {customer ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={t("nav_account")}
                className="hidden h-11 w-11 items-center justify-center transition-opacity hover:opacity-60 sm:flex"
              >
                <User className="h-[18px] w-[18px]" strokeWidth={1.5} />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={14}
                className="w-60 rounded-none border-border p-0"
              >
                <DropdownMenuLabel className="border-b border-border px-5 py-4">
                  <p className="font-display text-lg leading-tight">
                    {customer.name}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {customer.email}
                  </p>
                </DropdownMenuLabel>
                <div className="p-1.5">
                  <Link to="/account" className="block">
                    <DropdownMenuItem className="cursor-pointer rounded-none px-3.5 py-2.5 text-[11px] uppercase tracking-luxe focus:bg-muted focus:text-gold">
                      <UserRound className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t("my_account")}
                    </DropdownMenuItem>
                  </Link>
                  <Link to="/account?tab=orders" className="block">
                    <DropdownMenuItem className="cursor-pointer rounded-none px-3.5 py-2.5 text-[11px] uppercase tracking-luxe focus:bg-muted focus:text-gold">
                      <Package className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {t("my_orders")}
                    </DropdownMenuItem>
                  </Link>
                  <DropdownMenuSeparator className="bg-border" />
                  <DropdownMenuItem
                    onClick={doLogout}
                    className="cursor-pointer rounded-none px-3.5 py-2.5 text-[11px] uppercase tracking-luxe focus:bg-muted focus:text-gold"
                  >
                    <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
                    {t("sign_out")}
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <button
              onClick={() => setOpenAuth("login")}
              aria-label={t("sign_in")}
              className="hidden h-11 w-11 items-center justify-center transition-opacity hover:opacity-60 sm:flex"
            >
              <User className="h-[18px] w-[18px]" strokeWidth={1.5} />
            </button>
          )}

          <button
            onClick={() => setCartOpen(true)}
            aria-label={t("nav_cart")}
            className="relative flex h-11 w-11 items-center justify-center transition-opacity hover:opacity-60"
          >
            <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} />
            {mounted && <IconBadge count={cartCount} />}
          </button>

          <button
            onClick={toggleLang}
            aria-label={lang === "bn" ? "ভাষা পরিবর্তন" : "Switch language"}
            title={lang === "bn" ? "English" : "বাংলা"}
            className="ml-1 hidden border border-current/30 px-2.5 py-1.5 text-[11px] tracking-luxe transition-colors hover:border-gold hover:text-gold md:block"
          >
            {lang === "en" ? "EN" : "বাংলা"}
          </button>

          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={
              !mounted ? "Toggle theme" : theme === "dark"
                ? lang === "bn"
                  ? "লাইট মোড"
                  : "Light mode"
                : lang === "bn"
                  ? "ডার্ক মোড"
                  : "Dark mode"
            }
            className="hidden h-11 w-11 items-center justify-center transition-opacity hover:opacity-60 md:flex"
          >
            {mounted && theme === "dark" ? (
              <Sun className="h-[18px] w-[18px]" strokeWidth={1.5} />
            ) : (
              <Moon className="h-[18px] w-[18px]" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
