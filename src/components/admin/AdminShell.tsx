"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  ChartNoAxesColumn,
  Layers,
  Package,
  ShoppingBag,
  Briefcase,
  Inbox,
  Users,
  MessageSquare,
  Play,
  Globe,
  Ticket,
  Settings,
  ShieldCheck,
  UserCog,
  Bell,
  Search,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  ExternalLink,
  ChevronDown,
  Check,
  Trash2,
  ShoppingCart,
  IndianRupee,
  CircleAlert,
  UserPlus,
  MessageCircle,
  BadgeCheck,
  Sparkles,
  Loader2,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { hasPermission, permissionsForRole, ROLE_META, type AdminPermission } from "@/lib/rbac";
import { AdminOverviewTab } from "./AdminOverviewTab";
import { AdminAnalyticsTab } from "./AdminAnalyticsTab";
import { AdminProjectsTab } from "./AdminProjectsTab";
import { AdminProductsTab } from "./AdminProductsTab";
import { AdminOrdersTab } from "./AdminOrdersTab";
import { AdminCustomersTab } from "./AdminCustomersTab";
import { AdminChatTab } from "./AdminChatTab";
import { AdminServicesTab } from "./AdminServicesTab";
import { AdminInquiriesTab } from "./AdminInquiriesTab";
import { AdminCouponsTab } from "./AdminCouponsTab";
import { AdminYouTubeTab } from "./AdminYouTubeTab";
import { AdminContentSettingsTab } from "./AdminContentSettingsTab";
import { AdminSettingsTab } from "./AdminSettingsTab";
import { AdminSecurityTab, AdminTeamTab } from "./AdminAccessTabs";

type AdminModule =
  | "overview"
  | "analytics"
  | "projects"
  | "products"
  | "orders"
  | "services"
  | "inquiries"
  | "customers"
  | "chat"
  | "coupons"
  | "youtube"
  | "content"
  | "team"
  | "settings"
  | "security";

interface ModuleDef {
  id: AdminModule;
  label: string;
  permission: AdminPermission;
  icon: React.ReactNode;
  group: "Overview" | "Catalog" | "Commerce" | "Administration";
}

const MODULES: ModuleDef[] = [
  { id: "overview", label: "Dashboard", permission: "dashboard", icon: <LayoutDashboard className="h-4 w-4" />, group: "Overview" },
  { id: "analytics", label: "Analytics", permission: "analytics", icon: <ChartNoAxesColumn className="h-4 w-4" />, group: "Overview" },
  { id: "projects", label: "Applications", permission: "projects", icon: <Layers className="h-4 w-4" />, group: "Catalog" },
  { id: "products", label: "Digital Products", permission: "products", icon: <Package className="h-4 w-4" />, group: "Catalog" },
  { id: "services", label: "Services", permission: "services", icon: <Briefcase className="h-4 w-4" />, group: "Catalog" },
  { id: "youtube", label: "YouTube Hub", permission: "youtube", icon: <Play className="h-4 w-4" />, group: "Catalog" },
  { id: "content", label: "Website Content", permission: "content", icon: <Globe className="h-4 w-4" />, group: "Catalog" },
  { id: "coupons", label: "Discounts & Coupons", permission: "coupons", icon: <Ticket className="h-4 w-4" />, group: "Commerce" },
  { id: "orders", label: "Orders & Payments", permission: "orders", icon: <ShoppingBag className="h-4 w-4" />, group: "Commerce" },
  { id: "customers", label: "Customers", permission: "customers", icon: <Users className="h-4 w-4" />, group: "Commerce" },
  { id: "inquiries", label: "Inquiries & Leads", permission: "inquiries", icon: <Inbox className="h-4 w-4" />, group: "Commerce" },
  { id: "chat", label: "Support Inbox", permission: "chat", icon: <MessageSquare className="h-4 w-4" />, group: "Commerce" },
  { id: "team", label: "Team & Roles", permission: "team", icon: <UserCog className="h-4 w-4" />, group: "Administration" },
  { id: "settings", label: "Settings", permission: "settings", icon: <Settings className="h-4 w-4" />, group: "Administration" },
  { id: "security", label: "My Security", permission: "security", icon: <ShieldCheck className="h-4 w-4" />, group: "Administration" },
];

const GROUPS: ModuleDef["group"][] = ["Overview", "Catalog", "Commerce", "Administration"];

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

interface SearchResult {
  type: string;
  title: string;
  subtitle: string;
  module: string;
}

function notifVisual(type: string) {
  switch (type) {
    case "payment_success":
      return <IndianRupee className="h-3.5 w-3.5 text-emerald-400" />;
    case "payment_failed":
      return <CircleAlert className="h-3.5 w-3.5 text-red-400" />;
    case "order":
      return <ShoppingCart className="h-3.5 w-3.5 text-violet-400" />;
    case "customer":
      return <UserPlus className="h-3.5 w-3.5 text-blue-400" />;
    case "inquiry":
      return <Inbox className="h-3.5 w-3.5 text-amber-400" />;
    case "chat":
      return <MessageCircle className="h-3.5 w-3.5 text-cyan-400" />;
    case "product_purchase":
      return <BadgeCheck className="h-3.5 w-3.5 text-emerald-400" />;
    default:
      return <Bell className="h-3.5 w-3.5 text-slate-400" />;
  }
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function AdminShell() {
  const { user, siteConfig, logout } = useApp();
  const [activeModule, setActiveModule] = useState<AdminModule>("overview");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);

  const role = user?.adminRole || null;
  const allowed = useMemo(() => permissionsForRole(role), [role]);
  const visibleModules = useMemo(
    () => MODULES.filter((m) => allowed.includes(m.permission)),
    [allowed]
  );

  // Restore preferences
  useEffect(() => {
    try {
      const savedModule = localStorage.getItem("nexora_admin_module");
      const savedCollapsed = localStorage.getItem("nexora_admin_collapsed");
      if (savedCollapsed === "1") setCollapsed(true);
      if (savedModule && MODULES.some((m) => m.id === savedModule)) {
        const mod = MODULES.find((m) => m.id === savedModule);
        if (mod && allowed.includes(mod.permission)) {
          setActiveModule(savedModule as AdminModule);
        }
      }
    } catch {
      // ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectModule = useCallback(
    (id: AdminModule) => {
      const mod = MODULES.find((m) => m.id === id);
      if (mod && !allowed.includes(mod.permission)) return;
      setActiveModule(id);
      setMobileNavOpen(false);
      setNotifOpen(false);
      setProfileOpen(false);
      try {
        localStorage.setItem("nexora_admin_module", id);
      } catch {
        // ignore
      }
    },
    [allowed]
  );

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("nexora_admin_collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Notifications polling
  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnread(data.unreadCount || 0);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 20000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  // Global search (debounced)
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/admin/search?q=${encodeURIComponent(searchQuery.trim())}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.results || []);
        }
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 280);
    return () => clearTimeout(handle);
  }, [searchQuery]);

  const markAllRead = async () => {
    await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    await loadNotifications();
  };

  const markRead = async (n: NotificationRow) => {
    if (!n.isRead) {
      await fetch("/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: n.id }),
      });
      await loadNotifications();
    }
    setNotifOpen(false);
    if (n.link && MODULES.some((m) => m.id === n.link)) {
      selectModule(n.link as AdminModule);
    }
  };

  const clearRead = async () => {
    await fetch("/api/admin/notifications", { method: "DELETE" });
    await loadNotifications();
  };

  const currentModule = MODULES.find((m) => m.id === activeModule) || MODULES[0];
  const roleMeta = role ? ROLE_META[role as keyof typeof ROLE_META] : null;

  const sidebarContent = (isMobile: boolean) => (
    <nav className="flex h-full flex-col" aria-label="Admin navigation">
      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {GROUPS.map((group) => {
          const items = visibleModules.filter((m) => m.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group}>
              {(!collapsed || isMobile) && (
                <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                  {group}
                </p>
              )}
              <div className="space-y-1">
                {items.map((m) => {
                  const active = activeModule === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => selectModule(m.id)}
                      title={m.label}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                        active
                          ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-lg shadow-violet-600/20"
                          : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                      } ${collapsed && !isMobile ? "justify-center px-0" : ""}`}
                    >
                      {m.icon}
                      {(!collapsed || isMobile) && <span className="truncate">{m.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {(!collapsed || isMobile) && (
        <div className="border-t border-white/[0.08] px-4 py-4">
          <div className="rounded-xl border border-violet-500/25 bg-violet-600/10 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-200">
              <Sparkles className="h-3.5 w-3.5" />
              NEXORA Command Center
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
              Signed in as {roleMeta?.label || "Administrator"}. Every action is
              permission-checked on the server.
            </p>
          </div>
        </div>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#050507] text-slate-100">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="bg-grid-obsidian absolute inset-0 opacity-40" />
        <div className="animate-orb absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-violet-700/12 blur-[130px]" />
        <div className="animate-orb-delayed absolute -right-24 top-1/3 h-[380px] w-[380px] rounded-full bg-blue-600/10 blur-[130px]" />
      </div>

      {/* Mobile Nav Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="glass-panel absolute left-0 top-0 flex h-full w-72 flex-col border-r border-white/10 bg-[#080910]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
              <span className="font-[family-name:var(--font-space-grotesk)] text-sm font-bold text-white">
                NEXORA Admin
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-400"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="border-b border-white/10 px-3 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search everything..."
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                />
              </div>
              {searchResults.length > 0 && (
                <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">
                  {searchResults.map((r, i) => (
                    <button
                      key={`${r.type}-${i}`}
                      type="button"
                      onClick={() => {
                        if (r.module) selectModule(r.module as AdminModule);
                        setSearchQuery("");
                        setSearchResults([]);
                      }}
                      className="w-full rounded-lg border border-white/[0.08] bg-white/[0.02] px-2.5 py-2 text-left text-[11px]"
                    >
                      <span className="text-violet-300">{r.type}</span>{" "}
                      <span className="text-slate-200">{r.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto">{sidebarContent(true)}</div>
          </aside>
        </div>
      )}

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside
          className={`sticky top-0 hidden h-screen shrink-0 border-r border-white/[0.08] bg-[#07080d]/80 backdrop-blur-xl transition-all duration-200 lg:block ${
            collapsed ? "w-[76px]" : "w-64"
          }`}
        >
          <div
            className={`flex h-16 items-center gap-2.5 border-b border-white/[0.08] px-4 ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-500">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate font-[family-name:var(--font-space-grotesk)] text-sm font-bold tracking-tight text-white">
                  NEXORA
                </p>
                <p className="truncate text-[10px] text-slate-500">Super Admin Panel</p>
              </div>
            )}
          </div>
          {sidebarContent(false)}
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Navigation */}
          <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#050507]/85 backdrop-blur-xl">
            <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-5">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleCollapsed}
                className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:text-white lg:flex"
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>

              <div className="min-w-0">
                <h1 className="truncate font-[family-name:var(--font-space-grotesk)] text-sm font-bold text-white sm:text-base">
                  {currentModule.label}
                </h1>
                <p className="hidden text-[10px] text-slate-500 sm:block">
                  {siteConfig.brand.name} · NEXORA Super Admin
                </p>
              </div>

              {/* Global Search */}
              <div className="relative ml-auto hidden md:block" ref={searchRef}>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  onFocus={() => setSearchOpen(true)}
                  placeholder="Search orders, customers, products..."
                  className="w-56 rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-9 text-xs text-white placeholder:text-slate-500 transition focus:w-72 focus:border-violet-500 focus:outline-none lg:w-64"
                  aria-label="Global admin search"
                />
                {searching && (
                  <Loader2 className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-violet-400" />
                )}

                {searchOpen && searchQuery.trim().length >= 2 && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setSearchOpen(false)}
                    />
                    <div className="glass-panel absolute right-0 top-12 z-50 w-96 overflow-hidden rounded-2xl border border-white/12 shadow-2xl">
                      <div className="max-h-80 overflow-y-auto p-2">
                        {searchResults.length === 0 && !searching ? (
                          <p className="px-3 py-5 text-center text-xs text-slate-500">
                            No results for “{searchQuery}”.
                          </p>
                        ) : (
                          searchResults.map((r, i) => (
                            <button
                              key={`${r.type}-${i}`}
                              type="button"
                              onClick={() => {
                                if (r.module) selectModule(r.module as AdminModule);
                                setSearchQuery("");
                                setSearchResults([]);
                                setSearchOpen(false);
                              }}
                              className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/[0.06]"
                            >
                              <span className="mt-0.5 shrink-0 rounded-md border border-violet-500/30 bg-violet-600/15 px-1.5 py-0.5 text-[10px] font-semibold text-violet-200">
                                {r.type}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-medium text-white">
                                  {r.title}
                                </span>
                                <span className="block truncate text-[11px] text-slate-500">
                                  {r.subtitle}
                                </span>
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Notification Center */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    if (!notifOpen) loadNotifications();
                  }}
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:text-white"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unread > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-blue-500 px-1 text-[9px] font-bold text-white">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setNotifOpen(false)}
                    />
                    <div className="glass-panel absolute right-0 top-12 z-50 w-[340px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-white/12 shadow-2xl">
                      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                        <div>
                          <p className="text-sm font-semibold text-white">Notifications</p>
                          <p className="text-[10px] text-slate-500">
                            {unread} unread · {notifications.length} total
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={markAllRead}
                            title="Mark all as read"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:text-white"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={clearRead}
                            title="Clear read notifications"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-8 text-center text-xs text-slate-500">
                            No notifications yet. Activity appears here as
                            customers order, register, inquire and chat.
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => markRead(n)}
                              className={`flex w-full items-start gap-2.5 border-b border-white/[0.06] px-4 py-3 text-left transition hover:bg-white/[0.04] ${
                                n.isRead ? "opacity-60" : "bg-white/[0.02]"
                              }`}
                            >
                              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04]">
                                {notifVisual(n.type)}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-1.5">
                                  <span className="truncate text-xs font-semibold text-white">
                                    {n.title}
                                  </span>
                                  {!n.isRead && (
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
                                  )}
                                </span>
                                <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-400">
                                  {n.message}
                                </span>
                                <span className="mt-1 block text-[10px] text-slate-600">
                                  {timeAgo(n.createdAt)}
                                </span>
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Admin Profile Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-1.5 pl-2 pr-2.5 transition hover:text-white"
                  aria-label="Admin profile menu"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-blue-600 text-[11px] font-bold text-white">
                    {(user?.fullName || "A").slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block max-w-[110px] truncate text-[11px] font-semibold text-white">
                      {user?.fullName}
                    </span>
                    <span className="block text-[9px] uppercase tracking-wider text-violet-300">
                      {roleMeta?.label || "Admin"}
                    </span>
                  </span>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-slate-500 sm:block" />
                </button>

                {profileOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setProfileOpen(false)}
                    />
                    <div className="glass-panel absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-2xl border border-white/12 shadow-2xl">
                      <div className="border-b border-white/10 px-4 py-3">
                        <p className="truncate text-sm font-semibold text-white">
                          {user?.fullName}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {user?.email}
                        </p>
                        {roleMeta && (
                          <span
                            className={`mt-2 inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${roleMeta.badge}`}
                          >
                            {roleMeta.label}
                          </span>
                        )}
                      </div>
                      <div className="p-1.5">
                        <button
                          type="button"
                          onClick={() => selectModule("security")}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-slate-200 transition hover:bg-white/[0.06]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-violet-400" />
                          Account & Security
                        </button>
                        <Link
                          href="/"
                          target="_blank"
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-200 transition hover:bg-white/[0.06]"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-blue-400" />
                          View Public Website
                        </Link>
                        <button
                          type="button"
                          onClick={logout}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-red-300 transition hover:bg-red-500/10"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Mobile Search Row */}
            <div className="border-t border-white/[0.06] px-3 py-2 md:hidden">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search orders, customers, products..."
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                />
              </div>
              {searchResults.length > 0 && searchQuery.trim().length >= 2 && (
                <div className="mt-2 space-y-1">
                  {searchResults.slice(0, 4).map((r, i) => (
                    <button
                      key={`${r.type}-${i}`}
                      type="button"
                      onClick={() => {
                        if (r.module) selectModule(r.module as AdminModule);
                        setSearchQuery("");
                        setSearchResults([]);
                      }}
                      className="w-full rounded-lg border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-left text-[11px]"
                    >
                      <span className="text-violet-300">{r.type}</span>{" "}
                      <span className="text-slate-200">{r.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </header>

          {/* Main Content */}
          <main className="min-w-0 flex-1 p-4 sm:p-6">
            {activeModule === "overview" && <AdminOverviewTab />}
            {activeModule === "analytics" && <AdminAnalyticsTab />}
            {activeModule === "projects" && <AdminProjectsTab />}
            {activeModule === "products" && <AdminProductsTab />}
            {activeModule === "orders" && <AdminOrdersTab />}
            {activeModule === "services" && <AdminServicesTab />}
            {activeModule === "inquiries" && <AdminInquiriesTab />}
            {activeModule === "customers" && <AdminCustomersTab />}
            {activeModule === "chat" && <AdminChatTab />}
            {activeModule === "coupons" && <AdminCouponsTab />}
            {activeModule === "youtube" && <AdminYouTubeTab />}
            {activeModule === "content" && <AdminContentSettingsTab />}
            {activeModule === "team" && <AdminTeamTab />}
            {activeModule === "settings" && <AdminSettingsTab />}
            {activeModule === "security" && <AdminSecurityTab />}
          </main>

          <footer className="border-t border-white/[0.06] px-5 py-4 text-[11px] text-slate-600">
            NEXORA Super Admin · Role-based access control enforced server-side.
          </footer>
        </div>
      </div>
    </div>
  );
}
