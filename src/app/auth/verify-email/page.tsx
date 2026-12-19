"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { useApp } from "@/components/providers/AppProvider";

function VerifyBody() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const { refreshAuth } = useApp();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Verifying your email address...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setStatus("error");
          setMessage(data.error || "Verification failed");
        } else {
          setStatus("success");
          setMessage(data.message || "Email verified!");
          await refreshAuth();
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Unable to verify email.");
      });
  }, [token, refreshAuth]);

  return (
    <div className="glass-panel w-full max-w-md rounded-3xl p-8 text-center">
      {status === "loading" && (
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-violet-400" />
      )}
      {status === "success" && (
        <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-400" />
      )}
      {status === "error" && (
        <AlertCircle className="mx-auto h-11 w-11 text-red-400" />
      )}
      <h1 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
        {status === "success"
          ? "Email Verified"
          : status === "error"
          ? "Verification Issue"
          : "Verifying..."}
      </h1>
      <p className="mt-2 text-sm text-slate-300">{message}</p>
      <Link
        href="/dashboard"
        className="mt-6 inline-block rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white"
      >
        Go to Dashboard
      </Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <PublicShell>
      <section className="flex min-h-[75vh] items-center justify-center px-4 py-16">
        <Suspense fallback={<Loader2 className="h-6 w-6 animate-spin text-violet-400" />}>
          <VerifyBody />
        </Suspense>
      </section>
    </PublicShell>
  );
}
