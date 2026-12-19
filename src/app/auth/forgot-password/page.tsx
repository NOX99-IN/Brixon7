"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Loader2, KeyRound, CheckCircle2 } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    message: string;
    resetLinkPreview?: string;
  } | null>(null);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate reset link");
        return;
      }
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicShell>
      <section className="flex min-h-[75vh] items-center justify-center px-4 py-16">
        <div className="glass-panel w-full max-w-md rounded-3xl p-8">
          <KeyRound className="h-7 w-7 text-violet-400" />
          <h1 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
            Forgot Password
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Enter your registered email to receive a secure password reset link.
          </p>

          {result ? (
            <div className="mt-6 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-5 text-xs text-slate-200">
              <CheckCircle2 className="h-6 w-6 text-emerald-400" />
              <p className="mt-2 leading-relaxed">{result.message}</p>
              {result.resetLinkPreview && (
                <a
                  href={result.resetLinkPreview}
                  className="mt-4 block rounded-xl bg-violet-600 py-2.5 text-center font-semibold text-white"
                >
                  Open Password Reset Page →
                </a>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  {error}
                </div>
              )}
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3 text-sm font-semibold text-white"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Generate Reset Link
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-slate-400">
            <Link href="/auth/login" className="text-violet-300 hover:text-white">
              ← Back to Sign In
            </Link>
          </p>
        </div>
      </section>
    </PublicShell>
  );
}
