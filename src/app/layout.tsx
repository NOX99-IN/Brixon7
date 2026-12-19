import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/providers/AppProvider";
import { getSiteConfig } from "@/lib/settings";
import { ensureSeeded } from "@/db/seed";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  await ensureSeeded();
  const config = await getSiteConfig();
  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL || "https://brixon7.com"
    ),
    title: {
      default: config.seo.siteTitle,
      template: `%s | ${config.brand.name}`,
    },
    description: config.seo.metaDescription,
    keywords: config.seo.keywords,
    icons: config.brand.faviconUrl
      ? { icon: config.brand.faviconUrl }
      : undefined,
    openGraph: {
      title: config.seo.siteTitle,
      description: config.seo.metaDescription,
      siteName: config.brand.name,
      images: [{ url: config.seo.ogImage || "/images/hero-ecosystem.png" }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: config.seo.siteTitle,
      description: config.seo.metaDescription,
      images: [config.seo.ogImage || "/images/hero-ecosystem.png"],
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  await ensureSeeded();
  const siteConfig = await getSiteConfig();

  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#050507] text-slate-100 antialiased selection:bg-violet-600/40 selection:text-white">
        <AppProvider initialSiteConfig={siteConfig}>{children}</AppProvider>
      </body>
    </html>
  );
}
