/*
# SkillSwap — core schema

## What this migration does
Creates the three tables that power SkillSwap, a skill-exchange board
where authenticated users list skills they can teach and skills they
want to learn, then send each other "swap requests" to arrange a trade.

## Tables

### profiles
- `id` (uuid, primary key, matches auth.users.id) — one row per user.
- `display_name` (text, not null) — shown across the app.
- `bio` (text) — short personal description.
- `created_at` (timestamptz, default now()).
- One row per authenticated user. We do NOT create a profile row from
  RLS; the app inserts it on first sign-in so the user owns it.

### skills
- `id` (uuid, primary key).
- `user_id` (uuid, not null, defaults to auth.uid()) — owner.
- `name` (text, not null) — the skill, e.g. "Guitar".
- `type` (text, not null) — either 'teach' or 'learn'.
- `proficiency` (text, not null) — 'beginner' | 'intermediate' | 'advanced'
  for 'teach' skills; 'want' for 'learn' skills (stored as-is for simplicity).
- `created_at` (timestamptz, default now()).
- CHECK constraint enforces type IN ('teach','learn').

### swap_requests
- `id` (uuid, primary key).
- `requester_id` (uuid, not null, defaults to auth.uid()) — who sent it.
- `receiver_id` (uuid, not null) — who receives it.
- `requester_skill_id` (uuid, references skills) — what requester offers.
- `receiver_skill_id` (uuid, references skills) — what receiver offers.
- `message` (text) — optional note from requester.
- `status` (text, not null, default 'pending') — 'pending'|'accepted'|'declined'|'cancelled'.
- `created_at` (timestamptz, default now()).
- CHECK constraint enforces status values.

## Security (Row Level Security)
All tables have RLS enabled. Policies are owner-scoped using auth.uid():

- profiles: a user can SELECT all profiles (to browse people) but only
  UPDATE/INSERT their own. We allow SELECT to all authenticated users
  because browsing other members is the core feature; display_name and
  bio are public by design.
- skills: SELECT is open to all authenticated users (so people can browse
  what others teach/want). INSERT/UPDATE/DELETE are owner-only.
- swap_requests: a user can see requests they sent OR received
  (USING clause ORs both sides). INSERT is owner-only (requester).
  UPDATE is allowed only for the receiver (to accept/decline) or the
  requester (to cancel), scoped via WITH CHECK that the row still
  belongs to one of them. DELETE is owner-only (requester can withdraw).

## Indexes
- skills(user_id) — profile pages filter by owner.
- skills(type) — explore filters by teach/learn.
- swap_requests(requester_id), swap_requests(receiver_id) — inbox queries.
*/

-- profiles -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  bio text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_all" ON profiles;
CREATE POLICY "profiles_select_all"
  ON profiles FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own"
  ON profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- skills -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('teach', 'learn')),
  proficiency text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "skills_select_all" ON skills;
CREATE POLICY "skills_select_all"
  ON skills FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "skills_insert_own" ON skills;
CREATE POLICY "skills_insert_own"
  ON skills FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "skills_update_own" ON skills;
CREATE POLICY "skills_update_own"
  ON skills FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "skills_delete_own" ON skills;
CREATE POLICY "skills_delete_own"
  ON skills FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_skills_user_id ON skills(user_id);
CREATE INDEX IF NOT EXISTS idx_skills_type ON skills(type);

-- swap_requests ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS swap_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requester_skill_id uuid REFERENCES skills(id) ON DELETE SET NULL,
  receiver_skill_id uuid REFERENCES skills(id) ON DELETE SET NULL,
  message text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE swap_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "swaps_select_parties" ON swap_requests;
CREATE POLICY "swaps_select_parties"
  ON swap_requests FOR SELECT TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = receiver_id);

DROP POLICY IF EXISTS "swaps_insert_own" ON swap_requests;
CREATE POLICY "swaps_insert_own"
  ON swap_requests FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = requester_id);

DROP POLICY IF EXISTS "swaps_update_parties" ON swap_requests;
CREATE POLICY "swaps_update_parties"
  ON swap_requests FOR UPDATE TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = receiver_id)
  WITH CHECK (auth.uid() = requester_id OR auth.uid() = receiver_id);

DROP POLICY IF EXISTS "swaps_delete_own" ON swap_requests;
CREATE POLICY "swaps_delete_own"
  ON swap_requests FOR DELETE TO authenticated
  USING (auth.uid() = requester_id);

CREATE INDEX IF NOT EXISTS idx_swaps_requester ON swap_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_swaps_receiver ON swap_requests(receiver_id);
