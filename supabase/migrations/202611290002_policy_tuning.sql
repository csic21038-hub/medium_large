drop policy if exists "Public can read published products" on public.store_products;
create policy "Public can read published products"
  on public.store_products for select to anon, authenticated
  using (is_published or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert products" on public.store_products;
create policy "Admins can insert products"
  on public.store_products for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update products" on public.store_products;
create policy "Admins can update products"
  on public.store_products for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete products" on public.store_products;
create policy "Admins can delete products"
  on public.store_products for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can read orders" on public.store_orders;
create policy "Admins can read orders" on public.store_orders
  for select to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "No client access to webhook events" on public.stripe_webhook_events
  for all to anon, authenticated using (false) with check (false);
