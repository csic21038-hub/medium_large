import Stripe from 'npm:stripe@23.2.0';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

function getPublishableKey(): string {
  const configured = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
  try {
    const parsed = configured ? JSON.parse(configured) : {};
    const key = Object.values(parsed).find((value): value is string => typeof value === 'string');
    if (key) return key;
  } catch { /* Fall back to the legacy anon key when available. */ }
  return Deno.env.get('SUPABASE_ANON_KEY') || '';
}

Deno.serve(async (request) => {
  const mode = Deno.env.get('CHECKOUT_MODE');
  const origin = request.headers.get('origin') || '';
  const configuredSiteUrl = Deno.env.get('CHECKOUT_SITE_URL') || '';
  let allowedOrigin = '';
  try {
    const requestUrl = new URL(origin);
    const configuredUrl = new URL(configuredSiteUrl);
    const localTestOrigin = mode === 'test' && requestUrl.protocol === 'http:'
      && ['localhost', '127.0.0.1'].includes(requestUrl.hostname);
    const publishedSiteOrigin = requestUrl.protocol === 'https:'
      && requestUrl.origin === 'https://csic21038-hub.github.io';
    if (localTestOrigin) allowedOrigin = requestUrl.origin;
    else if (publishedSiteOrigin) allowedOrigin = requestUrl.origin;
    else if (configuredUrl.protocol === 'https:' && configuredUrl.origin === requestUrl.origin) allowedOrigin = requestUrl.origin;
  } catch { /* Reject missing or invalid browser origins. */ }
  const headers = { ...corsHeaders, 'Access-Control-Allow-Origin': allowedOrigin || 'null' };
  if (request.method === 'OPTIONS') return new Response('ok', { headers });
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers });
  if (!allowedOrigin || origin !== allowedOrigin) return Response.json({ error: 'Origin is not configured.' }, { status: 403, headers });

  const stripeKey = Deno.env.get('STRIPE_SECRET_KEY') || '';
  if (mode !== 'test' || !(stripeKey.startsWith('sk_test_') || stripeKey.startsWith('rk_test_'))) {
    return Response.json({ error: 'Stripeのテスト環境が設定されていません。' }, { status: 503, headers });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const publishableKey = getPublishableKey();
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const authorization = request.headers.get('Authorization') || '';
  const token = authorization.replace(/^Bearer\s+/i, '');
  if (!supabaseUrl || !publishableKey || !serviceRoleKey || !token || token === authorization) {
    return Response.json({ error: '管理者ログインを確認できません。' }, { status: 401, headers });
  }

  const authClient = createClient(supabaseUrl, publishableKey, { auth: { persistSession: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || authData.user?.app_metadata?.role !== 'admin') {
    return Response.json({ error: 'Stripe同期には管理者ログインが必要です。' }, { status: 403, headers });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
  const { data: products, error: catalogError } = await supabase
    .from('store_products')
    .select('id,title,description,price,image_url,is_published,status,size,material,material_group,category');
  if (catalogError || !products) {
    console.error('Could not read the shop catalog.', catalogError?.message || 'unknown error');
    return Response.json({ error: 'サイトの商品一覧を読み込めませんでした。' }, { status: 500, headers });
  }

  const stripe = new Stripe(stripeKey, { apiVersion: '2026-11-18.endive' as Stripe.LatestApiVersion });
  const catalogByStoreId = new Map<string, Stripe.Product>();
  for (const active of [true, false]) {
    let startingAfter: string | undefined;
    while (true) {
      const page = await stripe.products.list({ active, limit: 100, ...(startingAfter ? { starting_after: startingAfter } : {}) });
      for (const product of page.data) {
        if (product.metadata.store_source === 'medium_large' && product.metadata.store_product_id && !catalogByStoreId.has(product.metadata.store_product_id)) {
          catalogByStoreId.set(product.metadata.store_product_id, product);
        }
      }
      if (!page.has_more || !page.data.length) break;
      startingAfter = page.data[page.data.length - 1].id;
    }
  }

  let storageHost = '';
  try { storageHost = new URL(supabaseUrl).hostname; } catch { /* Images are omitted if the project URL is invalid. */ }
  const currentIds = new Set(products.map((product) => product.id));
  const results: Array<{ id: string; title: string; price_id?: string; status: string }> = [];
  const errors: Array<{ id: string; title: string; message: string }> = [];

  for (const product of products) {
    try {
      const title = String(product.title || product.id).trim().slice(0, 250);
      const description = String(product.description || '').trim().slice(0, 500);
      const imageUrl = String(product.image_url || '');
      const images: string[] = [];
      try {
        const parsedImage = new URL(imageUrl);
        if (parsedImage.protocol === 'https:' && parsedImage.hostname === storageHost) images.push(parsedImage.toString());
      } catch { /* Keep the catalog image list empty if no valid Supabase image is set. */ }

      const metadata = {
        store_source: 'medium_large',
        store_product_id: String(product.id),
        store_status: String(product.status || ''),
        store_size: String(product.size || '').slice(0, 500),
        store_material: String(product.material || '').slice(0, 500),
        store_material_group: String(product.material_group || '').slice(0, 500),
        store_category: String(product.category || '').slice(0, 500)
      };
      const attributes = { name: title, description, images, metadata, active: Boolean(product.is_published) };
      let stripeProduct = catalogByStoreId.get(product.id);
      stripeProduct = stripeProduct
        ? await stripe.products.update(stripeProduct.id, attributes)
        : await stripe.products.create(attributes);
      catalogByStoreId.set(product.id, stripeProduct);

      const unitAmount = Number(product.price);
      if (!Number.isSafeInteger(unitAmount) || unitAmount < 1) {
        throw new Error('価格は1円以上の整数にしてください。');
      }
      const { data: prices } = await stripe.prices.list({ product: stripeProduct.id, active: true, limit: 100 });
      let price = prices.find((item) => item.currency === 'jpy' && item.unit_amount === unitAmount);
      if (!price) {
        price = await stripe.prices.create({
          product: stripeProduct.id,
          currency: 'jpy',
          unit_amount: unitAmount,
          metadata: { store_source: 'medium_large', store_product_id: String(product.id) }
        });
      }
      if (stripeProduct.default_price !== price.id) {
        stripeProduct = await stripe.products.update(stripeProduct.id, { default_price: price.id });
        catalogByStoreId.set(product.id, stripeProduct);
      }
      results.push({ id: product.id, title, price_id: price.id, status: product.is_published ? '同期済み' : '非公開（Stripeでアーカイブ）' });
    } catch (error) {
      const message = error instanceof Error ? error.message : '不明なエラー';
      console.error('Stripe catalog item sync failed.', product.id, message);
      errors.push({ id: product.id, title: String(product.title || product.id), message });
    }
  }

  let archived = 0;
  for (const [storeProductId, stripeProduct] of catalogByStoreId) {
    if (currentIds.has(storeProductId) || !stripeProduct.active) continue;
    try {
      await stripe.products.update(stripeProduct.id, { active: false });
      archived += 1;
    } catch (error) {
      errors.push({ id: storeProductId, title: stripeProduct.name, message: error instanceof Error ? error.message : 'アーカイブできませんでした。' });
    }
  }

  return Response.json({ synced: results.length, archived, products: results, errors }, { headers });
});
