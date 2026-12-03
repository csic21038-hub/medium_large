import Stripe from 'npm:stripe@23.2.0';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = { 'Access-Control-Allow-Origin': 'null' };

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
    const { error } = await supabase.from('store_orders').upsert(payload, { onConflict: 'stripe_session_id' });
    if (error) {
      console.error('Could not save order.', error.message);
      return new Response('Could not save order.', { status: 500, headers: corsHeaders });
    }
  }
  const { error: eventError } = await supabase.from('stripe_webhook_events').insert({ event_id: event.id, event_type: event.type });
  if (eventError?.code !== '23505' && eventError) return new Response('Could not record event.', { status: 500, headers: corsHeaders });
  return Response.json({ received: true });
});
