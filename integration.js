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
  let shopImageDefaults = { width: 100, height: 330 };
  const defaultMenuItems = [
    { label: 'HOME', href: '#top' },
    { label: 'SHOP', href: '#sculpture' },
    { label: 'ABOUT', href: '#about' },
    { label: 'GET IN TOUCH', href: '#contact' }
  ];
  const defaultPageContent = {
    typography_settings: '{}',
    home_announcement_1: 'medium large-sculpture&products',
    home_announcement_2: '《ESQUE》 XL (1.8M) AVAILABLE',
    home_announcement_3: 'INQUIRIES: medium.large0407@gmail.com',
    home_hero_image_url: '',
    home_hero_image_urls: '[]',
    home_hero_alt: 'Medium large — Landscape',
    home_hero_height: '70',
    home_shop_heading: 'SHOP SCULPTURE&PRODUCTS',
    shop_image_width: '100',
    shop_image_height: '330',
    shop_filter_all: 'ALL',
    shop_filter_pla: 'PLA',
    shop_filter_concrete: 'CONCRETE',
    shop_filter_options: '[{"id":"pla","label":"PLA"},{"id":"concrete","label":"CONCRETE"}]',
    shop_empty_message: '該当する作品が見つかりませんでした。',
    about_heading: 'ABOUT MEDIUM LARGE',
    about_body: '建築・空間に留まらず、曖昧さや既存の価値観の揺らぎを求め、創作を続けている。',
    about_exhibitions: '[]',
    about_work_label: 'MAIN WORK',
    about_work_title: '彫刻 / Sculpture《esque》XL',
    about_work_detail: '高さ 1.8m ・ ¥250,000',
    about_material_label: 'MATERIALS',
    about_material_title: 'PLAフィラメント',
    about_material_detail: 'Materials: PLA filament',
    about_person_1_name: 'プロフィール 1',
    about_person_1_bio: '',
    about_person_1_image_url: '',
    about_person_2_name: 'プロフィール 2',
    about_person_2_bio: '',
    about_person_2_image_url: '',
    contact_heading: 'GET IN TOUCH',
    contact_intro: '作品のご購入、搬入・設置方法、展示のご相談は下記よりお気軽にお問い合わせください。',
    contact_org_label: '団体名',
    contact_org: 'Medium large',
    contact_phone_label: 'TEL',
    contact_phone: '080-4905-0604',
    contact_email_label: 'MAIL',
    contact_email: 'medium.large0407@gmail.com',
    contact_instagram_label: 'Instagram',
    contact_instagram: '@medium_large_',
    contact_instagram_url: 'https://www.instagram.com/medium_large_?cnvx=amZ6MXI1cTJ5YTNo&utm_source=qr',
    contact_newsletter_heading: 'RELEASE UPDATES',
    contact_newsletter_body: '新作リリースや展示情報のお知らせを受け取る。',
    contact_newsletter_button: 'SIGN UP'
  };
  const pageContentGroups = [
    {
      page: 'home', title: 'HOME の編集', description: '上部のお知らせ、メイン画像、画像の高さを変更できます。',
      fields: [
        ['home_announcement_1', '上部のお知らせ 1'],
        ['home_announcement_2', '上部のお知らせ 2'],
        ['home_announcement_3', '上部のお知らせ 3'],
        ['home_hero_alt', 'メイン画像の説明（読み上げ用）']
      ]
    },
    {
      page: 'shop', title: 'SHOP の編集', description: '見出しと絞り込みボタンを変更できます。作品名・価格・説明・画像は「登録済みの作品」で編集します。',
      fields: [
        ['home_shop_heading', 'ページの見出し'], ['shop_filter_all', 'すべて表示ボタン'],
        ['shop_empty_message', '該当作品がないときの文章', 'textarea']
      ]
    },
    {
      page: 'about', title: 'ABOUT の編集', description: 'ページの紹介文と2人分の個人紹介を編集できます。',
      fields: [
        ['about_heading', '見出し'], ['about_body', '紹介文', 'textarea'],
        ['about_person_1_name', '1人目の名前'], ['about_person_1_bio', '1人目の紹介文', 'textarea'],
        ['about_person_2_name', '2人目の名前'], ['about_person_2_bio', '2人目の紹介文', 'textarea']
      ]
    },
    {
      page: 'contact', title: 'GET IN TOUCH の編集', description: 'お問い合わせ案内、電話番号、メール、Instagram、ニュース登録欄を変更できます。',
      fields: [
        ['contact_heading', 'ページの見出し'], ['contact_intro', 'お問い合わせ案内', 'textarea'],
        ['contact_org_label', '団体名のラベル'], ['contact_org', '団体名'],
        ['contact_phone_label', '電話番号のラベル'], ['contact_phone', '電話番号'],
        ['contact_email_label', 'メールのラベル'], ['contact_email', 'メールアドレス'],
        ['contact_instagram_label', 'Instagram のラベル'], ['contact_instagram', 'Instagram 表示名'],
        ['contact_instagram_url', 'Instagram のリンク先'],
        ['contact_newsletter_heading', 'ニュース登録の見出し'],
        ['contact_newsletter_body', 'ニュース登録の案内', 'textarea'],
        ['contact_newsletter_button', '登録ボタンの文字']
      ]
    }
  ];

  if (!config || !window.supabase?.createClient) {
    console.warn('Supabase configuration is unavailable; the local catalog is shown.');
    return;
  }

  const supabase = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);
  const editorOpen = document.getElementById('editor-open');
  const urlParams = new URLSearchParams(window.location.search);
  const editorParam = urlParams.get('editor') === '1';
  const activePage = ['home', 'shop', 'about', 'contact'].includes(urlParams.get('page')) ? urlParams.get('page') : 'home';
  if (editorParam) editorOpen.classList.remove('hidden');
  const brandLink = document.querySelector('header a[href="?page=home"]');
  if (brandLink && editorParam) brandLink.href = '?page=home&editor=1';

  function priceLabel(price) {
    return `¥${Number(price).toLocaleString('ja-JP')}`;
  }

  async function syncStripeCatalog(savedMessage = '') {
    const syncButton = editorProducts.querySelector('[data-sync-stripe-catalog]');
    if (syncButton) syncButton.disabled = true;
    statusEl.textContent = '商品をStripeのテスト用カタログに同期しています…';
    const { data, error } = await supabase.functions.invoke('sync-stripe-catalog', { body: {} });
    if (syncButton?.isConnected) syncButton.disabled = false;
    if (error || !data) {
      const detail = error?.message || '接続できませんでした。';
      statusEl.textContent = `${savedMessage ? `${savedMessage} ` : ''}Stripeへの同期に失敗しました: ${detail}。「Stripeテストカタログへ同期」を押して再試行できます。`;
      console.error('Stripe catalog sync failed.', error || data);
      return false;
    }
    if (data.errors?.length) {
      const first = data.errors[0];
      statusEl.textContent = `${savedMessage ? `${savedMessage} ` : ''}${data.synced}件は同期しましたが、${data.errors.length}件で止まりました。${first.title}: ${first.message}`;
      return false;
    }
    statusEl.textContent = `${savedMessage ? `${savedMessage} ` : ''}Stripeテストカタログに${data.synced}件を同期しました${data.archived ? `。非公開・削除済み${data.archived}件はアーカイブしました` : ''}。`;
    return true;
  }

  async function loadProducts() {
    const { data, error } = await supabase
      .from('store_products')
      .select('id,title,category,price,badge,status,material_group,size,material,keywords,description,image_url,image_width,image_height,sort_order,is_published,checkout_enabled,shipping_mode')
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
        image: row.image_url || fallback.image || '',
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

  function safeMenuHref(value) {
    const href = String(value || '').trim();
    const oldAnchorPages = { '#top': 'home', '#sculpture': 'shop', '#about': 'about', '#contact': 'contact' };
    if (oldAnchorPages[href]) return `?page=${oldAnchorPages[href]}`;
    if (/^\?page=(home|shop|about|contact)$/.test(href)) return href;
    if (/^#[A-Za-z][\w:-]*$/.test(href)) return href;
    try {
      const url = new URL(href);
      return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? href : '';
    } catch {
      return '';
    }
  }

  function cleanMenuItems(items) {
    if (!Array.isArray(items)) return defaultMenuItems;
    return items.slice(0, 20).map((item) => {
      const href = safeMenuHref(item?.href);
      const savedLabel = String(item?.label || '').trim().slice(0, 60);
      const label = savedLabel.toUpperCase() === 'SCULPTURE' && href === '?page=shop' ? 'SHOP' : savedLabel;
      return { label, href };
    }).filter((item) => item.label && item.href);
  }

  function applyMenuItems(items) {
    const nav = document.getElementById('menu-navigation');
    if (!nav) return;
    const menu = cleanMenuItems(items);
    nav.innerHTML = menu.map((item) => {
      const href = editorParam && /^\?page=/.test(item.href) ? `${item.href}&editor=1` : item.href;
      return `<a href="${escapeHtml(href)}" class="menu-drawer-link py-1.5 hover:opacity-60 transition-opacity">${escapeHtml(item.label)}</a>`;
    }).join('');
  }

  async function loadMenuItems() {
    const { data, error } = await supabase.from('storefront_settings').select('menu_items,page_content').eq('id', 'main').maybeSingle();
    if (error) {
      console.warn('Saved menu items could not be loaded.', error.message);
      return;
    }
    applyMenuItems(data?.menu_items || defaultMenuItems);
    applyPageContent(data?.page_content || {});
  }

  function cleanPageContent(content) {
    const values = Object.fromEntries(Object.entries(defaultPageContent).map(([key, fallback]) => {
      const value = typeof content?.[key] === 'string' ? content[key] : fallback;
      return [key, value.slice(0, ['typography_settings', 'about_exhibitions'].includes(key) ? 30000 : ['home_hero_image_urls', 'shop_filter_options'].includes(key) ? 5000 : 1500)];
    }));
    values.home_hero_height = String(Math.max(35, Math.min(100, Number.parseInt(values.home_hero_height, 10) || 70)));
    values.shop_image_width = String(Math.max(30, Math.min(100, Number.parseInt(values.shop_image_width, 10) || 100)));
    values.shop_image_height = String(Math.max(160, Math.min(800, Number.parseInt(values.shop_image_height, 10) || 330)));
    values.home_announcement_3 = values.home_announcement_3.replace(
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
      (email) => email.toLowerCase()
    );
    if (typeof content?.shop_filter_options !== 'string') {
      values.shop_filter_options = JSON.stringify([
        { id: 'pla', label: content?.shop_filter_pla || defaultPageContent.shop_filter_pla },
        { id: 'concrete', label: content?.shop_filter_concrete || defaultPageContent.shop_filter_concrete }
      ]);
    }
    return values;
  }

  const fontFamilies = {
    default: '',
    sans: "'Inter', 'Noto Sans JP', sans-serif",
    serif: "'Noto Serif JP', Georgia, serif",
    gothic: "'Yu Gothic', 'Meiryo', 'Noto Sans JP', sans-serif",
    mono: "'Courier New', 'Noto Sans JP', monospace"
  };
  const fontLabels = { default: '現在の字体', sans: 'サンセリフ', serif: '明朝・セリフ', gothic: 'ゴシック', mono: '等幅' };
  const fontWeights = { default: '', light: '300', regular: '400', bold: '700' };
  const weightLabels = { default: '現在の設定', light: 'Light', regular: 'Regular', bold: 'Bold' };
  let typographySettings = { font: 'default', weight: 'default', scale: 100, overrides: {} };
  const typographyOriginals = new Map();
  let typographyElements = new Map();

  function cleanTypography(value) {
    let parsed = {};
    try { parsed = typeof value === 'string' ? JSON.parse(value) : value || {}; } catch { /* Use defaults. */ }
    const overrides = {};
    if (parsed.overrides && typeof parsed.overrides === 'object') {
      Object.entries(parsed.overrides).slice(0, 250).forEach(([key, item]) => {
        if (!item || typeof item !== 'object' || key.length > 250) return;
        const size = Number(item.size);
        const font = Object.hasOwn(fontFamilies, item.font) ? item.font : 'default';
        const weight = Object.hasOwn(fontWeights, item.weight) ? item.weight : 'default';
        if ((size >= 8 && size <= 96) || font !== 'default' || weight !== 'default') overrides[key] = { size: size >= 8 && size <= 96 ? size : null, font, weight };
      });
    }
    return {
      font: Object.hasOwn(fontFamilies, parsed.font) ? parsed.font : 'default',
      weight: Object.hasOwn(fontWeights, parsed.weight) ? parsed.weight : 'default',
      scale: Math.max(50, Math.min(200, Number(parsed.scale) || 100)),
      overrides
    };
  }

  function typographyKey(element) {
    const anchor = element.closest('[id], [data-product-id]');
    const parts = [];
    for (let node = element; node && node !== anchor && node !== document.body; node = node.parentElement) {
      const siblings = [...node.parentElement.children].filter((sibling) => sibling.tagName === node.tagName);
      parts.unshift(node.tagName.toLowerCase() + ':' + siblings.indexOf(node));
    }
    const prefix = anchor?.id ? 'id:' + anchor.id : anchor?.dataset.productId ? 'product:' + anchor.dataset.productId : 'body';
    return [prefix, ...parts].join('/');
  }

  function applyTypography(settings = typographySettings) {
    typographyOriginals.forEach((original, element) => {
      element.style.fontSize = original.size;
      element.style.fontFamily = original.font;
      element.style.fontWeight = original.weight;
    });
    typographyOriginals.clear();
    typographyElements = new Map();
    const elements = [...document.body.querySelectorAll('*')].filter((element) => {
      if (element.closest('#editor-modal, #editor-open, #home-intro, svg, script, style, noscript')) return false;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName)) return element.type !== 'hidden';
      return [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    });
    const sizes = elements.map((element) => Number.parseFloat(getComputedStyle(element).fontSize) || 16);
    elements.forEach((element, index) => {
      const key = typographyKey(element);
      typographyElements.set(key, { element, size: sizes[index] });
      typographyOriginals.set(element, { size: element.style.fontSize, font: element.style.fontFamily, weight: element.style.fontWeight });
      const override = settings.overrides[key];
      const font = override?.font && override.font !== 'default' ? override.font : settings.font;
      if (fontFamilies[font]) element.style.fontFamily = fontFamilies[font];
      const weight = override?.weight && override.weight !== 'default' ? override.weight : settings.weight;
      if (fontWeights[weight]) element.style.fontWeight = fontWeights[weight];
      if (override?.size) element.style.fontSize = override.size + 'px';
      else if (settings.scale !== 100) element.style.fontSize = sizes[index] * settings.scale / 100 + 'px';
    });
  }

  function fontOptions(selected) {
    return Object.entries(fontLabels).map(([key, label]) => '<option value="' + key + '"' + (key === selected ? ' selected' : '') + '>' + label + '</option>').join('');
  }

  function weightOptions(selected) {
    return Object.entries(weightLabels).map(([key, label]) => '<option value="' + key + '"' + (key === selected ? ' selected' : '') + '>' + label + '</option>').join('');
  }

  function typographyEditor(content) {
    const settings = cleanTypography(content?.typography_settings);
    return `<section class="mb-6 border border-neutral-200 p-4">
      <h3 class="text-xs uppercase tracking-editorial font-medium">文字の大きさ・字体</h3>
      <p class="my-2 text-xs text-neutral-500">全体の字体とサイズを変更できます。表示中のページの文字は個別にも編集できます。</p>
      <form data-typography-form class="grid sm:grid-cols-2 gap-3">
        <label class="text-xs text-neutral-500">サイト全体の字体<select name="font" class="mt-1 w-full border px-2 py-2 text-sm">${fontOptions(settings.font)}</select></label>
        <label class="text-xs text-neutral-500">サイト全体の太さ<select name="weight" class="mt-1 w-full border px-2 py-2 text-sm">${weightOptions(settings.weight)}</select></label>
        <label class="text-xs text-neutral-500">全体の文字サイズ（%）<input name="scale" type="number" min="50" max="200" value="${settings.scale}" required class="mt-1 w-full border px-2 py-2 text-sm" /></label>
        <label class="sm:col-span-2 text-xs text-neutral-500">個別に編集する文字<select name="target" class="mt-1 w-full border px-2 py-2 text-sm"><option value="">文字を選択</option></select></label>
        <label class="text-xs text-neutral-500">文字サイズ（px）<input name="size" type="number" min="8" max="96" class="mt-1 w-full border px-2 py-2 text-sm" /></label>
        <label class="text-xs text-neutral-500">個別の字体<select name="itemFont" class="mt-1 w-full border px-2 py-2 text-sm">${fontOptions('default')}</select></label>
        <label class="text-xs text-neutral-500">個別の太さ<select name="itemWeight" class="mt-1 w-full border px-2 py-2 text-sm">${weightOptions('default')}</select></label>
        <button type="button" data-typography-reset class="border px-3 py-2 text-xs">選択した文字を全体設定に戻す</button>
        <button class="bg-black px-3 py-2 text-xs text-white">文字設定を保存</button>
      </form>
    </section>`;
  }

  let typographyDraft;
  function initializeTypographyEditor(content) {
    const form = editorProducts.querySelector('[data-typography-form]');
    if (!form) return;
    typographyDraft = cleanTypography(content?.typography_settings);
    const select = form.elements.target;
    typographyElements.forEach(({ element }, key) => {
      if (!element.getClientRects().length || getComputedStyle(element).visibility === 'hidden') return;
      const label = (element.textContent || element.getAttribute('placeholder') || element.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 50);
      if (!label) return;
      const option = document.createElement('option');
      option.value = key;
      option.textContent = label;
      select.append(option);
    });
    const updateSelection = () => {
      const key = select.value;
      const override = typographyDraft.overrides[key];
      const entry = typographyElements.get(key);
      form.elements.size.value = key ? String(override?.size || Math.round((entry?.size || 16) * typographyDraft.scale / 100)) : '';
      form.elements.itemFont.value = override?.font || 'default';
      form.elements.itemWeight.value = override?.weight || 'default';
    };
    select.addEventListener('change', updateSelection);
    form.addEventListener('input', (event) => {
      if (event.target === select) return;
      typographyDraft = cleanTypography({ ...typographyDraft, font: form.elements.font.value, weight: form.elements.weight.value, scale: form.elements.scale.value });
      const key = select.value;
      if (key && ['size', 'itemFont', 'itemWeight'].includes(event.target.name)) {
        const previous = typographyDraft.overrides[key] || {};
        const size = event.target.name === 'size' ? Number(form.elements.size.value) : previous.size;
        typographyDraft.overrides[key] = { size: size >= 8 && size <= 96 ? size : null, font: form.elements.itemFont.value, weight: form.elements.itemWeight.value };
      }
      applyTypography(typographyDraft);
    });
    form.querySelector('[data-typography-reset]').addEventListener('click', () => {
      if (select.value) delete typographyDraft.overrides[select.value];
      updateSelection();
      applyTypography(typographyDraft);
    });
  }

  function cleanExhibitions(value) {
    let rows;
    try { rows = typeof value === 'string' ? JSON.parse(value) : value; } catch { rows = []; }
    if (!Array.isArray(rows)) return [];
    return rows.slice(0, 30).map((row) => ({
      month: /^\d{4}-(0[1-9]|1[0-2])$/.test(String(row?.month || '')) ? String(row.month) : '',
      content: String(row?.content || '').trim().slice(0, 800)
    })).filter((row) => row.month && row.content);
  }

  function exhibitionEditorRow(row = { month: '', content: '' }) {
    return `<div data-exhibition-row class="grid gap-2 border border-neutral-200 p-3">
      <label class="text-xs text-neutral-500">年月<input data-exhibition-month type="month" required value="${escapeHtml(row.month)}" class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900" /></label>
      <label class="text-xs text-neutral-500">展示内容<textarea data-exhibition-content required maxlength="800" rows="3" class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900">${escapeHtml(row.content)}</textarea></label>
      <button type="button" data-remove-exhibition class="justify-self-start border border-neutral-300 px-3 py-2 text-xs">この展示を削除</button>
    </div>`;
  }

  function renderExhibitions(value) {
    const list = document.getElementById('exhibition-list');
    if (!list) return;
    list.replaceChildren();
    cleanExhibitions(value).forEach((row) => {
      const entry = document.createElement('div');
      entry.className = 'grid grid-cols-[7rem_1fr] gap-4';
      const date = document.createElement('h4');
      date.className = 'text-xs uppercase tracking-editorial font-medium';
      const [year, month] = row.month.split('-');
      date.textContent = year + '.' + month;
      const description = document.createElement('p');
      description.className = 'whitespace-pre-line text-neutral-700';
      description.textContent = row.content;
      entry.append(date, description);
      list.append(entry);
    });
  }

  function cleanShopFilters(value) {
    let parsed;
    try { parsed = JSON.parse(value || '[]'); } catch { parsed = []; }
    if (!Array.isArray(parsed)) parsed = [];
    const seen = new Set();
    return parsed.slice(0, 12).map((item) => {
      const id = String(item?.id || '').trim().toLowerCase();
      const label = String(item?.label || '').trim().slice(0, 40);
      if (!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(id) || id === 'all' || !label || seen.has(id)) return null;
      seen.add(id);
      return { id, label };
    }).filter(Boolean);
  }

  function shopFilterEditorRow(filter = { id: '', label: '' }) {
    return `<div data-shop-filter-row class="grid sm:grid-cols-[1fr_auto] gap-2 border border-neutral-200 p-3">
      <input type="hidden" name="shop_filter_id" value="${escapeHtml(filter.id)}" />
      <label class="text-xs text-neutral-500">ボタンに表示する名前<input name="shop_filter_label" maxlength="40" value="${escapeHtml(filter.label)}" placeholder="例: RESIN" required class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900" /></label>
      <button type="button" data-remove-shop-filter class="self-end border border-neutral-300 px-3 py-2 text-xs hover:bg-neutral-50">削除</button>
    </div>`;
  }

  let activeShopFilters = cleanShopFilters(defaultPageContent.shop_filter_options);

  function nextShopFilterId(list) {
    const existing = new Set([...list.querySelectorAll('[name="shop_filter_id"]')].map((input) => input.value));
    let number = 1;
    while (existing.has(`custom_${number}`)) number += 1;
    return `custom_${number}`;
  }

  function materialGroupSelect(product) {
    const options = [...activeShopFilters];
    const currentId = String(product.material_group || '');
    if (currentId && !options.some((filter) => filter.id === currentId)) options.push({ id: currentId, label: currentId });
    return `<label class="text-xs text-neutral-500">絞り込みボタン<select name="material_group" class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900">${options.map((filter) => `<option value="${escapeHtml(filter.id)}" ${currentId === filter.id ? 'selected' : ''}>${escapeHtml(filter.label)}</option>`).join('')}</select></label>`;
  }

  function storedProductImageUrl(value) {
    const allowedPrefix = `${config.supabaseUrl}/storage/v1/object/public/product-images/`;
    return typeof value === 'string' && value.startsWith(allowedPrefix) ? value : '';
  }

  function homeImageUrls(content) {
    let urls = [];
    try {
      const parsed = JSON.parse(content.home_hero_image_urls || '[]');
      if (Array.isArray(parsed)) urls = parsed;
    } catch { /* Older settings may not have the image list yet. */ }
    const allowedPrefix = `${config.supabaseUrl}/storage/v1/object/public/product-images/`;
    urls = urls.filter((url) => typeof url === 'string' && url.startsWith(allowedPrefix));
    if (!urls.length && typeof content.home_hero_image_url === 'string' && content.home_hero_image_url.startsWith(allowedPrefix)) {
      urls = [content.home_hero_image_url];
    }
    return urls.slice(0, 10);
  }

  let homeHeroIndex = 0;
  let homeHeroShowingNext = false;
  let homeHeroTimer;
  function showHomeHeroImage(index) {
    const image = document.getElementById('content-home_hero_image');
    const nextImage = document.getElementById('content-home_hero_image_next');
    const controls = document.getElementById('home-hero-controls');
    const indicators = document.getElementById('home-hero-indicators');
    if (!image || !nextImage || !controls || !indicators || !image.dataset.carouselUrls) return;
    const urls = JSON.parse(image.dataset.carouselUrls);
    if (!urls.length) return;
    const targetIndex = (index + urls.length) % urls.length;
    if (targetIndex !== homeHeroIndex) {
      const currentImage = homeHeroShowingNext ? nextImage : image;
      const incomingImage = homeHeroShowingNext ? image : nextImage;
      let fadeStarted = false;
      const beginFade = () => {
        if (fadeStarted) return;
        fadeStarted = true;
        requestAnimationFrame(() => {
          incomingImage.classList.remove('opacity-0');
          incomingImage.classList.add('opacity-100');
          currentImage.classList.remove('opacity-100');
          currentImage.classList.add('opacity-0');
          homeHeroShowingNext = !homeHeroShowingNext;
        });
      };
      incomingImage.onload = beginFade;
      incomingImage.src = urls[targetIndex];
      if (incomingImage.complete && incomingImage.naturalWidth > 0) beginFade();
      homeHeroIndex = targetIndex;
    }
    indicators.innerHTML = urls.map((_, dotIndex) => `<button type="button" data-hero-index="${dotIndex}" aria-label="${dotIndex + 1}枚目の画像を表示" aria-current="${dotIndex === homeHeroIndex ? 'true' : 'false'}" class="h-2 w-2 rounded-full border border-white ${dotIndex === homeHeroIndex ? 'bg-white' : 'bg-transparent'}"></button>`).join('');
    controls.classList.toggle('hidden', urls.length < 2);
    controls.classList.toggle('flex', urls.length > 1);
  }
  document.getElementById('home-hero-controls')?.addEventListener('click', (event) => {
    const indicator = event.target.closest('[data-hero-index]');
    if (indicator) showHomeHeroImage(Number(indicator.dataset.heroIndex));
  });

  function applyPageContent(content) {
    const values = cleanPageContent(content);
    renderExhibitions(values.about_exhibitions);
    activeShopFilters = cleanShopFilters(values.shop_filter_options);
    Object.entries(values).forEach(([key, value]) => {
      if (['home_hero_image_url', 'home_hero_image_urls', 'contact_instagram_url'].includes(key) || key.endsWith('_image_url')) return;
      const element = document.getElementById(`content-${key}`);
      if (element) element.textContent = /^about_person_[12]_bio$/.test(key)
        ? value.trim().split('\n').map((line) => line.trimStart()).join('\n') : value;
    });
    window.setShopMaterialFilters?.(cleanShopFilters(values.shop_filter_options));
    document.documentElement.style.setProperty('--shop-image-width', `${values.shop_image_width}%`);
    document.documentElement.style.setProperty('--shop-image-height', `${values.shop_image_height}px`);
    shopImageDefaults = { width: Number(values.shop_image_width), height: Number(values.shop_image_height) };
    [1, 2].forEach((person) => {
      const photo = document.getElementById(`content-about_person_${person}_image`);
      if (!photo) return;
      const url = storedProductImageUrl(values[`about_person_${person}_image_url`]);
      if (url) {
        photo.src = url;
        photo.alt = values[`about_person_${person}_name`] || `プロフィール ${person}`;
        photo.classList.remove('hidden');
      } else {
        photo.removeAttribute('src');
        photo.classList.add('hidden');
      }
    });
    const heroImage = document.getElementById('content-home_hero_image');
    if (heroImage) {
      if (!heroImage.dataset.defaultSrc) heroImage.dataset.defaultSrc = heroImage.getAttribute('src') || '';
      const savedImages = homeImageUrls(values);
      const imageList = savedImages.length ? savedImages : [heroImage.dataset.defaultSrc];
      const nextImage = document.getElementById('content-home_hero_image_next');
      heroImage.dataset.carouselUrls = JSON.stringify(imageList);
      heroImage.alt = values.home_hero_alt;
      const heroHeight = Number.parseInt(values.home_hero_height, 10);
      const heroCarousel = document.getElementById('home-hero-carousel');
      if (heroCarousel) heroCarousel.style.height = `clamp(300px, ${heroHeight}vh, 1200px)`;
      heroImage.src = imageList[0];
      heroImage.classList.remove('opacity-0');
      heroImage.classList.add('opacity-100');
      if (nextImage) {
        nextImage.onload = null;
        nextImage.src = imageList[0];
        nextImage.classList.remove('opacity-100');
        nextImage.classList.add('opacity-0');
      }
      homeHeroIndex = 0;
      homeHeroShowingNext = false;
      showHomeHeroImage(0);
      clearInterval(homeHeroTimer);
      if (imageList.length > 1) homeHeroTimer = setInterval(() => showHomeHeroImage(homeHeroIndex + 1), 5000);
    }
    const instagram = document.getElementById('content-contact_instagram');
    if (instagram) {
      const url = values.contact_instagram_url;
      try {
        const parsed = new URL(url);
        instagram.href = parsed.protocol === 'https:' ? url : defaultPageContent.contact_instagram_url;
      } catch {
        instagram.href = defaultPageContent.contact_instagram_url;
      }
    }
    const phone = document.getElementById('content-contact_phone');
    if (phone) phone.href = `tel:${values.contact_phone.replace(/[^0-9+]/g, '')}`;
    const email = document.getElementById('content-contact_email');
    if (email) email.href = `mailto:${values.contact_email}`;
    typographySettings = cleanTypography(values.typography_settings);
    applyTypography();
  }

  function pageContentEditor(content = defaultPageContent, page = 'home') {
    const values = cleanPageContent(content);
    return pageContentGroups.filter((group) => group.page === page).map((group) => `<section class="mb-6 border border-neutral-200 p-4" aria-label="${escapeHtml(group.title)}">
      <h3 class="text-xs uppercase tracking-editorial font-medium">${escapeHtml(group.title)}</h3>
      <p class="my-2 text-xs text-neutral-500">${escapeHtml(group.description)}</p>
      <form data-page-content data-page-key="${group.page}" class="grid sm:grid-cols-2 gap-2">
        ${group.page === 'about' ? `<div class="sm:col-span-2 space-y-2">
          <h4 class="text-xs uppercase tracking-editorial font-medium">EXHIBITION</h4>
          <div data-exhibition-list class="space-y-2">${cleanExhibitions(values.about_exhibitions).map(exhibitionEditorRow).join('')}</div>
          <button type="button" data-add-exhibition class="border border-neutral-300 px-3 py-2 text-xs">展示を追加</button>
        </div>` : ''}
        ${group.page === 'shop' ? `<div class="sm:col-span-2 space-y-2">
          <p class="text-xs text-neutral-500">「ALL」の横に出る絞り込みボタンです。作品編集では、ボタン名を選ぶだけで商品を分類できます。</p>
          <div data-shop-filter-list class="space-y-2">${cleanShopFilters(values.shop_filter_options).map(shopFilterEditorRow).join('')}</div>
          <button type="button" data-add-shop-filter class="border border-neutral-300 px-3 py-2 text-xs">絞り込みボタンを追加</button>
        </div>` : ''}
        ${group.page === 'home' ? `<input type="hidden" name="home_hero_image_url" value="" />
          <input type="hidden" name="home_hero_image_urls" value="${escapeHtml(JSON.stringify(homeImageUrls(values)))}" />
          <div class="sm:col-span-2">
            <label class="mb-3 block text-xs text-neutral-500">HOME 画像の高さ <span data-home-hero-height-value>${escapeHtml(values.home_hero_height)}</span>vh
              <input type="range" name="home_hero_height" min="35" max="100" step="1" value="${escapeHtml(values.home_hero_height)}" data-home-hero-height class="mt-2 block w-full accent-black" />
              <span class="mt-1 flex justify-between text-[10px] text-neutral-400"><span>低く</span><span>高く</span></span>
            </label>
            <p class="text-xs text-neutral-500 mb-1">HOME の画像（最大10枚・5秒ごとに切り替わります）</p>
            <label data-page-image-drop class="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-300 bg-neutral-50 p-3 text-center text-xs text-neutral-500 hover:border-neutral-500">
              <span data-page-image-prompt>画像を複数選択、またはここにまとめてドラッグ＆ドロップ</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" data-page-image-file multiple class="sr-only" />
            </label>
            <div data-page-image-list class="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2"></div>
            <div class="mt-1 flex items-center gap-3"><p data-page-image-status class="text-[11px] text-neutral-400">JPEG / PNG / WebP / AVIF・1枚5MBまで</p>
              <button type="button" data-reset-home-image class="text-[11px] underline">元の画像に戻す</button>
            </div>
          </div>` : ''}
        ${group.page === 'about' ? [1, 2].map((person) => {
          const key = `about_person_${person}_image_url`;
          const imageUrl = storedProductImageUrl(values[key]);
          return `<input type="hidden" name="${key}" value="${escapeHtml(imageUrl)}" />
            <div class="sm:col-span-2">
              <p class="text-xs text-neutral-500 mb-1">${person}人目の写真</p>
              <label data-person-image-drop="${person}" class="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-300 bg-neutral-50 p-3 text-center text-xs text-neutral-500 hover:border-neutral-500">
                <img data-person-image-preview="${person}" ${imageUrl ? `src="${escapeHtml(imageUrl)}"` : ''} alt="${person}人目の写真プレビュー" class="${imageUrl ? '' : 'hidden'} max-h-40 max-w-full object-contain" />
                <span data-person-image-prompt="${person}">${imageUrl ? '写真をドロップ、またはクリックして変更' : '写真をここにドラッグ＆ドロップ、またはクリックして選択'}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" data-person-image-file="${person}" class="sr-only" />
              </label>
              <div class="mt-1 flex items-center gap-3"><p data-person-image-status="${person}" class="text-[11px] text-neutral-400">JPEG / PNG / WebP / AVIF・5MBまで</p>
                <button type="button" data-clear-person-image="${person}" class="text-[11px] underline">写真を外す</button>
              </div>
            </div>`;
        }).join('') : ''}
        ${group.fields.map(([key, label, type = 'text']) => `<label class="text-xs text-neutral-500 ${type === 'textarea' ? 'sm:col-span-2' : ''}">${escapeHtml(label)}${type === 'textarea'
          ? `<textarea name="${key}" maxlength="1500" rows="4" class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900">${escapeHtml(values[key])}</textarea>`
          : `<input name="${key}" maxlength="1500" value="${escapeHtml(values[key])}" class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900" />`}</label>`).join('')}
        <button class="sm:col-span-2 bg-black px-4 py-2 text-xs text-white">${escapeHtml(group.title)}を保存</button>
      </form>
    </section>`).join('');
  }

  function menuEditorRow(item = { label: '', href: '' }) {
    return `<div data-menu-row class="grid sm:grid-cols-[1fr_1fr_auto] gap-2 border border-neutral-200 p-3">
      <label class="text-xs text-neutral-500">表示する名前<input name="menu_label" maxlength="60" value="${escapeHtml(item.label)}" required class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900" /></label>
      <label class="text-xs text-neutral-500">リンク先（例: ?page=about）<input name="menu_href" value="${escapeHtml(item.href)}" required class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900" /></label>
      <button type="button" data-remove-menu-item class="self-end border border-neutral-300 px-3 py-2 text-xs hover:bg-neutral-50">項目を削除</button>
    </div>`;
  }

  function editorRow(product, isNew = false, index = 0, total = 0) {
    const imageWidth = Number(product.image_width ?? shopImageDefaults.width);
    const imageHeight = Number(product.image_height ?? shopImageDefaults.height);
    const fields = [
      ['title', '作品名', 'text'], ['price', '価格（円）', 'number'],
      ['size', 'サイズ', 'text'],
      ['material', '素材', 'text'], ['category', 'カテゴリ', 'text'],
      ['description', '説明', 'text']
    ];
    return `<form class="editor-product grid sm:grid-cols-2 gap-2 border border-neutral-200 p-3" ${isNew ? 'data-new-product="true"' : `data-product-id="${escapeHtml(product.id)}"`}>
      <div class="sm:col-span-2 flex items-center justify-between gap-3">
        <p class="text-[10px] uppercase tracking-editorial text-neutral-400">${isNew ? '新しい作品' : escapeHtml(product.id)}</p>
        ${isNew ? '' : `<div class="flex items-center gap-3">
          <div class="flex items-center gap-1">
            <button type="button" data-move-product="up" aria-label="作品を上へ移動" ${index === 0 ? 'disabled' : ''} class="border border-neutral-300 px-2 py-1 text-xs disabled:opacity-30">↑ 上へ</button>
            <button type="button" data-move-product="down" aria-label="作品を下へ移動" ${index === total - 1 ? 'disabled' : ''} class="border border-neutral-300 px-2 py-1 text-xs disabled:opacity-30">↓ 下へ</button>
          </div>
          <label class="flex items-center gap-2 text-xs text-neutral-600"><input type="checkbox" data-select-product />削除対象に選択</label>
        </div>`}
      </div>
      ${fields.map(([name, label, type]) => `<label class="text-xs text-neutral-500">${label}<input name="${name}" type="${type}" ${type === 'number' ? 'min="0" step="1"' : ''} value="${escapeHtml(product[name])}" ${['title', 'price'].includes(name) ? 'required' : ''} class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900" /></label>`).join('')}
      <div class="sm:col-span-2 grid sm:grid-cols-2 gap-3 border border-neutral-100 p-3">
        <label class="block text-xs text-neutral-500">この作品の画像幅 <span data-product-image-width-value>${imageWidth}</span>%
          <input type="range" name="image_width" min="30" max="100" step="1" value="${imageWidth}" data-product-image-width class="mt-2 block w-full accent-black" />
          <span class="mt-1 flex justify-between text-[10px] text-neutral-400"><span>狭く</span><span>広く</span></span>
        </label>
        <label class="block text-xs text-neutral-500">この作品の画像高さ <span data-product-image-height-value>${imageHeight}</span>px
          <input type="range" name="image_height" min="160" max="800" step="10" value="${imageHeight}" data-product-image-height class="mt-2 block w-full accent-black" />
          <span class="mt-1 flex justify-between text-[10px] text-neutral-400"><span>低く</span><span>高く</span></span>
        </label>
      </div>
      <input type="hidden" name="image_url" value="${escapeHtml(product.image_url || '')}" />
      <div class="sm:col-span-2">
        <p class="text-xs text-neutral-500 mb-1">作品画像</p>
        <label data-image-drop class="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-300 bg-neutral-50 p-3 text-center text-xs text-neutral-500 hover:border-neutral-500">
          <img data-image-preview src="${escapeHtml(product.image_url || product.image || '')}" alt="画像プレビュー" class="${product.image_url || product.image ? '' : 'hidden'} max-h-36 max-w-full object-contain" />
          <span data-image-prompt>${product.image_url || product.image ? '画像をドロップ、またはクリックして変更' : 'ここに画像をドラッグ＆ドロップ\nまたはクリックして選択'}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" data-image-file class="sr-only" />
        </label>
        <p data-image-status class="mt-1 text-[11px] text-neutral-400">JPEG / PNG / WebP / AVIF・5MBまで</p>
      </div>
      <label class="text-xs text-neutral-500">公開状態<select name="status" class="mt-1 w-full border border-neutral-300 px-2 py-2 text-sm text-neutral-900"><option value="available" ${product.status === 'available' ? 'selected' : ''}>販売中</option><option value="preparing" ${product.status === 'preparing' ? 'selected' : ''}>準備中</option><option value="sold_out" ${product.status === 'sold_out' ? 'selected' : ''}>売り切れ</option></select></label>
      ${materialGroupSelect(product)}
      <label class="text-xs text-neutral-500 flex items-center gap-2 pt-5"><input name="is_published" type="checkbox" ${product.is_published ? 'checked' : ''} />サイトに表示</label>
      <div class="sm:col-span-2 grid grid-cols-[1fr_auto] gap-2">
        <button class="bg-black text-white px-4 py-2 text-xs uppercase tracking-editorial">${isNew ? '作品を追加' : '保存'}</button>
        ${isNew ? '' : '<button type="button" data-delete-product class="border border-red-300 text-red-700 px-4 py-2 text-xs hover:bg-red-50">削除</button>'}
      </div>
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
      .select('id,title,category,price,badge,status,material_group,size,material,keywords,description,image_url,image_width,image_height,sort_order,is_published,checkout_enabled,shipping_mode')
      .order('sort_order');
    if (error) {
      statusEl.textContent = `作品一覧を読み込めませんでした: ${error.message}`;
      return;
    }
    const { data: settings, error: settingsError } = await supabase.from('storefront_settings').select('menu_items,page_content').eq('id', 'main').maybeSingle();
    if (settingsError) {
      statusEl.textContent = `メニュー設定を読み込めませんでした: ${settingsError.message}`;
      return;
    }
    activeShopFilters = cleanShopFilters(cleanPageContent(settings?.page_content || {}).shop_filter_options);
    const savedPageContent = cleanPageContent(settings?.page_content || {});
    shopImageDefaults = { width: Number(savedPageContent.shop_image_width), height: Number(savedPageContent.shop_image_height) };
    const newProductForm = editorRow({
      title: '', price: '', size: '', material: '', category: 'SCULPTURE / 彫刻',
      description: '', status: 'preparing', is_published: true, material_group: activeShopFilters[0]?.id || ''
    }, true);
    const menuItems = cleanMenuItems(settings?.menu_items || defaultMenuItems);
    editorProducts.innerHTML = `${typographyEditor(settings?.page_content || {})}
      ${pageContentEditor(settings?.page_content || {}, activePage)}
      <section class="mb-8 border border-neutral-200 p-4" aria-label="サイトメニューの編集">
        <h3 class="text-xs uppercase tracking-editorial font-medium">三本線メニューを編集</h3>
        <p class="my-2 text-xs text-neutral-500">表示名とリンク先を変更できます。ページへのリンクは ?page=home / shop / about / contact の形式で入力してください。</p>
        <form data-menu-settings class="space-y-2">${menuItems.map((item) => menuEditorRow(item)).join('')}
          <div class="flex flex-wrap gap-2 pt-2">
            <button type="button" data-add-menu-item class="border border-neutral-300 px-3 py-2 text-xs">項目を追加</button>
            <button class="bg-black px-4 py-2 text-xs text-white">メニューを保存</button>
          </div>
        </form>
      </section>
      <h3 class="text-xs uppercase tracking-editorial font-medium">新しい作品を登録</h3>
      <p class="text-xs text-neutral-500">タイトルと価格は必須です。説明は入力すると商品一覧と詳細画面に表示されます。</p>
      ${newProductForm}<div class="pt-4 flex flex-wrap items-center justify-between gap-3">
        <h3 class="text-xs uppercase tracking-editorial font-medium">登録済みの作品</h3>
        <div class="flex items-center gap-2">
          <button type="button" data-sync-stripe-catalog class="border border-neutral-300 px-3 py-2 text-xs disabled:opacity-40">Stripeテストカタログへ同期</button>
          <label class="flex items-center gap-2 text-xs text-neutral-600"><input type="checkbox" data-select-all-products />すべて選択</label>
          <button type="button" data-delete-selected-products disabled class="border border-red-300 text-red-700 px-3 py-2 text-xs disabled:opacity-40">選択した作品を削除（0）</button>
        </div>
      </div>
      <p class="pb-2 text-xs text-neutral-500">作品の保存後は、名前・画像・価格・説明をStripeのテスト用商品カタログにも同期します。「上へ」「下へ」で公開サイトの表示順を変更できます。</p>
      ${(data || []).map((product, index, products) => editorRow(product, false, index, products.length)).join('')}`;
    const homeContentForm = editorProducts.querySelector('[data-page-content][data-page-key="home"]');
    if (homeContentForm) renderHomeImageList(homeContentForm);
    initializeTypographyEditor(settings?.page_content || {});
    updateBulkDeleteControls();
  }

  function updateBulkDeleteControls() {
    const checkboxes = [...editorProducts.querySelectorAll('[data-select-product]')];
    const selected = checkboxes.filter((checkbox) => checkbox.checked);
    const selectAll = editorProducts.querySelector('[data-select-all-products]');
    const deleteSelected = editorProducts.querySelector('[data-delete-selected-products]');
    if (!selectAll || !deleteSelected) return;
    selectAll.checked = checkboxes.length > 0 && selected.length === checkboxes.length;
    selectAll.indeterminate = selected.length > 0 && selected.length < checkboxes.length;
    deleteSelected.disabled = selected.length === 0;
    deleteSelected.textContent = `選択した作品を削除（${selected.length}）`;
  }

  editorProducts.addEventListener('input', (event) => {
    const productSlider = event.target.closest('[data-product-image-width], [data-product-image-height]');
    if (productSlider) {
      const isWidth = productSlider.matches('[data-product-image-width]');
      const value = Math.max(isWidth ? 30 : 160, Math.min(isWidth ? 100 : 800, Number.parseInt(productSlider.value, 10) || (isWidth ? shopImageDefaults.width : shopImageDefaults.height)));
      const output = productSlider.closest('label')?.querySelector(isWidth ? '[data-product-image-width-value]' : '[data-product-image-height-value]');
      if (output) output.textContent = String(value);
      const productId = productSlider.closest('.editor-product')?.dataset.productId;
      const card = [...document.querySelectorAll('.product-card')].find((item) => item.dataset.productId === productId);
      const imageWrap = card?.querySelector('.card-img-wrap');
      if (imageWrap) imageWrap.style[isWidth ? 'width' : 'height'] = isWidth ? `${value}%` : `${value}px`;
      return;
    }
    const dimensionSlider = event.target.closest('[data-shop-image-width], [data-shop-image-height]');
    if (dimensionSlider) {
      const isWidth = dimensionSlider.matches('[data-shop-image-width]');
      const value = Math.max(isWidth ? 30 : 160, Math.min(isWidth ? 100 : 800, Number.parseInt(dimensionSlider.value, 10) || (isWidth ? 100 : 330)));
      const output = dimensionSlider.closest('label')?.querySelector(isWidth ? '[data-shop-image-width-value]' : '[data-shop-image-height-value]');
      if (output) output.textContent = String(value);
      document.documentElement.style.setProperty(isWidth ? '--shop-image-width' : '--shop-image-height', isWidth ? `${value}%` : `${value}px`);
      return;
    }
    const slider = event.target.closest('[data-home-hero-height]');
    if (!slider) return;
    const height = Math.max(35, Math.min(100, Number.parseInt(slider.value, 10) || 70));
    const output = slider.closest('label')?.querySelector('[data-home-hero-height-value]');
    if (output) output.textContent = String(height);
    const carousel = document.getElementById('home-hero-carousel');
    if (carousel) carousel.style.height = `clamp(300px, ${height}vh, 1200px)`;
  });

  editorProducts.addEventListener('change', (event) => {
    if (event.target.matches('[data-image-file]') && event.target.files?.[0]) {
      void uploadProductImage(event.target.closest('.editor-product'), event.target.files[0]);
    }
    if (event.target.matches('[data-page-image-file]') && event.target.files?.length) {
      void uploadHomeImages(event.target.closest('[data-page-content]'), [...event.target.files]);
      event.target.value = '';
    }
    if (event.target.matches('[data-person-image-file]') && event.target.files?.[0]) {
      void uploadPersonImage(event.target.closest('[data-page-content]'), Number(event.target.dataset.personImageFile), event.target.files[0]);
      event.target.value = '';
    }
    if (event.target.matches('[data-select-all-products]')) {
      editorProducts.querySelectorAll('[data-select-product]').forEach((checkbox) => {
        checkbox.checked = event.target.checked;
      });
    }
    if (event.target.matches('[data-select-product], [data-select-all-products]')) {
      updateBulkDeleteControls();
    }
  });

  async function uploadProductImage(form, file) {
    if (!form) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    const imageStatus = form.querySelector('[data-image-status]');
    if (!allowedTypes.includes(file.type)) {
      imageStatus.textContent = 'JPEG、PNG、WebP、AVIF形式の画像を選んでください。';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      imageStatus.textContent = '画像は5MB以下にしてください。';
      return;
    }
    const extension = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' })[file.type];
    const path = `${crypto.randomUUID()}.${extension}`;
    imageStatus.textContent = '画像をアップロードしています…';
    const { data, error } = await supabase.storage.from('product-images').upload(path, file, {
      contentType: file.type, cacheControl: '3600', upsert: false
    });
    if (error) {
      imageStatus.textContent = `アップロードできませんでした: ${error.message}`;
      return;
    }
    const { data: publicFile } = supabase.storage.from('product-images').getPublicUrl(data.path);
    form.elements.image_url.value = publicFile.publicUrl;
    const preview = form.querySelector('[data-image-preview]');
    preview.src = publicFile.publicUrl;
    preview.classList.remove('hidden');
    form.querySelector('[data-image-prompt]').textContent = '画像をドロップ、またはクリックして変更';
    imageStatus.textContent = 'アップロードしました。作品を保存するとサイトに反映されます。';
  }

  function renderHomeImageList(form) {
    const list = form.querySelector('[data-page-image-list]');
    if (!list) return;
    const urls = homeImageUrls({ home_hero_image_urls: form.elements.home_hero_image_urls.value });
    list.innerHTML = urls.map((url, index) => `<div class="relative border border-neutral-200 p-1">
      <img src="${escapeHtml(url)}" alt="HOME画像 ${index + 1}" class="h-24 w-full object-cover" />
      <span class="block truncate py-1 text-[10px] text-neutral-500">画像 ${index + 1}</span>
      <div class="flex items-center gap-1">
        <button type="button" data-move-home-image="${index}" data-direction="-1" ${index === 0 ? 'disabled' : ''} class="border border-neutral-300 px-2 py-1 text-[10px] disabled:opacity-30">↑ 前へ</button>
        <button type="button" data-move-home-image="${index}" data-direction="1" ${index === urls.length - 1 ? 'disabled' : ''} class="border border-neutral-300 px-2 py-1 text-[10px] disabled:opacity-30">↓ 後へ</button>
      </div>
      <button type="button" data-remove-home-image="${index}" aria-label="画像 ${index + 1}を削除" class="absolute right-1 top-1 bg-white/90 px-2 py-1 text-xs">削除</button>
    </div>`).join('');
  }

  async function uploadHomeImages(form, files) {
    if (!form || !files.length) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    const imageStatus = form.querySelector('[data-page-image-status]');
    const urls = homeImageUrls({ home_hero_image_urls: form.elements.home_hero_image_urls.value });
    for (const file of files) {
      if (urls.length >= 10) {
        imageStatus.textContent = 'HOMEの画像は10枚までです。';
        break;
      }
      if (!allowedTypes.includes(file.type)) {
        imageStatus.textContent = 'JPEG、PNG、WebP、AVIF形式以外の画像は追加できませんでした。';
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        imageStatus.textContent = '5MBを超える画像は追加できませんでした。';
        continue;
      }
      const extension = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' })[file.type];
      imageStatus.textContent = `${urls.length + 1}枚目をアップロードしています…`;
      const { data, error } = await supabase.storage.from('product-images').upload(`home/${crypto.randomUUID()}.${extension}`, file, {
        contentType: file.type, cacheControl: '3600', upsert: false
      });
      if (error) {
        imageStatus.textContent = `アップロードできませんでした: ${error.message}`;
        continue;
      }
      const { data: publicFile } = supabase.storage.from('product-images').getPublicUrl(data.path);
      urls.push(publicFile.publicUrl);
      form.elements.home_hero_image_urls.value = JSON.stringify(urls);
      renderHomeImageList(form);
      imageStatus.textContent = '画像を追加しました。HOME の内容を保存すると公開されます。';
    }
  }

  async function uploadPersonImage(form, person, file) {
    if (!form || ![1, 2].includes(person)) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    const status = form.querySelector(`[data-person-image-status="${person}"]`);
    if (!allowedTypes.includes(file.type)) {
      status.textContent = 'JPEG、PNG、WebP、AVIF形式の写真を選んでください。';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      status.textContent = '写真は5MB以下にしてください。';
      return;
    }
    const extension = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' })[file.type];
    status.textContent = '写真をアップロードしています…';
    const { data, error } = await supabase.storage.from('product-images').upload(`about/member-${person}/${crypto.randomUUID()}.${extension}`, file, {
      contentType: file.type, cacheControl: '3600', upsert: false
    });
    if (error) {
      status.textContent = `アップロードできませんでした: ${error.message}`;
      return;
    }
    const { data: publicFile } = supabase.storage.from('product-images').getPublicUrl(data.path);
    const urlField = form.elements[`about_person_${person}_image_url`];
    const preview = form.querySelector(`[data-person-image-preview="${person}"]`);
    urlField.value = publicFile.publicUrl;
    preview.src = publicFile.publicUrl;
    preview.classList.remove('hidden');
    form.querySelector(`[data-person-image-prompt="${person}"]`).textContent = '写真をドロップ、またはクリックして変更';
    status.textContent = '写真を追加しました。ABOUT の内容を保存すると公開されます。';
  }

  editorProducts.addEventListener('dragover', (event) => {
    const drop = event.target.closest('[data-image-drop], [data-page-image-drop], [data-person-image-drop]');
    if (!drop) return;
    event.preventDefault();
    drop.classList.add('border-black', 'bg-neutral-100');
  });
  editorProducts.addEventListener('dragleave', (event) => {
    const drop = event.target.closest('[data-image-drop], [data-page-image-drop], [data-person-image-drop]');
    if (drop && !drop.contains(event.relatedTarget)) drop.classList.remove('border-black', 'bg-neutral-100');
  });
  editorProducts.addEventListener('drop', (event) => {
    const personDrop = event.target.closest('[data-person-image-drop]');
    if (personDrop) {
      event.preventDefault();
      personDrop.classList.remove('border-black', 'bg-neutral-100');
      const file = event.dataTransfer?.files?.[0];
      if (file) void uploadPersonImage(personDrop.closest('[data-page-content]'), Number(personDrop.dataset.personImageDrop), file);
      return;
    }
    const pageDrop = event.target.closest('[data-page-image-drop]');
    if (pageDrop) {
      event.preventDefault();
      pageDrop.classList.remove('border-black', 'bg-neutral-100');
      const pageFiles = [...(event.dataTransfer?.files || [])];
      if (pageFiles.length) void uploadHomeImages(pageDrop.closest('[data-page-content]'), pageFiles);
      return;
    }
    const drop = event.target.closest('[data-image-drop]');
    if (!drop) return;
    event.preventDefault();
    drop.classList.remove('border-black', 'bg-neutral-100');
    const file = event.dataTransfer?.files?.[0];
    if (file) void uploadProductImage(drop.closest('.editor-product'), file);
  });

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
    if (!Number.isSafeInteger(price) || price < 1) {
      statusEl.textContent = 'Stripeに登録する価格は1円以上の整数で入力してください。';
      return;
    }
    const patch = {
      title: values.title.trim(), price, size: values.size.trim(),
      image_width: Math.max(30, Math.min(100, Number.parseInt(values.image_width, 10) || shopImageDefaults.width)),
      image_height: Math.max(160, Math.min(800, Number.parseInt(values.image_height, 10) || shopImageDefaults.height)),
      material: values.material.trim(), category: values.category.trim(), description: values.description.trim(), status: values.status,
      material_group: values.material_group.trim().toLowerCase(), image_url: values.image_url.trim() || null,
      keywords: [values.title, values.size, values.material, values.category].join(' ').toLowerCase().split(/\s+/).filter(Boolean),
      is_published: form.elements.is_published.checked, updated_at: new Date().toISOString()
    };
    const isNew = form.dataset.newProduct === 'true';
    let result;
    if (isNew) {
      const { data: lastProduct, error: sortOrderError } = await supabase
        .from('store_products')
        .select('sort_order')
        .order('sort_order', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (sortOrderError) {
        statusEl.textContent = `並び順を確認できませんでした: ${sortOrderError.message}`;
        return;
      }
      const nextSortOrder = (Number(lastProduct?.sort_order) || 0) + 1;
      if (!Number.isSafeInteger(nextSortOrder) || nextSortOrder > 2147483647) {
        statusEl.textContent = '商品一覧の並び順が上限に達しました。管理者にご連絡ください。';
        return;
      }
      const id = `product-${crypto.randomUUID()}`;
      result = await supabase.from('store_products').insert({
        id, ...patch, sort_order: nextSortOrder, checkout_enabled: false, shipping_mode: 'flat_rate'
      });
    } else {
      result = await supabase.from('store_products').update(patch).eq('id', form.dataset.productId);
    }
    const { error } = result;
    if (error) {
      statusEl.textContent = `保存できませんでした: ${error.message}`;
      return;
    }
    await loadProducts();
    await refreshEditor();
    await syncStripeCatalog(isNew ? '作品を追加しました。' : '作品を保存しました。');
  });

  editorProducts.addEventListener('submit', async (event) => {
    const typographyForm = event.target.closest('[data-typography-form]');
    if (typographyForm) {
      event.preventDefault();
      const settings = cleanTypography(typographyDraft);
      const { data: saved, error: readError } = await supabase.from('storefront_settings')
        .select('page_content').eq('id', 'main').maybeSingle();
      if (readError) {
        statusEl.textContent = '文字設定を読み込めませんでした: ' + readError.message;
        return;
      }
      const content = { ...(saved?.page_content || {}), typography_settings: JSON.stringify(settings) };
      const { error } = await supabase.from('storefront_settings')
        .update({ page_content: content, updated_at: new Date().toISOString() }).eq('id', 'main');
      if (error) {
        statusEl.textContent = '文字設定を保存できませんでした: ' + error.message;
        return;
      }
      typographySettings = settings;
      applyTypography();
      statusEl.textContent = '文字の大きさと字体を保存しました。';
      return;
    }
    const contentForm = event.target.closest('[data-page-content]');
    if (contentForm) {
      event.preventDefault();
      const changes = Object.fromEntries(new FormData(contentForm).entries());
      if (contentForm.dataset.pageKey === 'about') {
        const rows = [...contentForm.querySelectorAll('[data-exhibition-row]')].map((row) => ({
          month: row.querySelector('[data-exhibition-month]').value,
          content: row.querySelector('[data-exhibition-content]').value.trim()
        }));
        const exhibitions = cleanExhibitions(rows);
        const serialized = JSON.stringify(exhibitions);
        if (exhibitions.length !== rows.length || serialized.length > 30000) {
          statusEl.textContent = '展示の年月と内容を確認してください。保存できる文章量を超えている場合は短くしてください。';
          return;
        }
        changes.about_exhibitions = serialized;
      }
      if (contentForm.dataset.pageKey === 'shop') {
        const rows = [...contentForm.querySelectorAll('[data-shop-filter-row]')];
        const filters = rows.map((row) => ({
          id: row.querySelector('[name="shop_filter_id"]').value.trim(),
          label: row.querySelector('[name="shop_filter_label"]').value.trim()
        }));
        const ids = filters.map((filter) => filter.id);
        if (!filters.length || filters.length > 12 || filters.some((filter) => !/^[a-z0-9][a-z0-9_-]{0,39}$/.test(filter.id) || filter.id === 'all' || !filter.label) || new Set(ids).size !== ids.length) {
          statusEl.textContent = '絞り込みボタンは1〜12個にし、それぞれの表示名を入力してください。';
          return;
        }
        changes.shop_filter_options = JSON.stringify(filters);
      }
      if (changes.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(changes.contact_email)) {
        statusEl.textContent = 'メールアドレスの形式を確認してください。';
        return;
      }
      if (changes.contact_instagram_url) {
        try {
          if (new URL(changes.contact_instagram_url).protocol !== 'https:') throw new Error('invalid URL');
        } catch {
          statusEl.textContent = 'Instagram のリンク先には https:// から始まるURLを入力してください。';
          return;
        }
      }
      const { data: savedSettings, error: readError } = await supabase.from('storefront_settings')
        .select('page_content').eq('id', 'main').maybeSingle();
      if (readError) {
        statusEl.textContent = `ページ内容を読み込めませんでした: ${readError.message}`;
        return;
      }
      const content = { ...(savedSettings?.page_content || {}), ...changes };
      const { error } = await supabase.from('storefront_settings')
        .update({ page_content: content, updated_at: new Date().toISOString() }).eq('id', 'main');
      if (error) {
        statusEl.textContent = `ページ内容を保存できませんでした: ${error.message}`;
        return;
      }
      applyPageContent(content);
      if (contentForm.dataset.pageKey === 'shop') await refreshEditor();
      statusEl.textContent = `${pageContentGroups.find((group) => group.page === contentForm.dataset.pageKey)?.title || 'ページ'}を保存しました。`;
      return;
    }
    const form = event.target.closest('[data-menu-settings]');
    if (!form) return;
    event.preventDefault();
    const menuItems = [...form.querySelectorAll('[data-menu-row]')].map((row) => ({
      label: row.querySelector('[name="menu_label"]').value.trim(),
      href: row.querySelector('[name="menu_href"]').value.trim()
    }));
    if (!menuItems.length || menuItems.length > 20 || menuItems.some((item) => !item.label || !safeMenuHref(item.href))) {
      statusEl.textContent = 'メニューは1〜20項目にし、各項目の表示名と有効なリンク先を入力してください。';
      return;
    }
    const { error } = await supabase.from('storefront_settings')
      .update({ menu_items: menuItems, updated_at: new Date().toISOString() }).eq('id', 'main');
    if (error) {
      statusEl.textContent = `メニューを保存できませんでした: ${error.message}`;
      return;
    }
    applyMenuItems(menuItems);
    statusEl.textContent = 'メニューを保存しました。サイトの三本線メニューに反映しました。';
  });

  editorProducts.addEventListener('click', async (event) => {
    const addExhibition = event.target.closest('[data-add-exhibition]');
    if (addExhibition) {
      const list = addExhibition.parentElement.querySelector('[data-exhibition-list]');
      if (list.querySelectorAll('[data-exhibition-row]').length >= 30) {
        statusEl.textContent = '展示は最大30件まで登録できます。';
        return;
      }
      list.insertAdjacentHTML('beforeend', exhibitionEditorRow());
      list.lastElementChild.querySelector('[data-exhibition-month]').focus();
      return;
    }
    const removeExhibition = event.target.closest('[data-remove-exhibition]');
    if (removeExhibition) {
      removeExhibition.closest('[data-exhibition-row]').remove();
      return;
    }
    const addShopFilterButton = event.target.closest('[data-add-shop-filter]');
    if (addShopFilterButton) {
      const form = addShopFilterButton.closest('[data-page-content]');
      const list = form?.querySelector('[data-shop-filter-list]');
      if (!list) return;
      if (list.querySelectorAll('[data-shop-filter-row]').length >= 12) {
        statusEl.textContent = '絞り込みボタンは最大12個までです。';
        return;
      }
      list.insertAdjacentHTML('beforeend', shopFilterEditorRow({ id: nextShopFilterId(list), label: '' }));
      list.querySelector('[data-shop-filter-row]:last-child [name="shop_filter_label"]')?.focus();
      return;
    }
    const removeShopFilterButton = event.target.closest('[data-remove-shop-filter]');
    if (removeShopFilterButton) {
      removeShopFilterButton.closest('[data-shop-filter-row]')?.remove();
      return;
    }
    const syncStripeButton = event.target.closest('[data-sync-stripe-catalog]');
    if (syncStripeButton) {
      await syncStripeCatalog();
      return;
    }
    const clearPersonImageButton = event.target.closest('[data-clear-person-image]');
    if (clearPersonImageButton) {
      const form = clearPersonImageButton.closest('[data-page-content]');
      const person = Number(clearPersonImageButton.dataset.clearPersonImage);
      form.elements[`about_person_${person}_image_url`].value = '';
      const preview = form.querySelector(`[data-person-image-preview="${person}"]`);
      preview.removeAttribute('src');
      preview.classList.add('hidden');
      form.querySelector(`[data-person-image-prompt="${person}"]`).textContent = '写真をここにドラッグ＆ドロップ、またはクリックして選択';
      form.querySelector(`[data-person-image-status="${person}"]`).textContent = 'ABOUT の内容を保存すると、サイトから写真が外れます。';
      return;
    }
    const moveHomeImageButton = event.target.closest('[data-move-home-image]');
    if (moveHomeImageButton) {
      const form = moveHomeImageButton.closest('[data-page-content]');
      const urls = homeImageUrls({ home_hero_image_urls: form.elements.home_hero_image_urls.value });
      const index = Number(moveHomeImageButton.dataset.moveHomeImage);
      const destination = index + Number(moveHomeImageButton.dataset.direction);
      if (destination < 0 || destination >= urls.length) return;
      [urls[index], urls[destination]] = [urls[destination], urls[index]];
      form.elements.home_hero_image_urls.value = JSON.stringify(urls);
      renderHomeImageList(form);
      form.querySelector('[data-page-image-status]').textContent = '画像の順番を変更しました。HOME の内容を保存すると反映されます。';
      return;
    }
    const removeHomeImageButton = event.target.closest('[data-remove-home-image]');
    if (removeHomeImageButton) {
      const form = removeHomeImageButton.closest('[data-page-content]');
      const urls = homeImageUrls({ home_hero_image_urls: form.elements.home_hero_image_urls.value });
      urls.splice(Number(removeHomeImageButton.dataset.removeHomeImage), 1);
      form.elements.home_hero_image_urls.value = JSON.stringify(urls);
      renderHomeImageList(form);
      form.querySelector('[data-page-image-status]').textContent = '画像を一覧から外しました。HOME の内容を保存すると反映されます。';
      return;
    }
    const resetHomeImageButton = event.target.closest('[data-reset-home-image]');
    if (resetHomeImageButton) {
      const form = resetHomeImageButton.closest('[data-page-content]');
      form.elements.home_hero_image_url.value = '';
      form.elements.home_hero_image_urls.value = '[]';
      renderHomeImageList(form);
      form.querySelector('[data-page-image-prompt]').textContent = '元の画像に戻します。HOME の内容を保存してください。';
      form.querySelector('[data-page-image-status]').textContent = 'HOME の内容を保存すると元の画像に戻ります。';
      return;
    }
    const addMenuItemButton = event.target.closest('[data-add-menu-item]');
    if (addMenuItemButton) {
      const rows = editorProducts.querySelectorAll('[data-menu-row]');
      if (rows.length >= 20) {
        statusEl.textContent = 'メニュー項目は20個までです。';
        return;
      }
      addMenuItemButton.closest('[data-menu-settings]').querySelector('button[data-add-menu-item]').parentElement.insertAdjacentHTML('beforebegin', menuEditorRow());
      return;
    }
    const removeMenuItemButton = event.target.closest('[data-remove-menu-item]');
    if (removeMenuItemButton) {
      const rows = editorProducts.querySelectorAll('[data-menu-row]');
      if (rows.length <= 1) {
        statusEl.textContent = 'メニュー項目は最低1つ必要です。';
        return;
      }
      removeMenuItemButton.closest('[data-menu-row]').remove();
      return;
    }
    const moveButton = event.target.closest('[data-move-product]');
    if (moveButton) {
      if (moveButton.disabled) return;
      const forms = [...editorProducts.querySelectorAll('.editor-product[data-product-id]')];
      const currentForm = moveButton.closest('.editor-product');
      const currentIndex = forms.indexOf(currentForm);
      const neighborIndex = moveButton.dataset.moveProduct === 'up' ? currentIndex - 1 : currentIndex + 1;
      const neighborForm = forms[neighborIndex];
      if (!currentForm || !neighborForm) return;

      const reordered = [...forms];
      [reordered[currentIndex], reordered[neighborIndex]] = [reordered[neighborIndex], reordered[currentIndex]];
      moveButton.disabled = true;
      statusEl.textContent = '表示順を保存しています…';
      const updates = await Promise.all(reordered.map((form, index) =>
        supabase.from('store_products').update({ sort_order: index + 1 }).eq('id', form.dataset.productId)
      ));
      const failed = updates.find((result) => result.error);
      if (failed) {
        statusEl.textContent = `表示順を保存できませんでした: ${failed.error.message}`;
        await refreshEditor();
        return;
      }
      statusEl.textContent = '表示順を変更しました。';
      await loadProducts();
      await refreshEditor();
      return;
    }

    const deleteSelectedButton = event.target.closest('[data-delete-selected-products]');
    if (deleteSelectedButton) {
      const selectedForms = [...editorProducts.querySelectorAll('[data-select-product]:checked')]
        .map((checkbox) => checkbox.closest('.editor-product'))
        .filter(Boolean);
      const selectedProducts = selectedForms.map((form) => ({
        id: form.dataset.productId,
        title: form.elements.title.value.trim() || form.dataset.productId
      }));
      if (!selectedProducts.length) return;
      const names = selectedProducts.slice(0, 5).map((product) => `・${product.title}`).join('\n');
      const more = selectedProducts.length > 5 ? `\nほか ${selectedProducts.length - 5} 件` : '';
      if (!window.confirm(`${selectedProducts.length} 件の作品を削除しますか？\n${names}${more}\nこの操作は取り消せません。`)) return;

      deleteSelectedButton.disabled = true;
      statusEl.textContent = `選択した ${selectedProducts.length} 件を削除しています…`;
      const ids = selectedProducts.map((product) => product.id);
      const { error } = await supabase.from('store_products').delete().in('id', ids);
      if (error) {
        statusEl.textContent = `削除できませんでした: ${error.message}`;
        updateBulkDeleteControls();
        return;
      }

      state.cart = state.cart.filter((item) => !ids.includes(item.id));
      renderGrid();
      renderCart();
      await refreshEditor();
      await syncStripeCatalog(`${selectedProducts.length}件の作品をサイトから削除しました。`);
      return;
    }

    const deleteButton = event.target.closest('[data-delete-product]');
    if (!deleteButton) return;
    const form = deleteButton.closest('.editor-product');
    const productId = form?.dataset.productId;
    const title = form?.elements.title.value.trim() || productId;
    if (!productId || !window.confirm(`「${title}」を削除しますか？この操作は取り消せません。`)) return;

    deleteButton.disabled = true;
    statusEl.textContent = `「${title}」を削除しています…`;
    const { error } = await supabase.from('store_products').delete().eq('id', productId);
    if (error) {
      deleteButton.disabled = false;
      statusEl.textContent = `削除できませんでした: ${error.message}`;
      return;
    }

    state.cart = state.cart.filter((item) => item.id !== productId);
    renderGrid();
    renderCart();
    await refreshEditor();
    await syncStripeCatalog(`「${title}」をサイトから削除しました。`);
  });

  window.startStripeCheckout = async (cart, shippingRegion) => {
    // The hosted storefront may start a test checkout, but the Edge Function
    // independently limits this origin to test mode and a test Stripe key.
    const localTestCheckout = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    const localFileTestCheckout = window.location.protocol === 'file:' && config.stripeTestCheckoutEnabled;
    const hostedTestCheckout = window.location.origin === 'https://csic21038-hub.github.io'
      && window.location.pathname.startsWith('/medium_large/');
    if (!config.stripeCheckoutEnabled && !localTestCheckout && !localFileTestCheckout && !(config.stripeTestCheckoutEnabled && hostedTestCheckout)) {
      showToast('このページからの決済は現在利用できません。');
      return;
    }
    const shipping = window.getCartShippingQuote?.(cart, shippingRegion);
    if (!shippingRegion || !shipping || shipping.needsQuote || shipping.fee == null) {
      showToast(shipping?.needsQuote ? 'この作品の送料は個別見積もりです。お問い合わせください。' : '決済前に配送先地域を選択してください。');
      return;
    }
    const items = cart.map(({ id, qty }) => ({ id, quantity: qty }));
    const { data, error } = await supabase.functions.invoke('create-checkout-session', { body: { items, shipping_region: shippingRegion } });
    if (error || !data?.url) {
      console.error('Stripe Checkout could not start.', error || data);
      let detail = data?.error || '';
      try {
        if (!detail && error?.context?.json) detail = (await error.context.json())?.error || '';
      } catch { /* Keep the friendly fallback when the function has no readable error body. */ }
      showToast(detail ? `決済を開始できませんでした: ${detail}` : '決済を開始できませんでした。カタログを同期して再試行してください。');
      return;
    }
    window.location.assign(data.url);
  };

  let typographyRefreshTimer;
  new MutationObserver((mutations) => {
    if (!mutations.some((mutation) => !mutation.target.parentElement?.closest('#editor-modal') && !mutation.target.closest?.('#editor-modal'))) return;
    clearTimeout(typographyRefreshTimer);
    typographyRefreshTimer = setTimeout(() => applyTypography(), 100);
  }).observe(document.body, { childList: true, subtree: true });
  editorModal.addEventListener('click', () => {
    if (editorModal.classList.contains('hidden')) applyTypography();
  });
  supabase.auth.onAuthStateChange(() => { void refreshEditor(); });
  void loadMenuItems();
  void loadProducts();
})();
