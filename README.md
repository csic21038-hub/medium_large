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

The public GitHub Pages storefront can start test checkouts when the Supabase Edge Function is explicitly configured in test mode; local testing is also supported from `http://localhost:4174/?editor=1&checkout-test=1` and from the canonical workspace `index.html` opened directly as a local file (test mode only; success/cancel return to the hosted site). The server-side functions in `supabase/functions/` re-read product prices from Supabase and save orders only from signature-verified webhook events. The checkout function refuses keys that do not match `CHECKOUT_MODE` (`test` requires `sk_test_` or `rk_test_`; `live` requires `sk_live_` or `rk_live_`). Configure these Edge Function secrets in Supabase using values from the existing Stripe test environment:

- `CHECKOUT_MODE=test` — selects the isolated test environment.
- `STRIPE_SECRET_KEY` — use a sandbox test key (`rk_test_` restricted key preferred; never use a live key for testing).
- Shipping is calculated in the cart from the selected destination region and server-verified product sizes, then charged as a separate Stripe shipping line. Domestic 10cm / 30cm / 60cm rates use the provided estimates; domestic multi-item carts move up one tier (10→30, 30→60), while larger combinations require an individual quote. A single domestic 90cm item uses the current 200-size regional rates, fixed without a packaging-size selector. Those amounts apply only through 2026-12-31; starting 2027-01-01, the domestic 90cm rate is held for individual quotes until revised rates are confirmed. International rates use the supplied one-item weight assumptions and region groups; the selected group limits the countries available in Stripe Checkout. International multi-item carts require an individual quote, and import duties/customs fees are separate. Confirm packed outer dimensions and weight before dispatch. Packaging is included in product prices; the domestic 90cm work price includes ¥2,000 packaging. The domestic 10cm ¥390 rate is provisional for the 150g bracket. `STRIPE_SHIPPING_RATE_ID` is not used by this regional shipping flow.
- `STRIPE_WEBHOOK_SECRET` — the sandbox webhook signing secret for the deployed `stripe-webhook` function.
- `CHECKOUT_SITE_URL=http://localhost:4173` — for local testing. The hosted test origin is fixed to `https://csic21038-hub.github.io/medium_large/` and is only accepted in test mode.
- `CHECKOUT_ENABLED=true` — set only after all sandbox values above are configured.

In the Stripe test environment, create a webhook endpoint at `https://nnqtlogxwdpncqrayjtm.supabase.co/functions/v1/stripe-webhook` and subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `checkout.session.async_payment_failed`. Keep `site-config.js` set to `stripeCheckoutEnabled: false`; the hosted page exposes only the test-checkout path, and the server rejects it unless a test key and test mode are configured. Test checkouts use the selected region's shipping estimate and never move real funds. Use Stripe's documented test card details.

The editor's **Stripeテストカタログへ同期** button copies shop product names, descriptions, Supabase-hosted images, and JPY prices to Stripe's test-mode Product Catalog. Saving or deleting a shop item runs the same synchronization automatically. Deploy `supabase/functions/sync-stripe-catalog/index.ts` as the `sync-stripe-catalog` Edge Function; it verifies the signed-in Supabase admin and only accepts a Stripe test key. Unpublished or deleted items are archived in Stripe, while changed prices create a new Stripe Price and set it as the product's default. Supabase remains the editable source of truth.

For a future live launch, create a separate live configuration and webhook, set `CHECKOUT_MODE=live`, and enable the public client only after the live flow is reviewed. Never put Stripe keys in `site-config.js` or any browser code.

### 購入通知メール

`stripe-webhook` は決済成功後に `medium.large0407@gmail.com` から同じアドレスへ作品名、個数、合計、注文番号を送信します。テスト決済の件名には `[テスト]` が付きます。Google アカウントで2段階認証を有効にし、[アプリ パスワード](https://myaccount.google.com/apppasswords)を作成してください。Supabase の Edge Functions の Secrets に `GMAIL_APP_PASSWORD` として登録します。通常のログインパスワードは使わず、秘密の値を Git に保存しないでください。

送信に失敗した場合は注文を保存したうえで Webhook が再試行を要求します。送信済み日時を注文に記録し、同時送信を防ぐための一時的な送信予約も記録します。
