-- Brixon7 Personal Digital Empire — Supabase PostgreSQL Row Level Security (RLS) Policies
-- Note: The Next.js backend executes trusted server-side queries via Drizzle ORM (PostgreSQL)
-- with strict RBAC and ownership checks, while these policies protect Supabase Data API access.

-- 1. Enable RLS across all 27 public tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.youtube_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_downloads ENABLE ROW LEVEL SECURITY;

-- 2. Private schema helper function checking active admin authorization
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.is_brixon7_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    JOIN public.profiles p ON p.id = au.user_id
    WHERE au.user_id = (SELECT auth.uid())
      AND au.is_active = true
      AND p.role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION private.is_brixon7_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_brixon7_admin() TO authenticated, service_role;

-- 3. Restrict direct Data API privileges on sensitive tables & columns
REVOKE ALL ON TABLE
  public.admin_users,
  public.auth_sessions,
  public.auth_tokens,
  public.contact_messages,
  public.coupons,
  public.notifications,
  public.login_logs,
  public.page_views
FROM anon, authenticated;

REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.profiles FROM authenticated;
GRANT SELECT (
  id, email, full_name, phone, avatar_url, bio, company, website, role, email_verified, created_at, updated_at
) ON public.profiles TO authenticated;
GRANT UPDATE (
  full_name, phone, avatar_url, bio, company, website, updated_at
) ON public.profiles TO authenticated;

-- 4. Public read access for published catalog & CMS content
DROP POLICY IF EXISTS "Public read project categories" ON public.project_categories;
CREATE POLICY "Public read project categories" ON public.project_categories
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Anon read published projects" ON public.projects;
CREATE POLICY "Anon read published projects" ON public.projects
  FOR SELECT TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated read published projects" ON public.projects;
CREATE POLICY "Authenticated read published projects" ON public.projects
  FOR SELECT TO authenticated
  USING (is_published = true OR (SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Anon read published project images" ON public.project_images;
CREATE POLICY "Anon read published project images" ON public.project_images
  FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_images.project_id AND p.is_published = true
    )
  );

DROP POLICY IF EXISTS "Authenticated read published project images" ON public.project_images;
CREATE POLICY "Authenticated read published project images" ON public.project_images
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_brixon7_admin()) OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_images.project_id AND p.is_published = true
    )
  );

DROP POLICY IF EXISTS "Public read product categories" ON public.product_categories;
CREATE POLICY "Public read product categories" ON public.product_categories
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Anon read published products" ON public.products;
CREATE POLICY "Anon read published products" ON public.products
  FOR SELECT TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated read published products" ON public.products;
CREATE POLICY "Authenticated read published products" ON public.products
  FOR SELECT TO authenticated
  USING (is_published = true OR (SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Anon read published services" ON public.services;
CREATE POLICY "Anon read published services" ON public.services
  FOR SELECT TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated read published services" ON public.services;
CREATE POLICY "Authenticated read published services" ON public.services
  FOR SELECT TO authenticated
  USING (is_published = true OR (SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Anon read published videos" ON public.youtube_videos;
CREATE POLICY "Anon read published videos" ON public.youtube_videos
  FOR SELECT TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated read published videos" ON public.youtube_videos;
CREATE POLICY "Authenticated read published videos" ON public.youtube_videos
  FOR SELECT TO authenticated
  USING (is_published = true OR (SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Public read site settings" ON public.site_settings;
CREATE POLICY "Public read site settings" ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (true);

-- 5. Customer private data isolation
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR (SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users select own cart" ON public.carts;
CREATE POLICY "Users select own cart" ON public.carts
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users insert own cart" ON public.carts;
CREATE POLICY "Users insert own cart" ON public.carts
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users update own cart" ON public.carts;
CREATE POLICY "Users update own cart" ON public.carts
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users delete own cart" ON public.carts;
CREATE POLICY "Users delete own cart" ON public.carts
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users read own orders" ON public.orders;
CREATE POLICY "Users read own orders" ON public.orders
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Users read own order items" ON public.order_items;
CREATE POLICY "Users read own order items" ON public.order_items
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_brixon7_admin()) OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND o.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users read own payments" ON public.payments;
CREATE POLICY "Users read own payments" ON public.payments
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Paid customers read purchased files" ON public.product_files;
CREATE POLICY "Paid customers read purchased files" ON public.product_files
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_brixon7_admin()) OR EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      WHERE o.user_id = (SELECT auth.uid())
        AND o.payment_status = 'paid'
        AND oi.product_id = product_files.product_id
    )
  );

DROP POLICY IF EXISTS "Users read own downloads" ON public.product_downloads;
CREATE POLICY "Users read own downloads" ON public.product_downloads
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Users read own coupon redemptions" ON public.coupon_redemptions;
CREATE POLICY "Users read own coupon redemptions" ON public.coupon_redemptions
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Users read own service inquiries" ON public.service_inquiries;
CREATE POLICY "Users read own service inquiries" ON public.service_inquiries
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Users read own conversations" ON public.conversations;
CREATE POLICY "Users read own conversations" ON public.conversations
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Users read own conversation messages" ON public.messages;
CREATE POLICY "Users read own conversation messages" ON public.messages
  FOR SELECT TO authenticated
  USING (
    (SELECT private.is_brixon7_admin()) OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id AND c.user_id = (SELECT auth.uid())
    )
  );

-- 6. Explicit server-only policies on internal tables (defense in depth)
DROP POLICY IF EXISTS "Admin read admin users" ON public.admin_users;
CREATE POLICY "Admin read admin users" ON public.admin_users
  FOR SELECT TO authenticated
  USING ((SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Deny direct auth sessions access" ON public.auth_sessions;
CREATE POLICY "Deny direct auth sessions access" ON public.auth_sessions
  FOR ALL TO authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "Deny direct auth tokens access" ON public.auth_tokens;
CREATE POLICY "Deny direct auth tokens access" ON public.auth_tokens
  FOR ALL TO authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "Admin read contact messages" ON public.contact_messages;
CREATE POLICY "Admin read contact messages" ON public.contact_messages
  FOR SELECT TO authenticated
  USING ((SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Admin read coupons" ON public.coupons;
CREATE POLICY "Admin read coupons" ON public.coupons
  FOR SELECT TO authenticated
  USING ((SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Admin read notifications" ON public.notifications;
CREATE POLICY "Admin read notifications" ON public.notifications
  FOR SELECT TO authenticated
  USING ((SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Admin read login logs" ON public.login_logs;
CREATE POLICY "Admin read login logs" ON public.login_logs
  FOR SELECT TO authenticated
  USING ((SELECT private.is_brixon7_admin()));

DROP POLICY IF EXISTS "Admin read page views" ON public.page_views;
CREATE POLICY "Admin read page views" ON public.page_views
  FOR SELECT TO authenticated
  USING ((SELECT private.is_brixon7_admin()));
