import fs from "fs/promises";
import path from "path";
import { db } from "./index";
import {
  projectCategories,
  projects,
  projectImages,
  productCategories,
  products,
  productFiles,
  services,
  youtubeVideos,
  siteSettings,
} from "./schema";
import { DEFAULT_SITE_CONFIG } from "@/lib/settings";
import { ensureStorageDirs } from "@/lib/storage";

let seedPromise: Promise<void> | null = null;

async function writePrivateAsset(relativePath: string, content: string): Promise<{
  filePath: string;
  fileSizeBytes: number;
}> {
  await ensureStorageDirs();
  const fullPath = path.join(process.cwd(), "storage", "private", relativePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  const buf = Buffer.from(content, "utf8");
  await fs.writeFile(fullPath, buf);
  return { filePath: relativePath, fileSizeBytes: buf.length };
}

export async function runSeed(): Promise<void> {
  const existingProjects = await db.select({ id: projects.id }).from(projects).limit(1);
  if (existingProjects.length > 0) {
    return;
  }

  // 1. Seed Site Settings
  const settingEntries = Object.entries(DEFAULT_SITE_CONFIG) as [
    keyof typeof DEFAULT_SITE_CONFIG,
    unknown,
  ][];
  for (const [key, value] of settingEntries) {
    await db
      .insert(siteSettings)
      .values({ key, category: key, value })
      .onConflictDoNothing();
  }

  // 2. Seed Project Categories
  const projCats = [
    { name: "AI & Automation", slug: "ai-automation", description: "LLM agents and automated workflows", sortOrder: 1 },
    { name: "SaaS Platforms", slug: "saas-platforms", description: "Multi-tenant cloud software applications", sortOrder: 2 },
    { name: "FinTech & Analytics", slug: "fintech-analytics", description: "Revenue intelligence and treasury tools", sortOrder: 3 },
    { name: "Creator Commerce", slug: "creator-commerce", description: "Digital storefront and monetization engines", sortOrder: 4 },
  ];

  const insertedProjCats = [];
  for (const c of projCats) {
    const [row] = await db
      .insert(projectCategories)
      .values(c)
      .onConflictDoNothing()
      .returning();
    if (row) insertedProjCats.push(row);
  }
  const allProjCats = insertedProjCats.length
    ? insertedProjCats
    : await db.select().from(projectCategories);
  const projCatBySlug = new Map(allProjCats.map((c) => [c.slug, c.id]));

  // 3. Seed Projects
  const seedProjects = [
    {
      title: "AetherFlow AI Studio",
      slug: "aetherflow-ai-studio",
      thumbnailUrl: "/images/project-saas-ai.png",
      shortDescription:
        "Visual multi-agent AI workflow builder that orchestrates webhooks, LLM tool calls, and real-time enterprise automations.",
      detailedDescription:
        "AetherFlow AI Studio is a production-grade visual workflow engine designed for founders and operations teams. Build deterministic + LLM hybrid pipelines with live execution tracing, versioned prompt templates, webhook triggers, and granular RBAC.\n\nEngineered with Next.js App Router, TypeScript, PostgreSQL, and streaming server execution so complex multi-step automations run reliably at scale.",
      categoryId: projCatBySlug.get("ai-automation") ?? null,
      techStack: ["Next.js", "TypeScript", "PostgreSQL", "OpenAI API", "Tailwind CSS", "Drizzle ORM"],
      liveDemoUrl: "https://aetherflow.brixon7.com",
      githubUrl: "https://github.com/brixon7/aetherflow-studio",
      status: "live",
      isFeatured: true,
      isPublished: true,
      sortOrder: 1,
      screenshots: [
        { imageUrl: "/images/project-saas-ai.png", caption: "Multi-agent visual node graph & live run logs" },
        { imageUrl: "/images/hero-ecosystem.png", caption: "Real-time telemetry & latency performance metrics" },
      ],
    },
    {
      title: "PulseLedger Treasury OS",
      slug: "pulseledger-treasury-os",
      thumbnailUrl: "/images/project-fintech.png",
      shortDescription:
        "Real-time SaaS revenue intelligence, Razorpay & Stripe reconciliation, and cashflow forecasting dashboard.",
      detailedDescription:
        "PulseLedger Treasury OS unifies payment processor webhooks, MRR/ARR cohorts, churn diagnostics, and automated GST-ready invoice tracking in a single dark-mode cockpit.\n\nBuilt for Indian and global SaaS founders who need audit-grade financial clarity without spreadsheet chaos.",
      categoryId: projCatBySlug.get("fintech-analytics") ?? null,
      techStack: ["Next.js", "TypeScript", "PostgreSQL", "Razorpay Webhooks", "Recharts", "Node.js"],
      liveDemoUrl: "https://pulseledger.brixon7.com",
      githubUrl: "https://github.com/brixon7/pulseledger-os",
      status: "live",
      isFeatured: true,
      isPublished: true,
      sortOrder: 2,
      screenshots: [
        { imageUrl: "/images/project-fintech.png", caption: "MRR cohort intelligence & daily cashflow tracker" },
        { imageUrl: "/images/hero-ecosystem.png", caption: "Automated payment webhook reconciliation logs" },
      ],
    },
    {
      title: "CreatorVault Commerce",
      slug: "creatorvault-commerce",
      thumbnailUrl: "/images/project-commerce.png",
      shortDescription:
        "Headless digital product storefront with signed time-limited downloads, license keys, and instant UPI checkout.",
      detailedDescription:
        "CreatorVault is a zero-bloat commerce engine tailored for developers, designers, and educators selling templates, e-books, and source code directly to customers with full brand ownership.\n\nFeatures cryptographic download protection, conversion funnel analytics, and built-in support chat.",
      categoryId: projCatBySlug.get("creator-commerce") ?? null,
      techStack: ["Next.js", "React 19", "Supabase", "Razorpay", "Tailwind CSS", "Zod"],
      liveDemoUrl: "https://creatorvault.brixon7.com",
      githubUrl: "https://github.com/brixon7/creatorvault",
      status: "beta",
      isFeatured: true,
      isPublished: true,
      sortOrder: 3,
      screenshots: [
        { imageUrl: "/images/project-commerce.png", caption: "Conversion-optimized storefront & checkout drawer" },
      ],
    },
    {
      title: "NexusDeploy Edge Monitor",
      slug: "nexusdeploy-edge-monitor",
      thumbnailUrl: "/images/hero-ecosystem.png",
      shortDescription:
        "Zero-config uptime telemetry, API latency alerts, and release health dashboards for Next.js production apps.",
      detailedDescription:
        "NexusDeploy provides instant visibility into API health checks, database latency spikes, and synthetic global endpoint monitors with Slack/WhatsApp incident notifications.",
      categoryId: projCatBySlug.get("saas-platforms") ?? null,
      techStack: ["TypeScript", "Next.js", "PostgreSQL", "Docker", "Edge Runtime"],
      liveDemoUrl: "https://nexusdeploy.brixon7.com",
      githubUrl: "https://github.com/brixon7/nexusdeploy",
      status: "coming_soon",
      isFeatured: false,
      isPublished: true,
      sortOrder: 4,
      screenshots: [
        { imageUrl: "/images/hero-ecosystem.png", caption: "Global latency waterfall & incident response view" },
      ],
    },
  ];

  for (const p of seedProjects) {
    const { screenshots, ...projData } = p;
    const [inserted] = await db
      .insert(projects)
      .values(projData)
      .onConflictDoNothing()
      .returning();
    if (inserted && screenshots.length) {
      for (let i = 0; i < screenshots.length; i++) {
        await db.insert(projectImages).values({
          projectId: inserted.id,
          imageUrl: screenshots[i].imageUrl,
          caption: screenshots[i].caption,
          sortOrder: i + 1,
        });
      }
    }
  }

  // 4. Seed All 8 Required Product Categories
  const prodCats = [
    { name: "Website Templates", slug: "website-templates", description: "Production Next.js & Tailwind website templates", icon: "layout", sortOrder: 1 },
    { name: "UI Kits", slug: "ui-kits", description: "Obsidian dark-mode component systems & Figma kits", icon: "palette", sortOrder: 2 },
    { name: "E-books", slug: "e-books", description: "Deep-dive engineering & SaaS architecture guides", icon: "book", sortOrder: 3 },
    { name: "Notion Templates", slug: "notion-templates", description: "Founder OS & creator operating systems", icon: "file-text", sortOrder: 4 },
    { name: "AI Prompts", slug: "ai-prompts", description: "Battle-tested system prompts & agent blueprints", icon: "sparkles", sortOrder: 5 },
    { name: "Source Code", slug: "source-code", description: "Full-stack boilerplates & production modules", icon: "code", sortOrder: 6 },
    { name: "Digital Tools", slug: "digital-tools", description: "CLI scripts, calculators & developer utilities", icon: "wrench", sortOrder: 7 },
    { name: "Other Digital Downloads", slug: "other-digital-downloads", description: "Wallpapers, brand kits & bonus resources", icon: "download", sortOrder: 8 },
  ];

  for (const c of prodCats) {
    await db.insert(productCategories).values(c).onConflictDoNothing();
  }
  const allProdCats = await db.select().from(productCategories);
  const prodCatBySlug = new Map(allProdCats.map((c) => [c.slug, c.id]));

  // 5. Create real downloadable asset files on disk & Seed Products
  const uikitFile = await writePrivateAsset(
    "products/obsidian-glass-ui-kit-v2.md",
    `# Brixon7 Obsidian Glass UI Kit v2.0\n\nThank you for purchasing from the Brixon7 Digital Marketplace!\n\n## Included Components\n- 65+ Dark-first Tailwind CSS v4 + React 19 components\n- Glassmorphism cards, command palettes, pricing matrices, SaaS sidebars\n- Design tokens (Obsidian #050507, Electric Purple #7C3AED, Electric Blue #3B82F6)\n\n## Quick Start\n1. Copy tokens into src/app/globals.css\n2. Import components directly into your Next.js App Router project.\n\nLicense: Commercial & Personal Projects (Unlimited End Products).\nSupport: biswaranjanpradhanbiswa86@gmail.com\n`
  );

  const nextjsFile = await writePrivateAsset(
    "products/saas-empire-nextjs-boilerplate-v1.md",
    `# Brixon7 SaaS Empire Next.js Boilerplate v1.4\n\n## Architecture Overview\n- Next.js App Router + TypeScript strict mode\n- PostgreSQL + Drizzle ORM schema & migrations\n- Razorpay order creation, HMAC signature verification & webhooks\n- Role-based Customer & Admin dashboards\n\n## Deployment Checklist\n1. Set DATABASE_URL, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET\n2. Run npx drizzle-kit push\n3. Deploy to Vercel.\n`
  );

  const promptsFile = await writePrivateAsset(
    "products/ai-automation-prompt-playbook-v1.md",
    `# Brixon7 AI Automation & Prompt Engineering Playbook\n\n## 120+ Production System Prompts\n- SaaS Architecture & Code Review Agents\n- High-Converting Landing Page Copy Systems\n- Automated Customer Support Triage Blueprints\n- Structured JSON Extraction & Tool-Calling Templates\n\nAll prompts are verified for deterministic output structure.\n`
  );

  const starterFile = await writePrivateAsset(
    "products/brixon7-free-saas-launch-checklist.md",
    `# Brixon7 Free SaaS Architecture & Launch Checklist (2026 Edition)\n\nWelcome to the Brixon7 Digital Empire!\n\n## 1. Security & Auth Checklist\n- [x] HTTP-only session cookies & bcrypt password hashing\n- [x] Server-side Zod input validation on every mutation\n- [x] Role-based access guards on all /admin routes\n- [x] HMAC-SHA256 payment signature verification\n\n## 2. Performance & SEO Checklist\n- [x] Dynamic metadata, Open Graph tags, sitemap.xml, robots.txt\n- [x] Indexed relational PostgreSQL queries\n\nEnjoy building with Brixon7!\n`
  );

  const seedProducts = [
    {
      title: "Obsidian Glass UI Kit & Design System",
      slug: "obsidian-glass-ui-kit",
      thumbnailUrl: "/images/product-uikit.png",
      galleryImages: ["/images/product-uikit.png", "/images/hero-ecosystem.png"],
      shortDescription:
        "65+ dark-first SaaS React & Tailwind CSS components with obsidian glassmorphism, micro-interactions, and tokens.",
      description:
        "Craft premium dark-mode SaaS applications in hours instead of weeks. The Obsidian Glass UI Kit includes 65+ accessible React 19 + Tailwind CSS v4 components, dashboard shells, billing tables, modals, and electric purple/blue accent presets.",
      features: [
        "65+ production React + TypeScript components",
        "Obsidian dark-first glassmorphic design tokens",
        "Responsive dashboard sidebars & data tables",
        "Commercial license for unlimited projects",
        "Lifetime free updates included",
      ],
      priceInr: 2999,
      discountPriceInr: 1999,
      categoryId: prodCatBySlug.get("ui-kits") ?? null,
      previewUrl: "/applications/aetherflow-ai-studio",
      isFeatured: true,
      isPublished: true,
      file: {
        fileName: "brixon7-obsidian-glass-ui-kit-v2.md",
        filePath: uikitFile.filePath,
        fileSizeBytes: uikitFile.fileSizeBytes,
        mimeType: "text/markdown",
        version: "2.0.0",
      },
    },
    {
      title: "SaaS Empire Next.js Full-Stack Template",
      slug: "saas-empire-nextjs-template",
      thumbnailUrl: "/images/product-nextjs-template.png",
      galleryImages: ["/images/product-nextjs-template.png", "/images/project-commerce.png"],
      shortDescription:
        "Complete Next.js + PostgreSQL + Razorpay SaaS starter kit with Auth, Admin Dashboard, and SEO pre-configured.",
      description:
        "Skip months of boilerplate engineering. SaaS Empire gives you a battle-tested Next.js App Router codebase with PostgreSQL relational schemas, Razorpay UPI/Card integration, webhook verification, and responsive landing pages.",
      features: [
        "Next.js App Router + TypeScript + Drizzle ORM",
        "Razorpay checkout + backend HMAC verification",
        "Customer portal & protected Admin dashboard",
        "SEO sitemap, Open Graph & robots.txt ready",
        "Clean modular folder architecture",
      ],
      priceInr: 6999,
      discountPriceInr: 4499,
      categoryId: prodCatBySlug.get("website-templates") ?? null,
      previewUrl: "/applications",
      isFeatured: true,
      isPublished: true,
      file: {
        fileName: "brixon7-saas-empire-nextjs-v1.4.md",
        filePath: nextjsFile.filePath,
        fileSizeBytes: nextjsFile.fileSizeBytes,
        mimeType: "text/markdown",
        version: "1.4.0",
      },
    },
    {
      title: "AI Automation & Prompt Engineering Vault",
      slug: "ai-automation-prompt-vault",
      thumbnailUrl: "/images/product-ai-prompts.png",
      galleryImages: ["/images/product-ai-prompts.png", "/images/project-saas-ai.png"],
      shortDescription:
        "120+ structured system prompts, LLM agent workflows, and JSON automation blueprints for builders and agencies.",
      description:
        "Unlock reliable AI automation across engineering, marketing, and operations. Includes tested multi-step agent architectures, evaluation rubrics, and copy-paste system prompts optimized for modern LLMs.",
      features: [
        "120+ structured system prompt templates",
        "25 real-world n8n / webhook AI workflows",
        "Structured JSON output schemas",
        "Notion + Markdown formats included",
      ],
      priceInr: 1999,
      discountPriceInr: 1299,
      categoryId: prodCatBySlug.get("ai-prompts") ?? null,
      previewUrl: "/applications/aetherflow-ai-studio",
      isFeatured: true,
      isPublished: true,
      file: {
        fileName: "brixon7-ai-prompt-playbook-v1.md",
        filePath: promptsFile.filePath,
        fileSizeBytes: promptsFile.fileSizeBytes,
        mimeType: "text/markdown",
        version: "1.0.0",
      },
    },
    {
      title: "SaaS Architecture & Launch Playbook (Free Starter)",
      slug: "saas-architecture-launch-playbook-free",
      thumbnailUrl: "/images/project-fintech.png",
      galleryImages: ["/images/project-fintech.png"],
      shortDescription:
        "Free comprehensive security, PostgreSQL modeling, and production deployment checklist for modern indie founders.",
      description:
        "A practical, zero-fluff engineering launch guide covering authentication hardening, payment webhook verification, SEO indexing, and performance tuning. Free to claim in your Brixon7 Download Library.",
      features: [
        "Complete pre-launch security audit checklist",
        "PostgreSQL & RLS production best practices",
        "Instant free claim to your Download Library",
      ],
      priceInr: 0,
      discountPriceInr: null,
      categoryId: prodCatBySlug.get("e-books") ?? null,
      previewUrl: "/about",
      isFeatured: true,
      isPublished: true,
      file: {
        fileName: "brixon7-free-saas-launch-checklist.md",
        filePath: starterFile.filePath,
        fileSizeBytes: starterFile.fileSizeBytes,
        mimeType: "text/markdown",
        version: "2026.1",
      },
    },
  ];

  for (const prod of seedProducts) {
    const { file, ...prodData } = prod;
    const [inserted] = await db
      .insert(products)
      .values(prodData)
      .onConflictDoNothing()
      .returning();
    if (inserted) {
      await db.insert(productFiles).values({
        productId: inserted.id,
        ...file,
      });
    }
  }

  // 6. Seed All 6 Required Professional Services
  const seedServices = [
    {
      title: "Website Development",
      slug: "website-development",
      shortDescription:
        "Custom full-stack web applications and scalable SaaS platforms built with Next.js, TypeScript, and PostgreSQL.",
      description:
        "End-to-end engineering for ambitious founders and businesses. From relational database architecture and secure authentication to payment gateways and admin dashboards, built for long-term scalability.",
      features: [
        "Custom Next.js App Router & TypeScript architecture",
        "PostgreSQL database design & protected admin CMS",
        "Razorpay / Stripe payment & webhook integration",
        "Technical SEO, analytics & Vercel deployment",
      ],
      startingPriceInr: 45000,
      priceLabel: "Starting at",
      deliveryTimeline: "3–5 weeks",
      portfolioExamples: [
        { title: "AetherFlow AI Studio", url: "/applications/aetherflow-ai-studio", imageUrl: "/images/project-saas-ai.png" },
        { title: "PulseLedger Treasury OS", url: "/applications/pulseledger-treasury-os", imageUrl: "/images/project-fintech.png" },
      ],
      icon: "code",
      isFeatured: true,
      isPublished: true,
      sortOrder: 1,
    },
    {
      title: "Landing Page Development",
      slug: "landing-page-development",
      shortDescription:
        "High-converting dark-first SaaS and product launch landing pages engineered for blazing speed and lead capture.",
      description:
        "Transform visitors into paying customers with a bespoke, ultra-responsive landing page featuring smooth micro-interactions, clear value hierarchy, and integrated lead forms.",
      features: [
        "Bespoke conversion-focused UI & copy structure",
        "Sub-second load times & 95+ Lighthouse targets",
        "CRM / WhatsApp / database lead capture",
        "Responsive across mobile, tablet & desktop",
      ],
      startingPriceInr: 18000,
      priceLabel: "Starting at",
      deliveryTimeline: "5–10 days",
      portfolioExamples: [
        { title: "CreatorVault Commerce", url: "/applications/creatorvault-commerce", imageUrl: "/images/project-commerce.png" },
      ],
      icon: "rocket",
      isFeatured: true,
      isPublished: true,
      sortOrder: 2,
    },
    {
      title: "UI/UX Design",
      slug: "ui-ux-design",
      shortDescription:
        "Premium modern SaaS interfaces, dark-mode design systems, and interactive Figma prototypes that elevate brand authority.",
      description:
        "Clean spacing, disciplined typography, and cohesive design tokens tailored for web apps, dashboards, and digital products.",
      features: [
        "Complete Figma design system & component library",
        "User journey wireframing & UX architecture",
        "Interactive high-fidelity prototypes",
        "Developer-ready handoff specs & Tailwind tokens",
      ],
      startingPriceInr: 25000,
      priceLabel: "Starting at",
      deliveryTimeline: "1–3 weeks",
      portfolioExamples: [
        { title: "Obsidian Glass UI Kit", url: "/marketplace/obsidian-glass-ui-kit", imageUrl: "/images/product-uikit.png" },
      ],
      icon: "palette",
      isFeatured: true,
      isPublished: true,
      sortOrder: 3,
    },
    {
      title: "AI Automation",
      slug: "ai-automation",
      shortDescription:
        "Custom AI agents, LLM customer support pipelines, and automated business workflows that save 20+ hours weekly.",
      description:
        "Integrate practical, ROI-driven artificial intelligence into your operations. From automated lead qualification and document extraction to custom RAG knowledge assistants.",
      features: [
        "Custom OpenAI / Claude agent orchestration",
        "Automated CRM, WhatsApp & email workflows",
        "Internal knowledge base & RAG assistants",
        "Monitoring, guardrails & webhook reliability",
      ],
      startingPriceInr: 35000,
      priceLabel: "Starting at",
      deliveryTimeline: "2–3 weeks",
      portfolioExamples: [
        { title: "AetherFlow AI Studio", url: "/applications/aetherflow-ai-studio", imageUrl: "/images/project-saas-ai.png" },
      ],
      icon: "cpu",
      isFeatured: true,
      isPublished: true,
      sortOrder: 4,
    },
    {
      title: "Business Website Solutions",
      slug: "business-website-solutions",
      shortDescription:
        "Complete digital ecosystems for agencies, founders, and growing enterprises with CMS management and client portals.",
      description:
        "Everything your business needs online — multi-page corporate presence, service showcase, blog/content hub, inquiry management, and analytics in a self-manageable platform.",
      features: [
        "Full CMS dashboard to edit pages without code",
        "Service inquiry & customer CRM inbox",
        "WhatsApp & live support chat integration",
        "Enterprise security & automated backups",
      ],
      startingPriceInr: 38000,
      priceLabel: "Starting at",
      deliveryTimeline: "2–4 weeks",
      portfolioExamples: [
        { title: "Brixon7 Ecosystem", url: "/applications", imageUrl: "/images/hero-ecosystem.png" },
      ],
      icon: "building",
      isFeatured: false,
      isPublished: true,
      sortOrder: 5,
    },
    {
      title: "Digital Marketing",
      slug: "digital-marketing",
      shortDescription:
        "Technical SEO, product launch funnels, creator content strategy, and conversion optimization for digital brands.",
      description:
        "Build sustainable organic distribution and high-intent conversion funnels tailored for SaaS products, digital marketplaces, and personal creator brands.",
      features: [
        "Technical SEO audit & schema implementation",
        "Conversion rate optimization (CRO) teardowns",
        "YouTube & creator distribution strategy",
        "Launch campaign & analytics instrumentation",
      ],
      startingPriceInr: 20000,
      priceLabel: "Starting at",
      deliveryTimeline: "Monthly / 2-week sprint",
      portfolioExamples: [
        { title: "CreatorVault Launch Funnel", url: "/applications/creatorvault-commerce", imageUrl: "/images/project-commerce.png" },
      ],
      icon: "trending-up",
      isFeatured: false,
      isPublished: true,
      sortOrder: 6,
    },
  ];

  for (const s of seedServices) {
    await db.insert(services).values(s).onConflictDoNothing();
  }

  // 7. Seed YouTube Creator Hub Videos
  const seedVideos = [
    {
      title: "Architecting a Personal Digital Empire with Next.js & PostgreSQL",
      youtubeUrl: "https://www.youtube.com/watch?v=Sklc_fQBmcs",
      videoId: "Sklc_fQBmcs",
      thumbnailUrl: "/images/hero-ecosystem.png",
      description:
        "Full architectural walkthrough of combining a portfolio, digital product marketplace, Razorpay checkout, and admin CMS inside one scalable Next.js codebase.",
      category: "SaaS Architecture",
      duration: "24:18",
      publishedDate: "2026-03-14",
      isFeatured: true,
      isPublished: true,
      sortOrder: 1,
    },
    {
      title: "Building Production AI Agent Workflows That Actually Ship",
      youtubeUrl: "https://www.youtube.com/watch?v=aircAruvnKk",
      videoId: "aircAruvnKk",
      thumbnailUrl: "/images/project-saas-ai.png",
      description:
        "How to design deterministic AI automation pipelines with structured outputs, webhook retries, and zero-hallucination guardrails.",
      category: "AI Automation",
      duration: "18:45",
      publishedDate: "2026-02-28",
      isFeatured: true,
      isPublished: true,
      sortOrder: 2,
    },
    {
      title: "Obsidian Dark-Mode UI Engineering: Glassmorphism & Micro-Interactions",
      youtubeUrl: "https://www.youtube.com/watch?v=mr15Xzb1Ook",
      videoId: "mr15Xzb1Ook",
      thumbnailUrl: "/images/product-uikit.png",
      description:
        "Design tokens, surface elevation, contrast discipline, and Tailwind CSS techniques for crafting unmistakable luxury SaaS interfaces.",
      category: "UI/UX Design",
      duration: "15:12",
      publishedDate: "2026-02-10",
      isFeatured: false,
      isPublished: true,
      sortOrder: 3,
    },
    {
      title: "Integrating Razorpay Webhooks & Signed Digital Downloads Securely",
      youtubeUrl: "https://www.youtube.com/watch?v=w7ejDZ8SWv8",
      videoId: "w7ejDZ8SWv8",
      thumbnailUrl: "/images/project-fintech.png",
      description:
        "Why you must never trust frontend payment callbacks — implementing server-side HMAC-SHA256 verification and expiring download tokens.",
      category: "Payments & Security",
      duration: "21:05",
      publishedDate: "2026-01-22",
      isFeatured: false,
      isPublished: true,
      sortOrder: 4,
    },
  ];

  for (const v of seedVideos) {
    await db.insert(youtubeVideos).values(v).onConflictDoNothing();
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error("Seed warning:", err);
    });
  }
  return seedPromise;
}
