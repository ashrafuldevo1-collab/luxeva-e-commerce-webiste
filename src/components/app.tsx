"use client";

import { useEffect, useState } from "react";
import { useHashRoute, Link } from "@/components/router";
import { useAuth, useCart, useSettings, useUI } from "@/lib/stores";
import AnnouncementBar from "@/components/layout/announcement-bar";
import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import CartDrawer from "@/components/layout/cart-drawer";
import SearchOverlay from "@/components/layout/search-overlay";
import AuthDialog from "@/components/layout/auth-dialog";
import MobileMenu from "@/components/layout/mobile-menu";
import { AdminApp } from "@/components/admin/admin-app";

import HomeView from "@/components/views/home";
import ShopView from "@/components/views/shop";
import ProductView from "@/components/views/product";
import SearchView from "@/components/views/search";
import CollectionsView from "@/components/views/collections";
import LookbookView from "@/components/views/lookbook";
import CampaignsView from "@/components/views/campaigns";
import CartView from "@/components/views/cart";
import CheckoutView from "@/components/views/checkout";
import OrderConfirmationView from "@/components/views/order-confirmation";
import TrackView from "@/components/views/track";
import AccountView from "@/components/views/account";
import WishlistView from "@/components/views/wishlist";
import AboutView from "@/components/views/about";
import ContactView from "@/components/views/contact";
import FaqView from "@/components/views/faq";
import PolicyView from "@/components/views/policy";

function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="text-[11px] tracking-luxe-wide text-gold uppercase">404</p>
      <h1 className="font-display text-5xl">This page has left the atelier</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        The address you followed does not exist — but the collections are waiting.
      </p>
      <Link to="/" className="mt-2 border border-foreground/40 px-8 py-3.5 text-[11px] tracking-luxe uppercase transition-colors hover:border-gold hover:text-gold">
        Return Home
      </Link>
    </div>
  );
}

function RouteView() {
  const route = useHashRoute();
  const seg = route.segments;

  // Admin takes over the entire screen (own layout)
  if (seg[0] === "admin") return <AdminApp />;

  switch (seg[0]) {
    case undefined:
    case "":
      return <HomeView />;
    case "shop":
    case "new":
    case "men":
    case "women":
    case "accessories":
    case "shoes-bags":
      return <ShopView />;
    case "product":
      return seg[1] ? <ProductView /> : <NotFound />;
    case "search":
      return <SearchView />;
    case "collections":
    case "collection":
      return <CollectionsView />;
    case "lookbook":
      return <LookbookView />;
    case "campaigns":
      return <CampaignsView />;
    case "cart":
      return <CartView />;
    case "checkout":
      return <CheckoutView />;
    case "order-confirmation":
      return seg[1] ? <OrderConfirmationView /> : <NotFound />;
    case "track":
      return <TrackView />;
    case "account":
      return <AccountView />;
    case "wishlist":
      return <WishlistView />;
    case "about":
      return <AboutView />;
    case "contact":
      return <ContactView />;
    case "faq":
      return <FaqView />;
    case "privacy":
    case "terms":
    case "returns-policy":
      return <PolicyView />;
    default:
      return <NotFound />;
  }
}

export function App() {
  const route = useHashRoute();
  const authRefresh = useAuth((s) => s.refresh);
  const cartRefresh = useCart((s) => s.refresh);
  const settingsRefresh = useSettings((s) => s.refresh);
  const cartOpen = useCart((s) => s.open);
  const setCartOpen = useCart((s) => s.setOpen);
  const searchOpen = useUI((s) => s.searchOpen);
  const setSearchOpen = useUI((s) => s.setSearchOpen);
  const mobileOpen = useUI((s) => s.mobileMenuOpen);
  const setMobileOpen = useUI((s) => s.setMobileMenuOpen);

  // Persisted stores (language, wishlist) rehydrate from localStorage before
  // first paint; gate the tree until mounted so SSR markup always matches.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    settingsRefresh();
    authRefresh();
    cartRefresh();
     
  }, []);

  // Escape closes overlays
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCartOpen(false);
        setSearchOpen(false);
        setMobileOpen(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
     
  }, []);

  const isAdmin = route.segments[0] === "admin";

  if (!mounted) {
    // Server + first client render agree: a quiet ivory splash.
    return (
      <div
        aria-hidden
        className="fixed inset-0 z-[200] flex items-center justify-center"
        style={{ background: "var(--background, #0b0a08)" }}
      >
        <span className="font-display text-2xl tracking-[0.4em] text-gold opacity-70">
          LUXEVA
        </span>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <>
        <AdminApp />
        <AuthDialog />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Header />
      <main className="flex-1">
        <RouteView />
      </main>
      <Footer />
      <CartDrawer />
      <SearchOverlay />
      <AuthDialog />
      <MobileMenu />
    </div>
  );
}
