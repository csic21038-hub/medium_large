alter table public.store_products
  add column if not exists image_width integer,
  add column if not exists image_height integer;

alter table public.store_products
  add constraint store_products_image_width_range
    check (image_width is null or image_width between 30 and 100),
  add constraint store_products_image_height_range
    check (image_height is null or image_height between 160 and 800);
