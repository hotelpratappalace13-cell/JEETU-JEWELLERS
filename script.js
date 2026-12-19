
/* ==========================================
   JEETU JEWELLERS
   FINAL MAIN WEBSITE JAVASCRIPT
========================================== */

const JJ = {
  cartKey: "jeetuCart",
  wishlistKey: "jeetuWishlist",
  productsKey: "jeetuProducts",
  ordersKey: "jeetuOrders",
  ratesKey: "jeetuRates"
};

/* ========== STORAGE ========== */

function jjGet(key, fallback = []) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return data ?? fallback;
  } catch (error) {
    return fallback;
  }
}

function jjSave(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    alert("Storage full. Please use smaller product photos.");
    return false;
  }
}

function jjMoney(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

function jjEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

/* ========== PRODUCT IMAGE SUPPORT ========== */

function jjGetImages(product) {
  if (!product) return [];

  if (Array.isArray(product.images) && product.images.length) {
    return product.images.filter(Boolean).slice(0, 3);
  }

  return product.image ? [product.image] : [];
}

function jjGetImage(product, index = 0) {
  const images = jjGetImages(product);
  return images[index] || images[0] || "";
}

function jjGetType(product) {
  const type = String(product?.type || "").toLowerCase();
  const category = String(product?.category || "").toLowerCase();

  if (
    type.includes("artificial") ||
    type.includes("imitation") ||
    category.includes("artificial") ||
    category.includes("imitation")
  ) {
    return "artificial";
  }

  return "fine";
}

/* ========== CART SYSTEM ========== */

function getCart() {
  return jjGet(JJ.cartKey);
}

function saveCart(cart) {
  if (jjSave(JJ.cartKey, cart)) {
    updateCartCount();
    return true;
  }
  return false;
}

function addToCart(product) {
  if (!product || !product.id) {
    alert("Product information missing!");
    return;
  }

  const cart = getCart();

  const existing = cart.find(
    item => String(item.id) === String(product.id)
  );

  if (existing) {
    existing.quantity = Number(existing.quantity || 1) + 1;
  } else {
    cart.push({
      ...product,
      images: jjGetImages(product),
      image: jjGetImage(product),
      quantity: 1
    });
  }

  if (saveCart(cart)) {
    alert("Added to cart successfully!");
  }
}

function removeFromCart(id) {
  const cart = getCart().filter(
    item => String(item.id) !== String(id)
  );

  saveCart(cart);
  renderCart();
}

function changeQuantity(id, amount) {
  const cart = getCart();

  const product = cart.find(
    item => String(item.id) === String(id)
  );

  if (!product) return;

  product.quantity = Number(product.quantity || 1) + amount;

  if (product.quantity <= 0) {
    saveCart(cart.filter(
      item => String(item.id) !== String(id)
    ));
  } else {
    saveCart(cart);
  }

  renderCart();
}

function updateCartCount() {
  const count = getCart().reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  document.querySelectorAll(".cart-count").forEach(element => {
    element.textContent = count;
  });
}

/* ========== CART DISPLAY ========== */

function renderCart() {
  const container = document.getElementById("cartItems");
  if (!container) return;

  const cart = getCart();

  if (!cart.length) {
    container.innerHTML = `
      <div class="empty-message">
        <h3>Your Cart Is Empty</h3>
        <p>Explore our beautiful jewellery collection.</p>
        <a href="products.html">Continue Shopping</a>
      </div>
    `;

    updateCartTotals(0);
    return;
  }

  let subtotal = 0;

  container.innerHTML = cart.map(item => {
    const price = Number(item.price || 0);
    const quantity = Number(item.quantity || 1);
    const total = price * quantity;

    subtotal += total;

    return `
      <div class="cart-item">
        <img
          src="${jjEscape(jjGetImage(item))}"
          alt="${jjEscape(item.name)}"
          onerror="this.style.display='none'"
        >

        <div class="cart-item-info">
          <h3>${jjEscape(item.name)}</h3>
          <p>${jjMoney(price)}</p>

          <button onclick="changeQuantity('${jjEscape(item.id)}',-1)">−</button>
          <span>${quantity}</span>
          <button onclick="changeQuantity('${jjEscape(item.id)}',1)">+</button>

          <button onclick="removeFromCart('${jjEscape(item.id)}')">
            Remove
          </button>
        </div>

        <strong>${jjMoney(total)}</strong>
      </div>
    `;
  }).join("");

  updateCartTotals(subtotal);
}

function updateCartTotals(subtotal) {
  const delivery = 0;
  const total = subtotal + delivery;

  const sub = document.getElementById("cartSubtotal");
  const deliveryElement = document.getElementById("deliveryCharge");
  const totalElement = document.getElementById("cartTotal");

  if (sub) sub.textContent = jjMoney(subtotal);
  if (deliveryElement) deliveryElement.textContent = jjMoney(delivery);
  if (totalElement) totalElement.textContent = jjMoney(total);
}

/* ========== WISHLIST SYSTEM ========== */

function getWishlist() {
  return jjGet(JJ.wishlistKey);
}

function addToWishlist(product) {
  if (!product || !product.id) return;

  const wishlist = getWishlist();

  if (wishlist.some(
    item => String(item.id) === String(product.id)
  )) {
    alert("Already in your wishlist!");
    return;
  }

  wishlist.push({
    ...product,
    images: jjGetImages(product),
    image: jjGetImage(product)
  });

  if (jjSave(JJ.wishlistKey, wishlist)) {
    alert("Added to wishlist!");
    renderWishlist();
  }
}

function removeFromWishlist(id) {
  const wishlist = getWishlist().filter(
    item => String(item.id) !== String(id)
  );

  jjSave(JJ.wishlistKey, wishlist);
  renderWishlist();
}

function moveWishlistToCart(id) {
  const product = getWishlist().find(
    item => String(item.id) === String(id)
  );

  if (product) addToCart(product);
}

/* ========== WISHLIST DISPLAY ========== */

function renderWishlist() {
  const container = document.getElementById("wishlistItems");
  if (!container) return;

  const wishlist = getWishlist();

  if (!wishlist.length) {
    container.innerHTML = `
      <div class="empty-message">
        <h3>Your Wishlist Is Empty</h3>
        <a href="products.html">Explore Jewellery</a>
      </div>
    `;
    return;
  }

  container.innerHTML = wishlist.map(item => `
    <div class="product-card">
      <img
        src="${jjEscape(jjGetImage(item))}"
        alt="${jjEscape(item.name)}"
      >

      <h3>${jjEscape(item.name)}</h3>
      <p>${jjMoney(item.price)}</p>

      <button onclick="moveWishlistToCart('${jjEscape(item.id)}')">
        Add to Cart
      </button>

      <button onclick="removeFromWishlist('${jjEscape(item.id)}')">
        Remove
      </button>
    </div>
  `).join("");
}

/* ========== PRODUCT DATA ========== */

function getProducts() {
  return jjGet(JJ.productsKey);
}

function saveProducts(products) {
  return jjSave(JJ.productsKey, products);
}

function renderProducts(products, containerId = "productGrid") {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!products.length) {
    container.innerHTML = `
      <div class="empty-message">
        <h3>Collection Coming Soon</h3>
        <p>New jewellery designs will be available here.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = products.map(product => `
    <div class="product-card"
         data-product-id="${jjEscape(product.id)}">

      <img
        src="${jjEscape(jjGetImage(product))}"
        alt="${jjEscape(product.name)}"
      >

      <h3>${jjEscape(product.name)}</h3>
      <p>${jjMoney(product.price)}</p>

      <button onclick="jjAddProductToCart('${jjEscape(product.id)}')">
        Add to Cart
      </button>

      <button onclick="jjAddProductToWishlist('${jjEscape(product.id)}')">
        ♡ Wishlist
      </button>

      <a href="product-details.html?id=${encodeURIComponent(product.id)}">
        View Details
      </a>
    </div>
  `).join("");
}

function jjAddProductToCart(id) {
  const product = getProducts().find(
    item => String(item.id) === String(id)
  );

  if (product) addToCart(product);
}

function jjAddProductToWishlist(id) {
  const product = getProducts().find(
    item => String(item.id) === String(id)
  );

  if (product) addToWishlist(product);
}

/* ========== SEARCH & FILTER ========== */

function filterProducts() {
  const search = (
    document.getElementById("productSearch")?.value || ""
  ).toLowerCase();

  const category = (
    document.getElementById("categoryFilter")?.value || "all"
  ).toLowerCase();

  const sort = (
    document.getElementById("sortProducts")?.value || ""
  );

  let products = getProducts().filter(product => {
    const name = String(product.name || "").toLowerCase();
    const description = String(product.description || "").toLowerCase();
    const productCategory = String(product.category || "").toLowerCase();

    const matchesSearch =
      name.includes(search) ||
      description.includes(search) ||
      productCategory.includes(search);

    const matchesCategory =
      category === "all" ||
      productCategory === category;

    return matchesSearch && matchesCategory;
  });

  if (sort === "low-to-high") {
    products.sort((a, b) => Number(a.price) - Number(b.price));
  }

  if (sort === "high-to-low") {
    products.sort((a, b) => Number(b.price) - Number(a.price));
  }

  renderProducts(products);
}

/* ========== PRODUCT DETAILS ========== */

function loadProductDetails() {
  const container = document.getElementById("productDetails");
  if (!container) return;

  const id = new URLSearchParams(location.search).get("id");

  const product = getProducts().find(
    item => String(item.id) === String(id)
  );

  if (!product) {
    container.innerHTML = "<h3>Product not found.</h3>";
    return;
  }

  const images = jjGetImages(product);

  container.innerHTML = `
    <div class="product-detail">

      <div class="product-detail-gallery">
        <img
          id="jjMainProductImage"
          src="${jjEscape(images[0] || "")}"
          alt="${jjEscape(product.name)}"
        >

        <div class="jj-thumbnails">
          ${images.map((image, index) => `
            <img
              src="${jjEscape(image)}"
              alt="Product photo ${index + 1}"
              onclick="jjChangeMainImage(this.src)"
            >
          `).join("")}
        </div>
      </div>

      <div>
        <h2>${jjEscape(product.name)}</h2>
        <h3>${jjMoney(product.price)}</h3>
        <p>${jjEscape(product.description || "")}</p>

        <p>Category: ${jjEscape(product.category || "Jewellery")}</p>
        <p>Type: ${jjEscape(jjGetType(product))}</p>

        <button onclick="jjAddProductToCart('${jjEscape(product.id)}')">
          Add to Cart
        </button>

        <button onclick="jjAddProductToWishlist('${jjEscape(product.id)}')">
          Add to Wishlist
        </button>
      </div>

    </div>
  `;
}

function jjChangeMainImage(source) {
  const main = document.getElementById("jjMainProductImage");
  if (main) main.src = source;
}

/* ========== RATES DATA ========== */

function getRates() {
  return jjGet(JJ.ratesKey, {});
}

/* ========== INITIALIZATION ========== */

document.addEventListener("DOMContentLoaded", function() {
  updateCartCount();
  renderCart();
  renderWishlist();
  loadProductDetails();

  const search = document.getElementById("productSearch");
  const category = document.getElementById("categoryFilter");
  const sort = document.getElementById("sortProducts");

  if (search) search.addEventListener("input", filterProducts);
  if (category) category.addEventListener("change", filterProducts);
  if (sort) sort.addEventListener("change", filterProducts);
});

/* ========== GLOBAL FUNCTIONS ========== */

window.JeetuStore = {
  getCart,
  saveCart,
  addToCart,
  removeFromCart,
  changeQuantity,
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  renderCart,
  renderWishlist,
  getProducts,
  saveProducts,
  renderProducts,
  filterProducts,
  loadProductDetails,
  getRates,
  jjGetImages,
  jjGetImage,
  jjGetType
};
