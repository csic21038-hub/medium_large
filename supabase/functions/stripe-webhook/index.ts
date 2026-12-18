import Stripe from 'npm:stripe@23.2.0';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import nodemailer from 'npm:nodemailer@10.6.7';

const corsHeaders = { 'Access-Control-Allow-Origin': 'null' };
const notificationRecipient = 'medium.large0407@gmail.com';

function createMailTransport() {
  const appPassword = Deno.env.get('GMAIL_APP_PASSWORD');
  if (!appPassword) throw new Error('Gmail notification is not configured.');
  return nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 465, secure: true,
    auth: { user: notificationRecipient, pass: appPassword.replace(/\s/g, '') },
    connectionTimeout: 20000, socketTimeout: 20000
  });
}

async function sendCustomerConfirmation(session: Stripe.Checkout.Session, items: unknown[], isTest: boolean) {
  const email = session.customer_details?.email || session.customer_email;
  if (!email) throw new Error('Customer email is missing.');
  const name = session.customer_details?.name || session.collected_information?.shipping_details?.name || session.shipping_details?.name;
  const lines = items.map((item) => {
    if (!item || typeof item !== 'object') return '';
    const product = item as { title?: unknown; quantity?: unknown; unit_amount?: unknown };
    const quantity = Number(product.quantity) || 1;
    const unitAmount = product.unit_amount == null ? null : Number(product.unit_amount);
    const price = unitAmount != null && Number.isFinite(unitAmount)
      ? `（単価 ¥${unitAmount.toLocaleString('ja-JP')}、小計 ¥${(unitAmount * quantity).toLocaleString('ja-JP')}）` : '';
    return `${String(product.title || '作品')} × ${quantity} ${price}`.trim();
  }).filter(Boolean);
  const formatYen = (value: number | null | undefined) => value == null ? '未確定' : `¥${value.toLocaleString('ja-JP')}`;
  const transport = createMailTransport();
  try {
    await transport.sendMail({
      from: `Medium large <${notificationRecipient}>`, to: email,
      subject: `${isTest ? '[テスト] ' : ''}MEDIUM LARGE ご購入確認`,
      text: [
        name ? `${name} 様` : 'ご購入者様', '',
        ...(isTest ? ['※これはテスト決済の確認メールです。', ''] : []),
        'MEDIUM LARGEです。', '',
        'この度は、商品をご購入いただき誠にありがとうございます。', '',
        'ご注文を確認いたしました。',
        '現在、個人で作業を行っているため、発送までに1週間ほどお時間をいただいております。',
        'お待たせしてしまい誠に申し訳ございません。', '',
        '準備が整い次第、改めて発送のご連絡をいたします。', '',
        'ご注文内容', ...lines,
        `送料 ${formatYen(session.metadata?.shipping_amount != null ? Number(session.metadata.shipping_amount) : null)}`,
        `お支払い合計 ${formatYen(session.amount_total)}`,
        `注文番号 ${session.id}`, '',
        '何かご不明な点等ございましたら、下記までお気軽にご連絡ください。',
        notificationRecipient, '',
        '引き続き、どうぞよろしくお願いいたします。', '', 'MEDIUM LARGE'
      ].join('\n')
    });
  } finally {
    transport.close();
  }
}

async function sendOrderNotification(session: Stripe.Checkout.Session, items: unknown[], isTest: boolean) {
  const lines = items.map((item) => {
    if (!item || typeof item !== 'object') return '';
    const product = item as { title?: unknown; quantity?: unknown };
    return `${String(product.title || '作品')} × ${Number(product.quantity) || 1}`;
  }).filter(Boolean);
  const shipping = session.collected_information?.shipping_details || session.shipping_details;
  const address = shipping?.address;
  const addressText = address
    ? [address.postal_code, address.state, address.city, address.line1, address.line2, address.country].filter(Boolean).join(' ')
    : '';
  const customerName = shipping?.name || session.customer_details?.name || '未取得';
  const customerEmail = session.customer_details?.email || session.customer_email || '未取得';
  const customerPhone = session.customer_details?.phone || '未取得';
  const transport = createMailTransport();
  try {
    await transport.sendMail({
      from: notificationRecipient, to: notificationRecipient,
      subject: `${isTest ? '[テスト] ' : ''}Medium large 購入通知`,
      text: [
        isTest ? 'テスト決済が完了しました。' : '購入が完了しました。',
        '', 'お客様情報',
        `氏名 ${customerName}`,
        `メール ${customerEmail}`,
        `配送先 ${addressText || '未取得'}`,
        `電話番号 ${customerPhone}`,
        '', '購入作品', ...lines, '',
        `合計 ${session.amount_total == null ? '未確定' : `¥${session.amount_total.toLocaleString('ja-JP')}`}`,
        `注文番号 ${session.id}`
      ].join('\n')
    });
  } finally {
    transport.close();
  }
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: corsHeaders });
  const checkoutMode = Deno.env.get('CHECKOUT_MODE');
  const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const signature = request.headers.get('stripe-signature');
  const testKey = stripeKey?.startsWith('sk_test_') || stripeKey?.startsWith('rk_test_');
  const liveKey = stripeKey?.startsWith('sk_live_') || stripeKey?.startsWith('rk_live_');
  const keyMatchesMode = (checkoutMode === 'test' && testKey) || (checkoutMode === 'live' && liveKey);
  if (!keyMatchesMode || !webhookSecret || !supabaseUrl || !serviceRoleKey || !signature) {
    return new Response('Webhook is not configured.', { status: 503, headers: corsHeaders });
  }

  const stripe = new Stripe(stripeKey, { apiVersion: '2026-11-18.endive' as Stripe.LatestApiVersion });
  const cryptoProvider = Stripe.createSubtleCryptoProvider();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(await request.text(), signature, webhookSecret, undefined, cryptoProvider);
  } catch (error) {
    console.warn('Rejected Stripe webhook with an invalid signature.', error instanceof Error ? error.message : 'unknown error');
    return new Response('Invalid signature.', { status: 400, headers: corsHeaders });
  }
  if (event.livemode !== (checkoutMode === 'live')) {
    return new Response('Event mode does not match checkout mode.', { status: 400, headers: corsHeaders });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed'].includes(event.type)) {
    const session = event.data.object as Stripe.Checkout.Session;
    const failed = event.type === 'checkout.session.async_payment_failed';
    const paid = !failed && session.payment_status !== 'unpaid';
    let items: unknown[] = [];
    try { items = JSON.parse(session.metadata?.items || '[]'); } catch { items = []; }
    const payload = {
      stripe_session_id: session.id,
      status: failed ? 'failed' : paid ? 'paid' : 'pending',
      currency: session.currency || 'jpy',
      amount_total: session.amount_total,
      customer_email: session.customer_details?.email || session.customer_email || null,
      customer_name: session.customer_details?.name || null,
      shipping_address: session.collected_information?.shipping_details?.address || session.shipping_details?.address || null,
      items,
      updated_at: new Date().toISOString()
    };
    const { data: order, error } = await supabase.from('store_orders')
      .upsert(payload, { onConflict: 'stripe_session_id' }).select('notification_sent_at,customer_confirmation_sent_at').single();
    if (error) {
      console.error('Could not save order.', error.message);
      return new Response('Could not save order.', { status: 500, headers: corsHeaders });
    }
    if (paid && !order.notification_sent_at) {
      const claimedAt = new Date().toISOString();
      const staleAt = new Date(Date.now() - 300000).toISOString();
      const { data: claim, error: claimError } = await supabase.from('store_orders')
        .update({ notification_claimed_at: claimedAt }).eq('stripe_session_id', session.id)
        .is('notification_sent_at', null)
        .or(`notification_claimed_at.is.null,notification_claimed_at.lt.${staleAt}`)
        .select('stripe_session_id').maybeSingle();
      if (claimError || !claim) return new Response('Notification pending; retry required.', { status: 503, headers: corsHeaders });
      try {
        await sendOrderNotification(session, items, checkoutMode === 'test');
        const { error: notificationError } = await supabase.from('store_orders')
          .update({ notification_sent_at: new Date().toISOString(), notification_claimed_at: null }).eq('stripe_session_id', session.id);
        if (notificationError) throw new Error('Could not record email delivery.');
      } catch (notificationError) {
        await supabase.from('store_orders').update({ notification_claimed_at: null })
          .eq('stripe_session_id', session.id).eq('notification_claimed_at', claimedAt);
        console.error('Order notification failed.', notificationError instanceof Error ? notificationError.message : 'unknown error');
        return new Response('Order notification failed; retry required.', { status: 503, headers: corsHeaders });
      }
    }
    if (paid && !order.customer_confirmation_sent_at) {
      const claimedAt = new Date().toISOString();
      const staleAt = new Date(Date.now() - 300000).toISOString();
      const { data: claim, error: claimError } = await supabase.from('store_orders')
        .update({ customer_confirmation_claimed_at: claimedAt }).eq('stripe_session_id', session.id)
        .is('customer_confirmation_sent_at', null)
        .or(`customer_confirmation_claimed_at.is.null,customer_confirmation_claimed_at.lt.${staleAt}`)
        .select('stripe_session_id').maybeSingle();
      if (claimError || !claim) return new Response('Customer confirmation pending; retry required.', { status: 503, headers: corsHeaders });
      try {
        await sendCustomerConfirmation(session, items, checkoutMode === 'test');
        const { error: confirmationError } = await supabase.from('store_orders')
          .update({ customer_confirmation_sent_at: new Date().toISOString(), customer_confirmation_claimed_at: null })
          .eq('stripe_session_id', session.id);
        if (confirmationError) throw new Error('Could not record customer confirmation.');
      } catch (confirmationError) {
        await supabase.from('store_orders').update({ customer_confirmation_claimed_at: null })
          .eq('stripe_session_id', session.id).eq('customer_confirmation_claimed_at', claimedAt);
        console.error('Customer confirmation failed.', confirmationError instanceof Error ? confirmationError.message : 'unknown error');
        return new Response('Customer confirmation failed; retry required.', { status: 503, headers: corsHeaders });
      }
    }
  }
  const { error: eventError } = await supabase.from('stripe_webhook_events').insert({ event_id: event.id, event_type: event.type });
  if (eventError?.code !== '23505' && eventError) return new Response('Could not record event.', { status: 500, headers: corsHeaders });
  return Response.json({ received: true });
});
