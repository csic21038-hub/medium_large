(() => {
  const config = window.MEDIUM_LARGE_CONFIG;
  const originalProducts = new Map(PRODUCTS.map((product) => [product.id, product]));
  const statusEl = document.getElementById('editor-status');
  const editorModal = document.getElementById('editor-modal');
  const editorProducts = document.getElementById('editor-products');
  const authForm = document.getElementById('editor-auth');
  const loginButton = document.getElementById('editor-login');
  const signupButton = document.getElementById('editor-signup');
  const logoutButton = document.getElementById('editor-logout');

  if (!config || !window.supabase?.createClient) {
    console.warn('Supabase configuration is unavailable; the local catalog is shown.');
    return;
  }

  const supabase = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);
  const editorOpen = document.getElementById('editor-open');
  const editorParam = new URLSearchParams(window.location.search).get('editor') === '1';
  if (editorParam) editorOpen.classList.remove('hidden');

  function priceLabel(price) {
    return `¥${Number(price).toLocaleString('ja-JP')}`;
  }

  async function loadProducts() {
    const { data, error } = await supabase
      .from('store_products')
      .select('id,title,category,price,badge,status,material_group,size,material,keywords,description,sort_order,is_published,checkout_enabled,shipping_mode')
      .eq('is_published', true)
      .order('sort_order');

    if (error) {
      console.warn('Supabase catalog unavailable; using the bundled preview catalog.', error.message);
      return;
    }

    if (!data?.length) return;
    PRODUCTS = data.map((row) => {
      const fallback = originalProducts.get(row.id) || {};
      return {
        ...fallback,
        ...row,
        materialGroup: row.material_group,
        priceLabel: priceLabel(row.price),
        keywords: Array.isArray(row.keywords) ? row.keywords.join(' ') : String(row.keywords || '')
      };
    });
    state.cart = state.cart.map((item) => {
      const product = PRODUCTS.find((candidate) => candidate.id === item.id);
      return product ? { ...item, title: product.title, price: product.price, size: product.size, image: product.image } : item;
    });
    renderGrid();
    renderCart();
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function editorRow(product) {
    const fields = [
      ['title', '作品名', 'text'], ['price', '価格（円）', 'number'],
      ['badge', 'バッジ', 'text'], ['size', 'サイズ', 'text'],
      ['material', '素材', 'text'], ['category', 'カテゴリ', 'text'],
      ['description', '説明', 'text']
    ];
    return `<form class="editor-product grid sm:grid-cols-2 gap-2 border border-neutral-200 p-3" data-product-id="${escapeHtml(product.id)}">
      <p class="sm:col-span-2 text-[10px] uppercase tracking-editorial text-neutral-400">${escapeHtml(product.id)}</p>
      ${fields.map(([name, label, type]) => `<label class="text-xs text-neutral-500">${label}<input name="${name}" type="${type}" ${type === 'number' ? 'min="0" step="1"' : ''} value="${escapeHtml(product[name])}" required class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900" /></label>`).join('')}
      <label class="text-xs text-neutral-500">公開状態<select name="status" class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900"><option value="available" ${product.status === 'available' ? 'selected' : ''}>販売中</option><option value="preparing" ${product.status === 'preparing' ? 'selected' : ''}>準備中</option><option value="sold_out" ${product.status === 'sold_out' ? 'selected' : ''}>売り切れ</option></select></label>
      <label class="text-xs text-neutral-500 flex items-center gap-2 pt-5"><input name="is_published" type="checkbox" ${product.is_published ? 'checked' : ''} />サイトに表示</label>
      <button class="sm:col-span-2 bg-black text-white px-4 py-2 text-xs uppercase tracking-editorial">保存</button>
    </form>`;
  }

  async function refreshEditor() {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    authForm.classList.toggle('hidden', Boolean(user));
    logoutButton.classList.toggle('hidden', !user);
    editorProducts.innerHTML = '';

    if (!user) {
      statusEl.textContent = '作品情報の編集には管理者ログインが必要です。';
      return;
    }

    if (user.app_metadata?.role !== 'admin') {
      statusEl.textContent = 'ログイン済みですが管理者権限がありません。Supabase Authでこのユーザーの app_metadata.role を admin に設定してください。';
      return;
    }

    statusEl.textContent = `管理者としてログイン中: ${user.email || ''}`;
    const { data, error } = await supabase
      .from('store_products')
      .select('id,title,category,price,badge,status,material_group,size,material,keywords,description,sort_order,is_published,checkout_enabled,shipping_mode')
      .order('sort_order');
    if (error) {
      statusEl.textContent = `作品一覧を読み込めませんでした: ${error.message}`;
      return;
    }
    editorProducts.innerHTML = (data || []).map(editorRow).join('');
  }

  editorOpen.addEventListener('click', async () => {
    editorModal.classList.remove('hidden');
    await refreshEditor();
  });
  document.getElementById('editor-close').addEventListener('click', () => editorModal.classList.add('hidden'));
  editorModal.addEventListener('click', (event) => {
    if (event.target === editorModal) editorModal.classList.add('hidden');
  });

  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    loginButton.disabled = true;
    const { error } = await supabase.auth.signInWithPassword({
      email: document.getElementById('editor-email').value.trim(),
      password: document.getElementById('editor-password').value
    });
    loginButton.disabled = false;
    statusEl.textContent = error ? `ログインできませんでした: ${error.message}` : 'ログインしました。';
    await refreshEditor();
  });

  signupButton.addEventListener('click', async () => {
    const email = document.getElementById('editor-email').value.trim();
    const password = document.getElementById('editor-password').value;
    if (!email || password.length < 8) {
      statusEl.textContent = 'メールアドレスと8文字以上のパスワードを入力してください。';
      return;
    }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` }
    });
    statusEl.textContent = error ? `登録できませんでした: ${error.message}` : '登録しました。メール確認が必要な場合は、確認後にログインしてください。権限付与までは編集できません。';
  });

  logoutButton.addEventListener('click', async () => {
    await supabase.auth.signOut();
    await refreshEditor();
  });

  editorProducts.addEventListener('submit', async (event) => {
    const form = event.target.closest('.editor-product');
    if (!form) return;
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form).entries());
    const price = Number(values.price);
    if (!Number.isSafeInteger(price) || price < 0) {
      statusEl.textContent = '価格は0以上の整数で入力してください。';
      return;
    }
    const patch = {
      title: values.title.trim(), price, badge: values.badge.trim(), size: values.size.trim(),
      material: values.material.trim(), category: values.category.trim(), description: values.description.trim(), status: values.status,
      is_published: form.elements.is_published.checked, updated_at: new Date().toISOString()
    };
    const { error } = await supabase.from('store_products').update(patch).eq('id', form.dataset.productId);
    if (error) {
      statusEl.textContent = `保存できませんでした: ${error.message}`;
      return;
    }
    statusEl.textContent = '保存しました。';
    await loadProducts();
    await refreshEditor();
  });

  window.startStripeCheckout = async (cart) => {
    if (!config.stripeCheckoutEnabled) {
      showToast('オンライン決済は準備中です。作品のご購入はメールでお問い合わせください。');
      return;
    }
    const items = cart.map(({ id, qty }) => ({ id, quantity: qty }));
    const { data, error } = await supabase.functions.invoke('create-checkout-session', { body: { items } });
    if (error || !data?.url) {
      console.error('Stripe Checkout could not start.', error || data);
      showToast('決済を開始できませんでした。メールでお問い合わせください。');
      return;
    }
    window.location.assign(data.url);
  };

  supabase.auth.onAuthStateChange(() => { void refreshEditor(); });
  void loadProducts();
})();
