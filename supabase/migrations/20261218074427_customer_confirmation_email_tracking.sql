ALTER TABLE public.store_orders
  ADD COLUMN IF NOT EXISTS customer_confirmation_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS customer_confirmation_claimed_at timestamptz;
