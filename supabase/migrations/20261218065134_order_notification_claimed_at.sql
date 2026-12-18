alter table public.store_orders add column if not exists notification_claimed_at timestamptz;
