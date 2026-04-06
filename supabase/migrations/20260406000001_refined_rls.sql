-- 20260406000001_refined_rls.sql

-- ─── 1. Refine Profiles Policies ───
-- Ensure user can manage their own profile

DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid()::text = id);

CREATE POLICY "Users can create their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid()::text = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid()::text = id);

-- ─── 2. Refine Escrows Policies ───

DROP POLICY IF EXISTS "Anyone can view escrows" ON public.escrows;
DROP POLICY IF EXISTS "Clients can update metadata" ON public.escrows;

-- Visibility: for this product, escrows are public for transparency
CREATE POLICY "Public view of escrows"
  ON public.escrows FOR SELECT
  USING (true);

-- Creation: only the authenticated client can create an entry where they are the client
CREATE POLICY "Clients can insert escrows"
  ON public.escrows FOR INSERT
  WITH CHECK (auth.uid()::text = client_id);

-- Updates: only the client can update their contract metadata
CREATE POLICY "Clients can update metadata"
  ON public.escrows FOR UPDATE
  USING (auth.uid()::text = client_id);

-- Deletion: restrictive by default
CREATE POLICY "No one can delete escrows"
  ON public.escrows FOR DELETE
  USING (false);

-- ─── 3. Add Indexes ───
-- For faster searching by addresses and status

CREATE INDEX IF NOT EXISTS idx_profiles_starknet_address ON public.profiles(starknet_address);
CREATE INDEX IF NOT EXISTS idx_escrows_client_id ON public.escrows(client_id);
CREATE INDEX IF NOT EXISTS idx_escrows_freelancer_id ON public.escrows(freelancer_id);
CREATE INDEX IF NOT EXISTS idx_escrows_status ON public.escrows(status);
