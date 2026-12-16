// ============ CONFIG ============
const API_BASE = '';
const MENU_ENDPOINT = API_BASE ? API_BASE + '/api/menu.php' : 'api/menu.php';
const ORDERS_ENDPOINT = API_BASE ? API_BASE + '/api/orders.php' : 'api/orders.php';

// Fallback menu used when PHP backend is not running (e.g. static preview)
const FALLBACK_MENU = {
  categories: [
    {
      slug: 'cat-coffee',
      title: 'قهوه و اسپرسو',
      enTag: 'Espresso Bar',
      items: [
        { id: 1, name: 'اسپرسو', note: 'عصاره خالص قهوه با کرمای طلایی', prices: { 'عربیکا': 95000, '۷۰-۳۰': 85000, 'روبوستا': 75000 }, hasShotOption: true, shotExtraPrice: 20000 },
        { id: 2, name: 'آمریکانو', note: 'اسپرسو به همراه آب داغ تصفیه‌شده', prices: { 'عربیکا': 145000, '۷۰-۳۰': 130000, 'روبوستا': 115000 }, hasShotOption: true, shotExtraPrice: 20000 },
        { id: 3, name: 'لاته جنگلی', note: 'اسپرسو، شیر بخار داده‌شده و عسل طبیعی', prices: { 'عربیکا': 185000, '۷۰-۳۰': 170000 }, hasShotOption: true, shotExtraPrice: 20000 },
        { id: 4, name: 'موکا فندق', note: 'اسپرسو، شکلات تلخ و سیروپ فندق برشته', prices: { 'عادی': 205000 }, hasShotOption: true, shotExtraPrice: 20000 },
      ],
    },
    {
      slug: 'cat-brew',
      title: 'دم‌آوری تخصصی',
      enTag: 'Brew Bar',
      items: [
        { id: 5, name: 'V60 دست‌دم', note: 'دانه سینگل‌اورجین اتیوپی با عطر گلی', prices: { 'عادی': 195000 }, hasShotOption: false, shotExtraPrice: 0 },
        { id: 6, name: 'کمکس دو نفره', note: 'دم‌آوری شفاف و ملایم با فیلتر کاغذی', prices: { 'عادی': 290000 }, hasShotOption: false, shotExtraPrice: 0 },
      ],
    },
    {
      slug: 'cat-hot',
      title: 'نوشیدنی‌های گرم',
      enTag: 'Hot Drinks',
      items: [
        { id: 7, name: 'چای ماسالا خانگی', note: 'چای سیاه، شیر، دارچین، هل و زنجبیل تازه', prices: { 'عادی': 135000 }, hasShotOption: false, shotExtraPrice: 0 },
        { id: 8, name: 'هات چاکلت ایتالیایی', note: 'شکلات تلخ غلیظ ۷۰٪', prices: { 'عادی': 165000 }, hasShotOption: false, shotExtraPrice: 0 },
      ],
    },
    {
      slug: 'cat-cold',
      title: 'نوشیدنی‌های سرد',
      enTag: 'Cold Bar',
      items: [
        { id: 9, name: 'آیس لاته کارامل', note: 'اسپرسو، شیر سرد، یخ و کارامل دست‌ساز', prices: { 'عادی': 185000 }, hasShotOption: true, shotExtraPrice: 20000 },
        { id: 10, name: 'کلد برو ۱۸ ساعته', note: 'دم‌آوری سرد با اسیدیته ملایم', prices: { 'عادی': 170000 }, hasShotOption: false, shotExtraPrice: 0 },
      ],
    },
    {
      slug: 'cat-cake',
      title: 'کیک و شیرینی روز',
      enTag: 'Bakery & Cake',
      items: [
        { id: 11, name: 'چیزکیک گردو و کارامل', note: 'پخت تازه روزانه در کارگاه کافه', prices: { 'عادی': 165000 }, hasShotOption: false, shotExtraPrice: 0 },
        { id: 12, name: 'کوکی شکلاتی گرم', note: 'با تکه‌های شکلات تلخ بلژیکی', prices: { 'عادی': 110000 }, hasShotOption: false, shotExtraPrice: 0 },
      ],
    },
  ],
};

// ============ SVG ICONS ============
const SHOT_SINGLE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M4 10h13v4a5 5 0 01-5 5H9a5 5 0 01-5-5v-4z"/><path d="M17 11h2a2 2 0 010 4h-2"/></svg>';
const SHOT_DOUBLE_SVG = '<svg viewBox="0 0 40 24" fill="none" stroke-width="2"><path d="M2 8h13v4a5 5 0 01-5 5H7a5 5 0 01-5-5V8z"/><path d="M15 9h2a2 2 0 010 4h-2"/><path d="M23 8h13v4a5 5 0 01-5 5h-3a5 5 0 01-5-5V8z"/><path d="M36 9h2a2 2 0 010 4h-2"/></svg>';

const CATEGORY_ICONS = {
  'cat-coffee': '<svg viewBox="0 0 24 24" fill="none" stroke="#f2e8d5" stroke-width="2"><path d="M4 10h13v4a5 5 0 01-5 5H9a5 5 0 01-5-5v-4z"/><path d="M17 11h2a2 2 0 010 4h-2"/><path d="M8 3c0 1-1 1-1 2s1 1 1 2M12 3c0 1-1 1-1 2s1 1 1 2"/></svg>',
  'cat-hot': '<svg viewBox="0 0 24 24" fill="none" stroke="#f2e8d5" stroke-width="2"><path d="M4 10h13v4a5 5 0 01-5 5H9a5 5 0 01-5-5v-4z"/><path d="M17 11h2a2 2 0 010 4h-2"/><path d="M9 2s-2 1-2 3 2 3 2 3M13 2s-2 1-2 3 2 3 2 3"/></svg>',
  'cat-cold': '<svg viewBox="0 0 24 24" fill="none" stroke="#19100c" stroke-width="2"><path d="M7 3h10l-1 15a3 3 0 01-3 3h-2a3 3 0 01-3-3L7 3z"/><path d="M6 3h12M9 8h6M9 13h6"/></svg>',
  'cat-cake': '<svg viewBox="0 0 24 24" fill="none" stroke="#19100c" stroke-width="2"><path d="M4 12h16v6a2 2 0 01-2 2H6a2 2 0 01-2-2v-6z"/><path d="M4 12l2-5h12l2 5M9 3v2M12 2v3M15 3v2"/></svg>',
  'cat-brew': '<svg viewBox="0 0 24 24" fill="none" stroke="#f2e8d5" stroke-width="2"><path d="M12 3l7 5-7 13-7-13 7-5z"/><path d="M12 3v18"/></svg>',
};
const DEFAULT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="#f2e8d5" stroke-width="2"><path d="M4 10h13v4a5 5 0 01-5 5H9a5 5 0 01-5-5v-4z"/><path d="M17 11h2a2 2 0 010 4h-2"/></svg>';

// ============ HELPERS ============
function toPersianDigits(str) {
  return String(str).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
}
function formatPrice(n) {
  const grouped = Number(n).toLocaleString('en-US').replace(/,/g, '٬');
  return toPersianDigits(grouped);
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function notify(msg) {
  let n = document.querySelector('.notice');
  if (!n) {
    n = document.createElement('div');
    n.className = 'notice';
    document.body.append(n);
  }
  n.textContent = msg;
  clearTimeout(n._timer);
  n._timer = setTimeout(() => n.remove(), 2400);
}

// ============ CART STATE ============
function readCart() {
  try {
    const raw = JSON.parse(localStorage.getItem('mrCoffeeCart') || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}
function saveCart(cart) {
  localStorage.setItem('mrCoffeeCart', JSON.stringify(cart));
  updateCartBadge();
}
function updateCartBadge() {
  const count = readCart().reduce((sum, item) => sum + (item.qty || 1), 0);
  document.querySelectorAll('.cart-badge').forEach((el) => {
    el.textContent = toPersianDigits(count);
    el.style.display = count > 0 ? 'inline-flex' : 'none';
  });
}
function addToCart(itemObj) {
  const cart = readCart();
  const key = `${itemObj.name}|${itemObj.variant || ''}`;
  const existing = cart.find((c) => `${c.name}|${c.variant || ''}` === key);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...itemObj, qty: 1 });
  }
  saveCart(cart);
  notify(`«${itemObj.name}» به سبد سفارش اضافه شد`);
  renderCart();
}
function changeCartQty(index, delta) {
  const cart = readCart();
  if (!cart[index]) return;
  cart[index].qty += delta;
  if (cart[index].qty <= 0) {
    cart.splice(index, 1);
  }
  saveCart(cart);
  renderCart();
}

// ============ MENU LOADING & RENDERING ============
async function loadMenuData() {
  try {
    const res = await fetch(MENU_ENDPOINT, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data && Array.isArray(data.categories) && data.categories.length > 0) {
      return data;
    }
  } catch {
    // Fallback to localStorage demo items (if edited in admin test mode) or built-in menu
    try {
      const demoItems = JSON.parse(localStorage.getItem('mrCoffeeDemoItems') || 'null');
      if (Array.isArray(demoItems) && demoItems.length) {
        const cats = FALLBACK_MENU.categories.map((c, idx) => ({
          ...c,
          items: demoItems
            .filter((i) => i.is_active !== false && i.category_id === idx + 1)
            .map((i) => ({
              id: i.id,
              name: i.name,
              note: i.note,
              prices: i.prices,
              hasShotOption: Boolean(i.has_shot_option),
              shotExtraPrice: Number(i.shot_extra_price || 0),
            })),
        }));
        return { categories: cats };
      }
    } catch { /* ignore */ }
  }
  return FALLBACK_MENU;
}

function renderFeaturedHome(data) {
  const host = document.getElementById('featuredProducts');
  if (!host) return;

  const flat = [];
  data.categories.forEach((cat) => {
    (cat.items || []).forEach((item) => {
      flat.push({ ...item, catSlug: cat.slug, catTitle: cat.title });
    });
  });

  const featured = flat.slice(0, 6);
  host.innerHTML = featured.map((item, idx) => {
    const priceKeys = Object.keys(item.prices || {});
    const firstLabel = priceKeys[0] || 'عادی';
    const firstPrice = priceKeys.length ? Number(item.prices[firstLabel]) : 0;
    const iconSvg = CATEGORY_ICONS[item.catSlug] || DEFAULT_ICON;
    const variantText = priceKeys.length > 1 ? firstLabel : item.catTitle;

    return `
      <article class="product-card" data-feat-idx="${idx}">
        <div class="p-head">
          <div class="p-icon">${iconSvg}</div>
          <div>
            <strong>${escapeHtml(item.name)}</strong>
            <small>${escapeHtml(item.note || item.catTitle)}</small>
          </div>
        </div>
        <div class="p-foot">
          <span class="price">${formatPrice(firstPrice)} تومان</span>
          <button class="add-btn" type="button">افزودن +</button>
        </div>
      </article>
    `;
  }).join('');

  host.querySelectorAll('.product-card').forEach((card) => {
    const idx = Number(card.dataset.featIdx);
    const item = featured[idx];
    const priceKeys = Object.keys(item.prices || {});
    const firstLabel = priceKeys[0] || 'عادی';
    const firstPrice = priceKeys.length ? Number(item.prices[firstLabel]) : 0;
    card.querySelector('.add-btn').addEventListener('click', () => {
      addToCart({
        name: item.name,
        variant: priceKeys.length > 1 ? firstLabel : '',
        unitPrice: firstPrice,
      });
    });
  });
}

function buildMenuItemElement(item) {
  const priceKeys = Object.keys(item.prices || {});
  const defaultLabel = priceKeys[0] || 'عادی';
  let selectedLabel = defaultLabel;
  let selectedShot = 'single';

  const card = document.createElement('div');
  const isVariant = priceKeys.length > 1 || item.hasShotOption;
  card.className = 'item' + (isVariant ? ' variant' : '');

  const getCurrentPrice = () => {
    const base = Number((item.prices && item.prices[selectedLabel]) || 0);
    const extra = item.hasShotOption && selectedShot === 'double' ? Number(item.shotExtraPrice || 0) : 0;
    return base + extra;
  };

  const renderInner = () => {
    const currentPrice = getCurrentPrice();
    const noteHtml = item.note ? `<span class="note">${escapeHtml(item.note)}</span>` : '';

    const chipsHtml = priceKeys.length > 1
      ? `<div class="price-group">${priceKeys.map((lbl) => `
          <button type="button" class="chip ${lbl === selectedLabel ? 'selected' : ''}" data-label="${escapeHtml(lbl)}">
            <i>${escapeHtml(lbl)}</i> ${formatPrice(item.prices[lbl])}
          </button>
        `).join('')}</div>`
      : '';

    const shotHtml = item.hasShotOption
      ? `<div class="shot-row">
          <button type="button" class="shot-chip ${selectedShot === 'single' ? 'selected' : ''}" data-shot="single" title="سینگل">${SHOT_SINGLE_SVG} <span>سینگل</span></button>
          <button type="button" class="shot-chip double ${selectedShot === 'double' ? 'selected' : ''}" data-shot="double" title="دبل">${SHOT_DOUBLE_SVG} <b>+${formatPrice(item.shotExtraPrice)}</b></button>
        </div>`
      : '';

    card.innerHTML = `
      <div class="item-top">
        <span class="name">${escapeHtml(item.name)}${noteHtml}</span>
        <span class="dots"></span>
        <span class="price">${formatPrice(currentPrice)} تومان</span>
      </div>
      ${chipsHtml}
      <div class="item-actions">
        ${shotHtml}
        <button type="button" class="add-btn">افزودن به سفارش +</button>
      </div>
    `;

    card.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedLabel = btn.dataset.label;
        renderInner();
      });
    });

    card.querySelectorAll('.shot-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedShot = btn.dataset.shot;
        renderInner();
      });
    });

    card.querySelector('.add-btn').addEventListener('click', () => {
      const parts = [];
      if (priceKeys.length > 1) parts.push(selectedLabel);
      if (item.hasShotOption) parts.push(selectedShot === 'double' ? 'دبل شات' : 'سینگل');
      addToCart({
        name: item.name,
        variant: parts.join(' • '),
        unitPrice: getCurrentPrice(),
      });
    });
  };

  renderInner();
  return card;
}

function renderFullMenu(data) {
  const nav = document.getElementById('catNav');
  const blocksWrap = document.getElementById('menuBlocks');
  if (!nav || !blocksWrap) return;

  nav.innerHTML = '';
  blocksWrap.innerHTML = '';

  data.categories.forEach((cat, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    if (idx === 0) btn.classList.add('active');
    btn.textContent = cat.title;
    btn.addEventListener('click', () => {
      nav.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(cat.slug)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    nav.appendChild(btn);

    const block = document.createElement('div');
    block.className = `cat-block ${cat.slug}`;
    block.id = cat.slug;

    const iconSvg = CATEGORY_ICONS[cat.slug] || DEFAULT_ICON;
    block.innerHTML = `
      <div class="cat-title">
        <div class="icon">${iconSvg}</div>
        <h3>${escapeHtml(cat.title)}</h3>
        <span class="en-tag">${escapeHtml(cat.enTag || '')}</span>
      </div>
      <div class="item-grid"></div>
    `;

    const grid = block.querySelector('.item-grid');
    (cat.items || []).forEach((item) => {
      grid.appendChild(buildMenuItemElement(item));
    });

    blocksWrap.appendChild(block);
  });
}

// ============ ORDER / CART PAGE ============
function renderCart() {
  const host = document.getElementById('cart');
  if (!host) return;

  const cart = readCart();
  if (cart.length === 0) {
    host.innerHTML = '<div class="empty-box">سبد سفارش شما هنوز خالی است.<br><a href="menu.html">مشاهده منوی کافه و انتخاب نوشیدنی ←</a></div>';
  } else {
    host.innerHTML = cart.map((item, idx) => `
      <article class="cart-item">
        <div class="cart-item-info">
          <strong>${escapeHtml(item.name)}</strong>
          <small>${item.variant ? escapeHtml(item.variant) + ' — ' : ''}${formatPrice(item.unitPrice)} تومان</small>
        </div>
        <div class="cart-item-right">
          <div class="counter">
            <button type="button" data-idx="${idx}" data-delta="-1">−</button>
            <span>${toPersianDigits(item.qty)}</span>
            <button type="button" data-idx="${idx}" data-delta="1">+</button>
          </div>
          <span class="price">${formatPrice(item.unitPrice * item.qty)} تومان</span>
        </div>
      </article>
    `).join('');

    host.querySelectorAll('.counter button').forEach((btn) => {
      btn.addEventListener('click', () => {
        changeCartQty(Number(btn.dataset.idx), Number(btn.dataset.delta));
      });
    });
  }

  const total = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const subEl = document.getElementById('subtotal');
  const sumEl = document.getElementById('total');
  if (subEl) subEl.textContent = `${formatPrice(total)} تومان`;
  if (sumEl) sumEl.textContent = `${formatPrice(total)} تومان`;
}

function initOrderForm() {
  const form = document.getElementById('orderForm');
  if (!form) return;

  // Prefill from saved profile if present
  try {
    const profile = JSON.parse(localStorage.getItem('mrCoffeeProfile') || '{}');
    if (profile.name) form.customerName.value = profile.name;
    if (profile.phone) form.customerPhone.value = profile.phone;
    if (profile.address) form.deliveryAddress.value = profile.address;
  } catch { /* ignore */ }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cart = readCart();
    if (cart.length === 0) {
      notify('سبد سفارش خالی است!');
      return;
    }

    const payload = {
      customerName: form.customerName.value.trim(),
      customerPhone: form.customerPhone.value.trim(),
      deliveryAddress: form.deliveryAddress.value.trim(),
      note: form.note.value.trim(),
      items: cart,
    };

    if (!payload.customerName || !payload.customerPhone || !payload.deliveryAddress) {
      notify('لطفاً نام، شماره تماس و آدرس تحویل را وارد کنید.');
      return;
    }

    const total = cart.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
    let orderId = Math.floor(1000 + Math.random() * 9000);

    try {
      const res = await fetch(ORDERS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.orderId) orderId = data.orderId;
      }
    } catch {
      // Allow local preview fallback
    }

    // Save locally for account order history & profile convenience
    localStorage.setItem('mrCoffeeProfile', JSON.stringify({
      name: payload.customerName,
      phone: payload.customerPhone,
      address: payload.deliveryAddress,
    }));

    const history = JSON.parse(localStorage.getItem('mrCoffeeOrders') || '[]');
    history.unshift({
      id: orderId,
      date: new Date().toLocaleDateString('fa-IR'),
      items: cart,
      totalPrice: total,
      address: payload.deliveryAddress,
      status: 'در انتظار تایید کافه',
    });
    localStorage.setItem('mrCoffeeOrders', JSON.stringify(history.slice(0, 20)));

    saveCart([]);
    form.reset();
    renderCart();
    notify(`سفارش #${toPersianDigits(orderId)} ثبت شد و برای کافه ارسال گردید!`);
  });
}

// ============ ACCOUNT PAGE ============
function initAccountPage() {
  const historyHost = document.getElementById('orderHistory');
  const profileForm = document.getElementById('profileForm');
  const profileNameEl = document.getElementById('profileName');
  const profileSubEl = document.getElementById('profileSub');
  const avatarEl = document.getElementById('profileAvatar');

  if (!historyHost && !profileForm) return;

  const loadProfile = () => {
    try {
      const p = JSON.parse(localStorage.getItem('mrCoffeeProfile') || '{}');
      if (p.name && profileNameEl) {
        profileNameEl.textContent = p.name;
        if (avatarEl) avatarEl.textContent = p.name.trim().charAt(0) || 'م';
      }
      if (p.phone && profileSubEl) {
        profileSubEl.textContent = `${toPersianDigits(p.phone)} — ${p.address || 'آدرس ثبت نشده'}`;
      }
      if (profileForm) {
        if (p.name) profileForm.name.value = p.name;
        if (p.phone) profileForm.phone.value = p.phone;
        if (p.address) profileForm.address.value = p.address;
      }
    } catch { /* ignore */ }
  };

  loadProfile();

  if (profileForm) {
    profileForm.addEventListener('submit', (e) => {
      e.preventDefault();
      localStorage.setItem('mrCoffeeProfile', JSON.stringify({
        name: profileForm.name.value.trim(),
        phone: profileForm.phone.value.trim(),
        address: profileForm.address.value.trim(),
      }));
      loadProfile();
      notify('اطلاعات حساب ذخیره شد');
    });
  }

  if (historyHost) {
    let orders = [];
    try {
      orders = JSON.parse(localStorage.getItem('mrCoffeeOrders') || '[]');
    } catch { orders = []; }

    if (orders.length === 0) {
      historyHost.innerHTML = '<div class="empty-box">هنوز سفارشی ثبت نکرده‌اید.<br><a href="menu.html">اولین سفارش خود را ثبت کنید ←</a></div>';
    } else {
      historyHost.innerHTML = orders.map((o) => `
        <div class="order-history-card">
          <div class="order-history-head">
            <strong>سفارش #${toPersianDigits(o.id)} — ${escapeHtml(o.date || '')}</strong>
            <span class="status-pill">${escapeHtml(o.status || 'ثبت شده')}</span>
          </div>
          <p style="font-size:0.86rem; color:var(--cream-dim);">
            ${(o.items || []).map((i) => `${escapeHtml(i.name)} (${toPersianDigits(i.qty)})`).join('، ')}
          </p>
          <div style="display:flex; justify-content:space-between; margin-top:8px; font-size:0.85rem;">
            <span style="color:var(--cream-dim);">${escapeHtml(o.address || '')}</span>
            <strong style="color:var(--amber);">${formatPrice(o.totalPrice || 0)} تومان</strong>
          </div>
        </div>
      `).join('');
    }
  }
}

// ============ BOOTSTRAP ============
document.addEventListener('DOMContentLoaded', async () => {
  updateCartBadge();
  renderCart();
  initOrderForm();
  initAccountPage();

  if (document.getElementById('featuredProducts') || document.getElementById('menuBlocks')) {
    const data = await loadMenuData();
    renderFeaturedHome(data);
    renderFullMenu(data);
  }
});
