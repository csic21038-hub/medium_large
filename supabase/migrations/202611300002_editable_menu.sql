create table if not exists public.storefront_settings (
  id text primary key check (id = 'main'),
  menu_items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.storefront_settings enable row level security;
grant select on public.storefront_settings to anon, authenticated;
grant update on public.storefront_settings to authenticated;

drop policy if exists "Public can read storefront settings" on public.storefront_settings;
create policy "Public can read storefront settings"
  on public.storefront_settings for select to anon, authenticated
  using (true);

drop policy if exists "Admins can update storefront settings" on public.storefront_settings;
create policy "Admins can update storefront settings"
  on public.storefront_settings for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

insert into public.storefront_settings (id, menu_items)
values (
  'main',
  '[{"label":"HOME","href":"#top"},{"label":"SCULPTURE","href":"#sculpture"},{"label":"ABOUT","href":"#about"},{"label":"GET IN TOUCH","href":"#contact"}]'::jsonb
)
on conflict (id) do nothing;
