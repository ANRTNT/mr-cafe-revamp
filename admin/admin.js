const API = ''; // same origin as this page
const ENDPOINTS = {
  login: API ? API + '/api/auth/login' : '../api/login.php',
  categories: API ? API + '/api/admin/categories' : '../api/categories.php',
  items: API ? API + '/api/admin/items' : '../api/items.php',
  itemById: (id) => (API ? `${API}/api/admin/items/${id}` : `../api/items.php?id=${id}`),
  orders: API ? API + '/api/orders' : '../api/orders.php',
  orderById: (id) => (API ? `${API}/api/orders/${id}` : `../api/orders.php?id=${id}`),
};

let token = localStorage.getItem('mrcoffee_token') || '';
let categories = [];
let items = [];
let activeCategoryId = null;

const loginView = document.getElementById('loginView');
const dashView = document.getElementById('dashView');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}

function showLogin(message) {
  localStorage.removeItem('mrcoffee_token');
  token = '';
  loginView.style.display = 'flex';
  dashView.style.display = 'none';
  if (message) {
    loginError.textContent = message;
    loginError.classList.add('show');
  }
}

function showDashboard() {
  loginView.style.display = 'none';
  dashView.style.display = 'block';
  loadAll();
}

async function api(url, options = {}) {
  if (token === 'demo-admin-token') {
    return demoApi(url, options);
  }
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(options.headers || {}),
    },
  });
  if (res.status === 401) {
    showLogin('نشست شما منقضی شده. دوباره وارد شوید.');
    throw new Error('unauthorized');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'خطای ناشناخته');
  return data;
}

const DEMO_CATEGORIES = [
  { id: 1, slug: 'cat-coffee', title: 'قهوه و اسپرسو', en_tag: 'Espresso Bar' },
  { id: 2, slug: 'cat-brew', title: 'دم‌آوری تخصصی', en_tag: 'Brew Bar' },
  { id: 3, slug: 'cat-hot', title: 'نوشیدنی‌های گرم', en_tag: 'Hot Drinks' },
  { id: 4, slug: 'cat-cold', title: 'نوشیدنی‌های سرد', en_tag: 'Cold Bar' },
  { id: 5, slug: 'cat-cake', title: 'کیک و شیرینی روز', en_tag: 'Bakery & Cake' },
];

function getDemoItems() {
  try {
    const saved = JSON.parse(localStorage.getItem('mrCoffeeDemoItems') || 'null');
    if (Array.isArray(saved) && saved.length) return saved;
  } catch { /* ignore */ }
  const seed = [
    { id: 1, category_id: 1, name: 'اسپرسو', note: 'عصاره خالص قهوه با کرمای طلایی', prices: { 'عربیکا': 95000, '۷۰-۳۰': 85000, 'روبوستا': 75000 }, has_shot_option: true, shot_extra_price: 20000, is_active: true },
    { id: 2, category_id: 1, name: 'آمریکانو', note: 'اسپرسو به همراه آب داغ تصفیه‌شده', prices: { 'عربیکا': 145000, '۷۰-۳۰': 130000, 'روبوستا': 115000 }, has_shot_option: true, shot_extra_price: 20000, is_active: true },
    { id: 3, category_id: 1, name: 'لاته جنگلی', note: 'اسپرسو، شیر بخار داده‌شده و عسل طبیعی', prices: { 'عربیکا': 185000, '۷۰-۳۰': 170000 }, has_shot_option: true, shot_extra_price: 20000, is_active: true },
    { id: 4, category_id: 2, name: 'V60 دست‌دم', note: 'دانه سینگل‌اورجین اتیوپی', prices: { 'عادی': 195000 }, has_shot_option: false, shot_extra_price: 0, is_active: true },
    { id: 5, category_id: 3, name: 'چای ماسالا خانگی', note: 'چای سیاه، شیر، دارچین، هل و زنجبیل تازه', prices: { 'عادی': 135000 }, has_shot_option: false, shot_extra_price: 0, is_active: true },
    { id: 6, category_id: 4, name: 'آیس لاته کارامل', note: 'اسپرسو، شیر سرد، یخ و کارامل دست‌ساز', prices: { 'عادی': 185000 }, has_shot_option: true, shot_extra_price: 20000, is_active: true },
    { id: 7, category_id: 5, name: 'چیزکیک گردو و کارامل', note: 'پخت تازه روزانه در کارگاه کافه', prices: { 'عادی': 165000 }, has_shot_option: false, shot_extra_price: 0, is_active: true },
  ];
  localStorage.setItem('mrCoffeeDemoItems', JSON.stringify(seed));
  return seed;
}

function demoApi(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};

  if (url.includes('categories')) {
    return Promise.resolve({ categories: DEMO_CATEGORIES });
  }

  if (url.includes('items')) {
    let list = getDemoItems();
    const idMatch = url.match(/id=(\d+)|items\/(\d+)/);
    const id = idMatch ? Number(idMatch[1] || idMatch[2]) : null;

    if (method === 'GET') return Promise.resolve({ items: list });
    if (method === 'POST') {
      const nextId = list.reduce((m, x) => Math.max(m, x.id), 0) + 1;
      list.push({ id: nextId, is_active: true, ...body });
      localStorage.setItem('mrCoffeeDemoItems', JSON.stringify(list));
      return Promise.resolve({ ok: true, id: nextId });
    }
    if (method === 'PUT' && id !== null) {
      list = list.map((x) => (x.id === id ? { ...x, ...body } : x));
      localStorage.setItem('mrCoffeeDemoItems', JSON.stringify(list));
      return Promise.resolve({ ok: true });
    }
    if (method === 'DELETE' && id !== null) {
      list = list.filter((x) => x.id !== id);
      localStorage.setItem('mrCoffeeDemoItems', JSON.stringify(list));
      return Promise.resolve({ ok: true });
    }
  }

  if (url.includes('orders')) {
    let orders = [];
    try { orders = JSON.parse(localStorage.getItem('mrCoffeeOrders') || '[]'); } catch { orders = []; }
    const idMatch = url.match(/id=(\d+)|orders\/(\d+)/);
    const id = idMatch ? Number(idMatch[1] || idMatch[2]) : null;

    if (method === 'GET') {
      let profile = {};
      try { profile = JSON.parse(localStorage.getItem('mrCoffeeProfile') || '{}'); } catch { profile = {}; }
      return Promise.resolve({
        orders: orders.map((o) => ({
          id: o.id,
          customerName: o.customerName || profile.name || 'مشتری تست',
          customerPhone: o.customerPhone || profile.phone || '09120000000',
          deliveryAddress: o.address || profile.address || '',
          note: o.note || '',
          items: o.items || [],
          totalPrice: o.totalPrice || 0,
          status: ['pending', 'preparing', 'delivering', 'delivered', 'cancelled'].includes(o.status) ? o.status : 'pending',
          smsSent: true,
        })),
      });
    }
    if ((method === 'PATCH' || method === 'PUT') && id !== null) {
      orders = orders.map((o) => (Number(o.id) === id ? { ...o, status: body.status } : o));
      localStorage.setItem('mrCoffeeOrders', JSON.stringify(orders));
      return Promise.resolve({ ok: true });
    }
  }

  return Promise.resolve({ ok: true });
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.classList.remove('show');
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  try {
    const res = await fetch(ENDPOINTS.login, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch { data = {}; }

    // If PHP backend is not running (e.g. static preview), allow local test login admin / 1234
    if (!res.ok && (res.status === 404 || res.status === 405 || res.status === 501 || !data.error)) {
      if (username === 'admin' && password === '1234') {
        token = 'demo-admin-token';
        localStorage.setItem('mrcoffee_token', token);
        showToast('ورود در حالت تست محلی');
        showDashboard();
        return;
      }
      throw new Error('در حالت تست محلی از نام کاربری admin و رمز 1234 استفاده کنید.');
    }

    if (!res.ok) throw new Error(data.error || 'ورود ناموفق بود');
    token = data.token;
    localStorage.setItem('mrcoffee_token', token);
    showDashboard();
  } catch (err) {
    if (username === 'admin' && password === '1234' && (err.name === 'TypeError' || err.message.includes('Failed to fetch'))) {
      token = 'demo-admin-token';
      localStorage.setItem('mrcoffee_token', token);
      showToast('ورود در حالت تست محلی');
      showDashboard();
      return;
    }
    loginError.textContent = err.message;
    loginError.classList.add('show');
  }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  showLogin();
});

async function loadAll() {
  try {
    const [catRes, itemRes] = await Promise.all([
      api(ENDPOINTS.categories),
      api(ENDPOINTS.items),
    ]);
    categories = catRes.categories;
    items = itemRes.items;
    if (!activeCategoryId && categories.length) activeCategoryId = categories[0].id;
    renderTabs();
    renderItems();
  } catch (err) {
    if (err.message !== 'unauthorized') showToast(err.message);
  }
}

function renderTabs() {
  const wrap = document.getElementById('categoryTabs');
  wrap.innerHTML = '';
  categories.forEach((cat) => {
    const btn = document.createElement('button');
    btn.className = 'tab' + (cat.id === activeCategoryId ? ' active' : '');
    btn.textContent = cat.title;
    btn.addEventListener('click', () => {
      activeCategoryId = cat.id;
      renderTabs();
      renderItems();
    });
    wrap.appendChild(btn);
  });
}

function fmt(n) {
  return Number(n).toLocaleString('fa-IR');
}

function renderItems() {
  const list = document.getElementById('itemsList');
  list.innerHTML = '';
  const filtered = items.filter((i) => i.category_id === activeCategoryId);

  if (!filtered.length) {
    list.innerHTML = '<div class="empty-note">آیتمی در این دسته نیست. از فرم بالا یکی اضافه کن.</div>';
    return;
  }

  filtered.forEach((item) => {
    const card = document.createElement('div');
    card.className = 'card' + (item.is_active ? '' : ' inactive');

    const priceHtml = Object.entries(item.prices)
      .map(([label, price]) => `<span class="price-pill">${escapeHtml(label)}: ${fmt(price)}</span>`)
      .join('');

    const shotHtml = item.has_shot_option
      ? `<span class="shot-pill">سینگل / دبل (+${fmt(item.shot_extra_price)})</span>`
      : '';

    card.innerHTML = `
      <div class="item-row">
        <div class="item-info">
          <b>${escapeHtml(item.name)}</b> ${item.note ? `<span class="note">— ${escapeHtml(item.note)}</span>` : ''}
          ${item.is_active ? '' : '<span class="note"> (غیرفعال)</span>'}
          <div class="price-list">${priceHtml}${shotHtml}</div>
        </div>
        <div class="item-actions">
          <button class="btn-outline edit-btn">ویرایش</button>
          <button class="btn-outline toggle-btn">${item.is_active ? 'غیرفعال کن' : 'فعال کن'}</button>
          <button class="btn-danger delete-btn">حذف</button>
        </div>
      </div>
      <div class="edit-form" style="display:none; margin-top:14px;"></div>
    `;

    card.querySelector('.toggle-btn').addEventListener('click', async () => {
      try {
        await api(ENDPOINTS.itemById(item.id), {
          method: 'PUT',
          body: JSON.stringify({ is_active: !item.is_active }),
        });
        showToast('به‌روزرسانی شد');
        loadAll();
      } catch (err) {
        showToast(err.message);
      }
    });

    card.querySelector('.delete-btn').addEventListener('click', async () => {
      if (!confirm(`آیتم "${item.name}" حذف بشه؟ این کار قابل بازگشت نیست.`)) return;
      try {
        await api(ENDPOINTS.itemById(item.id), { method: 'DELETE' });
        showToast('حذف شد');
        loadAll();
      } catch (err) {
        showToast(err.message);
      }
    });

    card.querySelector('.edit-btn').addEventListener('click', () => {
      const formWrap = card.querySelector('.edit-form');
      if (formWrap.style.display === 'block') {
        formWrap.style.display = 'none';
        return;
      }
      formWrap.innerHTML = buildEditForm(item);
      formWrap.style.display = 'block';
      wireEditForm(formWrap, item);
    });

    list.appendChild(card);
  });
}

function buildEditForm(item) {
  const priceRows = Object.entries(item.prices)
    .map(
      ([label, price]) => `
      <div class="price-row">
        <input class="label-input" value="${escapeHtml(label)}" placeholder="برچسب (مثلاً عربیکا)">
        <input class="amount-input" type="number" value="${Number(price)}" placeholder="قیمت">
        <button type="button" class="remove-price">حذف</button>
      </div>`
    )
    .join('');

  return `
    <label>نام</label>
    <input class="edit-name" value="${escapeHtml(item.name)}">
    <label>توضیح کوتاه</label>
    <input class="edit-note" value="${escapeHtml(item.note || '')}">
    <label>قیمت‌ها</label>
    <div class="edit-price-rows">${priceRows}</div>
    <button type="button" class="btn-outline edit-add-price">+ افزودن ردیف قیمت</button>
    <div class="checkbox-row" style="margin-top:14px;">
      <input type="checkbox" class="edit-has-shot" ${item.has_shot_option ? 'checked' : ''}>
      <label>گزینه سینگل/دبل داشته باشه</label>
    </div>
    <label>هزینه اضافه برای دبل (تومان)</label>
    <input class="edit-shot-extra" type="number" value="${Number(item.shot_extra_price || 15000)}">
    <button class="btn-green edit-save">ذخیره تغییرات</button>
  `;
}

function wireEditForm(formWrap, item) {
  formWrap.querySelector('.edit-add-price').addEventListener('click', () => {
    const row = document.createElement('div');
    row.className = 'price-row';
    row.innerHTML = `
      <input class="label-input" placeholder="برچسب (مثلاً عربیکا)">
      <input class="amount-input" type="number" placeholder="قیمت">
      <button type="button" class="remove-price">حذف</button>`;
    row.querySelector('.remove-price').addEventListener('click', () => row.remove());
    formWrap.querySelector('.edit-price-rows').appendChild(row);
  });

  formWrap.querySelectorAll('.remove-price').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('.price-row').remove());
  });

  formWrap.querySelector('.edit-save').addEventListener('click', async () => {
    const prices = {};
    formWrap.querySelectorAll('.price-row').forEach((row) => {
      const label = row.querySelector('.label-input').value.trim();
      const amount = Number(row.querySelector('.amount-input').value);
      if (label && Number.isFinite(amount)) prices[label] = amount;
    });

    if (!Object.keys(prices).length) {
      showToast('حداقل یک قیمت لازم است');
      return;
    }

    try {
      await api(ENDPOINTS.itemById(item.id), {
        method: 'PUT',
        body: JSON.stringify({
          name: formWrap.querySelector('.edit-name').value.trim(),
          note: formWrap.querySelector('.edit-note').value.trim() || null,
          prices,
          has_shot_option: formWrap.querySelector('.edit-has-shot').checked,
          shot_extra_price: Number(formWrap.querySelector('.edit-shot-extra').value) || 0,
        }),
      });
      showToast('ذخیره شد');
      loadAll();
    } catch (err) {
      showToast(err.message);
    }
  });
}

/* ---- add new item form ---- */

function addNewPriceRow(label = '', amount = '') {
  const wrap = document.getElementById('newPriceRows');
  const row = document.createElement('div');
  row.className = 'price-row';
  row.innerHTML = `
    <input class="label-input" placeholder="برچسب (مثلاً عربیکا)" value="${escapeHtml(label)}">
    <input class="amount-input" type="number" placeholder="قیمت" value="${escapeHtml(amount)}">
    <button type="button" class="remove-price">حذف</button>`;
  row.querySelector('.remove-price').addEventListener('click', () => row.remove());
  wrap.appendChild(row);
}
addNewPriceRow();

document.getElementById('addPriceRow').addEventListener('click', () => addNewPriceRow());

document.getElementById('newHasShot').addEventListener('change', (e) => {
  document.getElementById('newShotExtraWrap').style.display = e.target.checked ? 'flex' : 'none';
});

document.getElementById('addItemBtn').addEventListener('click', async () => {
  const name = document.getElementById('newName').value.trim();
  const note = document.getElementById('newNote').value.trim() || null;
  const prices = {};
  document.querySelectorAll('#newPriceRows .price-row').forEach((row) => {
    const label = row.querySelector('.label-input').value.trim();
    const amount = Number(row.querySelector('.amount-input').value);
    if (label && Number.isFinite(amount)) prices[label] = amount;
  });
  const hasShot = document.getElementById('newHasShot').checked;
  const shotExtra = Number(document.getElementById('newShotExtra').value) || 0;

  if (!name || !activeCategoryId || !Object.keys(prices).length) {
    showToast('نام و حداقل یک قیمت الزامی است');
    return;
  }

  try {
    await api(ENDPOINTS.items, {
      method: 'POST',
      body: JSON.stringify({
        category_id: activeCategoryId,
        name,
        note,
        prices,
        has_shot_option: hasShot,
        shot_extra_price: shotExtra,
        sort_order: 999,
      }),
    });
    showToast('آیتم اضافه شد');
    document.getElementById('newName').value = '';
    document.getElementById('newNote').value = '';
    document.getElementById('newPriceRows').innerHTML = '';
    addNewPriceRow();
    document.getElementById('newHasShot').checked = false;
    document.getElementById('newShotExtraWrap').style.display = 'none';
    loadAll();
  } catch (err) {
    showToast(err.message);
  }
});

/* ---- orders management ---- */
const STATUS_LABELS = {
  pending: 'در انتظار تایید',
  preparing: 'در حال آماده‌سازی',
  delivering: 'ارسال با پیک',
  delivered: 'تحویل شده',
  cancelled: 'لغو شده',
};

async function loadOrders() {
  const host = document.getElementById('ordersList');
  if (!host) return;
  host.innerHTML = 'در حال بارگذاری…';
  try {
    const data = await api(ENDPOINTS.orders);
    const orders = data.orders || [];
    if (!orders.length) {
      host.innerHTML = '<p style="opacity:0.75;">هنوز سفارشی ثبت نشده است.</p>';
      return;
    }
    host.innerHTML = orders.map((o) => `
      <div class="card" style="margin-bottom:12px; border:1px solid rgba(255,255,255,0.1);">
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <strong>سفارش #${o.id} — ${escapeHtml(o.customerName)} (${escapeHtml(o.customerPhone)})</strong>
          <span>${Number(o.totalPrice).toLocaleString('fa-IR')} تومان ${o.smsSent ? '• پیامک ارسال شد ✓' : ''}</span>
        </div>
        <div style="font-size:0.9rem; opacity:0.85; margin-bottom:6px;">آدرس: ${escapeHtml(o.deliveryAddress)}</div>
        ${o.note ? `<div style="font-size:0.85rem; opacity:0.75; margin-bottom:6px;">یادداشت: ${escapeHtml(o.note)}</div>` : ''}
        <div style="font-size:0.9rem; margin-bottom:10px;">
          اقلام: ${(o.items || []).map((i) => `${escapeHtml(i.name)}${i.variant ? ' (' + escapeHtml(i.variant) + ')' : ''} × ${i.qty}`).join('، ')}
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <label style="margin:0;">وضعیت:</label>
          <select class="order-status-select" data-id="${o.id}" style="width:auto; padding:6px 10px;">
            ${Object.entries(STATUS_LABELS).map(([k, lbl]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${lbl}</option>`).join('')}
          </select>
        </div>
      </div>
    `).join('');

    host.querySelectorAll('.order-status-select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await api(ENDPOINTS.orderById(sel.dataset.id), {
            method: 'PATCH',
            body: JSON.stringify({ status: sel.value }),
          });
          showToast('وضعیت سفارش بروزرسانی شد');
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  } catch (err) {
    host.innerHTML = `<p style="color:#f88;">${escapeHtml(err.message)}</p>`;
  }
}

document.getElementById('viewMenuBtn')?.addEventListener('click', () => {
  document.getElementById('menuSection').style.display = 'block';
  document.getElementById('ordersSection').style.display = 'none';
});
document.getElementById('viewOrdersBtn')?.addEventListener('click', () => {
  document.getElementById('menuSection').style.display = 'none';
  document.getElementById('ordersSection').style.display = 'block';
  loadOrders();
});
document.getElementById('refreshOrdersBtn')?.addEventListener('click', loadOrders);

/* ---- boot ---- */
if (token) {
  showDashboard();
} else {
  showLogin();
}
