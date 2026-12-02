const cartItems = [];
const countEl = document.getElementById('cart-count');
const overlay = document.getElementById('flow-overlay');
const panel = document.getElementById('flow-panel');
const productGrid = document.getElementById('product-grid');
const heroImage = document.getElementById('hero-image');
const prefooterImage = document.getElementById('prefooter-image');
let products = [];
let activeCategory = 'all';
let editing = null;

const money = value => '$' + Number(value).toFixed(2).replace(/\.00$/, '');
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const categoryStyle = { coffee: ['#e8dfd0', '#573b2b'], matcha: ['#dce7cf', '#59734b'], food: ['#ede1cf', '#b99460'] };

function updateCount() {
  countEl.textContent = cartItems.reduce((sum, item) => sum + item.qty, 0);
}

function renderProducts() {
  const visible = products.filter(item => activeCategory === 'all' || item.category === activeCategory);
  productGrid.innerHTML = visible.map(item => {
    const [art, drink] = categoryStyle[item.category] || categoryStyle.coffee;
    const image = item.image ? `<img class="product-image" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">` : '<div class="mini-cup"></div>';
    return `<article class="card" data-category="${escapeHtml(item.category)}"><div class="product-art" style="--art:${art};--drink:${drink}">${image}</div><div class="product-info"><div class="product-title"><h3>${escapeHtml(item.name)}</h3><span class="price">${money(item.price)}</span></div><p>${escapeHtml(item.description)}</p><button class="add" data-id="${escapeHtml(item.id)}">+ Thêm món</button></div></article>`;
  }).join('') || '<p class="menu-empty">Menu đang được cập nhật. Bạn quay lại sau nhé!</p>';
  productGrid.querySelectorAll('.product-image').forEach(image => image.addEventListener('error', () => {
    image.replaceWith(Object.assign(document.createElement('div'), { className: 'mini-cup', 'aria-label': 'Ảnh món tạm thời không khả dụng' }));
  }, { once: true }));
}

heroImage.addEventListener('error', () => {
  heroImage.src = 'mascot.svg';
  heroImage.alt = 'Mascot cà chua đội lá xanh, với khuôn mặt đáng yêu';
  document.getElementById('hero-art').classList.remove('has-hero-image');
}, { once: true });
prefooterImage.addEventListener('error', () => {
  prefooterImage.src = 'brand-name.svg';
  prefooterImage.alt = 'Logo năm hai mươi';
}, { once: true });

async function loadEditableContent() {
  try {
    const [menuResponse, siteResponse] = await Promise.all([fetch('content/menu.json'), fetch('content/site.json')]);
    if (!menuResponse.ok || !siteResponse.ok) throw new Error('Không tải được nội dung CMS');
    products = await menuResponse.json();
    const site = await siteResponse.json();
    renderProducts();
    if (site.heroImage) {
      document.getElementById('hero-image').src = site.heroImage;
      document.getElementById('hero-image').alt = 'Ảnh bìa năm hai mươi';
      document.getElementById('hero-art').classList.add('has-hero-image');
    }
    if (site.prefooterImage) document.getElementById('prefooter-image').src = site.prefooterImage;
  } catch (error) {
    console.error(error);
    productGrid.innerHTML = '<p class="menu-empty">Chưa tải được menu. Vui lòng tải lại trang sau ít phút.</p>';
  }
}

function openFlow(html) {
  panel.innerHTML = html;
  overlay.hidden = false;
  document.body.style.overflow = 'hidden';
  panel.scrollTop = 0;
}
function closeFlow() {
  overlay.hidden = true;
  document.body.style.overflow = '';
  editing = null;
}
function flowHeader(title, subtitle) {
  return `<div class="flow-top"><div><span class="eyebrow">năm hai mươi</span><h2>${title}</h2><p>${subtitle}</p></div><button class="flow-close" data-action="close" aria-label="Đóng">×</button></div>`;
}

function openCustomize(productId) {
  const item = products.find(product => product.id === productId);
  if (!item) return;
  const options = item.orderOptions || [];
  const isDrink = item.category !== 'food';
  editing = { ...item, isDrink };
  const iceField = options.includes('ice') ? `<div class="flow-field"><span class="flow-label">Mức đá</span><div class="option-row">${['Không đá', 'Ít đá', 'Bình thường', 'Nhiều đá'].map((x, i) => `<label class="choice"><input type="radio" name="ice" value="${x}" ${i === 2 ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div></div>` : '';
  const milkField = options.includes('milk') ? `<div class="flow-field"><label class="flow-label" for="milk">Loại sữa</label><select id="milk" name="milk"><option>Sữa tươi</option><option>Sữa yến mạch</option><option>Sữa hạnh nhân</option><option>Sữa dừa</option><option>Không sữa</option></select></div>` : '';
  const sugarField = options.includes('sugar') ? `<div class="flow-field"><span class="flow-label">Độ ngọt</span><div class="option-row">${['Không đường', 'Ít ngọt', 'Bình thường', 'Ngọt hơn'].map((x, i) => `<label class="choice"><input type="radio" name="sugar" value="${x}" ${i === 2 ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div></div>` : '';
  const foodField = !isDrink ? `<div class="flow-field"><span class="flow-label">Nhận món</span><div class="option-row"><label class="choice"><input type="radio" name="ice" value="Ăn tại quán"><span>Ăn tại quán</span></label><label class="choice"><input type="radio" name="ice" value="Mang đi" checked><span>Mang đi</span></label></div></div>` : '';
  openFlow(`${flowHeader(escapeHtml(item.name), 'Tùy chỉnh món theo sở thích của bạn')}<form id="customize-form">${iceField}${milkField}${sugarField}${foodField}<div class="flow-field"><label class="flow-label" for="item-note">Ghi chú cho quán</label><textarea id="item-note" name="note" placeholder="Ví dụ: ít bọt, không dùng ống hút..."></textarea></div><div class="flow-actions"><div class="qty-control"><button type="button" data-action="qty-minus">−</button><strong id="custom-qty">1</strong><button type="button" data-action="qty-plus">+</button></div><button class="flow-btn" type="submit">Thêm vào giỏ · ${money(item.price)}</button></div></form>`);
  panel.dataset.qty = '1';
}

function cartTotal() { return cartItems.reduce((sum, item) => sum + item.price * item.qty, 0); }
function openCart() {
  const rows = cartItems.map((item, i) => `<article class="cart-row"><div><h3>${escapeHtml(item.name)}</h3><p>${[item.ice, item.milk, item.sugar, item.note].filter(Boolean).map(escapeHtml).join(' · ') || 'Mặc định'}</p><button class="remove-item" data-action="remove" data-index="${i}">Xóa món</button></div><div class="qty-control"><button data-action="cart-minus" data-index="${i}">−</button><strong>${item.qty}</strong><button data-action="cart-plus" data-index="${i}">+</button></div><strong class="row-price">${money(item.price * item.qty)}</strong></article>`).join('');
  openFlow(`${flowHeader('Giỏ hàng', cartItems.length ? `${cartItems.reduce((sum, item) => sum + item.qty, 0)} món đang chờ bạn` : 'Chọn một món ngon để bắt đầu nhé')}<div class="cart-list">${rows || '<div class="cart-empty">☕<br><br>Giỏ hàng đang trống</div>'}</div>${cartItems.length ? `<div class="cart-total"><span>Tạm tính</span><span>${money(cartTotal())}</span></div>` : ''}<div class="flow-actions"><button class="flow-btn secondary" data-action="continue">Tiếp tục chọn món</button>${cartItems.length ? '<button class="flow-btn" data-action="checkout">Tiến hành đặt hàng</button>' : ''}</div>`);
}

function openCheckout() {
  if (!cartItems.length) return openCart();
  openFlow(`${flowHeader('Thông tin nhận hàng', 'Cho chúng mình biết cách gửi món đến bạn')}<form id="checkout-form"><div class="flow-field"><label class="flow-label" for="customer-name">Họ và tên</label><input id="customer-name" name="name" required autocomplete="name" placeholder="Tên của bạn"></div><div class="flow-field"><label class="flow-label" for="customer-phone">Số điện thoại</label><input id="customer-phone" name="phone" required type="tel" autocomplete="tel" pattern="[0-9+() .-]{8,}" placeholder="090 123 4567"></div><div class="flow-field"><label class="flow-label" for="customer-address">Địa chỉ giao hàng</label><textarea id="customer-address" name="address" required autocomplete="street-address" placeholder="Số nhà, đường, quận/huyện"></textarea></div><div class="flow-field"><span class="flow-label">Phương thức thanh toán</span><div class="payment-options"><label class="choice"><input type="radio" name="payment" value="Tiền mặt khi nhận hàng" checked><span>💵 Tiền mặt</span></label><label class="choice"><input type="radio" name="payment" value="Thẻ / ví điện tử"><span>💳 Thẻ / ví điện tử</span></label></div></div><div class="cart-total"><span>${cartItems.reduce((sum, item) => sum + item.qty, 0)} món · Tổng cộng</span><span>${money(cartTotal())}</span></div><div class="flow-actions"><button type="button" class="flow-btn secondary" data-action="back-cart">Quay lại giỏ</button><button type="submit" class="flow-btn">Đặt hàng</button></div></form>`);
}

function showConfirmation(form) {
  const data = new FormData(form);
  const name = escapeHtml(data.get('name'));
  const payment = escapeHtml(data.get('payment'));
  const orderNo = 'N20-' + Math.floor(1000 + Math.random() * 9000);
  openFlow(`<div class="confirmation"><img class="success-mascot" src="mascot.svg" alt="Mascot cà chua chúc mừng đơn hàng của bạn"><div class="confirm-mark">✓</div><span class="eyebrow">Đơn hàng đã ghi nhận</span><h2>Tuyệt vời, ${name}!</h2><p>Mascot đang chuẩn bị món ngon cho bạn ☕<br>Mã đơn <b>${orderNo}</b><br>${cartItems.reduce((sum, item) => sum + item.qty, 0)} món · ${money(cartTotal())}<br>Thanh toán: ${payment}<br>Thông tin đơn hàng đã sẵn sàng trong bản demo.</p><button class="flow-btn" data-action="finish">Hoàn tất</button></div>`);
  cartItems.length = 0;
  updateCount();
}

document.querySelector('.mobile-menu').addEventListener('click', event => {
  const button = event.currentTarget;
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  button.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
  document.getElementById('site-navigation').classList.toggle('is-open', open);
});
document.getElementById('site-navigation').addEventListener('click', event => {
  if (event.target.closest('a')) {
    document.querySelector('.mobile-menu').setAttribute('aria-expanded', 'false');
    document.getElementById('site-navigation').classList.remove('is-open');
  }
});
document.querySelector('.cart').addEventListener('click', event => { event.preventDefault(); openCart(); });
document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
  document.querySelector('.tab.active').classList.remove('active');
  tab.classList.add('active');
  activeCategory = tab.dataset.category;
  renderProducts();
}));
productGrid.addEventListener('click', event => {
  const button = event.target.closest('.add');
  if (button) openCustomize(button.dataset.id);
});
overlay.addEventListener('click', event => { if (event.target === overlay) closeFlow(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !overlay.hidden) closeFlow(); });
panel.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  const index = Number(button.dataset.index);
  if (action === 'close') closeFlow();
  if (action === 'continue') { closeFlow(); document.querySelector('#menu').scrollIntoView({ behavior: 'smooth' }); }
  if (action === 'checkout') openCheckout();
  if (action === 'back-cart') openCart();
  if (action === 'finish') { closeFlow(); document.querySelector('#menu').scrollIntoView({ behavior: 'smooth' }); }
  if (action === 'qty-plus' || action === 'qty-minus') {
    const qty = Math.max(1, Number(panel.dataset.qty || 1) + (action === 'qty-plus' ? 1 : -1));
    panel.dataset.qty = String(qty);
    document.getElementById('custom-qty').textContent = qty;
    panel.querySelector('#customize-form .flow-btn[type="submit"]').textContent = `Thêm vào giỏ · ${money(editing.price * qty)}`;
  }
  if (action === 'cart-plus') { cartItems[index].qty++; updateCount(); openCart(); }
  if (action === 'cart-minus') { cartItems[index].qty--; if (cartItems[index].qty < 1) cartItems.splice(index, 1); updateCount(); openCart(); }
  if (action === 'remove') { cartItems.splice(index, 1); updateCount(); openCart(); }
});
panel.addEventListener('submit', event => {
  event.preventDefault();
  if (event.target.id === 'customize-form') {
    const data = new FormData(event.target);
    cartItems.push({ name: editing.name, price: Number(editing.price), qty: Number(panel.dataset.qty || 1), ice: data.get('ice') || '', milk: data.get('milk') || '', sugar: data.get('sugar') || '', note: data.get('note') || '' });
    updateCount();
    openCart();
  }
  if (event.target.id === 'checkout-form') showConfirmation(event.target);
});
loadEditableContent();
