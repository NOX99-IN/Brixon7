"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Loader2,
  Lock,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { AdminShell } from "@/components/admin/AdminShell";

export default function AdminDashboardPage() {
  const { user, hasAdmin, authLoading, refreshAuth, logout, notify, siteConfig } =
    useApp();

  const [setupName, setSetupName] = useState("");
  const [setupEmail, setSetupEmail] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupError, setSetupError] = useState("");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupLoading(true);
    setSetupError("");
    try {
      const res = await fetch("/api/auth/bootstrap-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: setupName,
          email: setupEmail,
          password: setupPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSetupError(data.error || "Could not initialize admin");
        return;
      }
      await refreshAuth();
      notify("Super Admin account initialized.");
    } finally {
      setSetupLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid credentials");
        return;
      }
      if (!data.user?.isAdmin) {
        setLoginError(
          "This account does not have administrator privileges. Ask the Super Admin to assign a role."
        );
        return;
      }
      await refreshAuth();
      notify(`Signed in to NEXORA Admin as ${data.user.fullName}.`);
    } finally {
      setLoginLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050507]">
        <Loader2 className="h-8 w-8 animate-spin text-violet-400" />
      </div>
    );
  }

  // First-time Super Admin initialization. Public registration can never create an admin.
  if (!hasAdmin) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050507] px-4 py-12">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid-obsidian absolute inset-0 opacity-50" />
          <div className="absolute -left-20 top-0 h-[420px] w-[420px] rounded-full bg-violet-700/20 blur-[130px]" />
          <div className="absolute -right-20 bottom-0 h-[420px] w-[420px] rounded-full bg-blue-600/15 blur-[130px]" />
        </div>

        <div className="glass-panel w-full max-w-md rounded-3xl p-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-[family-name:var(--font-space-grotesk)] text-sm font-bold text-white">
                NEXORA Admin
              </p>
              <p className="text-[10px] uppercase tracking-widest text-violet-300">
                First-time security setup
              </p>
            </div>
          </div>

          <h1 className="mt-5 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
            Initialize Super Admin
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            No administrator account exists yet. Create your private Super Admin
            credentials directly in PostgreSQL. Once initialized, this endpoint
            permanently locks and public registration can never create admins.
          </p>

          {setupError && (
            <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
              {setupError}
            </div>
          )}

          <form onSubmit={handleBootstrapAdmin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Founder / Super Admin Name
              </label>
              <input
                required
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                placeholder="Platform Owner"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Admin Email
              </label>
              <input
                required
                type="email"
                value={setupEmail}
                onChange={(e) => setSetupEmail(e.target.value)}
                placeholder="admin@yourdomain.com"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Strong Admin Password (min 8 chars)
              </label>
              <input
                required
                minLength={8}
                type="password"
                value={setupPassword}
                onChange={(e) => setSetupPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={setupLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:brightness-110 disabled:opacity-60"
            >
              {setupLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Initialize Super Admin Account
            </button>
          </form>

          <Link
            href="/"
            className="mt-6 block text-center text-xs text-slate-400 hover:text-white"
          >
            ← Return to {siteConfig.brand.name}
          </Link>
        </div>
      </div>
    );
  }

  // Protected admin login gate
  if (!user || !user.isAdmin) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050507] px-4 py-12">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid-obsidian absolute inset-0 opacity-50" />
          <div className="absolute -left-20 top-0 h-[420px] w-[420px] rounded-full bg-violet-700/20 blur-[130px]" />
          <div className="absolute -right-20 bottom-0 h-[420px] w-[420px] rounded-full bg-blue-600/15 blur-[130px]" />
        </div>

        <div className="glass-panel w-full max-w-md rounded-3xl p-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-[family-name:var(--font-space-grotesk)] text-sm font-bold text-white">
                NEXORA Admin
              </p>
              <p className="text-[10px] uppercase tracking-widest text-violet-300">
                Restricted access
              </p>
            </div>
          </div>

          <h1 className="mt-5 flex items-center gap-2 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
            <Lock className="h-5 w-5 text-violet-400" />
            Administrator Sign In
          </h1>
          <p className="mt-1.5 text-xs text-slate-400">
            Authorized administrators only. Credentials are verified server-side
            and every admin request checks your role permissions.
          </p>

          {user && !user.isAdmin && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p>
                  You are currently signed in as customer{" "}
                  <strong>{user.email}</strong>, which does not have admin
                  privileges.
                </p>
                <button
                  type="button"
                  onClick={logout}
                  className="mt-2 rounded-lg border border-amber-400/40 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-500/20"
                >
                  Sign out of customer account
                </button>
              </div>
            </div>
          )}

          {loginError && (
            <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <input
              required
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Admin email"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
            <input
              required
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Admin password"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loginLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:brightness-110 disabled:opacity-60"
            >
              {loginLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              <ShieldCheck className="h-4 w-4" />
              Sign In as Administrator
            </button>
          </form>

          <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-500">
            Roles: Super Admin (full access) · Manager (content, products,
            orders, inquiries) · Support Admin (customers & conversations).
          </p>

          <Link
            href="/"
            className="mt-4 block text-center text-xs text-slate-400 hover:text-white"
          >
            ← Back to {siteConfig.brand.name}
          </Link>
        </div>
      </div>
    );
  }

  return <AdminShell />;
}
