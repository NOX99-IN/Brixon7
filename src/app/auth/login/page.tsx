"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, LogIn, Sparkles } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { useApp } from "@/components/providers/AppProvider";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/dashboard";
  const { refreshAuth, notify } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      await refreshAuth();
      notify(`Welcome back, ${data.user.fullName}!`);
      router.push(data.user.isAdmin && nextUrl === "/dashboard" ? "/admin" : nextUrl);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel mx-auto w-full max-w-md rounded-3xl p-8">
      <div className="flex items-center gap-2 text-violet-400">
        <Sparkles className="h-5 w-5" />
        <span className="text-xs font-semibold uppercase tracking-widest">
          Brixon7 Account
        </span>
      </div>
      <h1 className="mt-3 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
        Sign in to your account
      </h1>
      <p className="mt-1.5 text-sm text-slate-400">
        Access your orders, download library, support chat, or admin portal.
      </p>

      {error && (
        <div className="mt-5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Email Address
          </label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-300">Password</label>
            <Link
              href="/auth/forgot-password"
              className="text-xs text-violet-400 hover:text-violet-300"
            >
              Forgot password?
            </Link>
          </div>
          <input
            required
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:brightness-110 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
          Sign In
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-400">
        New to Brixon7?{" "}
        <Link
          href={`/auth/register?next=${encodeURIComponent(nextUrl)}`}
          className="font-semibold text-violet-300 hover:text-white"
        >
          Create a customer account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <PublicShell>
      <section className="flex min-h-[75vh] items-center justify-center px-4 py-16">
        <Suspense fallback={<Loader2 className="h-6 w-6 animate-spin text-violet-400" />}>
          <LoginForm />
        </Suspense>
      </section>
    </PublicShell>
  );
}
