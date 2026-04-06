-- 20260406000000_init_schema.sql

-- ─── 1. Profiles Table ───
-- Links Privy User IDs to their wallet addresses and metadata
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY, -- Privy DID (e.g., 'did:privy:...')
  starknet_address TEXT UNIQUE,
  evm_address TEXT,
  email TEXT,
  display_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid()::text = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid()::text = id);

-- ─── 2. Escrows Table ───
-- Tracks contract metadata (descriptions/titles) that isn't stored on-chain
CREATE TABLE IF NOT EXISTS public.escrows (
  id BIGINT PRIMARY KEY, -- The on-chain contract_id
  client_id TEXT REFERENCES public.profiles(id),
  freelancer_id TEXT REFERENCES public.profiles(id),
  title TEXT NOT NULL,
  description TEXT,
  token TEXT DEFAULT 'USDC',
  amount_total NUMERIC,
  amount_released NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'active', -- active, completed, disputed, cancelled
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for Escrows
ALTER TABLE public.escrows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view escrows"
  ON public.escrows FOR SELECT
  USING (true);

CREATE POLICY "Clients can update metadata"
  ON public.escrows FOR UPDATE
  USING (auth.uid()::text = client_id);

-- ─── Functions & Triggers ───

-- Automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE PROCEDURE update_updated_at_column();
