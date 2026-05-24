const products = [
  { id: "canvas-tote", name: "Canvas Market Tote", category: "Accessories", price: 48, badge: "Bestseller" },
  { id: "daily-pack", name: "Everyday Backpack", category: "Accessories", price: 96, badge: "New" },
  { id: "ceramic-mug", name: "Stoneware Mug", category: "Home", price: 28, badge: "Giftable" },
  { id: "linen-candle", name: "Linen Scent Candle", category: "Home", price: 34, badge: "Popular" },
  { id: "studio-tee", name: "Soft Studio Tee", category: "Apparel", price: 42, badge: "Core" },
  { id: "weekend-hoodie", name: "Weekend Hoodie", category: "Apparel", price: 78, badge: "Limited" },
  { id: "wireless-buds", name: "Wireless Earbuds", category: "Tech", price: 89, badge: "Fast Ship" },
  { id: "desk-notebook", name: "Desk Notebook", category: "Home", price: 22, badge: "Classic" }
];

const productSwatches = {
  "canvas-tote": ["#f4efe5", "#12212b", "#2d7d7a"],
  "daily-pack": ["#111827", "#3b4d57", "#d24f3f"],
  "ceramic-mug": ["#eee6d8", "#b99970", "#1f2937"],
  "linen-candle": ["#9a6a37", "#f7f1e7", "#283b3d"],
  "studio-tee": ["#f4ede2", "#d76656", "#6d928d"],
  "weekend-hoodie": ["#6d928d", "#253540", "#f4ede2"],
  "wireless-buds": ["#ffffff", "#1f2937", "#cbd5e1"],
  "desk-notebook": ["#0f4f57", "#f4ede2", "#d76656"]
};

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function getCart() {
  return JSON.parse(localStorage.getItem("northCoCart") || "[]");
}

function saveCart(cart) {
  localStorage.setItem("northCoCart", JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const count = getCart().reduce((sum, item) => sum + item.quantity, 0);
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    el.textContent = count;
  });
}

function addToCart(productId) {
  const cart = getCart();
  const item = cart.find((entry) => entry.id === productId);
  if (item) {
    item.quantity += 1;
  } else {
    cart.push({ id: productId, quantity: 1 });
  }
  saveCart(cart);
  const product = products.find((entry) => entry.id === productId);
  showToast(`${product.name} added to cart`);
}

function showToast(message) {
  const toast = document.getElementById("cartToast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function renderProducts(category = "all", search = "") {
  const grid = document.getElementById("productGrid");
  if (!grid) return;

  const normalized = search.trim().toLowerCase();
  const visible = products.filter((product) => {
    const categoryMatch = category === "all" || product.category === category;
    const searchMatch = product.name.toLowerCase().includes(normalized) || product.category.toLowerCase().includes(normalized);
    return categoryMatch && searchMatch;
  });

  grid.innerHTML = visible.map((product) => {
    const swatches = productSwatches[product.id].map((color) => `<span style="--swatch:${color}"></span>`).join("");
    return `
      <article class="product-card">
        <div class="product-art ${product.category.toLowerCase()}">
          <span>${product.category}</span>
        </div>
        <div class="product-body">
          <div>
            <p>${product.badge}</p>
            <h2>${product.name}</h2>
          </div>
          <strong>${currency.format(product.price)}</strong>
        </div>
        <div class="swatches" aria-label="Available colors">${swatches}</div>
        <button class="button compact" type="button" data-add="${product.id}">Add to Cart</button>
      </article>
    `;
  }).join("") || `<div class="empty-state">No products match this search.</div>`;

  grid.querySelectorAll("[data-add]").forEach((button) => {
    button.addEventListener("click", () => addToCart(button.dataset.add));
  });
}

function initShopPage() {
  const search = document.getElementById("productSearch");
  const filters = document.querySelectorAll(".filter");
  if (!search || !filters.length) return;

  let activeCategory = "all";
  filters.forEach((button) => {
    button.addEventListener("click", () => {
      filters.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      activeCategory = button.dataset.filter;
      renderProducts(activeCategory, search.value);
    });
  });

  search.addEventListener("input", () => renderProducts(activeCategory, search.value));
  renderProducts();
}

function renderCart() {
  const cartItems = document.getElementById("cartItems");
  if (!cartItems) return;

  const cart = getCart();
  if (!cart.length) {
    cartItems.innerHTML = `<div class="empty-state">Your cart is empty. <a href="shop.html">Browse products</a></div>`;
    updateTotals(0);
    return;
  }

  const rows = cart.map((item) => {
    const product = products.find((entry) => entry.id === item.id);
    return { ...item, product };
  }).filter((item) => item.product);

  cartItems.innerHTML = rows.map(({ product, quantity }) => `
    <article class="cart-row">
      <div class="cart-thumb ${product.category.toLowerCase()}"></div>
      <div>
        <h3>${product.name}</h3>
        <p>${product.category} · ${currency.format(product.price)}</p>
      </div>
      <div class="quantity-controls" aria-label="Quantity controls for ${product.name}">
        <button type="button" data-qty="${product.id}" data-change="-1">-</button>
        <span>${quantity}</span>
        <button type="button" data-qty="${product.id}" data-change="1">+</button>
      </div>
      <strong>${currency.format(product.price * quantity)}</strong>
    </article>
  `).join("");

  cartItems.querySelectorAll("[data-qty]").forEach((button) => {
    button.addEventListener("click", () => updateQuantity(button.dataset.qty, Number(button.dataset.change)));
  });

  const subtotal = rows.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  updateTotals(subtotal);
}

function updateQuantity(productId, change) {
  const cart = getCart().map((item) => item.id === productId ? { ...item, quantity: item.quantity + change } : item)
    .filter((item) => item.quantity > 0);
  saveCart(cart);
  renderCart();
}

function updateTotals(subtotal) {
  const shipping = subtotal === 0 || subtotal >= 75 ? 0 : 8;
  const total = subtotal + shipping;
  const subtotalEl = document.getElementById("subtotal");
  const shippingEl = document.getElementById("shipping");
  const totalEl = document.getElementById("total");
  if (subtotalEl) subtotalEl.textContent = currency.format(subtotal);
  if (shippingEl) shippingEl.textContent = subtotal >= 75 ? "Free" : currency.format(shipping);
  if (totalEl) totalEl.textContent = currency.format(total);
}

function initCheckoutPage() {
  const form = document.getElementById("checkoutForm");
  const clear = document.getElementById("clearCart");
  if (!form) return;

  renderCart();
  clear?.addEventListener("click", () => {
    saveCart([]);
    renderCart();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = Object.fromEntries(new FormData(form).entries());
    localStorage.setItem("northCoLastOrder", JSON.stringify({
      ...formData,
      cart: getCart(),
      submittedAt: new Date().toISOString()
    }));
    document.getElementById("formMessage").textContent = "Demo order saved. This can be connected to email, Stripe, or a backend later.";
    saveCart([]);
    renderCart();
    form.reset();
  });
}

updateCartCount();
initShopPage();
initCheckoutPage();
