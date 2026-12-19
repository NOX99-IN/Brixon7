import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export interface PortfolioExample {
  title: string;
  url: string;
  imageUrl?: string;
}

// 1. PROFILES
export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    fullName: text("full_name").notNull(),
    phone: text("phone"),
    avatarUrl: text("avatar_url"),
    bio: text("bio"),
    company: text("company"),
    website: text("website"),
    role: text("role").notNull().default("customer"), // 'customer' | 'admin'
    emailVerified: boolean("email_verified").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("profiles_email_uidx").on(table.email),
    index("profiles_role_idx").on(table.role),
  ]
);

// 2. ADMIN USERS
export const adminUsers = pgTable(
  "admin_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    adminRole: text("admin_role").notNull().default("super_admin"), // 'super_admin' | 'admin' | 'editor'
    permissions: jsonb("permissions").$type<string[]>().notNull().default(["*"]),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("admin_users_user_id_uidx").on(table.userId)]
);

// 3. AUTH SESSIONS
export const authSessions = pgTable(
  "auth_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("auth_sessions_token_hash_uidx").on(table.tokenHash),
    index("auth_sessions_user_id_idx").on(table.userId),
  ]
);

// 4. AUTH TOKENS (Email Verification & Password Reset)
export const authTokens = pgTable(
  "auth_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    type: text("type").notNull(), // 'email_verification' | 'password_reset'
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("auth_tokens_token_hash_uidx").on(table.tokenHash),
    index("auth_tokens_user_type_idx").on(table.userId, table.type),
  ]
);

// 5. PROJECT CATEGORIES
export const projectCategories = pgTable(
  "project_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("project_categories_slug_uidx").on(table.slug)]
);

// 6. PROJECTS / APPLICATIONS
export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    thumbnailUrl: text("thumbnail_url").notNull(),
    shortDescription: text("short_description").notNull(),
    detailedDescription: text("detailed_description").notNull(),
    categoryId: uuid("category_id").references(() => projectCategories.id, {
      onDelete: "set null",
    }),
    techStack: jsonb("tech_stack").$type<string[]>().notNull().default([]),
    liveDemoUrl: text("live_demo_url"),
    githubUrl: text("github_url"),
    status: text("status").notNull().default("live"), // 'live' | 'beta' | 'coming_soon'
    isFeatured: boolean("is_featured").notNull().default(false),
    isPublished: boolean("is_published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("projects_slug_uidx").on(table.slug),
    index("projects_category_idx").on(table.categoryId),
    index("projects_published_featured_idx").on(table.isPublished, table.isFeatured),
  ]
);

// 7. PROJECT IMAGES
export const projectImages = pgTable(
  "project_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(),
    caption: text("caption"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("project_images_project_id_idx").on(table.projectId)]
);

// 8. PRODUCT CATEGORIES
export const productCategories = pgTable(
  "product_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    icon: text("icon"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("product_categories_slug_uidx").on(table.slug)]
);

// 9. PRODUCTS (Digital Marketplace)
export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    thumbnailUrl: text("thumbnail_url").notNull(),
    galleryImages: jsonb("gallery_images").$type<string[]>().notNull().default([]),
    shortDescription: text("short_description").notNull(),
    description: text("description").notNull(),
    features: jsonb("features").$type<string[]>().notNull().default([]),
    priceInr: integer("price_inr").notNull().default(0),
    discountPriceInr: integer("discount_price_inr"),
    categoryId: uuid("category_id").references(() => productCategories.id, {
      onDelete: "set null",
    }),
    previewUrl: text("preview_url"),
    inventory: integer("inventory"), // null = unlimited digital downloads
    isFeatured: boolean("is_featured").notNull().default(false),
    isPublished: boolean("is_published").notNull().default(true),
    salesCount: integer("sales_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("products_slug_uidx").on(table.slug),
    index("products_category_idx").on(table.categoryId),
    index("products_published_featured_idx").on(table.isPublished, table.isFeatured),
  ]
);

// 10. PRODUCT FILES (Private downloadable digital assets)
export const productFiles = pgTable(
  "product_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    filePath: text("file_path").notNull(),
    fileSizeBytes: integer("file_size_bytes").notNull().default(0),
    mimeType: text("mime_type").notNull().default("application/octet-stream"),
    version: text("version").notNull().default("1.0.0"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("product_files_product_id_idx").on(table.productId)]
);

// 11. CARTS
export const carts = pgTable(
  "carts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("carts_user_product_uidx").on(table.userId, table.productId),
    index("carts_user_id_idx").on(table.userId),
  ]
);

// 12. ORDERS
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderNumber: text("order_number").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    status: text("status").notNull().default("pending"), // 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled'
    paymentStatus: text("payment_status").notNull().default("pending"), // 'pending' | 'paid' | 'failed' | 'refunded'
    subtotalInr: integer("subtotal_inr").notNull().default(0),
    discountInr: integer("discount_inr").notNull().default(0),
    couponCode: text("coupon_code"),
    totalInr: integer("total_inr").notNull().default(0),
    currency: text("currency").notNull().default("INR"),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    customerPhone: text("customer_phone"),
    razorpayOrderId: text("razorpay_order_id"),
    notes: text("notes"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("orders_order_number_uidx").on(table.orderNumber),
    index("orders_user_id_idx").on(table.userId),
    index("orders_status_idx").on(table.status, table.paymentStatus),
    index("orders_razorpay_order_id_idx").on(table.razorpayOrderId),
  ]
);

// 13. ORDER ITEMS
export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    productTitle: text("product_title").notNull(),
    productThumbnail: text("product_thumbnail"),
    unitPriceInr: integer("unit_price_inr").notNull(),
    quantity: integer("quantity").notNull().default(1),
    totalPriceInr: integer("total_price_inr").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("order_items_order_id_idx").on(table.orderId),
    index("order_items_product_id_idx").on(table.productId),
  ]
);

// 14. PAYMENTS
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    provider: text("provider").notNull().default("razorpay"),
    razorpayOrderId: text("razorpay_order_id"),
    razorpayPaymentId: text("razorpay_payment_id"),
    razorpaySignature: text("razorpay_signature"),
    method: text("method"), // 'upi' | 'card' | 'netbanking' | 'wallet' | 'free'
    amountInr: integer("amount_inr").notNull().default(0),
    currency: text("currency").notNull().default("INR"),
    status: text("status").notNull().default("created"), // 'created' | 'authorized' | 'captured' | 'failed' | 'refunded'
    failureReason: text("failure_reason"),
    refundId: text("refund_id"),
    refundedAt: timestamp("refunded_at", { withTimezone: true }),
    rawPayload: jsonb("raw_payload"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("payments_order_id_idx").on(table.orderId),
    index("payments_user_id_idx").on(table.userId),
    index("payments_razorpay_payment_id_idx").on(table.razorpayPaymentId),
  ]
);

// 15. SERVICES
export const services = pgTable(
  "services",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    shortDescription: text("short_description").notNull(),
    description: text("description").notNull(),
    features: jsonb("features").$type<string[]>().notNull().default([]),
    startingPriceInr: integer("starting_price_inr").notNull().default(0),
    priceLabel: text("price_label").notNull().default("Starting at"),
    deliveryTimeline: text("delivery_timeline").notNull().default("2-4 weeks"),
    portfolioExamples: jsonb("portfolio_examples")
      .$type<PortfolioExample[]>()
      .notNull()
      .default([]),
    category: text("category").notNull().default("Development"),
    coverImageUrl: text("cover_image_url"),
    icon: text("icon").notNull().default("code"),
    isFeatured: boolean("is_featured").notNull().default(false),
    isPublished: boolean("is_published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("services_slug_uidx").on(table.slug),
    index("services_published_idx").on(table.isPublished),
  ]
);

// 16. SERVICE INQUIRIES
export const serviceInquiries = pgTable(
  "service_inquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    serviceId: uuid("service_id").references(() => services.id, {
      onDelete: "set null",
    }),
    userId: uuid("user_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    customerName: text("customer_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    requiredService: text("required_service").notNull(),
    projectBudget: text("project_budget").notNull(),
    projectDescription: text("project_description").notNull(),
    status: text("status").notNull().default("new"), // 'new' | 'in_review' | 'quoted' | 'accepted' | 'archived'
    adminNotes: text("admin_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("service_inquiries_status_idx").on(table.status),
    index("service_inquiries_created_idx").on(table.createdAt),
  ]
);

// 17. YOUTUBE VIDEOS
export const youtubeVideos = pgTable(
  "youtube_videos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    youtubeUrl: text("youtube_url").notNull(),
    videoId: text("video_id").notNull(),
    thumbnailUrl: text("thumbnail_url").notNull(),
    description: text("description").notNull().default(""),
    category: text("category").notNull().default("SaaS & Coding"),
    duration: text("duration").notNull().default("12:40"),
    publishedDate: text("published_date"),
    isFeatured: boolean("is_featured").notNull().default(false),
    isPublished: boolean("is_published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("youtube_videos_category_idx").on(table.category),
    index("youtube_videos_published_featured_idx").on(
      table.isPublished,
      table.isFeatured
    ),
  ]
);

// 18. CONVERSATIONS (Live Chat & Customer Support)
export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    guestName: text("guest_name"),
    guestEmail: text("guest_email"),
    subject: text("subject").notNull().default("General Support"),
    status: text("status").notNull().default("open"), // 'open' | 'pending' | 'resolved'
    unreadByAdmin: integer("unread_by_admin").notNull().default(0),
    unreadByCustomer: integer("unread_by_customer").notNull().default(0),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("conversations_user_id_idx").on(table.userId),
    index("conversations_status_idx").on(table.status),
    index("conversations_last_message_idx").on(table.lastMessageAt),
  ]
);

// 19. MESSAGES
export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    senderRole: text("sender_role").notNull().default("customer"), // 'customer' | 'admin'
    body: text("body").notNull(),
    attachmentUrl: text("attachment_url"),
    attachmentName: text("attachment_name"),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("messages_conversation_id_idx").on(table.conversationId),
    index("messages_created_at_idx").on(table.createdAt),
  ]
);

// 20. CONTACT MESSAGES
export const contactMessages = pgTable(
  "contact_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    inquiryType: text("inquiry_type").notNull().default("general"), // 'general' | 'business' | 'partnership' | 'support'
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    status: text("status").notNull().default("new"), // 'new' | 'contacted' | 'in_progress' | 'completed' | 'rejected'
    adminNotes: text("admin_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("contact_messages_status_idx").on(table.status),
    index("contact_messages_created_idx").on(table.createdAt),
  ]
);

// 21. SITE SETTINGS & CMS CONTENT
export const siteSettings = pgTable(
  "site_settings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    key: text("key").notNull(),
    category: text("category").notNull().default("general"), // 'brand' | 'homepage' | 'about' | 'contact' | 'youtube' | 'social' | 'seo' | 'integrations'
    value: jsonb("value").notNull(),
    updatedBy: uuid("updated_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("site_settings_key_uidx").on(table.key),
    index("site_settings_category_idx").on(table.category),
  ]
);

// 22. PAGE VIEWS — real first-party website traffic analytics
export const pageViews = pgTable(
  "page_views",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    path: text("path").notNull(),
    referrer: text("referrer"),
    visitorId: text("visitor_id").notNull(),
    userId: uuid("user_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("page_views_created_idx").on(table.createdAt),
    index("page_views_path_idx").on(table.path),
    index("page_views_visitor_idx").on(table.visitorId),
  ]
);

// 23. COUPONS / DISCOUNT CODES
export const coupons = pgTable(
  "coupons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    description: text("description"),
    discountType: text("discount_type").notNull().default("percentage"),
    discountValue: integer("discount_value").notNull().default(0),
    minOrderInr: integer("min_order_inr").notNull().default(0),
    maxDiscountInr: integer("max_discount_inr"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    usageLimit: integer("usage_limit"),
    usedCount: integer("used_count").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("coupons_code_uidx").on(table.code),
    index("coupons_active_idx").on(table.isActive),
  ]
);

// 24. COUPON REDEMPTIONS
export const couponRedemptions = pgTable(
  "coupon_redemptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    couponId: uuid("coupon_id")
      .notNull()
      .references(() => coupons.id, { onDelete: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    code: text("code").notNull(),
    discountInr: integer("discount_inr").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("coupon_redemptions_coupon_idx").on(table.couponId),
    index("coupon_redemptions_order_idx").on(table.orderId),
  ]
);

// 25. ADMIN NOTIFICATIONS
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    type: text("type").notNull().default("system"),
    title: text("title").notNull(),
    message: text("message").notNull(),
    link: text("link"),
    isRead: boolean("is_read").notNull().default(false),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("notifications_read_idx").on(table.isRead),
    index("notifications_created_idx").on(table.createdAt),
  ]
);

// 26. LOGIN ACTIVITY LOGS
export const loginLogs = pgTable(
  "login_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    email: text("email").notNull(),
    status: text("status").notNull().default("success"), // 'success' | 'failed' | 'logout'
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("login_logs_user_idx").on(table.userId),
    index("login_logs_created_idx").on(table.createdAt),
  ]
);

// 27. PRODUCT DOWNLOADS (verified download tracking)
export const productDownloads = pgTable(
  "product_downloads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    fileId: uuid("file_id").references(() => productFiles.id, {
      onDelete: "set null",
    }),
    userId: uuid("user_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("product_downloads_product_idx").on(table.productId),
    index("product_downloads_created_idx").on(table.createdAt),
  ]
);
