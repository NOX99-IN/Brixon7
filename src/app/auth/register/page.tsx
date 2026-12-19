"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, UserPlus, Sparkles, CheckCircle2 } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { useApp } from "@/components/providers/AppProvider";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/dashboard";
  const { refreshAuth, notify } = useApp();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verifyPreview, setVerifyPreview] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }
      await refreshAuth();
      notify("Account created successfully!");
      if (data.verificationLinkPreview) {
        setVerifyPreview(data.verificationLinkPreview);
      } else {
        router.push(nextUrl);
      }
    } finally {
      setLoading(false);
    }
  };

  if (verifyPreview) {
    return (
      <div className="glass-panel mx-auto w-full max-w-md rounded-3xl p-8 text-center">
        <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-400" />
        <h1 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
          Account Ready!
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          Your account is created and signed in. Click below to verify your email
          address right away (when RESEND_API_KEY is configured, this link is
          sent by email automatically).
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <a
            href={verifyPreview}
            className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3 text-sm font-semibold text-white"
          >
            Verify Email Address Now
          </a>
          <button
            type="button"
            onClick={() => router.push(nextUrl)}
            className="rounded-xl border border-white/15 py-2.5 text-xs font-medium text-slate-300 hover:text-white"
          >
            Continue to Dashboard →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel mx-auto w-full max-w-md rounded-3xl p-8">
      <div className="flex items-center gap-2 text-violet-400">
        <Sparkles className="h-5 w-5" />
        <span className="text-xs font-semibold uppercase tracking-widest">
          Create Account
        </span>
      </div>
      <h1 className="mt-3 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
        Join the Brixon7 Ecosystem
      </h1>
      <p className="mt-1.5 text-sm text-slate-400">
        Purchase digital products, unlock downloads, and track support messages.
      </p>

      {error && (
        <div className="mt-5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Full Name *
          </label>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Email Address *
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
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Phone / WhatsApp (Optional)
          </label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Password (min 8 chars) *
          </label>
          <input
            required
            minLength={8}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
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
            <UserPlus className="h-4 w-4" />
          )}
          Create Account
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-400">
        Already have an account?{" "}
        <Link
          href={`/auth/login?next=${encodeURIComponent(nextUrl)}`}
          className="font-semibold text-violet-300 hover:text-white"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <PublicShell>
      <section className="flex min-h-[75vh] items-center justify-center px-4 py-16">
        <Suspense fallback={<Loader2 className="h-6 w-6 animate-spin text-violet-400" />}>
          <RegisterForm />
        </Suspense>
      </section>
    </PublicShell>
  );
}
