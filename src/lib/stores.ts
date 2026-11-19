// ─────────────────────────────────────────────────────────────
// LUXEVA — Client state stores (zustand)
// ─────────────────────────────────────────────────────────────
"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { api } from "./api-client";
import { translate, type TKey } from "./i18n";
import type { Lang, CartDTO, PublicCustomerDTO } from "./types";

// ─── Language ───
interface LangState {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggle: () => void;
  t: (k: TKey) => string;
}

export const useLang = create<LangState>()(
  persist(
    (set, get) => ({
      lang: "en",
      setLang: (l) => {
        set({ lang: l });
        if (typeof document !== "undefined") {
          document.documentElement.lang = l;
        }
      },
      toggle: () => get().setLang(get().lang === "en" ? "bn" : "en"),
      t: (k) => translate(get().lang, k),
    }),
    {
      name: "luxeva-lang",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state && typeof document !== "undefined") {
          document.documentElement.lang = state.lang;
        }
      },
    }
  )
);

// Convenience hook: const t = useT()
export function useT(): (k: TKey) => string {
  return useLang((s) => s.t);
}
export function useLangValue(): Lang {
  return useLang((s) => s.lang);
}

// ─── Cart (server-backed) ───
interface CartState {
  cart: CartDTO | null;
  loading: boolean;
  initialized: boolean;
  open: boolean; // drawer visibility
  setOpen: (v: boolean) => void;
  refresh: () => Promise<void>;
  addItem: (p: { productId: string; size: string; color: string; qty?: number }) => Promise<void>;
  setQty: (lineId: string, qty: number) => Promise<void>;
  removeLine: (lineId: string) => Promise<void>;
  clear: () => Promise<void>;
  count: () => number;
}

export const useCart = create<CartState>()((set, get) => ({
  cart: null,
  loading: false,
  initialized: false,
  open: false,
  setOpen: (v) => set({ open: v }),
  refresh: async () => {
    set({ loading: true });
    try {
      const cart = await api<CartDTO>("/api/cart");
      set({ cart, initialized: true });
    } catch {
      set({ initialized: true });
    } finally {
      set({ loading: false });
    }
  },
  addItem: async ({ productId, size, color, qty = 1 }) => {
    set({ loading: true });
    try {
      const cart = await api<CartDTO>("/api/cart", {
        method: "POST",
        body: { productId, size, color, qty },
      });
      set({ cart });
    } finally {
      set({ loading: false });
    }
  },
  setQty: async (lineId, qty) => {
    try {
      const cart = await api<CartDTO>("/api/cart", {
        method: "PATCH",
        body: { lineId, qty },
      });
      set({ cart });
    } catch {
      await get().refresh();
    }
  },
  removeLine: async (lineId) => {
    try {
      const cart = await api<CartDTO>(`/api/cart?lineId=${encodeURIComponent(lineId)}`, {
        method: "DELETE",
      });
      set({ cart });
    } catch {
      await get().refresh();
    }
  },
  clear: async () => {
    await api<CartDTO>("/api/cart", { method: "DELETE" }).catch(() => undefined);
    set({ cart: null });
  },
  count: () => get().cart?.count ?? 0,
}));

// ─── Wishlist (localStorage, product ids) ───
interface WishlistState {
  ids: string[];
  toggle: (id: string) => boolean;
  has: (id: string) => boolean;
  clear: () => void;
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (id) => {
        const cur = get().ids;
        const has = cur.includes(id);
        set({ ids: has ? cur.filter((x) => x !== id) : [id, ...cur] });
        return !has;
      },
      has: (id) => get().ids.includes(id),
      clear: () => set({ ids: [] }),
    }),
    { name: "luxeva-wishlist", storage: createJSONStorage(() => localStorage) }
  )
);

// ─── Auth (customer session) ───
interface AuthState {
  customer: PublicCustomerDTO | null;
  ready: boolean;
  openAuth: false | "login" | "register";
  setOpenAuth: (v: false | "login" | "register") => void;
  refresh: () => Promise<void>;
  setCustomer: (c: PublicCustomerDTO | null) => void;
  logout: () => Promise<void>;
}

export const useAuth = create<AuthState>()((set) => ({
  customer: null,
  ready: false,
  openAuth: false,
  setOpenAuth: (v) => set({ openAuth: v }),
  refresh: async () => {
    try {
      const res = await api<{ customer: PublicCustomerDTO | null }>("/api/auth/me");
      set({ customer: res.customer, ready: true });
    } catch {
      set({ customer: null, ready: true });
    }
  },
  setCustomer: (c) => set({ customer: c }),
  logout: async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    set({ customer: null });
  },
}));

// ─── Search overlay ───
interface UIState {
  searchOpen: boolean;
  mobileMenuOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  setMobileMenuOpen: (v: boolean) => void;
}

export const useUI = create<UIState>()((set) => ({
  searchOpen: false,
  mobileMenuOpen: false,
  setSearchOpen: (v) => set({ searchOpen: v }),
  setMobileMenuOpen: (v) => set({ mobileMenuOpen: v }),
}));

// ─── Site settings (CMS, fetched once + refreshable) ───
interface SettingsState {
  settings: Record<string, unknown> | null;
  ready: boolean;
  refresh: () => Promise<void>;
  get: <T>(key: string, fallback: T) => T;
}

export const useSettings = create<SettingsState>()((set, get) => ({
  settings: null,
  ready: false,
  refresh: async () => {
    try {
      const res = await api<{ settings: Record<string, unknown> }>("/api/settings");
      set({ settings: res.settings, ready: true });
    } catch {
      set({ ready: true });
    }
  },
  get: <T,>(key: string, fallback: T) => {
    const s = get().settings;
    if (!s || !(key in s)) return fallback;
    return s[key] as T;
  },
}));
