"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Download,
  User,
  MessageSquare,
  Loader2,
  CheckCircle2,
  Clock,
  Lock,
  Send,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { useApp } from "@/components/providers/AppProvider";
import { formatBytes, formatCurrencyAlways, formatINR } from "@/lib/utils";

interface OrderRecord {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalInr: number;
  createdAt: string;
  items: {
    id: string;
    productId: string | null;
    productTitle: string;
    productThumbnail: string | null;
    unitPriceInr: number;
    quantity: number;
  }[];
  payment: {
    method: string | null;
    razorpayPaymentId: string | null;
    status: string;
  } | null;
}

interface DownloadRecord {
  fileId: string;
  productId: string;
  productTitle: string;
  productThumbnail: string | null;
  fileName: string;
  fileSizeBytes: number;
  version: string;
  downloadUrl: string;
  expiresInMinutes: number;
}

interface ConversationRecord {
  id: string;
  subject: string;
  status: string;
  unreadByCustomer: number;
  lastMessageAt: string;
}

interface MessageRecord {
  id: string;
  senderRole: string;
  body: string;
  createdAt: string;
}

type DashTab = "overview" | "orders" | "downloads" | "profile" | "support";

function CustomerDashboardContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as DashTab) || "overview";
  const { user, authLoading, refreshAuth, notify } = useApp();

  const [tab, setTab] = useState<DashTab>(initialTab);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Profile form state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [website, setWebsite] = useState("");
  const [bio, setBio] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Support messages state
  const [convs, setConvs] = useState<ConversationRecord[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [thread, setThread] = useState<MessageRecord[]>([]);
  const [newSubject, setNewSubject] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [replyDraft, setReplyDraft] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  const loadCustomerOrders = useCallback(async () => {
    if (!user) return;
    setLoadingOrders(true);
    try {
      const res = await fetch("/api/customer/orders", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
        setDownloads(data.downloads || []);
      }
    } finally {
      setLoadingOrders(false);
    }
  }, [user]);

  const loadSupport = useCallback(async () => {
    if (!user) return;
    const res = await fetch("/api/chat/conversations", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setConvs(data.conversations || []);
    }
  }, [user]);

  const loadThread = useCallback(async (convId: string) => {
    const res = await fetch(`/api/chat/conversations/${convId}/messages`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setThread(data.messages || []);
    }
  }, []);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || "");
      setPhone(user.phone || "");
      setCompany(user.company || "");
      setWebsite(user.website || "");
      setBio(user.bio || "");
      loadCustomerOrders();
      loadSupport();
    }
  }, [user, loadCustomerOrders, loadSupport]);

  useEffect(() => {
    if (activeConvId) {
      loadThread(activeConvId);
    }
  }, [activeConvId, loadThread]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          company,
          website,
          bio,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Profile update failed", "error");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      await refreshAuth();
      notify("Profile saved!");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleStartSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    setSendingMsg(true);
    try {
      const res = await fetch("/api/chat/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: newSubject.trim() || "Account Support",
          message: newMessage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Could not create support thread", "error");
        return;
      }
      setNewSubject("");
      setNewMessage("");
      await loadSupport();
      setActiveConvId(data.conversation.id);
      notify("Support message sent.");
    } finally {
      setSendingMsg(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !replyDraft.trim()) return;
    setSendingMsg(true);
    try {
      const res = await fetch(`/api/chat/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyDraft.trim() }),
      });
      if (res.ok) {
        setReplyDraft("");
        await loadThread(activeConvId);
      }
    } finally {
      setSendingMsg(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-violet-400" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <Lock className="mx-auto h-10 w-10 text-violet-400" />
        <h1 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
          Customer Account Required
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Sign in to access your purchased digital products, download library,
          and support conversations.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/auth/login?next=/dashboard"
            className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white"
          >
            Sign In
          </Link>
          <Link
            href="/auth/register"
            className="rounded-xl border border-white/15 px-6 py-3 text-sm font-semibold text-white"
          >
            Register
          </Link>
        </div>
      </div>
    );
  }

  const paidOrders = orders.filter((o) => o.paymentStatus === "paid");
  const totalSpent = paidOrders.reduce((s, o) => s + o.totalInr, 0);

  const navItems: { id: DashTab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "orders", label: "My Orders & History", icon: <ShoppingBag className="h-4 w-4" /> },
    { id: "downloads", label: "Download Library", icon: <Download className="h-4 w-4" /> },
    { id: "support", label: "Support Messages", icon: <MessageSquare className="h-4 w-4" /> },
    { id: "profile", label: "Profile Settings", icon: <User className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-violet-400">
            Customer Dashboard
          </span>
          <h1 className="mt-1 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white sm:text-3xl">
            Welcome, {user.fullName}
          </h1>
          <p className="mt-1 flex items-center gap-2 text-xs text-slate-400">
            <span>{user.email}</span>
            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                <CheckCircle2 className="h-3 w-3" /> Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                Unverified Email
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {user.isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-600/15 px-4 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-600/25"
            >
              <ShieldCheck className="h-4 w-4" />
              Open Admin Dashboard
            </Link>
          )}
          <Link
            href="/marketplace"
            className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Browse Marketplace
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Responsive Sidebar */}
        <aside className="lg:col-span-3">
          <nav className="glass-panel flex gap-1.5 overflow-x-auto rounded-2xl p-2 lg:flex-col">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                  tab === item.id
                    ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-md"
                    : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9">
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="glass-panel rounded-2xl p-5">
                  <p className="text-xs text-slate-400">Verified Orders</p>
                  <p className="mt-2 font-mono text-3xl font-bold text-white">
                    {paidOrders.length}
                  </p>
                </div>
                <div className="glass-panel rounded-2xl p-5">
                  <p className="text-xs text-slate-400">Unlocked Downloads</p>
                  <p className="mt-2 font-mono text-3xl font-bold text-violet-300">
                    {downloads.length}
                  </p>
                </div>
                <div className="glass-panel rounded-2xl p-5">
                  <p className="text-xs text-slate-400">Total Spent</p>
                  <p className="mt-2 font-mono text-3xl font-bold text-emerald-300">
                    {formatCurrencyAlways(totalSpent)}
                  </p>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
                    Ready to Download
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab("downloads")}
                    className="text-xs font-semibold text-violet-300 hover:text-white"
                  >
                    View Full Library →
                  </button>
                </div>

                {loadingOrders ? (
                  <p className="mt-4 text-xs text-slate-400">Loading your purchases...</p>
                ) : downloads.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-6 text-center">
                    <p className="text-sm text-slate-300">
                      You haven&apos;t unlocked any digital products yet.
                    </p>
                    <Link
                      href="/marketplace"
                      className="mt-4 inline-block rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Explore Digital Marketplace
                    </Link>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {downloads.slice(0, 3).map((d) => (
                      <div
                        key={d.fileId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4"
                      >
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {d.productTitle}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                            {d.fileName} · v{d.version} · {formatBytes(d.fileSizeBytes)}
                          </p>
                        </div>
                        <a
                          href={d.downloadUrl}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "orders" && (
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
                  Order History ({orders.length})
                </h2>
                <button
                  type="button"
                  onClick={loadCustomerOrders}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </button>
              </div>

              {orders.length === 0 ? (
                <p className="mt-6 text-sm text-slate-400">
                  No orders placed yet.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.02] p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                        <div>
                          <span className="font-mono text-sm font-bold text-white">
                            {ord.orderNumber}
                          </span>
                          <span className="ml-3 text-xs text-slate-400">
                            {new Date(ord.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                              ord.paymentStatus === "paid"
                                ? "bg-emerald-500/15 text-emerald-300"
                                : ord.paymentStatus === "refunded"
                                ? "bg-blue-500/15 text-blue-300"
                                : ord.paymentStatus === "failed"
                                ? "bg-red-500/15 text-red-300"
                                : "bg-amber-500/15 text-amber-300"
                            }`}
                          >
                            {ord.paymentStatus}
                          </span>
                          <span className="font-mono text-sm font-bold text-violet-300">
                            {formatINR(ord.totalInr)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 space-y-2">
                        {ord.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between text-xs text-slate-300"
                          >
                            <span>
                              {item.productTitle} × {item.quantity}
                            </span>
                            <span className="font-mono">
                              {formatINR(item.unitPriceInr)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {ord.payment?.razorpayPaymentId && (
                        <p className="mt-3 font-mono text-[11px] text-slate-500">
                          Transaction ID: {ord.payment.razorpayPaymentId}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "downloads" && (
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
                    Purchased Products & Download Library
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Each link is cryptographically signed and time-limited (15
                    minutes) exclusively for your verified account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadCustomerOrders}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.06]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh Links
                </button>
              </div>

              {downloads.length === 0 ? (
                <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.02] p-10 text-center">
                  <Lock className="mx-auto h-9 w-9 text-slate-500" />
                  <p className="mt-3 text-sm font-medium text-white">
                    No verified digital downloads yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Digital downloads unlock automatically once payment
                    verification succeeds.
                  </p>
                </div>
              ) : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {downloads.map((d) => (
                    <div
                      key={d.fileId}
                      className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-5"
                    >
                      <div className="flex gap-3.5">
                        {d.productThumbnail && (
                          <img
                            src={d.productThumbnail}
                            alt={d.productTitle}
                            className="h-14 w-16 rounded-xl object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-semibold text-white">
                            {d.productTitle}
                          </h3>
                          <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
                            {d.fileName}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Version {d.version} · {formatBytes(d.fileSizeBytes)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5">
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                          <Clock className="h-3 w-3" />
                          Signed ({d.expiresInMinutes}m)
                        </span>
                        <a
                          href={d.downloadUrl}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download File
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "support" && (
            <div className="grid gap-6 md:grid-cols-12">
              <div className="glass-panel rounded-2xl p-5 md:col-span-5">
                <h2 className="text-sm font-semibold text-white">
                  Your Support Threads ({convs.length})
                </h2>
                <div className="mt-3 space-y-2">
                  {convs.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveConvId(c.id)}
                      className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                        activeConvId === c.id
                          ? "border-violet-500/50 bg-violet-600/15 text-white"
                          : "border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/[0.05]"
                      }`}
                    >
                      <p className="font-semibold">{c.subject}</p>
                      <p className="mt-1 text-[11px] capitalize text-slate-400">
                        Status: {c.status}
                      </p>
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={handleStartSupport}
                  className="mt-5 space-y-2.5 border-t border-white/10 pt-4"
                >
                  <p className="text-xs font-semibold text-slate-200">
                    New Support Message
                  </p>
                  <input
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    placeholder="Subject"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                  />
                  <textarea
                    required
                    rows={3}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Describe how we can help..."
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingMsg}
                    className="w-full rounded-xl bg-violet-600 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                  >
                    Send Support Request
                  </button>
                </form>
              </div>

              <div className="glass-panel flex min-h-[420px] flex-col rounded-2xl p-5 md:col-span-7">
                {activeConvId ? (
                  <>
                    <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                      {thread.map((m) => (
                        <div
                          key={m.id}
                          className={`flex flex-col ${
                            m.senderRole === "customer"
                              ? "items-end"
                              : "items-start"
                          }`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs ${
                              m.senderRole === "customer"
                                ? "bg-violet-600 text-white"
                                : "border border-white/10 bg-white/[0.06] text-slate-200"
                            }`}
                          >
                            {m.body}
                          </div>
                          <span className="mt-1 text-[10px] text-slate-500">
                            {m.senderRole === "customer" ? "You" : "Brixon7 Admin"}
                          </span>
                        </div>
                      ))}
                    </div>
                    <form
                      onSubmit={handleSendReply}
                      className="mt-4 flex gap-2 border-t border-white/10 pt-3"
                    >
                      <input
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="Write a reply..."
                        className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sendingMsg}
                        className="flex items-center gap-1 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Send
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex flex-1 items-center justify-center text-xs text-slate-400">
                    Select a thread or send a new support message on the left.
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "profile" && (
            <form
              onSubmit={saveProfile}
              className="glass-panel space-y-5 rounded-2xl p-6"
            >
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
                Profile Settings
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs text-slate-300">
                    Full Name
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-300">
                    Phone / WhatsApp
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-300">
                    Company / Studio
                  </label>
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-300">
                    Website
                  </label>
                  <input
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-slate-300">Bio</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="border-t border-white/10 pt-5">
                <p className="text-xs font-semibold text-slate-300">
                  Change Password (Optional)
                </p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 8 chars)"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white"
              >
                {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Profile Changes
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <PublicShell>
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-violet-400" />
          </div>
        }
      >
        <CustomerDashboardContent />
      </Suspense>
    </PublicShell>
  );
}
