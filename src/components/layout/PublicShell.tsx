import React from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { CartDrawer } from "./CartDrawer";
import { SupportChatWidget } from "./SupportChatWidget";
import { PageViewTracker } from "@/components/analytics/PageViewTracker";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#050507]">
      <PageViewTracker />
      {/* Subtle global animated ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="bg-grid-obsidian absolute inset-0 opacity-60" />
        <div className="animate-orb absolute -left-32 -top-24 h-[480px] w-[480px] rounded-full bg-violet-700/15 blur-[130px]" />
        <div className="animate-orb-delayed absolute -right-24 top-1/3 h-[420px] w-[420px] rounded-full bg-blue-600/12 blur-[130px]" />
      </div>

      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <SupportChatWidget />
    </div>
  );
}
