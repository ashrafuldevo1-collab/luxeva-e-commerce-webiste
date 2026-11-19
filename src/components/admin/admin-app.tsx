// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin shell: auth gate + dark sidebar + content area
// Route #/admin renders <AdminApp />; sub-navigation is tab state.
// ─────────────────────────────────────────────────────────────
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BellRing,
  Globe,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Package,
  ReceiptText,
  RotateCcw,
  Star,
  Tag,
  TicketPercent,
  Users,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { formatNumber } from "@/lib/format";
import type { AdminStatsDTO } from "@/lib/types";
import type { TKey } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import AdminLogin from "./login";
import AdminOverview from "./overview";
import AdminProducts from "./products";
import AdminCategories from "./categories";
import AdminCollections from "./collections";
import AdminOrders from "./orders";
import AdminReturns from "./returns";
import AdminCoupons from "./coupons";
import AdminCustomers from "./customers";
import AdminReviews from "./reviews";
import AdminMessages from "./messages";
import AdminNewsletter from "./newsletter";
import AdminCMS from "./cms";
import AdminActivity from "./activity";
import { errMsg, type AdminTab, type AdminUser } from "./admin-ui";

// ─── Badge counts derived from /api/admin/stats ───

interface BadgeCounts {
  pendingOrders: number;
  openReturns: number;
  pendingReviews: number;
  unreadMessages: number;
}

const EMPTY_BADGES: BadgeCounts = {
  pendingOrders: 0,
  openReturns: 0,
  pendingReviews: 0,
  unreadMessages: 0,
};

// ─── Navigation config ───

interface NavItem {
  id: AdminTab;
  icon: LucideIcon;
  key: TKey;
  badge?: keyof BadgeCounts;
}

interface NavGroup {
  label: string;
  labelBn: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    labelBn: "সারসংক্ষেপ",
    items: [{ id: "overview", icon: LayoutDashboard, key: "admin_overview" }],
  },
  {
    label: "Catalog",
    labelBn: "ক্যাটালগ",
    items: [
      { id: "products", icon: Package, key: "admin_products" },
      { id: "categories", icon: Tag, key: "admin_categories" },
      { id: "collections", icon: Layers, key: "admin_collections" },
    ],
  },
  {
    label: "Sales",
    labelBn: "বিক্রয়",
    items: [
      { id: "orders", icon: ReceiptText, key: "admin_orders", badge: "pendingOrders" },
      { id: "returns", icon: RotateCcw, key: "admin_returns", badge: "openReturns" },
      { id: "coupons", icon: TicketPercent, key: "admin_coupons" },
    ],
  },
  {
    label: "People",
    labelBn: "কাস্টমার",
    items: [
      { id: "customers", icon: Users, key: "admin_customers" },
      { id: "reviews", icon: Star, key: "admin_reviews", badge: "pendingReviews" },
      { id: "messages", icon: Mail, key: "admin_messages", badge: "unreadMessages" },
      { id: "newsletter", icon: BellRing, key: "admin_newsletter" },
    ],
  },
  {
    label: "Site",
    labelBn: "সাইট",
    items: [
      { id: "cms", icon: Globe, key: "admin_cms" },
      { id: "activity", icon: Activity, key: "admin_activity" },
    ],
  },
];

const TAB_TITLES: Record<AdminTab, TKey> = {
  overview: "admin_overview",
  products: "admin_products",
  categories: "admin_categories",
  collections: "admin_collections",
  orders: "admin_orders",
  returns: "admin_returns",
  coupons: "admin_coupons",
  customers: "admin_customers",
  reviews: "admin_reviews",
  messages: "admin_messages",
  newsletter: "admin_newsletter",
  cms: "admin_cms",
  activity: "admin_activity",
};

// ─── Sidebar (shared between desktop rail and mobile sheet) ───

function SidebarNav({
  active,
  onNavigate,
  badges,
  admin,
  onSignOut,
}: {
  active: AdminTab;
  onNavigate: (t: AdminTab) => void;
  badges: BadgeCounts;
  admin: AdminUser;
  onSignOut: () => void;
}) {
  const t = useT();
  const lang = useLangValue();

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6 pb-4">
        <p className="font-display text-2xl tracking-[0.3em] text-[#f2ede2]">LUXEVA</p>
        <p className="mt-1.5 text-[9px] uppercase tracking-[0.4em] text-[#c9a96e]">
          Atelier Console
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Admin navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 pt-5 pb-2 text-[9px] uppercase tracking-[0.3em] text-white/30">
              {lang === "bn" ? group.labelBn : group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const count = item.badge ? badges[item.badge] : undefined;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    aria-current={active === item.id ? "page" : undefined}
                    className={`flex h-10 w-full items-center gap-3 rounded-sm border-l-2 px-3 text-[11px] uppercase tracking-luxe transition-colors ${
                      active === item.id
                        ? "border-[#c9a96e] bg-white/5 text-[#c9a96e]"
                        : "border-transparent text-[#f2ede2]/55 hover:bg-white/5 hover:text-[#f2ede2]"
                    }`}
                  >
                    <item.icon className="size-4 shrink-0" />
                    <span className="flex-1 truncate text-left">{t(item.key)}</span>
                    {count !== undefined && count > 0 ? (
                      <span className="min-w-5 rounded-full bg-[#c9a96e] px-1.5 py-0.5 text-center text-[10px] font-medium text-[#14110b]">
                        {formatNumber(count, lang)}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 px-5 py-4">
        <p className="truncate text-sm text-[#f2ede2]">{admin.name}</p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="rounded-sm border border-[#c9a96e]/50 px-2 py-0.5 text-[9px] uppercase tracking-[0.2em] text-[#c9a96e]">
            {admin.role}
          </span>
          <button
            type="button"
            onClick={onSignOut}
            className="flex h-8 items-center gap-1.5 text-[10px] uppercase tracking-luxe text-white/40 transition-colors hover:text-[#c9a96e]"
          >
            <LogOut className="size-3.5" />
            {t("admin_logout")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main shell ───

export function AdminApp() {
  const [phase, setPhase] = useState<"checking" | "signedOut" | "in">("checking");
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [badges, setBadges] = useState<BadgeCounts>(EMPTY_BADGES);
  const [mobileNav, setMobileNav] = useState(false);
  const t = useT();
  const lang = useLangValue();

  // Auth check on mount
  useEffect(() => {
    let alive = true;
    api<{ admin: AdminUser }>("/api/admin/me")
      .then((r) => {
        if (!alive) return;
        setAdmin(r.admin);
        setPhase("in");
      })
      .catch(() => {
        if (alive) setPhase("signedOut");
      });
    return () => {
      alive = false;
    };
  }, []);

  const refreshBadges = useCallback(() => {
    api<AdminStatsDTO>("/api/admin/stats")
      .then((s) => {
        setBadges({
          pendingOrders: s.pendingOrders,
          openReturns: s.openReturns,
          pendingReviews: s.pendingReviews,
          unreadMessages: s.unreadMessages,
        });
      })
      .catch(() => undefined);
  }, []);

  // Fetch badges once signed in; poll lightly every 60s while on overview only
  useEffect(() => {
    if (phase !== "in") return;
    refreshBadges();
  }, [phase, refreshBadges]);

  useEffect(() => {
    if (phase !== "in" || tab !== "overview") return;
    const id = setInterval(refreshBadges, 60_000);
    return () => clearInterval(id);
  }, [phase, tab, refreshBadges]);

  const navigate = useCallback(
    (next: AdminTab) => {
      setTab(next);
      setMobileNav(false);
      window.scrollTo({ top: 0, behavior: "auto" });
      if (next === "overview") refreshBadges();
    },
    [refreshBadges]
  );

  async function signOut() {
    try {
      await api("/api/admin/logout", { method: "POST" });
    } catch (e) {
      toast.error(errMsg(e));
    }
    setAdmin(null);
    setPhase("signedOut");
    setTab("overview");
    toast.success(lang === "bn" ? "সাইন আউট হয়েছে" : "Signed out");
  }

  if (phase === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0a08]">
        <Loader2 className="size-6 animate-spin text-[#c9a96e]" aria-label="Loading" />
      </div>
    );
  }

  if (phase === "signedOut" || !admin) {
    return (
      <AdminLogin
        onAdmin={(a) => {
          setAdmin(a);
          setPhase("in");
          setTab("overview");
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 bg-[#0e0c09] text-[#f2ede2] lg:block">
        <SidebarNav
          active={tab}
          onNavigate={navigate}
          badges={badges}
          admin={admin}
          onSignOut={() => void signOut()}
        />
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileNav} onOpenChange={setMobileNav}>
        <SheetContent
          side="left"
          className="w-72 border-r border-white/10 bg-[#0e0c09] p-0 text-[#f2ede2] [&>button]:text-white/60"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Admin navigation</SheetTitle>
          </SheetHeader>
          <SidebarNav
            active={tab}
            onNavigate={navigate}
            badges={badges}
            admin={admin}
            onSignOut={() => void signOut()}
          />
        </SheetContent>
      </Sheet>

      {/* Content area */}
      <div className="lg:ml-60">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur md:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="size-10 lg:hidden"
            onClick={() => setMobileNav(true)}
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </Button>
          <h1 className="font-display text-2xl">{t(TAB_TITLES[tab])}</h1>

          <div className="ml-auto flex items-center gap-2">
            {badges.pendingOrders > 0 ? (
              <button
                type="button"
                onClick={() => navigate("orders")}
                className="rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                aria-label="View pending orders"
              >
                <Badge
                  variant="outline"
                  className="h-7 border-amber-500/60 px-2 text-[10px] uppercase tracking-wide text-amber-600"
                >
                  {formatNumber(badges.pendingOrders, lang)}{" "}
                  {lang === "bn" ? "অপেক্ষমাণ" : "pending"}
                </Badge>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => navigate("messages")}
              className="relative flex size-10 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              aria-label="Messages"
            >
              <Mail className="size-4" />
              {badges.unreadMessages > 0 ? (
                <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-gold" />
              ) : null}
            </button>
          </div>
        </header>

        <main className="p-6 md:p-8" key={tab}>
          {tab === "overview" ? <AdminOverview onOpenTab={navigate} /> : null}
          {tab === "products" ? <AdminProducts /> : null}
          {tab === "categories" ? <AdminCategories /> : null}
          {tab === "collections" ? <AdminCollections /> : null}
          {tab === "orders" ? <AdminOrders /> : null}
          {tab === "returns" ? <AdminReturns /> : null}
          {tab === "coupons" ? <AdminCoupons /> : null}
          {tab === "customers" ? <AdminCustomers /> : null}
          {tab === "reviews" ? <AdminReviews /> : null}
          {tab === "messages" ? <AdminMessages /> : null}
          {tab === "newsletter" ? <AdminNewsletter /> : null}
          {tab === "cms" ? <AdminCMS /> : null}
          {tab === "activity" ? <AdminActivity /> : null}
        </main>
      </div>
    </div>
  );
}

export default AdminApp;
