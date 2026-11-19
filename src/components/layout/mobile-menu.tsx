// ─────────────────────────────────────────────────────────────
// LUXEVA — Mobile menu (Sheet from left, closes on navigate)
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, X } from "lucide-react";
import { Link } from "@/components/router";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  useLang,
  useLangValue,
  useT,
  useAuth,
  useUI,
} from "@/lib/stores";
import { cn } from "@/lib/format";
import type { TKey } from "@/lib/i18n";

const NAV: { to: string; key: TKey }[] = [
  { to: "/", key: "nav_home" },
  { to: "/shop", key: "nav_shop_all" },
  { to: "/new", key: "nav_new" },
  { to: "/women", key: "nav_women" },
  { to: "/men", key: "nav_men" },
  { to: "/accessories", key: "nav_accessories" },
  { to: "/shoes-bags", key: "nav_shoes_bags" },
  { to: "/collections", key: "nav_collections" },
  { to: "/lookbook", key: "nav_lookbook" },
  { to: "/campaigns", key: "nav_campaigns" },
  { to: "/about", key: "nav_about" },
  { to: "/contact", key: "nav_contact" },
  { to: "/faq", key: "nav_faq" },
  { to: "/track", key: "nav_track" },
];

export default function MobileMenu() {
  const lang = useLangValue();
  const t = useT();
  const toggleLang = useLang((s) => s.toggle);
  const open = useUI((s) => s.mobileMenuOpen);
  const setOpen = useUI((s) => s.setMobileMenuOpen);
  const customer = useAuth((s) => s.customer);
  const logout = useAuth((s) => s.logout);
  const setOpenAuth = useAuth((s) => s.setOpenAuth);
  const { theme, setTheme } = useTheme();

  // Close on any navigation
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, [open, setOpen]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="left"
        className="w-full gap-0 overflow-y-auto border-r-border p-0 sm:max-w-[400px] [&>button:last-child]:hidden"
      >
        <SheetTitle className="sr-only">
          {lang === "bn" ? "মেনু" : "Menu"}
        </SheetTitle>

        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <Link
            to="/"
            onClick={() => setOpen(false)}
            className="font-display text-xl tracking-[0.35em]"
          >
            LUXEVA
          </Link>
          <button
            onClick={() => setOpen(false)}
            aria-label={t("close")}
            className="flex h-11 w-11 items-center justify-center text-foreground/60 transition-colors hover:text-foreground"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        <nav aria-label={lang === "bn" ? "মোবাইল মেনু" : "Mobile"} className="flex flex-col px-6 pt-2">
          {NAV.map((item, i) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className="group flex items-baseline gap-4 border-b border-border/60 py-3.5"
            >
              <span className="w-6 text-[10px] tracking-luxe text-gold">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="font-display text-[26px] leading-snug transition-colors group-hover:text-gold">
                {t(item.key)}
              </span>
            </Link>
          ))}
        </nav>

        <div className="mt-auto px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8">
          <div className="mb-5 flex items-center gap-3">
            <button
              onClick={toggleLang}
              aria-label={lang === "bn" ? "ভাষা পরিবর্তন" : "Switch language"}
              title={lang === "bn" ? "English" : "বাংলা"}
              className="flex-1 border border-border px-4 py-3 text-[11px] tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold"
            >
              {lang === "en" ? "EN" : "বাংলা"}
            </button>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={
                theme === "dark"
                  ? lang === "bn"
                    ? "লাইট মোড"
                    : "Light mode"
                  : lang === "bn"
                    ? "ডার্ক মোড"
                    : "Dark mode"
              }
              className="flex h-[46px] w-[46px] items-center justify-center border border-border transition-colors hover:border-gold hover:text-gold"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>
          </div>

          {customer ? (
            <div className="flex flex-col gap-2">
              <p className="font-display text-xl">{customer.name}</p>
              <div className="flex gap-3">
                <Link
                  to="/account"
                  onClick={() => setOpen(false)}
                  className="flex-1 border border-border px-4 py-3 text-center text-[11px] uppercase tracking-luxe transition-colors hover:border-gold hover:text-gold"
                >
                  {t("my_account")}
                </Link>
                <button
                  onClick={() => {
                    setOpen(false);
                    logout().then(() => undefined);
                  }}
                  className={cn(
                    "flex-1 border border-border px-4 py-3 text-[11px] uppercase tracking-luxe",
                    "transition-colors hover:border-gold hover:text-gold"
                  )}
                >
                  {t("sign_out")}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setOpen(false);
                  setOpenAuth("login");
                }}
                className="flex-1 bg-gold px-4 py-3 text-[11px] font-medium uppercase tracking-luxe text-white transition-colors hover:bg-gold-deep"
              >
                {t("sign_in")}
              </button>
              <button
                onClick={() => {
                  setOpen(false);
                  setOpenAuth("register");
                }}
                className="flex-1 border border-foreground/40 px-4 py-3 text-[11px] uppercase tracking-luxe transition-colors hover:border-gold hover:text-gold"
              >
                {t("register")}
              </button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
