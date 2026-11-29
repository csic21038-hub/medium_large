create table if not exists public.store_products (
  id text primary key,
  title text not null,
  category text not null default 'SCULPTURE / 彫刻',
  price integer not null check (price >= 0),
  badge text not null default '',
  status text not null default 'available' check (status in ('available', 'preparing', 'sold_out')),
  material_group text not null default 'pla',
  size text not null default '',
  material text not null default '',
  keywords text[] not null default '{}',
  description text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  checkout_enabled boolean not null default true,
  shipping_mode text not null default 'flat_rate' check (shipping_mode in ('flat_rate', 'quote')),
  updated_at timestamptz not null default now()
);

alter table public.store_products enable row level security;
grant select on public.store_products to anon, authenticated;
grant insert, update, delete on public.store_products to authenticated;

drop policy if exists "Public can read published products" on public.store_products;
create policy "Public can read published products"
  on public.store_products for select to anon, authenticated
  using (is_published or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert products" on public.store_products;
create policy "Admins can insert products"
  on public.store_products for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update products" on public.store_products;
create policy "Admins can update products"
  on public.store_products for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete products" on public.store_products;
create policy "Admins can delete products"
  on public.store_products for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

insert into public.store_products
  (id, title, category, price, badge, status, material_group, size, material, keywords, description, sort_order, is_published, checkout_enabled, shipping_mode)
values
  ('esque-xs', '《esque》 XS', 'SCULPTURE / 彫刻', 500, 'XS / 10cm', 'available', 'pla', '10cm', 'PLAフィラメント / PLA filament', array['esque','xs','10cm','500','sculpture','彫刻','pla','filament','フィラメント'], '', 1, true, true, 'flat_rate'),
  ('esque-concrete', '《esque》 Concrete model', 'SCULPTURE / 彫刻', 2500, 'CONCRETE / 20cm', 'available', 'concrete', '20cm', 'コンクリート / Concrete', array['esque','concrete','model','20cm','2500','sculpture','彫刻','コンクリート'], '', 2, true, true, 'flat_rate'),
  ('esque-s', '《esque》 S', 'SCULPTURE / 彫刻', 5000, 'S / 30cm', 'available', 'pla', '30cm', 'PLAフィラメント / PLA filament', array['esque','s','30cm','5000','sculpture','彫刻','pla','filament','フィラメント'], '', 3, true, true, 'flat_rate'),
  ('esque-xl', '《esque》 XL', 'SCULPTURE / 彫刻', 250000, 'XL / 1.8m', 'available', 'pla', '1.8m', 'PLAフィラメント / PLA filament', array['esque','xl','1.8m','250000','sculpture','彫刻','pla','filament','フィラメント'], '', 4, true, false, 'quote')
on conflict (id) do update set
  title = excluded.title, category = excluded.category, price = excluded.price, badge = excluded.badge,
  status = excluded.status, material_group = excluded.material_group, size = excluded.size,
  material = excluded.material, keywords = excluded.keywords, sort_order = excluded.sort_order,
  is_published = excluded.is_published, checkout_enabled = excluded.checkout_enabled,
  shipping_mode = excluded.shipping_mode, updated_at = now();

create table if not exists public.store_orders (
  id bigint generated always as identity primary key,
  stripe_session_id text not null unique,
  status text not null check (status in ('pending', 'paid', 'failed')),
  currency text not null default 'jpy',
  amount_total integer,
  customer_email text,
  customer_name text,
  shipping_address jsonb,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.store_orders enable row level security;
grant select on public.store_orders to authenticated;
drop policy if exists "Admins can read orders" on public.store_orders;
create policy "Admins can read orders" on public.store_orders
  for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create table if not exists public.stripe_webhook_events (
  event_id text primary key,
  event_type text not null,
  received_at timestamptz not null default now()
);
alter table public.stripe_webhook_events enable row level security;
revoke all on public.stripe_webhook_events from anon, authenticated;
