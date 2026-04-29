// ================================================
// BookNest - Main App JavaScript
// ================================================

const API = {
  books: 'php/books.php',
  auth:  'php/auth.php',
  cart:  'php/cart.php'
};

// ── STATE ──────────────────────────────────
let state = {
  user:         null,
  cartCount:    0,
  currentPage:  1,
  currentCat:   0,
  currentSearch:'',
  currentSort:  'newest',
  selectedRating: 0
};

// ── INIT ────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await checkSession();
  await loadCategories();
  await loadBooks();
  await loadFeatured();
  updateCartBadge();
  bindEvents();
});

// ── API HELPER ──────────────────────────────
async function api(url, params = {}, method = 'GET') {
  const opts = { method };
  if (method === 'POST') {
    const fd = new FormData();
    for (const [k, v] of Object.entries(params)) fd.append(k, v);
    opts.body = fd;
  } else if (Object.keys(params).length) {
    const q = new URLSearchParams(params).toString();
    url = `${url}?${q}`;
  }
  const res  = await fetch(url, opts);
  return res.json();
}

// ── AUTH ────────────────────────────────────
async function checkSession() {
  const data = await api(API.auth, { action: 'check' });
  if (data.loggedIn) {
    state.user = data.user;
    renderUserNav();
  }
}

function renderUserNav() {
  const el = document.getElementById('nav-auth');
  if (!el) return;
  if (state.user) {
    el.innerHTML = `
      <span style="color:var(--text-muted);font-size:.85rem">Hi, ${state.user.name}</span>
      ${state.user.role === 'admin' ? '<a href="#" onclick="showAdmin()">Admin</a>' : ''}
      <a href="#" onclick="showMyOrders()">Orders</a>
      <a href="#" onclick="logout()">Logout</a>`;
  } else {
    el.innerHTML = `<a href="#" onclick="openAuthModal()">Login / Register</a>`;
  }
}

async function login() {
  const email    = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const data     = await api(API.auth, { action: 'login', email, password }, 'POST');
  if (data.success) {
    state.user = data.user;
    renderUserNav();
    closeModal('auth-modal');
    showToast(data.message, 'success');
    // If admin, show admin link
    if (data.user.role === 'admin') renderUserNav();
  } else {
    showToast(data.message, 'error');
  }
}

async function register() {
  const name     = document.getElementById('reg-name').value;
  const email    = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  const data     = await api(API.auth, { action: 'register', name, email, password }, 'POST');
  showToast(data.message, data.success ? 'success' : 'error');
  if (data.success) switchAuthTab('login');
}

async function logout() {
  await api(API.auth, { action: 'logout' }, 'POST');
  state.user = null;
  renderUserNav();
  showToast('Logged out successfully.', 'success');
}

function openAuthModal() {
  openModal('auth-modal');
}

function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  document.getElementById('login-form').style.display  = tab === 'login'    ? 'block' : 'none';
  document.getElementById('register-form').style.display = tab === 'register' ? 'block' : 'none';
}

// ── BOOKS ────────────────────────────────────
async function loadBooks(page = 1) {
  state.currentPage = page;
  const grid = document.getElementById('books-grid');
  if (!grid) return;
  grid.innerHTML = `<div class="loader"><div class="spinner"></div> Loading books...</div>`;

  const data = await api(API.books, {
    action:   'list',
    page,
    category: state.currentCat,
    search:   state.currentSearch,
    sort:     state.currentSort
  });

  if (!data.success) { grid.innerHTML = '<p style="color:var(--danger)">Failed to load books.</p>'; return; }

  if (!data.books.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="icon">📚</div><h3>No books found</h3><p>Try a different search or category.</p></div>`;
  } else {
    grid.innerHTML = data.books.map(bookCard).join('');
  }

  document.getElementById('result-count').textContent = `${data.total} book${data.total !== 1 ? 's' : ''}`;
  renderPagination(data.pages, data.current);
}

function bookCard(b) {
  const stars = '★'.repeat(Math.round(b.rating)) + '☆'.repeat(5 - Math.round(b.rating));
  const coverEl = `<img class="book-cover" src="images/${b.cover_image}" alt="${esc(b.title)}" onerror="this.outerHTML='<div class=book-cover-placeholder>📖</div>'">`;
  return `
    <div class="book-card" onclick="openBookDetail(${b.id})">
      ${coverEl}
      <div class="book-info">
        <div class="book-category">${esc(b.category_name || '')}</div>
        <div class="book-title">${esc(b.title)}</div>
        <div class="book-author">by ${esc(b.author)}</div>
        <div class="book-stars" title="${b.rating}">${stars} <span style="color:var(--text-dim)">(${b.rating})</span></div>
        <div class="book-footer">
          <span class="book-price">$${parseFloat(b.price).toFixed(2)}</span>
          <button class="btn-add-cart" onclick="event.stopPropagation();addToCart(${b.id})" ${b.stock < 1 ? 'disabled' : ''}>${b.stock < 1 ? 'Out' : '+ Cart'}</button>
        </div>
      </div>
    </div>`;
}

async function loadFeatured() {
  const el = document.getElementById('featured-grid');
  if (!el) return;
  const data = await api(API.books, { action: 'featured' });
  if (data.success) el.innerHTML = data.books.map(bookCard).join('');
}

async function loadCategories() {
  const el = document.getElementById('category-chips');
  if (!el) return;
  const data = await api(API.books, { action: 'categories' });
  if (!data.success) return;
  el.innerHTML = `<button class="chip active" data-id="0" onclick="filterCategory(0, this)">All</button>` +
    data.categories.map(c =>
      `<button class="chip" data-id="${c.id}" onclick="filterCategory(${c.id}, this)">${esc(c.name)} <span style="opacity:.6">${c.book_count}</span></button>`
    ).join('');
}

function filterCategory(id, el) {
  state.currentCat = id;
  document.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c === el));
  loadBooks(1);
}

function searchBooks() {
  state.currentSearch = document.getElementById('search-input')?.value.trim() || '';
  loadBooks(1);
}

// ── BOOK DETAIL ──────────────────────────────
async function openBookDetail(id) {
  const data = await api(API.books, { action: 'single', id });
  if (!data.success) { showToast('Book not found.', 'error'); return; }
  const b = data.book;
  const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

  document.getElementById('book-detail-body').innerHTML = `
    <div class="book-detail-inner">
      <img class="book-detail-cover" src="images/${esc(b.cover_image)}" alt="${esc(b.title)}" onerror="this.src='images/default.jpg'">
      <div class="book-detail-info">
        <span class="book-category">${esc(b.category_name || '')}</span>
        <h2>${esc(b.title)}</h2>
        <div class="book-detail-author">by ${esc(b.author)}</div>
        <div class="book-detail-meta">
          <span class="meta-badge accent">$${parseFloat(b.price).toFixed(2)}</span>
          <span class="meta-badge">${stars(Math.round(b.rating))} ${b.rating}</span>
          <span class="meta-badge">${b.stock > 0 ? b.stock + ' in stock' : '❌ Out of stock'}</span>
        </div>
        <p class="book-detail-desc">${esc(b.description || 'No description available.')}</p>
        <button class="btn btn-primary" onclick="addToCart(${b.id})" ${b.stock < 1 ? 'disabled' : ''}>🛒 Add to Cart</button>
      </div>
    </div>
    <hr style="border-color:var(--border);margin:1.5rem 0">
    <h4 style="font-family:'Playfair Display',serif;margin-bottom:1rem">Reviews (${data.reviews.length})</h4>
    ${data.reviews.length ? data.reviews.map(r => `
      <div style="padding:.8rem 0;border-bottom:1px solid var(--border)">
        <div style="display:flex;gap:.5rem;align-items:center;margin-bottom:.3rem">
          <strong>${esc(r.user_name)}</strong>
          <span style="color:var(--accent)">${stars(r.rating)}</span>
          <span style="color:var(--text-dim);font-size:.8rem">${r.created_at?.split(' ')[0]}</span>
        </div>
        <p style="color:var(--text-muted);font-size:.9rem">${esc(r.comment)}</p>
      </div>`).join('') : '<p style="color:var(--text-muted)">No reviews yet. Be the first!</p>'}
    ${state.user ? reviewForm(b.id) : '<p style="color:var(--text-muted);margin-top:1rem"><a href="#" onclick="openAuthModal()">Login</a> to write a review.</p>'}
  `;
  openModal('book-detail-modal');
}

function reviewForm(bookId) {
  return `
    <div style="margin-top:1.5rem">
      <h5 style="margin-bottom:.8rem">Write a Review</h5>
      <div class="star-rating" id="star-rating" data-book="${bookId}">
        ${[1,2,3,4,5].map(n => `<button onclick="setRating(${n})" data-val="${n}">☆</button>`).join('')}
      </div>
      <textarea class="form-textarea" id="review-comment" placeholder="Share your thoughts..." style="margin:.6rem 0"></textarea>
      <button class="btn btn-primary btn-sm" onclick="submitReview(${bookId})">Submit Review</button>
    </div>`;
}

function setRating(n) {
  state.selectedRating = n;
  document.querySelectorAll('#star-rating button').forEach((b, i) => {
    b.textContent = i < n ? '★' : '☆';
    b.classList.toggle('filled', i < n);
  });
}

async function submitReview(bookId) {
  if (!state.selectedRating) { showToast('Please select a rating.', 'error'); return; }
  const comment = document.getElementById('review-comment').value;
  const data = await api(API.books, { action: 'review', book_id: bookId, rating: state.selectedRating, comment }, 'POST');
  showToast(data.message, data.success ? 'success' : 'error');
  if (data.success) openBookDetail(bookId);
}

// ── CART ─────────────────────────────────────
async function addToCart(id) {
  const data = await api(API.cart, { action: 'add_to_cart', id }, 'POST');
  showToast(data.message, data.success ? 'success' : 'error');
  if (data.success) {
    state.cartCount = data.count;
    updateCartBadge();
  }
}

async function updateCartBadge() {
  const data = await api(API.cart, { action: 'get_cart' });
  state.cartCount = data.count || 0;
  const badge = document.getElementById('cart-count');
  if (badge) badge.textContent = state.cartCount;
}

async function openCart() {
  const panel = document.getElementById('cart-panel');
  const backdrop = document.getElementById('backdrop');
  panel.classList.add('open');
  backdrop.classList.add('show');
  await renderCart();
}

function closeCart() {
  document.getElementById('cart-panel')?.classList.remove('open');
  document.getElementById('backdrop')?.classList.remove('show');
}

async function renderCart() {
  const data = await api(API.cart, { action: 'get_cart' });
  const body = document.getElementById('cart-body');
  const foot = document.getElementById('cart-footer');
  state.cartCount = data.count || 0;
  document.getElementById('cart-count').textContent = state.cartCount;

  if (!data.items || !data.items.length) {
    body.innerHTML = `<div class="empty-state"><div class="icon">🛒</div><h3>Cart is empty</h3><p>Add some books to get started.</p></div>`;
    foot.innerHTML = '';
    return;
  }

  body.innerHTML = data.items.map(item => `
    <div class="cart-item" id="ci-${item.id}">
      <img class="cart-item-img" src="images/${esc(item.cover_image)}" alt="${esc(item.title)}" onerror="this.src='images/default.jpg'">
      <div class="cart-item-info">
        <div class="cart-item-title">${esc(item.title)}</div>
        <div class="cart-item-author">${esc(item.author)}</div>
        <div class="cart-item-price">$${parseFloat(item.price).toFixed(2)}</div>
        <div class="qty-control">
          <button class="qty-btn" onclick="changeQty(${item.id}, ${item.quantity - 1})">−</button>
          <span class="qty-val">${item.quantity}</span>
          <button class="qty-btn" onclick="changeQty(${item.id}, ${item.quantity + 1})">+</button>
          <button class="remove-btn" onclick="removeFromCart(${item.id})">🗑</button>
        </div>
      </div>
    </div>`).join('');

  foot.innerHTML = `
    <div class="cart-total"><span>Total</span><strong>$${data.total.toFixed(2)}</strong></div>
    <button class="btn btn-primary btn-full" onclick="proceedToCheckout()">Checkout →</button>
    <button class="btn btn-outline btn-full" style="margin-top:.5rem" onclick="clearCart()">Clear Cart</button>`;
}

async function changeQty(id, qty) {
  await api(API.cart, { action: 'update_cart', id, qty }, 'POST');
  renderCart();
}

async function removeFromCart(id) {
  await api(API.cart, { action: 'remove_from_cart', id }, 'POST');
  renderCart();
  showToast('Item removed.', 'success');
}

async function clearCart() {
  if (!confirm('Clear all items?')) return;
  await api(API.cart, { action: 'clear_cart' }, 'POST');
  renderCart();
}

function proceedToCheckout() {
  if (!state.user) { showToast('Please login to checkout.', 'error'); openAuthModal(); return; }
  openModal('checkout-modal');
}

async function placeOrder() {
  const address = document.getElementById('checkout-address').value.trim();
  if (!address) { showToast('Please enter a delivery address.', 'error'); return; }
  const data = await api(API.cart, { action: 'place_order', address }, 'POST');
  if (data.success) {
    showToast(`Order #${data.order_id} placed successfully! 🎉`, 'success');
    closeModal('checkout-modal');
    closeCart();
    updateCartBadge();
  } else {
    showToast(data.message, 'error');
  }
}

// ── MY ORDERS ─────────────────────────────────
async function showMyOrders() {
  const data = await api(API.cart, { action: 'my_orders' });
  const body = document.getElementById('orders-body');
  if (!data.success || !data.orders.length) {
    body.innerHTML = `<div class="empty-state"><div class="icon">📦</div><h3>No orders yet</h3><p>Your order history will appear here.</p></div>`;
  } else {
    body.innerHTML = data.orders.map(o => `
      <div class="order-card">
        <div class="order-header">
          <div>
            <div class="order-id">Order #${o.id}</div>
            <div style="color:var(--text-muted);font-size:.8rem">${o.created_at}</div>
          </div>
          <div>
            <span class="status-badge status-${o.status}">${o.status}</span>
            <div style="color:var(--accent-light);font-weight:700;text-align:right;margin-top:.3rem">$${parseFloat(o.total).toFixed(2)}</div>
          </div>
        </div>
        <div style="color:var(--text-muted);font-size:.8rem">📍 ${esc(o.address)}</div>
        <div style="margin-top:.8rem;display:flex;flex-wrap:wrap;gap:.5rem">
          ${o.items.map(i => `<span style="background:var(--bg3);padding:.2rem .6rem;border-radius:4px;font-size:.8rem">${esc(i.title)} ×${i.quantity}</span>`).join('')}
        </div>
      </div>`).join('');
  }
  openModal('orders-modal');
}

// ── ADMIN PANEL ───────────────────────────────
async function showAdmin() {
  if (!state.user || state.user.role !== 'admin') return;
  const [booksData, ordersData] = await Promise.all([
    api(API.books, { action: 'list', page: 1 }),
    api(API.cart,  { action: 'all_orders' })
  ]);

  const tbody = document.getElementById('admin-books-tbody');
  const otbody = document.getElementById('admin-orders-tbody');

  if (booksData.success) {
    tbody.innerHTML = booksData.books.map(b => `
      <tr>
        <td>${b.id}</td>
        <td>${esc(b.title)}</td>
        <td>${esc(b.author)}</td>
        <td>$${parseFloat(b.price).toFixed(2)}</td>
        <td>${b.stock}</td>
        <td>${esc(b.category_name || '-')}</td>
        <td><button class="btn btn-danger btn-sm" onclick="deleteBook(${b.id})">Delete</button></td>
      </tr>`).join('');
  }

  if (ordersData.success) {
    otbody.innerHTML = ordersData.orders.map(o => `
      <tr>
        <td>#${o.id}</td>
        <td>${esc(o.user_name)}</td>
        <td>$${parseFloat(o.total).toFixed(2)}</td>
        <td>
          <select class="filter-select" onchange="updateOrderStatus(${o.id}, this.value)">
            ${['pending','processing','shipped','delivered','cancelled'].map(s => `<option value="${s}" ${s===o.status?'selected':''}>${s}</option>`).join('')}
          </select>
        </td>
        <td style="color:var(--text-muted);font-size:.8rem">${o.created_at}</td>
      </tr>`).join('');
  }
  openModal('admin-modal');
}

async function addBook() {
  const payload = {
    action:      'add',
    title:       document.getElementById('ab-title').value,
    author:      document.getElementById('ab-author').value,
    description: document.getElementById('ab-desc').value,
    price:       document.getElementById('ab-price').value,
    stock:       document.getElementById('ab-stock').value,
    category_id: document.getElementById('ab-category').value,
    cover_image: document.getElementById('ab-cover').value || 'default.jpg'
  };
  const data = await api(API.books, payload, 'POST');
  showToast(data.message, data.success ? 'success' : 'error');
  if (data.success) { loadBooks(); showAdmin(); }
}

async function deleteBook(id) {
  if (!confirm('Delete this book?')) return;
  const data = await api(API.books, { action: 'delete', id }, 'POST');
  showToast(data.message, data.success ? 'success' : 'error');
  if (data.success) { loadBooks(); showAdmin(); }
}

async function updateOrderStatus(id, status) {
  const data = await api(API.cart, { action: 'update_status', id, status }, 'POST');
  showToast(data.message, data.success ? 'success' : 'error');
}

// ── MODAL HELPERS ─────────────────────────────
function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}
function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

// ── PAGINATION ────────────────────────────────
function renderPagination(total, current) {
  const el = document.getElementById('pagination');
  if (!el || total <= 1) { if(el) el.innerHTML=''; return; }
  let html = '';
  if (current > 1) html += `<button class="page-btn" onclick="loadBooks(${current-1})">‹</button>`;
  for (let i = 1; i <= total; i++) {
    html += `<button class="page-btn ${i===current?'active':''}" onclick="loadBooks(${i})">${i}</button>`;
  }
  if (current < total) html += `<button class="page-btn" onclick="loadBooks(${current+1})">›</button>`;
  el.innerHTML = html;
}

// ── TOAST ──────────────────────────────────────
function showToast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${type==='success'?'✓':type==='error'?'✕':'ℹ'} ${msg}`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// ── BIND EVENTS ────────────────────────────────
function bindEvents() {
  // Search on enter
  document.getElementById('search-input')?.addEventListener('keydown', e => { if(e.key==='Enter') searchBooks(); });
  document.getElementById('hero-search-input')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      state.currentSearch = e.target.value.trim();
      document.getElementById('search-input').value = state.currentSearch;
      document.getElementById('books-section')?.scrollIntoView({ behavior: 'smooth' });
      loadBooks(1);
    }
  });

  // Sort change
  document.getElementById('sort-select')?.addEventListener('change', e => {
    state.currentSort = e.target.value;
    loadBooks(1);
  });

  // Close modals on backdrop click
  document.querySelectorAll('.modal-overlay').forEach(m => {
    m.addEventListener('click', e => { if(e.target === m) m.classList.remove('open'); });
  });

  // Navbar hamburger
  document.getElementById('hamburger')?.addEventListener('click', () => {
    document.getElementById('nav-links').classList.toggle('open');
  });

  // Backdrop
  document.getElementById('backdrop')?.addEventListener('click', closeCart);
}

// ── UTILS ───────────────────────────────────────
function esc(s) {
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
