-- =====================================================================
-- চন্দ্রাবতী সদস্য ও অ্যালামনাই ডিরেক্টরি — Supabase PostgreSQL স্কিমা
-- ইডেমপোটেন্ট (একাধিকবার চালালেও নিরাপদ; পুরোনো টেবিলে name_bn/name_en যোগ করবে)
--
-- নিরাপত্তা নকশা:
--   1. anon রোল থেকে members টেবিলের SELECT / UPDATE / DELETE সম্পূর্ণ REVOKE করা।
--   2. anon রোল শুধু নিরাপদ কলামে pending অবস্থায় INSERT করতে পারবে
--      (status = 'pending', needs_review = false WITH CHECK)।
--   3. public_members ভিউতে শুধু status = 'approved' রো এবং ফোন বাদে ৯টি কলাম।
--   4. admin_users টেবিল + public.is_admin() (SECURITY DEFINER, search_path=public)
--      দিয়েই কেবল authenticated অ্যাডমিনরা members টেবিলে সম্পূর্ণ CRUD করতে পারবে।
--
-- এই ফাইলটি Supabase Dashboard → SQL Editor-এ একবার পেস্ট করে Run করুন।
-- =====================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------
-- ১. members টেবিল (cleaned_members.csv / supabase_import_ready.csv এর সাথে ১০০% সিঙ্ক)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) > 0),
  name_bn TEXT NOT NULL DEFAULT '',
  name_en TEXT NOT NULL DEFAULT '',
  blood_group TEXT NOT NULL DEFAULT '',
  department_full TEXT NOT NULL DEFAULT '',
  department_short TEXT NOT NULL DEFAULT '',
  session TEXT NOT NULL DEFAULT '',
  hall TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  needs_review BOOLEAN NOT NULL DEFAULT FALSE,
  review_note TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- আগের সংস্করণের টেবিল থাকলে নিরাপদে name_bn ও name_en কলাম যোগ করা (ইডেমপোটেন্ট)
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS name_bn TEXT NOT NULL DEFAULT '';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS name_en TEXT NOT NULL DEFAULT '';

-- ইনডেক্সসমূহ
CREATE INDEX IF NOT EXISTS idx_members_status ON public.members (status);
CREATE INDEX IF NOT EXISTS idx_members_blood_group ON public.members (blood_group);
CREATE INDEX IF NOT EXISTS idx_members_session ON public.members (session);
CREATE INDEX IF NOT EXISTS idx_members_hall ON public.members (hall);
CREATE INDEX IF NOT EXISTS idx_members_department_full ON public.members (department_full);
CREATE INDEX IF NOT EXISTS idx_members_department_short ON public.members (department_short);
CREATE INDEX IF NOT EXISTS idx_members_needs_review ON public.members (needs_review);
CREATE INDEX IF NOT EXISTS idx_members_name_lower ON public.members (lower(name));
CREATE INDEX IF NOT EXISTS idx_members_name_bn_lower ON public.members (lower(name_bn));
CREATE INDEX IF NOT EXISTS idx_members_name_en_lower ON public.members (lower(name_en));
CREATE INDEX IF NOT EXISTS idx_members_created_at_desc ON public.members (created_at DESC);

-- ---------------------------------------------------------------------
-- ২. updated_at অটো-আপডেট ট্রিগার
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_members_updated_at ON public.members;
CREATE TRIGGER trg_members_updated_at
  BEFORE UPDATE ON public.members
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------
-- ৩. admin_users টেবিল ও is_admin() ফাংশন
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_users FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.admin_users TO authenticated;

DROP POLICY IF EXISTS admin_users_read_self ON public.admin_users;
CREATE POLICY admin_users_read_self
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

-- ---------------------------------------------------------------------
-- ৪. members টেবিলের কঠোর প্রিভিলেজ ও RLS
-- ---------------------------------------------------------------------
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.members FROM PUBLIC, anon, authenticated;

-- anon: কোনো SELECT / UPDATE / DELETE নেই! শুধু নিরাপদ কলামে INSERT।
GRANT INSERT (
  name,
  name_bn,
  name_en,
  blood_group,
  department_full,
  department_short,
  session,
  hall,
  phone,
  status,
  needs_review,
  notes
) ON TABLE public.members TO anon;

-- authenticated: RLS-এর অধীনে CRUD (is_admin() সত্য না হলে শূন্য অ্যাক্সেস)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.members TO authenticated;

DROP POLICY IF EXISTS members_anon_insert_pending ON public.members;
DROP POLICY IF EXISTS members_admin_select ON public.members;
DROP POLICY IF EXISTS members_admin_insert ON public.members;
DROP POLICY IF EXISTS members_admin_update ON public.members;
DROP POLICY IF EXISTS members_admin_delete ON public.members;

CREATE POLICY members_anon_insert_pending
  ON public.members
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'pending'
    AND needs_review = FALSE
    AND char_length(btrim(name)) BETWEEN 2 AND 160
    AND char_length(coalesce(name_bn, '')) <= 160
    AND char_length(coalesce(name_en, '')) <= 160
    AND char_length(coalesce(blood_group, '')) <= 20
    AND char_length(coalesce(department_full, '')) <= 180
    AND char_length(coalesce(department_short, '')) <= 40
    AND char_length(coalesce(session, '')) <= 30
    AND char_length(coalesce(hall, '')) <= 160
    AND char_length(coalesce(phone, '')) <= 40
    AND char_length(coalesce(notes, '')) <= 1000
  );

CREATE POLICY members_admin_select
  ON public.members
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY members_admin_insert
  ON public.members
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY members_admin_update
  ON public.members
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY members_admin_delete
  ON public.members
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ---------------------------------------------------------------------
-- ৫. public_members ভিউ (ফোন নম্বর, notes, review_note সম্পূর্ণ বাদ)
--    security_invoker = false: শুধু approved সদস্যদের ৯টি পাবলিক কলাম।
-- ---------------------------------------------------------------------
DROP VIEW IF EXISTS public.public_members;

CREATE VIEW public.public_members
WITH (security_invoker = false)
AS
SELECT
  id,
  name,
  name_bn,
  name_en,
  blood_group,
  department_full,
  department_short,
  session,
  hall
FROM public.members
WHERE status = 'approved';

REVOKE ALL ON TABLE public.public_members FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.public_members TO anon, authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;

-- =====================================================================
-- প্রথম অ্যাডমিন যুক্ত করার নির্দেশনা (ম্যানুয়াল ধাপ):
--   1. Supabase Dashboard → Authentication → Sign In / Providers →
--      "Allow new users to sign up" বন্ধ করুন।
--   2. Authentication → Users → Add user → Create new user দিয়ে ইমেইল ও
--      শক্তিশালী পাসওয়ার্ড দিয়ে ইউজার তৈরি করুন।
--   3. নিচের SQL-টি ইমেইল বদলে SQL Editor-এ একবার চালান:
--
--      INSERT INTO public.admin_users (user_id, email, note)
--      SELECT id, email, 'Primary Admin'
--      FROM auth.users
--      WHERE email = 'admin@example.com'
--      ON CONFLICT (user_id) DO NOTHING;
-- =====================================================================
