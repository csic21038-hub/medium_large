# Medium large — Sculpture & Objects

Static storefront connected to GitHub and Supabase, with a guarded Stripe Checkout integration.

美術作品を販売するWebサイトです。

## Local preview

Run `node server.js`, then open `http://localhost:4173/?editor=1`. Add `http://localhost:4173/**` to Supabase Auth's allowed redirect URLs for local account confirmation. For a hosted site, configure its HTTPS URL there as well.

## Supabase

The SQL migrations in `supabase/migrations/` create the editable product catalog, storefront settings, order records, webhook event idempotency table, image storage bucket, and RLS policies. The site has separate HOME, SHOP SCULPTURE, ABOUT, and GET IN TOUCH routes using `?page=home`, `?page=shop`, `?page=about`, and `?page=contact`. In the editor, each page has its own content form; the shop's individual works remain editable in the product list. Product images can be dragged into their image areas. HOME supports up to ten hero images, uploaded together by drag and drop or multi-select; the public slideshow changes every five seconds. Images must be JPEG, PNG, WebP, or AVIF and no larger than 5 MB each. They are stored in the public `product-images` bucket; only authenticated admins can upload them. The browser uses only the project's publishable key in `site-config.js`; never put a Supabase secret/service-role key or Stripe key in this repository.

To use the editor:

1. Open the site URL with `?editor=1`.
2. Create an Auth user from the editor or Supabase Dashboard.
3. In Supabase Auth, set that user's **app_metadata** to `{ "role": "admin" }`. Do not use user-editable `user_metadata` for this permission.
4. Sign in again so the browser gets a refreshed token. The editor updates the catalog through RLS.

## Stripe

The checkout button stays disabled by default. The server-side functions are in `supabase/functions/`; they re-read product prices from Supabase, require a configured shipping rate and site origin, and save orders only from signature-verified webhook events. Before enabling checkout, set these Edge Function secrets in Supabase:

- `STRIPE_SECRET_KEY` — use a restricted key with only the Checkout Session permissions required by this function.
- `STRIPE_SHIPPING_RATE_ID` — a shipping rate you configured for the small/medium pieces. The XL sculpture remains quote-only.
- `STRIPE_WEBHOOK_SECRET` — the signing secret for the deployed `stripe-webhook` function.
- `CHECKOUT_SITE_URL` — the exact HTTPS page URL of the published storefront, without a trailing slash (for example, `https://csic21038-hub.github.io/medium_large`). The function checks its origin and uses its path for return URLs.
- `CHECKOUT_ENABLED=true` — set only after checkout and webhook configuration are complete.

The webhook endpoint after deployment is `https://nnqtlogxwdpncqrayjtm.supabase.co/functions/v1/stripe-webhook`. Register it in Stripe for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `checkout.session.async_payment_failed`, then save the endpoint's signing secret as `STRIPE_WEBHOOK_SECRET`.

Create a Stripe sandbox for development. The connected Stripe account currently available to the project is live mode; do not use its live key for development. Configure the site URL in `site-config.js` and set `stripeCheckoutEnabled: true` only after the functions and webhook are deployed and verified.
