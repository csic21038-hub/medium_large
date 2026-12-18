import Stripe from 'npm:stripe@23.2.0';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const shippingRates: Record<string, { label: string; rates: Record<number, number>; international?: boolean; countries?: string[] }> = {
  tokyo: { label: '東京都内', rates: { 10: 390, 30: 1090, 60: 2090, 200: 3480 } },
  kanto_other: { label: '関東（東京都以外）', rates: { 10: 390, 30: 1230, 60: 2630, 200: 3480 } },
  south_tohoku: { label: '南東北', rates: { 10: 390, 30: 1230, 60: 2630, 200: 4600 } },
  shinetsu_hokuriku_tokai: { label: '信越・東海・北陸', rates: { 10: 390, 30: 1230, 60: 2630, 200: 4480 } },
  north_tohoku: { label: '北東北', rates: { 10: 390, 30: 1350, 60: 2780, 200: 4890 } },
  kansai: { label: '関西', rates: { 10: 390, 30: 1350, 60: 2780, 200: 4480 } },
  chugoku_shikoku: { label: '中国・四国', rates: { 10: 390, 30: 1480, 60: 2930, 200: 4890 } },
  hokkaido: { label: '北海道', rates: { 10: 390, 30: 1740, 60: 3250, 200: 5890 } },
  north_kyushu: { label: '北九州', rates: { 10: 390, 30: 1740, 60: 3250, 200: 5360 } },
  south_kyushu: { label: '南九州', rates: { 10: 390, 30: 1740, 60: 3250, 200: 5890 } },
  okinawa: { label: '沖縄本島', rates: { 10: 390, 30: 2070, 60: 4030, 200: 22660 } },
  intl_east_asia: { label: '台湾・韓国・中国', international: true, countries: ['TW', 'KR', 'CN'], rates: { 10: 1450, 30: 2200, 60: 4400, 90: 6400 } },
  intl_asia: { label: '香港・シンガポール・タイなど', international: true, countries: ['HK', 'SG', 'TH', 'MY', 'ID', 'PH', 'VN', 'IN', 'BD', 'LK', 'NP', 'PK', 'MM', 'KH', 'LA', 'BN', 'MO', 'MV'], rates: { 10: 1900, 30: 3150, 60: 5750, 90: 8150 } },
  intl_europe_oceania: { label: '欧州・カナダ・豪州など', international: true, countries: ['AD', 'AT', 'AU', 'BE', 'BG', 'CA', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'LI', 'LT', 'LU', 'LV', 'MC', 'MT', 'NL', 'NO', 'NZ', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK', 'SM', 'VA'], rates: { 10: 3150, 30: 4400, 60: 8800, 90: 13000 } },
  intl_us: { label: '米国', international: true, countries: ['US'], rates: { 10: 3900, 30: 5300, 60: 10300, 90: 20000 } },
  intl_latam_africa: { label: '中南米（メキシコ除く）・アフリカ', international: true, countries: ['AO', 'AR', 'BF', 'BI', 'BJ', 'BO', 'BW', 'CD', 'CF', 'CG', 'CI', 'CL', 'CM', 'CO', 'CR', 'CV', 'DJ', 'DO', 'DZ', 'EC', 'EG', 'ER', 'ET', 'GA', 'GH', 'GM', 'GN', 'GQ', 'GW', 'KE', 'KM', 'LR', 'LS', 'MA', 'MG', 'ML', 'MR', 'MU', 'MW', 'MZ', 'NA', 'NE', 'NG', 'NI', 'PA', 'PE', 'RW', 'SC', 'SD', 'SL', 'SN', 'SO', 'ST', 'SV', 'SZ', 'TD', 'TG', 'TN', 'TZ', 'UG', 'UY', 'ZA', 'ZM', 'ZW'], rates: { 10: 3600, 30: 5100, 60: 11100, 90: 17100 } }
};
const sagawaRateChangeAt = Date.parse('2026-12-31T15:00:00.000Z');

function shippingSizeCm(size: string | null): number | null {
  const normalized = String(size || '')
    .replace(/[０-９]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0xFEE0))
    .replace(/ｍｍ/gi, 'mm').replace(/ｃｍ/gi, 'cm').replace(/ｍ/gi, 'm').replace(/,/g, '');
  const unit = normalized.match(/(mm|cm|m)\s*$/i)?.[1]?.toLowerCase() || 'cm';
  const values = [...normalized.matchAll(/\d+(?:\.\d+)?/g)].map((match) => {
    const value = Number(match[0]);
    return unit === 'mm' ? value / 10 : unit === 'm' ? value * 100 : value;
  });
  return values.length ? Math.max(...values) : null;
}

function productQuantityLimit(product: { id: string; title: string; size: string | null }): number {
  const isEsque = /esque/i.test(`${product.title} ${product.id}`);
  return isEsque && (shippingSizeCm(product.size) ?? 0) >= 30 ? 5 : Infinity;
}

function calculateShipping(products: Array<{ size: string | null }>, quantities: Map<string, number>, regionId: string) {
  const region = shippingRates[regionId];
  if (!region) throw new Error('配送先地域を選択してください。');
  const dimensions = products.map((product) => shippingSizeCm(product.size));
  const largest = dimensions.some((size) => size == null) ? null : Math.max(...dimensions as number[]);
  let tier: number | 'quote' = largest == null ? 'quote' : largest <= 10 ? 10 : largest <= 30 ? 30 : largest <= 60 ? 60 : largest === 90 ? (region.international ? 90 : 200) : 'quote';
  const totalQuantity = [...quantities.values()].reduce((sum, quantity) => sum + quantity, 0);
  if (region.international && totalQuantity > 1) throw new Error('海外送料は1点発送分の料金です。複数作品は個別にお問い合わせください。');
  if (totalQuantity > 1 && tier !== 'quote') tier = tier === 10 ? 30 : tier === 30 ? 60 : 'quote';
  if (tier === 'quote') throw new Error('60cmを超える複数作品、または送料サイズを確認できない作品は個別見積もりです。');
  if (tier >= 200 && Date.now() >= sagawaRateChangeAt) throw new Error('2027年1月1日以降の国内90cm送料は改定後料金を確認して個別見積もりとなります。');
  const amount = region.rates[tier];
  if (amount == null) throw new Error('この地域の送料は個別見積もりです。');
  const shippingLabel = region.international ? `${tier}cm` : tier === 10 ? '10cm' : tier === 30 ? '30cm' : tier === 60 ? '60cm' : '90cm';
  return { regionId, regionLabel: region.label, tier, amount, shippingLabel, countries: region.countries };
}

Deno.serve(async (request) => {
  const checkoutMode = Deno.env.get('CHECKOUT_MODE');
  const origin = request.headers.get('origin');
  const configuredSiteUrl = Deno.env.get('CHECKOUT_SITE_URL');
  let siteBaseUrl = '';
  let allowedOrigin = 'null';
  let requestOrigin: URL | null = null;
  try { requestOrigin = new URL(origin || ''); } catch { /* Leave checkout closed when the origin is missing or invalid. */ }
  try {
    const siteUrl = new URL(configuredSiteUrl || '');
    const hostedTestOrigin = checkoutMode === 'test'
      && requestOrigin?.protocol === 'https:'
      && requestOrigin.origin === 'https://csic21038-hub.github.io';
    const localTestUrl = checkoutMode === 'test'
      && siteUrl.protocol === 'http:'
      && ['localhost', '127.0.0.1'].includes(siteUrl.hostname);
    const localTestOrigin = checkoutMode === 'test'
      && requestOrigin?.protocol === 'http:'
      && ['localhost', '127.0.0.1'].includes(requestOrigin.hostname);
    const localFileTestOrigin = checkoutMode === 'test' && origin === 'null';
    if (localFileTestOrigin) {
      // A directly opened file has the opaque "null" origin. Permit it only
      // for the explicitly test-only flow, and always return to the hosted site.
      siteBaseUrl = 'https://csic21038-hub.github.io/medium_large';
      allowedOrigin = 'null';
    } else if (localTestOrigin) {
      // Local test ports can change when another program already uses the default port.
      siteBaseUrl = requestOrigin!.origin;
      allowedOrigin = requestOrigin!.origin;
    } else if (hostedTestOrigin) {
      // GitHub Pages path for the hosted storefront; only the test environment may use it.
      siteBaseUrl = 'https://csic21038-hub.github.io/medium_large';
      allowedOrigin = requestOrigin!.origin;
    } else if (siteUrl.protocol === 'https:' || localTestUrl) {
      siteBaseUrl = siteUrl.toString().replace(/\/$/, '');
      allowedOrigin = siteUrl.origin;
    }
  } catch { /* Leave checkout closed when the site URL is missing or invalid. */ }
  const headers = { ...corsHeaders, 'Access-Control-Allow-Origin': allowedOrigin || 'null' };
  if (request.method === 'OPTIONS') return new Response('ok', { headers });
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers });
  if (!siteBaseUrl || origin !== allowedOrigin) return Response.json({ error: 'Origin is not configured' }, { status: 403, headers });

  const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
  const testKey = stripeKey?.startsWith('sk_test_') || stripeKey?.startsWith('rk_test_');
  const liveKey = stripeKey?.startsWith('sk_live_') || stripeKey?.startsWith('rk_live_');
  const keyMatchesMode = (checkoutMode === 'test' && testKey) || (checkoutMode === 'live' && liveKey);
  if (!keyMatchesMode || Deno.env.get('CHECKOUT_ENABLED') !== 'true') {
    return Response.json({ error: 'Checkout is not configured for the selected mode.' }, { status: 503, headers });
  }

  const publishableKey = request.headers.get('apikey') || '';
  const configuredKeys = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
  let allowedKeys: string[] = [];
  try {
    const parsed = configuredKeys ? JSON.parse(configuredKeys) : {};
    allowedKeys = Object.values(parsed).filter((value): value is string => typeof value === 'string');
  } catch { /* Keep an empty allowlist when platform configuration is malformed. */ }
  const legacyAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!allowedKeys.includes(publishableKey) && publishableKey !== legacyAnonKey) {
    return Response.json({ error: 'Invalid application key.' }, { status: 401, headers });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!supabaseUrl || !legacyAnonKey) return Response.json({ error: 'Catalog service is unavailable.' }, { status: 503, headers });
  const supabase = createClient(supabaseUrl, legacyAnonKey, { auth: { persistSession: false } });
  const stripe = new Stripe(stripeKey, { apiVersion: '2026-11-18.endive' as Stripe.LatestApiVersion });

  try {
    const body = await request.json();
    const requested = Array.isArray(body.items) ? body.items : [];
    const shippingRegionId = typeof body.shipping_region === 'string' ? body.shipping_region : '';
    if (requested.length < 1 || requested.length > 20) return Response.json({ error: 'Invalid cart.' }, { status: 400, headers });

    const quantities = new Map<string, number>();
    for (const item of requested) {
      const id = typeof item?.id === 'string' ? item.id : '';
      const quantity = Number(item?.quantity);
      if (!id || !Number.isSafeInteger(quantity) || quantity < 1 || !Number.isSafeInteger((quantities.get(id) || 0) + quantity)) {
        return Response.json({ error: 'Invalid cart item.' }, { status: 400, headers });
      }
      quantities.set(id, (quantities.get(id) || 0) + quantity);
    }

    const { data: products, error } = await supabase.from('store_products')
      .select('id,title,price,size,material,status,is_published,checkout_enabled,shipping_mode')
      .in('id', [...quantities.keys()]);
    if (error || !products || products.length !== quantities.size) return Response.json({ error: 'A product is unavailable.' }, { status: 409, headers });
    if (products.some((product) => (quantities.get(product.id) || 0) > productQuantityLimit(product))) {
      return Response.json({ error: '作品ごとの購入上限を超えています。' }, { status: 400, headers });
    }
    const unavailable = products.some((product) => !product.is_published || product.status !== 'available' || (checkoutMode !== 'test' && (!product.checkout_enabled || product.shipping_mode !== 'flat_rate')));
    if (unavailable) {
      return Response.json({ error: 'A cart item requires a separate shipping quote.' }, { status: 409, headers });
    }
    const shipping = calculateShipping(products, quantities, shippingRegionId);

    const { data: stripeProducts } = await stripe.products.list({ active: true, limit: 100 });
    const catalogByStoreId = new Map<string, Stripe.Product>();
    for (const item of stripeProducts) {
      if (item.metadata.store_source === 'medium_large' && item.metadata.store_product_id) {
        catalogByStoreId.set(item.metadata.store_product_id, item);
      }
    }
    const lineItems = await Promise.all(products.map(async (product) => {
      const stripeProduct = catalogByStoreId.get(product.id);
      if (!stripeProduct) throw new Error(`商品「${product.title}」がStripeの商品カタログにありません。先にカタログを同期してください。`);
      const { data: prices } = await stripe.prices.list({ product: stripeProduct.id, active: true, limit: 100 });
      const price = prices.find((item) => item.currency === 'jpy' && item.unit_amount === product.price);
      if (!price) throw new Error(`商品「${product.title}」の価格がStripeの商品カタログと一致しません。`);
      return { price: price.id, quantity: quantities.get(product.id)! };
    }));
    const shippingOptions = [{
      shipping_rate_data: {
        type: 'fixed_amount' as const,
        display_name: `送料（${shipping.regionLabel}）`,
        fixed_amount: { amount: shipping.amount, currency: 'jpy' }
      }
    }];
    const metadataItems = products.map((product) => ({ id: product.id, quantity: quantities.get(product.id), title: product.title, unit_amount: product.price }));
    const randomLetters = Array.from({ length: 8 }, () => String.fromCharCode(97 + crypto.getRandomValues(new Uint8Array(1))[0] % 26)).join('');
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      custom_text: {
        shipping_address: { message: '※メールが届かない場合は、迷惑メールフォルダをご確認ください' }
      },
      line_items: lineItems,
      shipping_address_collection: { allowed_countries: shipping.countries || ['JP'] },
      shipping_options: shippingOptions,
      success_url: `${siteBaseUrl}/?page=shop&checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteBaseUrl}/?page=shop&checkout=cancelled`,
      metadata: {
        items: JSON.stringify(metadataItems),
        shipping_region: shipping.regionId,
        shipping_tier_cm: String(shipping.tier),
        shipping_amount: String(shipping.amount)
      },
      integration_identifier: `medium_large_${randomLetters}`
    });
    return Response.json({ url: session.url }, { headers });
  } catch (error) {
    console.error('Checkout session creation failed.', error instanceof Error ? error.message : 'unknown error');
    return Response.json({ error: 'Unable to start checkout.' }, { status: 500, headers });
  }
});
