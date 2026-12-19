"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { SiteConfig } from "@/lib/settings";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  bio: string | null;
  company: string | null;
  website: string | null;
  role: string;
  isAdmin: boolean;
  adminRole: string | null;
  emailVerified: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
  title: string;
  slug: string;
  thumbnailUrl: string;
  priceInr: number;
  discountPriceInr: number | null;
  effectivePriceInr: number;
}

interface ToastItem {
  id: string;
  type: "success" | "error";
  message: string;
}

interface AppContextValue {
  siteConfig: SiteConfig;
  user: AuthUser | null;
  hasAdmin: boolean;
  authLoading: boolean;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  cartItems: CartItem[];
  cartCount: number;
  cartSubtotalInr: number;
  cartTotalInr: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  addToCart: (product: {
    id: string;
    title: string;
    slug: string;
    thumbnailUrl: string;
    priceInr: number;
    discountPriceInr: number | null;
  }) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  notify: (message: string, type?: "success" | "error") => void;
}

const GUEST_CART_KEY = "brixon7_guest_cart_v1";

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
  initialSiteConfig,
}: {
  children: React.ReactNode;
  initialSiteConfig: SiteConfig;
}) {
  const [siteConfig] = useState<SiteConfig>(initialSiteConfig);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [hasAdmin, setHasAdmin] = useState<boolean>(true);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const loadGuestCart = useCallback((): CartItem[] => {
    try {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, []);

  const saveGuestCart = useCallback((items: CartItem[]) => {
    try {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (user) {
          setCartItems(data.items || []);
        } else {
          setCartItems(loadGuestCart());
        }
      }
    } catch {
      setCartItems(loadGuestCart());
    }
  }, [user, loadGuestCart]);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        setHasAdmin(Boolean(data.hasAdmin));

        if (data.user) {
          // Sync any guest cart items to PostgreSQL upon sign-in
          const guestItems = loadGuestCart();
          if (guestItems.length > 0) {
            for (const gi of guestItems) {
              await fetch("/api/cart", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  productId: gi.productId,
                  quantity: gi.quantity,
                }),
              }).catch(() => {});
            }
            saveGuestCart([]);
          }
          const cartRes = await fetch("/api/cart", { cache: "no-store" });
          if (cartRes.ok) {
            const cartData = await cartRes.json();
            setCartItems(cartData.items || []);
          }
        } else {
          setCartItems(loadGuestCart());
        }
      }
    } finally {
      setAuthLoading(false);
    }
  }, [loadGuestCart, saveGuestCart]);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setCartItems([]);
    notify("Signed out successfully.");
  }, [notify]);

  const addToCart = useCallback(
    async (product: {
      id: string;
      title: string;
      slug: string;
      thumbnailUrl: string;
      priceInr: number;
      discountPriceInr: number | null;
    }) => {
      const effectivePrice =
        product.discountPriceInr !== null && product.discountPriceInr >= 0
          ? product.discountPriceInr
          : product.priceInr;

      if (user) {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: product.id, quantity: 1 }),
        });
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          notify(d.error || "Could not add to cart", "error");
          return;
        }
        await refreshCart();
        setCartOpen(true);
        notify(`Added "${product.title}" to cart.`);
      } else {
        const current = loadGuestCart();
        const existingIdx = current.findIndex((i) => i.productId === product.id);
        let next: CartItem[];
        if (existingIdx >= 0) {
          next = current.map((i, idx) =>
            idx === existingIdx ? { ...i, quantity: Math.min(10, i.quantity + 1) } : i
          );
        } else {
          next = [
            ...current,
            {
              productId: product.id,
              quantity: 1,
              title: product.title,
              slug: product.slug,
              thumbnailUrl: product.thumbnailUrl,
              priceInr: product.priceInr,
              discountPriceInr: product.discountPriceInr,
              effectivePriceInr: effectivePrice,
            },
          ];
        }
        saveGuestCart(next);
        setCartItems(next);
        setCartOpen(true);
        notify(`Added "${product.title}" to cart.`);
      }
    },
    [user, loadGuestCart, saveGuestCart, refreshCart, notify]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      if (user) {
        await fetch(`/api/cart?productId=${encodeURIComponent(productId)}`, {
          method: "DELETE",
        });
        await refreshCart();
      } else {
        const next = loadGuestCart().filter((i) => i.productId !== productId);
        saveGuestCart(next);
        setCartItems(next);
      }
    },
    [user, refreshCart, loadGuestCart, saveGuestCart]
  );

  const clearCart = useCallback(async () => {
    if (user) {
      await fetch("/api/cart", { method: "DELETE" });
    }
    saveGuestCart([]);
    setCartItems([]);
  }, [user, saveGuestCart]);

  const cartCount = cartItems.reduce((acc, i) => acc + i.quantity, 0);
  const cartSubtotalInr = cartItems.reduce(
    (acc, i) => acc + i.priceInr * i.quantity,
    0
  );
  const cartTotalInr = cartItems.reduce(
    (acc, i) => acc + i.effectivePriceInr * i.quantity,
    0
  );

  return (
    <AppContext.Provider
      value={{
        siteConfig,
        user,
        hasAdmin,
        authLoading,
        refreshAuth,
        logout,
        cartItems,
        cartCount,
        cartSubtotalInr,
        cartTotalInr,
        cartOpen,
        setCartOpen,
        refreshCart,
        addToCart,
        removeFromCart,
        clearCart,
        notify,
      }}
    >
      {children}

      {/* Global Toast Notifications */}
      <div className="fixed right-4 top-20 z-[100] flex max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`glass-panel flex items-center gap-3 rounded-xl px-4 py-3 text-sm shadow-2xl ${
              t.type === "error"
                ? "border-red-500/40 text-red-200"
                : "border-violet-500/40 text-slate-100"
            }`}
          >
            {t.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-400" />
            )}
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() =>
                setToasts((prev) => prev.filter((item) => item.id !== t.id))
              }
              className="text-slate-400 hover:text-white"
              aria-label="Close notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
