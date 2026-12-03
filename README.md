# Medium large — Sculpture & Objects

Static storefront connected to GitHub and Supabase, with a guarded Stripe Checkout integration.

美術作品を販売するWebサイトです。

## Local preview

Run `node server.js`, then open `http://localhost:4174/?editor=1`. Add `http://localhost:4174/**` to Supabase Auth's allowed redirect URLs for local account confirmation. For a hosted site, configure its HTTPS URL there as well.

## Supabase

The SQL migrations in `supabase/migrations/` create the editable product catalog, storefront settings, order records, webhook event idempotency table, image storage bucket, and RLS policies. The site has separate HOME, SHOP SCULPTURE, ABOUT, and GET IN TOUCH routes using `?page=home`, `?page=shop`, `?page=about`, and `?page=contact`. In the editor, each page has its own content form; the shop's individual works remain editable in the product list. Product images can be dragged into their image areas. HOME supports up to ten hero images, uploaded together by drag and drop or multi-select; the public slideshow changes every five seconds. Images must be JPEG, PNG, WebP, or AVIF and no larger than 5 MB each. They are stored in the public `product-images` bucket; only authenticated admins can upload them. The browser uses only the project's publishable key in `site-config.js`; never put a Supabase secret/service-role key or Stripe key in this repository.

To use the editor:

1. Open the site URL with `?editor=1`.
2. Create an Auth user from the editor or Supabase Dashboard.
3. In Supabase Auth, set that user's **app_metadata** to `{ "role": "admin" }`. Do not use user-editable `user_metadata` for this permission.
4. Sign in again so the browser gets a refreshed token. The editor updates the catalog through RLS.

## Stripe

The checkout button stays disabled on the public site by default. For local testing only, open `http://localhost:4174/?editor=1&checkout-test=1` (the launcher opens the configured local port); this local-only switch still requires the Supabase function to be explicitly configured in test mode. The server-side functions in `supabase/functions/` re-read product prices from Supabase and save orders only from signature-verified webhook events. The checkout function refuses keys that do not match `CHECKOUT_MODE` (`test` requires `sk_test_` or `rk_test_`; `live` requires `sk_live_` or `rk_live_`). For local test checkout, set these Edge Function secrets in Supabase using values from a Stripe sandbox:

- `CHECKOUT_MODE=test` — selects the isolated test environment.
- `STRIPE_SECRET_KEY` — use a sandbox test key (`rk_test_` restricted key preferred; never use a live key for testing).
- Test mode uses a clearly labeled ¥0 shipping option so it can be tried before real shipping costs are decided. `STRIPE_SHIPPING_RATE_ID` is only required later for live mode and must come from the live Stripe account.
- `STRIPE_WEBHOOK_SECRET` — the sandbox webhook signing secret for the deployed `stripe-webhook` function.
- `CHECKOUT_SITE_URL=http://localhost:4173` — for local-only testing; the function only permits this HTTP localhost URL in test mode.
- `CHECKOUT_ENABLED=true` — set only after all sandbox values above are configured.

In the Stripe sandbox, create a webhook endpoint at `https://nnqtlogxwdpncqrayjtm.supabase.co/functions/v1/stripe-webhook` and subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `checkout.session.async_payment_failed`. Keep `site-config.js` set to `stripeCheckoutEnabled: false`; the public site remains closed while the local test URL is enabled. To test a payment, add an eligible product and use Stripe's documented test card details.

The editor's **Stripeテストカタログへ同期** button copies shop product names, descriptions, Supabase-hosted images, and JPY prices to Stripe's test-mode Product Catalog. Saving or deleting a shop item runs the same synchronization automatically. Deploy `supabase/functions/sync-stripe-catalog/index.ts` as the `sync-stripe-catalog` Edge Function; it verifies the signed-in Supabase admin and only accepts a Stripe test key. Unpublished or deleted items are archived in Stripe, while changed prices create a new Stripe Price and set it as the product's default. Supabase remains the editable source of truth.

For a future live launch, create a separate live configuration and webhook, set `CHECKOUT_MODE=live`, and enable the public client only after the live flow is reviewed. Never put Stripe keys in `site-config.js` or any browser code.
