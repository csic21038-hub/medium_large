alter table public.storefront_settings
  add column if not exists page_content jsonb not null default '{}'::jsonb;
