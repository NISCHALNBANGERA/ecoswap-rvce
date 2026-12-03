-- EcoSwap RVCE — Complete Supabase Schema, Security Triggers, RLS & Atomic RPCs
-- Paste and run this entire script once in Supabase Dashboard -> SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Tables
CREATE TABLE IF NOT EXISTS public.users (
  uid uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  phone text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  seller_name text NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  price numeric NOT NULL CHECK (price >= 0),
  condition text NOT NULL,
  image_urls text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'RESERVED', 'SOLD')),
  is_featured boolean NOT NULL DEFAULT false,
  allow_barter boolean NOT NULL DEFAULT false,
  swap_wanted_item text,
  swap_balance_amount numeric NOT NULL DEFAULT 0 CHECK (swap_balance_amount >= 0),
  reserved_by uuid REFERENCES public.users(uid),
  active_order_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_status_created ON public.products (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_seller_created ON public.products (seller_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.product_contacts (
  product_id uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  seller_phone text NOT NULL,
  seller_email text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  product_name text NOT NULL,
  product_price numeric NOT NULL,
  product_image text,
  product_category text,
  seller_id uuid NOT NULL REFERENCES public.users(uid),
  seller_name text NOT NULL,
  seller_phone text NOT NULL,
  seller_email text NOT NULL,
  buyer_id uuid NOT NULL REFERENCES public.users(uid),
  buyer_name text NOT NULL,
  buyer_email text NOT NULL,
  buyer_phone text NOT NULL,
  pickup_location text NOT NULL,
  order_type text NOT NULL DEFAULT 'PURCHASE' CHECK (order_type IN ('PURCHASE', 'BARTER')),
  barter_offered_item text,
  barter_balance_amount numeric NOT NULL DEFAULT 0,
  order_status text NOT NULL DEFAULT 'Pending Seller Confirmation'
    CHECK (order_status IN ('Pending Seller Confirmation', 'Accepted', 'Completed', 'Cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_buyer_created ON public.orders (buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_seller_created ON public.orders (seller_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  sender_id uuid REFERENCES public.users(uid),
  title text NOT NULL,
  message text NOT NULL,
  order_id uuid,
  product_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications (recipient_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  reporter_email text NOT NULL,
  product_id uuid NOT NULL,
  product_name text NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Action Taken', 'Dismissed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.listing_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(uid) ON DELETE CASCADE,
  keyword text NOT NULL CHECK (char_length(trim(keyword)) >= 2 AND char_length(keyword) <= 60),
  category text NOT NULL DEFAULT 'All',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_listing_alerts_unique
  ON public.listing_alerts (user_id, lower(trim(keyword)), category);
CREATE INDEX IF NOT EXISTS idx_listing_alerts_user
  ON public.listing_alerts (user_id, created_at DESC);

-- 2. Security Helper Functions
CREATE OR REPLACE FUNCTION public.is_verified_rvce()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users au
    WHERE au.id = auth.uid()
      AND au.email_confirmed_at IS NOT NULL
      AND lower(au.email) ~ '^[^@]+@rvce\.edu\.in$'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.is_verified_rvce()
    AND EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.uid = auth.uid()
        AND u.role = 'admin'
    );
$$;

-- 3. Auth Triggers: Enforce @rvce.edu.in domain & prevent role self-elevation
CREATE OR REPLACE FUNCTION public.enforce_rvce_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NEW.email IS NULL OR lower(NEW.email) !~ '^[^@]+@rvce\.edu\.in$' THEN
    RAISE EXCEPTION 'Registration restricted: only official @rvce.edu.in email addresses are permitted.';
  END IF;

  INSERT INTO public.users (uid, name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'name'), ''), split_part(NEW.email, '@', 1)),
    lower(NEW.email),
    COALESCE(trim(NEW.raw_user_meta_data ->> 'phone'), ''),
    'student'
  )
  ON CONFLICT (uid) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_rvce_signup ON auth.users;
CREATE TRIGGER trg_enforce_rvce_signup
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.enforce_rvce_signup();

CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND current_setting('role', true) NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
    NEW.role := OLD.role;
  END IF;
  NEW.email := OLD.email;
  NEW.uid := OLD.uid;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_self_escalation ON public.users;
CREATE TRIGGER trg_prevent_role_self_escalation
BEFORE UPDATE ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.prevent_role_self_escalation();

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_alerts ENABLE ROW LEVEL SECURITY;

-- Users policies
DROP POLICY IF EXISTS "Users read own or admin" ON public.users;
CREATE POLICY "Users read own or admin" ON public.users
  FOR SELECT USING (auth.uid() = uid OR public.is_admin());

DROP POLICY IF EXISTS "Users update own profile" ON public.users;
CREATE POLICY "Users update own profile" ON public.users
  FOR UPDATE USING (public.is_verified_rvce() AND auth.uid() = uid)
  WITH CHECK (public.is_verified_rvce() AND auth.uid() = uid);

-- Products policies
DROP POLICY IF EXISTS "Verified RVCE read products" ON public.products;
CREATE POLICY "Verified RVCE read products" ON public.products
  FOR SELECT USING (
    public.is_verified_rvce() AND (
      status = 'AVAILABLE'
      OR seller_id = auth.uid()
      OR reserved_by = auth.uid()
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "Seller insert own product" ON public.products;
CREATE POLICY "Seller insert own product" ON public.products
  FOR INSERT WITH CHECK (
    public.is_verified_rvce()
    AND seller_id = auth.uid()
    AND status = 'AVAILABLE'
  );

DROP POLICY IF EXISTS "Seller or admin update product" ON public.products;
CREATE POLICY "Seller or admin update product" ON public.products
  FOR UPDATE USING (
    public.is_verified_rvce() AND (seller_id = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Seller delete non-sold or admin delete" ON public.products;
CREATE POLICY "Seller delete non-sold or admin delete" ON public.products
  FOR DELETE USING (
    public.is_verified_rvce() AND (
      (seller_id = auth.uid() AND status <> 'SOLD')
      OR public.is_admin()
    )
  );

-- Product contacts policies (only verified RVCE students)
DROP POLICY IF EXISTS "Verified read product contacts" ON public.product_contacts;
CREATE POLICY "Verified read product contacts" ON public.product_contacts
  FOR SELECT USING (public.is_verified_rvce());

DROP POLICY IF EXISTS "Seller upsert product contacts" ON public.product_contacts;
CREATE POLICY "Seller upsert product contacts" ON public.product_contacts
  FOR ALL USING (public.is_verified_rvce() AND (seller_id = auth.uid() OR public.is_admin()))
  WITH CHECK (public.is_verified_rvce() AND seller_id = auth.uid());

-- Orders policies
DROP POLICY IF EXISTS "Buyer seller admin read orders" ON public.orders;
CREATE POLICY "Buyer seller admin read orders" ON public.orders
  FOR SELECT USING (
    public.is_verified_rvce() AND (
      buyer_id = auth.uid() OR seller_id = auth.uid() OR public.is_admin()
    )
  );

-- Notifications policies
DROP POLICY IF EXISTS "Recipient read notifications" ON public.notifications;
CREATE POLICY "Recipient read notifications" ON public.notifications
  FOR SELECT USING (public.is_verified_rvce() AND recipient_id = auth.uid());

DROP POLICY IF EXISTS "Recipient update own notifications" ON public.notifications;
CREATE POLICY "Recipient update own notifications" ON public.notifications
  FOR UPDATE USING (public.is_verified_rvce() AND recipient_id = auth.uid());

-- Reports policies
DROP POLICY IF EXISTS "Reporter or admin read reports" ON public.reports;
CREATE POLICY "Reporter or admin read reports" ON public.reports
  FOR SELECT USING (
    public.is_verified_rvce() AND (reporter_id = auth.uid() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Verified user create report" ON public.reports;
CREATE POLICY "Verified user create report" ON public.reports
  FOR INSERT WITH CHECK (
    public.is_verified_rvce() AND reporter_id = auth.uid() AND status = 'Pending'
  );

DROP POLICY IF EXISTS "Admin update reports" ON public.reports;
CREATE POLICY "Admin update reports" ON public.reports
  FOR UPDATE USING (public.is_admin());

-- Listing alerts policies
DROP POLICY IF EXISTS "User manage own listing alerts" ON public.listing_alerts;
CREATE POLICY "User manage own listing alerts" ON public.listing_alerts
  FOR ALL USING (public.is_verified_rvce() AND user_id = auth.uid())
  WITH CHECK (public.is_verified_rvce() AND user_id = auth.uid());

-- Automatic trigger to notify subscribed students when a matching product is listed or becomes AVAILABLE again
CREATE OR REPLACE FUNCTION public.notify_matching_listing_alerts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status <> 'AVAILABLE' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'AVAILABLE' THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (recipient_id, sender_id, title, message, product_id)
  SELECT DISTINCT ON (a.user_id)
    a.user_id,
    NEW.seller_id,
    'Item Alert Match: ' || a.keyword,
    NEW.seller_name || ' just listed "' || NEW.name || '" for ₹' || round(NEW.price)::text || '!',
    NEW.id
  FROM public.listing_alerts a
  WHERE a.user_id <> NEW.seller_id
    AND (a.category = 'All' OR a.category = NEW.category)
    AND (
      position(lower(trim(a.keyword)) IN lower(NEW.name)) > 0
      OR position(lower(trim(a.keyword)) IN lower(NEW.description)) > 0
      OR position(lower(trim(a.keyword)) IN lower(NEW.category)) > 0
    )
  ORDER BY a.user_id, a.created_at DESC;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_matching_listing_alerts ON public.products;
CREATE TRIGGER trg_notify_matching_listing_alerts
AFTER INSERT OR UPDATE OF status ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.notify_matching_listing_alerts();

-- 5. Atomic Transaction RPC Functions
CREATE OR REPLACE FUNCTION public.get_platform_stats()
RETURNS json
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT json_build_object(
    'totalListings', (SELECT count(*) FROM public.products),
    'totalSold', (SELECT count(*) FROM public.products WHERE status = 'SOLD'),
    'totalReusedValue', (SELECT COALESCE(sum(price), 0) FROM public.products WHERE status = 'SOLD')
  );
$$;

DROP FUNCTION IF EXISTS public.place_order(uuid, text, text, text);
CREATE OR REPLACE FUNCTION public.place_order(
  p_product_id uuid,
  p_buyer_name text,
  p_buyer_phone text,
  p_pickup_location text,
  p_order_type text DEFAULT 'PURCHASE',
  p_barter_offered_item text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_buyer public.users%ROWTYPE;
  v_prod public.products%ROWTYPE;
  v_contact public.product_contacts%ROWTYPE;
  v_order_id uuid := gen_random_uuid();
  v_clean_type text := upper(COALESCE(NULLIF(trim(p_order_type), ''), 'PURCHASE'));
  v_clean_barter_item text := NULLIF(trim(COALESCE(p_barter_offered_item, '')), '');
  v_balance numeric := 0;
  v_notif_title text;
  v_notif_msg text;
BEGIN
  IF NOT public.is_verified_rvce() THEN
    RAISE EXCEPTION 'Verified @rvce.edu.in account required.';
  END IF;

  IF v_clean_type NOT IN ('PURCHASE', 'BARTER') THEN
    RAISE EXCEPTION 'Invalid order type.';
  END IF;

  SELECT * INTO v_buyer FROM public.users WHERE uid = v_uid;
  SELECT * INTO v_prod FROM public.products WHERE id = p_product_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This product listing no longer exists.';
  END IF;

  IF v_prod.seller_id = v_uid THEN
    RAISE EXCEPTION 'You cannot place an order on your own listing.';
  END IF;

  IF v_prod.status <> 'AVAILABLE' THEN
    RAISE EXCEPTION 'This product is no longer available (%).', v_prod.status;
  END IF;

  IF v_clean_type = 'BARTER' THEN
    IF NOT v_prod.allow_barter THEN
      RAISE EXCEPTION 'This listing is not open for barter exchange.';
    END IF;
    IF v_clean_barter_item IS NULL THEN
      RAISE EXCEPTION 'Please describe the item you are offering in exchange.';
    END IF;
    v_balance := COALESCE(v_prod.swap_balance_amount, 0);
  END IF;

  SELECT * INTO v_contact FROM public.product_contacts WHERE product_id = p_product_id;

  UPDATE public.products
  SET status = 'RESERVED',
      reserved_by = v_uid,
      active_order_id = v_order_id,
      updated_at = now()
  WHERE id = p_product_id;

  INSERT INTO public.orders (
    id, product_id, product_name, product_price, product_image, product_category,
    seller_id, seller_name, seller_phone, seller_email,
    buyer_id, buyer_name, buyer_email, buyer_phone,
    pickup_location, order_type, barter_offered_item, barter_balance_amount, order_status
  ) VALUES (
    v_order_id, v_prod.id, v_prod.name, v_prod.price, v_prod.image_urls[1], v_prod.category,
    v_prod.seller_id, v_prod.seller_name, COALESCE(v_contact.seller_phone, ''), COALESCE(v_contact.seller_email, ''),
    v_uid, trim(p_buyer_name), v_buyer.email, trim(p_buyer_phone),
    trim(p_pickup_location), v_clean_type, v_clean_barter_item, v_balance, 'Pending Seller Confirmation'
  );

  IF v_clean_type = 'BARTER' THEN
    v_notif_title := 'New Barter Swap Request';
    v_notif_msg := trim(p_buyer_name) || ' wants to swap "' || v_clean_barter_item || '"' ||
      CASE WHEN v_balance > 0 THEN ' + ₹' || round(v_balance)::text ELSE '' END ||
      ' for "' || v_prod.name || '" (Pickup: ' || trim(p_pickup_location) || ').';
  ELSE
    v_notif_title := 'New Order Request';
    v_notif_msg := trim(p_buyer_name) || ' requested "' || v_prod.name || '" (Pickup: ' || trim(p_pickup_location) || ').';
  END IF;

  INSERT INTO public.notifications (recipient_id, sender_id, title, message, order_id, product_id)
  VALUES (
    v_prod.seller_id,
    v_uid,
    v_notif_title,
    v_notif_msg,
    v_order_id,
    v_prod.id
  );

  RETURN v_order_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.accept_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_order public.orders%ROWTYPE;
BEGIN
  IF NOT public.is_verified_rvce() THEN
    RAISE EXCEPTION 'Verified @rvce.edu.in account required.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;
  IF v_order.seller_id <> v_uid THEN
    RAISE EXCEPTION 'Only the seller can accept this order.';
  END IF;
  IF v_order.order_status <> 'Pending Seller Confirmation' THEN
    RAISE EXCEPTION 'Order cannot be accepted in status "%".', v_order.order_status;
  END IF;

  UPDATE public.orders
  SET order_status = 'Accepted', updated_at = now()
  WHERE id = p_order_id;

  INSERT INTO public.notifications (recipient_id, sender_id, title, message, order_id, product_id)
  VALUES (
    v_order.buyer_id,
    v_uid,
    'Order Accepted by Seller',
    v_order.seller_name || ' accepted your order for "' || v_order.product_name || '". Coordinate pickup at ' || v_order.pickup_location || '.',
    v_order.id,
    v_order.product_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_order public.orders%ROWTYPE;
BEGIN
  IF NOT public.is_verified_rvce() THEN
    RAISE EXCEPTION 'Verified @rvce.edu.in account required.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;
  IF v_order.seller_id <> v_uid THEN
    RAISE EXCEPTION 'Only the seller can mark this order as sold.';
  END IF;
  IF v_order.order_status NOT IN ('Pending Seller Confirmation', 'Accepted') THEN
    RAISE EXCEPTION 'Only pending or accepted orders can be marked as completed.';
  END IF;

  UPDATE public.orders
  SET order_status = 'Completed', updated_at = now()
  WHERE id = p_order_id;

  UPDATE public.products
  SET status = 'SOLD', updated_at = now()
  WHERE id = v_order.product_id;

  INSERT INTO public.notifications (recipient_id, sender_id, title, message, order_id, product_id)
  VALUES (
    v_order.buyer_id,
    v_uid,
    'Order Marked as Completed',
    'Your purchase of "' || v_order.product_name || '" is complete. Thank you for promoting reuse at RVCE!',
    v_order.id,
    v_order.product_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_order public.orders%ROWTYPE;
  v_is_seller boolean;
  v_is_buyer boolean;
BEGIN
  IF NOT public.is_verified_rvce() THEN
    RAISE EXCEPTION 'Verified @rvce.edu.in account required.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  v_is_seller := (v_order.seller_id = v_uid);
  v_is_buyer := (v_order.buyer_id = v_uid);

  IF NOT v_is_seller AND NOT v_is_buyer THEN
    RAISE EXCEPTION 'Not authorized to cancel this order.';
  END IF;

  IF v_is_buyer AND NOT v_is_seller AND v_order.order_status <> 'Pending Seller Confirmation' THEN
    RAISE EXCEPTION 'You can only cancel an order before the seller confirms it.';
  END IF;

  IF v_order.order_status IN ('Completed', 'Cancelled') THEN
    RAISE EXCEPTION 'This order is already finalized.';
  END IF;

  UPDATE public.orders
  SET order_status = 'Cancelled', updated_at = now()
  WHERE id = p_order_id;

  UPDATE public.products
  SET status = 'AVAILABLE', reserved_by = NULL, active_order_id = NULL, updated_at = now()
  WHERE id = v_order.product_id AND active_order_id = v_order.id;

  INSERT INTO public.notifications (recipient_id, sender_id, title, message, order_id, product_id)
  VALUES (
    CASE WHEN v_is_seller THEN v_order.buyer_id ELSE v_order.seller_id END,
    v_uid,
    CASE WHEN v_is_seller THEN 'Reservation Cancelled by Seller' ELSE 'Order Cancelled by Buyer' END,
    CASE
      WHEN v_is_seller THEN v_order.seller_name || ' cancelled the reservation for "' || v_order.product_name || '".'
      ELSE v_order.buyer_name || ' cancelled their request for "' || v_order.product_name || '". Your listing is AVAILABLE again.'
    END,
    v_order.id,
    v_order.product_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_remove_product(p_product_id uuid, p_reason text DEFAULT 'Policy violation')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prod public.products%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges required.';
  END IF;

  SELECT * INTO v_prod FROM public.products WHERE id = p_product_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found.';
  END IF;

  DELETE FROM public.products WHERE id = p_product_id;

  INSERT INTO public.notifications (recipient_id, sender_id, title, message, product_id)
  VALUES (
    v_prod.seller_id,
    auth.uid(),
    'Listing Removed by Moderator',
    'Your listing "' || v_prod.name || '" was removed by an EcoSwap RVCE admin. Reason: ' || COALESCE(NULLIF(trim(p_reason), ''), 'Policy violation') || '.',
    v_prod.id
  );
END;
$$;

-- Green Contributor Badges & Campus Eco-Leaderboard (compares sold vs bought; badge uses highest count)
CREATE OR REPLACE FUNCTION public.get_eco_impact_data()
RETURNS json
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH completed_orders AS (
    SELECT seller_id, buyer_id, COALESCE(product_price, 0) AS price
    FROM public.orders
    WHERE order_status = 'Completed'
  ),
  enriched AS (
    SELECT
      u.uid,
      u.name,
      (SELECT count(*) FROM completed_orders o WHERE o.seller_id = u.uid)::int AS sold_count,
      (SELECT count(*) FROM completed_orders o WHERE o.buyer_id = u.uid)::int AS bought_count,
      (SELECT COALESCE(sum(o.price), 0) FROM completed_orders o WHERE o.seller_id = u.uid OR o.buyer_id = u.uid)::numeric AS reused_value
    FROM public.users u
  ),
  scored AS (
    SELECT *, GREATEST(sold_count, bought_count)::int AS highest_count, (sold_count + bought_count)::int AS total_trades
    FROM enriched
  )
  SELECT json_build_object(
    'myStats', COALESCE(
      (SELECT json_build_object('name', name, 'soldCount', sold_count, 'boughtCount', bought_count, 'highestCount', highest_count, 'totalTrades', total_trades, 'reusedValue', reused_value) FROM scored WHERE uid = auth.uid()),
      json_build_object('soldCount', 0, 'boughtCount', 0, 'highestCount', 0, 'totalTrades', 0, 'reusedValue', 0)
    ),
    'leaderboard', COALESCE(
      (SELECT json_agg(t) FROM (SELECT name, sold_count AS "soldCount", bought_count AS "boughtCount", highest_count AS "highestCount", total_trades AS "totalTrades", reused_value AS "reusedValue" FROM scored WHERE total_trades > 0 ORDER BY highest_count DESC, total_trades DESC, reused_value DESC LIMIT 20) t),
      '[]'::json
    )
  );
$$;

-- 6. Storage Bucket for Product Images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Verified RVCE upload own product images" ON storage.objects;
CREATE POLICY "Verified RVCE upload own product images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'product-images'
    AND public.is_verified_rvce()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Owner or admin delete product images" ON storage.objects;
CREATE POLICY "Owner or admin delete product images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'product-images'
    AND public.is_verified_rvce()
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

-- 7. Schema, Table & RPC Grants (RLS policies above strictly enforce row access)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_verified_rvce() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_platform_stats() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_order(uuid, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_order(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_order(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_order(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_remove_product(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_eco_impact_data() TO anon, authenticated;
