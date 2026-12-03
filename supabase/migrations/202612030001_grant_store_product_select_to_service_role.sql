-- Allow the server-side catalog sync function to read products without
-- granting client-side access to the service role.
GRANT SELECT ON TABLE public.store_products TO service_role;
