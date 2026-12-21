import { eq } from "drizzle-orm";
import { db, siteSettings } from "@/db";

export interface SiteConfig {
  brand: {
    name: string;
    tagline: string;
    logoText: string;
    logoUrl: string;
    faviconUrl: string;
    primaryColor: string;
    secondaryColor: string;
  };
  navigation: { href: string; label: string }[];
  footer: {
    description: string;
    copyright: string;
    badgeText: string;
  };
  homepage: {
    heroBadge: string;
    heroHeadline: string;
    heroHighlight: string;
    heroSubheadline: string;
    primaryCtaText: string;
    secondaryCtaText: string;
    featuredPreviewTitle: string;
    featuredPreviewSubtitle: string;
    aboutHeading: string;
    aboutSummary: string;
    whatIBuild: { title: string; description: string; icon: string }[];
    technologies: string[];
    ctaTitle: string;
    ctaDescription: string;
  };
  about: {
    headline: string;
    intro: string;
    portraitUrl: string;
    journey: { year: string; role: string; title: string; description: string }[];
    skills: { category: string; items: string[] }[];
    technologies: string[];
    mission: string;
    vision: string;
  };
  contact: {
    businessEmail: string;
    whatsappNumber: string;
    whatsappPrefill: string;
    location: string;
    availability: string;
    responseTime: string;
  };
  youtube: {
    channelName: string;
    channelHandle: string;
    channelUrl: string;
    subscribeUrl: string;
    bannerUrl: string;
    avatarUrl: string;
    subscriberDisplay: string;
    description: string;
    channelId: string;
  };
  social: {
    github: string;
    twitter: string;
    linkedin: string;
    youtube: string;
    instagram: string;
    facebook: string;
    discord: string;
  };
  seo: {
    siteTitle: string;
    metaDescription: string;
    ogImage: string;
    keywords: string;
  };
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brand: {
    name: "Brixon7",
    tagline: "Building Digital Experiences, Products & Businesses.",
    logoText: "Brixon7",
    logoUrl: "",
    faviconUrl: "",
    primaryColor: "#7C3AED",
    secondaryColor: "#3B82F6",
  },
  navigation: [
    { href: "/", label: "Home" },
    { href: "/about", label: "About" },
    { href: "/applications", label: "Applications" },
    { href: "/marketplace", label: "Marketplace" },
    { href: "/services", label: "Services" },
    { href: "/youtube", label: "YouTube" },
    { href: "/contact", label: "Contact" },
  ],
  footer: {
    description:
      "Full-stack SaaS applications, digital products, AI automation services, and developer content under one scalable digital ecosystem.",
    copyright: "All rights reserved.",
    badgeText: "Powered by Next.js, PostgreSQL & Razorpay Secure Checkout.",
  },
  homepage: {
    heroBadge: "Personal Digital Empire · SaaS · Products · Engineering",
    heroHeadline: "Building Digital Experiences,",
    heroHighlight: "Products & Businesses.",
    heroSubheadline:
      "Welcome to Brixon7 — a unified digital ecosystem combining custom software applications, production-grade digital templates, AI automation services, and developer content.",
    primaryCtaText: "Explore My Work",
    secondaryCtaText: "Explore Marketplace",
    featuredPreviewTitle: "AetherFlow AI Studio",
    featuredPreviewSubtitle: "Flagship Multi-Agent SaaS Automation Platform",
    aboutHeading: "Architecting software that compounds.",
    aboutSummary:
      "I design, engineer, and ship high-leverage digital products, full-stack web applications, and AI-powered business systems. Every asset in the Brixon7 ecosystem is battle-tested in real production environments.",
    whatIBuild: [
      {
        title: "Full-Stack SaaS Applications",
        description:
          "Scalable Next.js, TypeScript, and PostgreSQL web platforms engineered for speed, reliability, and clean architecture.",
        icon: "layers",
      },
      {
        title: "Digital Products & UI Kits",
        description:
          "Production-ready templates, Obsidian design systems, AI prompt libraries, and source code kits built for makers.",
        icon: "package",
      },
      {
        title: "AI Automation & Workflows",
        description:
          "Custom LLM agents, automated lead pipelines, and intelligent internal tools that eliminate manual bottlenecks.",
        icon: "cpu",
      },
      {
        title: "Creator Content & Education",
        description:
          "Deep-dive YouTube tutorials, architecture breakdowns, and real-world build logs for modern builders.",
        icon: "play",
      },
    ],
    technologies: [
      "Next.js 16",
      "TypeScript",
      "React 19",
      "Tailwind CSS",
      "PostgreSQL",
      "Supabase",
      "Drizzle ORM",
      "Node.js",
      "Razorpay",
      "OpenAI & LLMs",
      "Docker",
      "Vercel",
    ],
    ctaTitle: "Ready to launch your next digital product or web platform?",
    ctaDescription:
      "Partner with Brixon7 for custom engineering, high-converting interfaces, or browse ready-to-deploy digital assets in the marketplace.",
  },
  about: {
    headline: "Designer, Full-Stack Architect & Digital Entrepreneur.",
    intro:
      "Brixon7 is my personal digital empire — the intersection of software engineering, product design, digital commerce, and technical storytelling. I build software systems that empower founders, creators, and modern teams to move faster.",
    portraitUrl: "/images/founder-portrait.png",
    journey: [
      {
        year: "2026",
        role: "Founder & Chief Architect",
        title: "Scaling the Brixon7 Digital Ecosystem",
        description:
          "Unified custom SaaS applications, digital product marketplace, client engineering studio, and YouTube education hub under one scalable platform.",
      },
      {
        year: "2024",
        role: "AI Systems & Product Builder",
        title: "AI Automation & Production Templates",
        description:
          "Launched production Next.js starter architectures, Obsidian UI design kits, and AI workflow automation systems for high-growth startups.",
      },
      {
        year: "2022",
        role: "Senior Full-Stack Engineer",
        title: "Cloud-Native Web Platforms & FinTech",
        description:
          "Architected multi-tenant SaaS dashboards, real-time analytics pipelines, and secure payment integrations across global clients.",
      },
    ],
    skills: [
      {
        category: "Full-Stack Engineering",
        items: ["Next.js App Router", "TypeScript", "PostgreSQL & RLS", "REST & Webhooks", "Auth & Security"],
      },
      {
        category: "Product & UI/UX Design",
        items: ["Design Systems", "Dark-First SaaS UI", "Conversion Landing Pages", "Interactive Prototypes"],
      },
      {
        category: "AI & Digital Business",
        items: ["AI Agent Workflows", "Prompt Engineering", "E-Commerce Architecture", "Technical SEO"],
      },
    ],
    technologies: [
      "Next.js",
      "TypeScript",
      "PostgreSQL",
      "Supabase",
      "Drizzle ORM",
      "Tailwind CSS",
      "Razorpay",
      "Figma",
      "Python",
      "OpenAI API",
      "GitHub Actions",
      "Vercel",
    ],
    mission:
      "To build unmistakably high-craft digital products, applications, and automated systems that help founders and creators launch smarter and scale without friction.",
    vision:
      "A self-sustaining, continuously evolving personal digital empire where every application, template, service, and video creates compounding value for builders worldwide.",
  },
  contact: {
    businessEmail: "biswaranjanpradhanbiswa86@gmail.com",
    whatsappNumber: "+919124236518",
    whatsappPrefill: "Hi Brixon7! I'd like to discuss a project or product inquiry.",
    location: "Bhubaneswar, Odisha, India · Working Worldwide",
    availability: "Accepting select Q2/Q3 client builds & partnerships",
    responseTime: "Typically replies within 12–24 hours",
  },
  youtube: {
    channelName: "Brixon7",
    channelHandle: "@Brixon7",
    channelUrl: "https://www.youtube.com/@Brixon7",
    subscribeUrl: "https://www.youtube.com/@Brixon7?sub_confirmation=1",
    bannerUrl: "/images/youtube-banner.png",
    avatarUrl: "/images/founder-portrait.png",
    subscriberDisplay: "Creator Channel",
    description:
      "Deep-dive tutorials on building SaaS applications, AI automation workflows, premium dark-mode UI engineering, and scaling digital product businesses.",
    channelId: "",
  },
  social: {
    github: "https://github.com/brixon7",
    twitter: "https://x.com/brixon7",
    linkedin: "https://linkedin.com/in/brixon7",
    youtube: "https://youtube.com/@Brixon7",
    instagram: "https://instagram.com/brixon7",
    facebook: "",
    discord: "https://discord.gg/brixon7",
  },
  seo: {
    siteTitle: "Brixon7 — Building Digital Experiences, Products & Businesses",
    metaDescription:
      "Brixon7 is a full-stack personal digital empire featuring custom SaaS applications, a digital product marketplace, professional services, and creator content.",
    ogImage: "/images/hero-ecosystem.png",
    keywords:
      "Brixon7, SaaS developer, digital products, Next.js templates, UI kits, AI automation, web development services",
  },
};

// Older seeded settings may still hold placeholder contact details; replace
// those exact legacy values with the confirmed contact details.
function normalizeContact(
  contact: SiteConfig["contact"]
): SiteConfig["contact"] {
  return {
    ...contact,
    businessEmail:
      contact.businessEmail === "hello@brixon7.com"
        ? DEFAULT_SITE_CONFIG.contact.businessEmail
        : contact.businessEmail,
    whatsappNumber:
      contact.whatsappNumber.replace(/[^\d]/g, "") === "919876543210"
        ? DEFAULT_SITE_CONFIG.contact.whatsappNumber
        : contact.whatsappNumber,
    location: contact.location.startsWith("Bengaluru, India")
      ? DEFAULT_SITE_CONFIG.contact.location
      : contact.location,
  };
}

export async function getSiteConfig(): Promise<SiteConfig> {
  try {
    const rows = await db.select().from(siteSettings);
    const map = new Map<string, unknown>();
    for (const row of rows) {
      map.set(row.key, row.value);
    }

    const storedNav = map.get("navigation") as
      | { href: string; label: string }[]
      | undefined;

    return {
      brand: {
        ...DEFAULT_SITE_CONFIG.brand,
        ...((map.get("brand") as Partial<SiteConfig["brand"]>) ?? {}),
      },
      navigation:
        Array.isArray(storedNav) && storedNav.length > 0
          ? storedNav
          : DEFAULT_SITE_CONFIG.navigation,
      footer: {
        ...DEFAULT_SITE_CONFIG.footer,
        ...((map.get("footer") as Partial<SiteConfig["footer"]>) ?? {}),
      },
      homepage: {
        ...DEFAULT_SITE_CONFIG.homepage,
        ...((map.get("homepage") as Partial<SiteConfig["homepage"]>) ?? {}),
      },
      about: {
        ...DEFAULT_SITE_CONFIG.about,
        ...((map.get("about") as Partial<SiteConfig["about"]>) ?? {}),
      },
      contact: normalizeContact({
        ...DEFAULT_SITE_CONFIG.contact,
        ...((map.get("contact") as Partial<SiteConfig["contact"]>) ?? {}),
      }),
      youtube: {
        ...DEFAULT_SITE_CONFIG.youtube,
        ...((map.get("youtube") as Partial<SiteConfig["youtube"]>) ?? {}),
      },
      social: {
        ...DEFAULT_SITE_CONFIG.social,
        ...((map.get("social") as Partial<SiteConfig["social"]>) ?? {}),
      },
      seo: {
        ...DEFAULT_SITE_CONFIG.seo,
        ...((map.get("seo") as Partial<SiteConfig["seo"]>) ?? {}),
      },
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

export async function upsertSiteSetting(
  key: keyof SiteConfig,
  value: unknown,
  updatedBy?: string
) {
  const existing = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, key))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(siteSettings)
      .set({
        value,
        updatedBy: updatedBy ?? null,
        updatedAt: new Date(),
      })
      .where(eq(siteSettings.key, key));
  } else {
    await db.insert(siteSettings).values({
      key,
      category: key,
      value,
      updatedBy: updatedBy ?? null,
    });
  }
}
