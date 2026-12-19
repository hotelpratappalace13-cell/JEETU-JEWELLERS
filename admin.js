
/* ==================================================
   JEETU JEWELLERS
   LUXURY OWNER MANAGEMENT SYSTEM
   DEMO VERSION - LOCAL STORAGE
================================================== */

const ADMIN_KEY = "jeetuProducts";
const RATE_KEY = "jeetuRates";
const ORDER_KEY = "jeetuOrders";

let editingProductId = null;

/* STORAGE HELPERS */

function readData(key, fallback = []) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return data ?? fallback;
  } catch (error) {
    return fallback;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error("Storage error:", error);
    alert("Browser storage full ho sakti hai. Kuch photos kam ya chhoti karo.");
    return false;
  }
}

function money(value) {
  return "₹" + Number(value || 0).toLocaleString("en-IN");
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[c]);
}

function adminProducts() {
  const data = readData(ADMIN_KEY, []);
  return Array.isArray(data) ? data : [];
}

function adminOrders() {
  const data = readData(ORDER_KEY, []);
  return Array.isArray(data) ? data : [];
}

/* DASHBOARD */

function updateDashboard() {
  const products = adminProducts();
  const orders = adminOrders();

  const stock = products.reduce(
    (sum, p) => sum + Math.max(0, Number(p.stock || 0)), 0
  );

  const revenue = orders.reduce(
    (sum, o) => sum + Number(o.total || 0), 0
  );

  const values = {
    totalProducts: products.length,
    totalOrders: orders.length,
    totalRevenue: money(revenue),
    availableStock: stock
  };

  Object.entries(values).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  });
}

/* PHOTO OPTIMIZATION */

function optimizePhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Invalid image"));
      return;
    }

    const reader = new FileReader();

    reader.onerror = () => reject(new Error("Photo read failed"));

    reader.onload = () => {
      const img = new Image();

      img.onerror = () => reject(new Error("Invalid image"));

      img.onload = () => {
        const maxSide = 1200;
        let width = img.width;
        let height = img.height;

        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(
            maxSide / width,
            maxSide / height
          );

          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        try {
          resolve(canvas.toDataURL("image/jpeg", 0.72));
        } catch (error) {
          reject(error);
        }
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}

/* PHOTO PREVIEW */

function previewPhotos(event) {
  const files = Array.from(event.target.files || []);
  const preview = document.getElementById("photoPreview");

  if (!preview) return;

  preview.innerHTML = "";

  if (files.length > 3) {
    alert("Maximum 3 photos select karo.");
    event.target.value = "";
    return;
  }

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      alert("Sirf image files select karo.");
      event.target.value = "";
      preview.innerHTML = "";
      return;
    }
  }

  files.forEach(file => {
    const reader = new FileReader();

    reader.onload = () => {
      const img = document.createElement("img");
      img.src = reader.result;
      img.alt = "Product preview";
      img.style.width = "85px";
      img.style.height = "85px";
      img.style.objectFit = "cover";
      img.style.borderRadius = "8px";
      img.style.border = "1px solid #c69b45";
      preview.appendChild(img);
    };

    reader.readAsDataURL(file);
  });
}

/* RESET PRODUCT FORM */

function resetProductForm() {
  const form = document.getElementById("productForm");
  if (!form) return;

  form.reset();
  editingProductId = null;

  const stock = document.getElementById("pStock");
  if (stock) stock.value = 0;

  const preview = document.getElementById("photoPreview");
  if (preview) preview.innerHTML = "";

  const heading = document.getElementById("productFormHeading");
  if (heading) heading.textContent = "Add New Jewellery Product";

  const button = document.getElementById("productSaveButton");
  if (button) button.textContent = "Save Product";

  const cancel = document.getElementById("cancelEditButton");
  if (cancel) cancel.style.display = "none";

  const photoInput = document.getElementById("pPhotos");
  if (photoInput) photoInput.required = true;
}

/* ADD OR UPDATE PRODUCT */

async function addProduct(event) {
  event.preventDefault();

  const name = document.getElementById("pName").value.trim();
  const category = document.getElementById("pCategory").value;
  const type = document.getElementById("pType").value;
  const price = Number(document.getElementById("pPrice").value);
  const stock = Number(document.getElementById("pStock").value);
  const description = document.getElementById("pDescription").value.trim();

  const photoInput = document.getElementById("pPhotos");
  const files = Array.from(photoInput.files || []);

  if (!name || !Number.isFinite(price) || price <= 0 ||
      !Number.isFinite(stock) || stock < 0) {
    alert("Product details sahi bharo.");
    return;
  }

  if (files.length > 3) {
    alert("Maximum 3 photos select karo.");
    return;
  }

  if (files.some(file => !file.type.startsWith("image/"))) {
    alert("Sirf image files select karo.");
    return;
  }

  if (!editingProductId && files.length === 0) {
    alert("Product ki kam se kam 1 photo select karo.");
    return;
  }

  const button = document.getElementById("productSaveButton");
  if (button) {
    button.disabled = true;
    button.textContent = "Saving...";
  }

  try {
    const products = adminProducts();
    const existingIndex = products.findIndex(
      p => String(p.id) === String(editingProductId)
    );

    let images = [];

    if (existingIndex >= 0) {
      const oldProduct = products[existingIndex];
      images = Array.isArray(oldProduct.images) && oldProduct.images.length
        ? oldProduct.images
        : (oldProduct.image ? [oldProduct.image] : []);
    }

    if (files.length > 0) {
      images = await Promise.all(
        files.map(file => optimizePhoto(file))
      );
    }

    const product = {
      id: editingProductId || ("JJ" + Date.now()),
      name,
      category,
      type,
      price,
      stock,
      images,
      image: images[0] || "",
      description,
      createdAt: existingIndex >= 0
        ? products[existingIndex].createdAt
        : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (existingIndex >= 0) {
      products[existingIndex] = product;
    } else {
      products.push(product);
    }

    if (!saveData(ADMIN_KEY, products)) return;

    const wasEditing = existingIndex >= 0;

    resetProductForm();
    showProducts();
    updateDashboard();

    alert(wasEditing
      ? "Product successfully updated!"
      : "Product successfully added!");

  } catch (error) {
    console.error(error);
    alert("Photo save nahi ho payi. Chhoti photos try karo.");
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = editingProductId
        ? "Update Product"
        : "Save Product";
    }
  }
}

/* EDIT PRODUCT */

function editProduct(id) {
  const product = adminProducts().find(
    p => String(p.id) === String(id)
  );

  if (!product) {
    alert("Product nahi mila.");
    return;
  }

  editingProductId = product.id;

  document.getElementById("pName").value = product.name || "";
  document.getElementById("pCategory").value = product.category || "Gold";
  document.getElementById("pType").value = product.type || "fine";
  document.getElementById("pPrice").value = product.price || "";
  document.getElementById("pStock").value = product.stock ?? 0;
  document.getElementById("pDescription").value = product.description || "";

  const photoInput = document.getElementById("pPhotos");
  photoInput.value = "";
  photoInput.required = false;

  const photos = Array.isArray(product.images) && product.images.length
    ? product.images
    : (product.image ? [product.image] : []);

  const preview = document.getElementById("photoPreview");
  preview.innerHTML = photos.map(photo => `
    <img src="${safe(photo)}" alt="Current product photo"
      style="width:85px;height:85px;object-fit:cover;border-radius:8px">
  `).join("");

  document.getElementById("productFormHeading").textContent =
    "Edit Jewellery Product";

  document.getElementById("productSaveButton").textContent =
    "Update Product";

  document.getElementById("cancelEditButton").style.display =
    "inline-block";

  document.getElementById("productForm").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

/* DELETE PRODUCT */

function deleteProduct(id) {
  if (!confirm("Kya ye product permanently delete karna hai?")) return;

  const products = adminProducts().filter(
    p => String(p.id) !== String(id)
  );

  if (!saveData(ADMIN_KEY, products)) return;

  showProducts();
  updateDashboard();

  alert("Product deleted.");
}

/* SHOW PRODUCTS */

function showProducts() {
  const container = document.getElementById("adminProductList");
  if (!container) return;

  const products = adminProducts();

  if (!products.length) {
    container.innerHTML = "<p>No products added yet.</p>";
    return;
  }

  container.innerHTML = products.map(p => {
    const photos = Array.isArray(p.images) && p.images.length
      ? p.images
      : (p.image ? [p.image] : []);

    return `
      <div class="admin-product">
        <div class="admin-photo-gallery">
          ${photos.map(photo => `
            <img src="${safe(photo)}" alt="${safe(p.name)}">
          `).join("")}
        </div>

        <div class="admin-product-info">
          <h3>${safe(p.name)}</h3>
          <p>Category: ${safe(p.category)}</p>
          <p>Type: ${safe(p.type)}</p>
          <p>Price: ${money(p.price)}</p>
          <p>Stock: ${Number(p.stock || 0)}</p>
          <p>Photos: ${photos.length}</p>

          <button type="button" data-edit="${safe(p.id)}">
            Edit Product
          </button>

          <button type="button" data-delete="${safe(p.id)}"
            style="background:#8e2828;color:white;margin-left:5px">
            Delete
          </button>
        </div>
      </div>
    `;
  }).join("");
}

/* SAVE GOLD AND SILVER RATES */

function saveRates(event) {
  event.preventDefault();

  const rates = {
    gold24: Number(document.getElementById("gold24").value),
    gold22: Number(document.getElementById("gold22").value),
    gold18: Number(document.getElementById("gold18").value),
    silver: Number(document.getElementById("silver").value)
  };

  if (Object.values(rates).some(
    value => !Number.isFinite(value) || value <= 0
  )) {
    alert("Valid rates enter karo.");
    return;
  }

  const oldData = readData(RATE_KEY, {});
  const history = Array.isArray(oldData.history)
    ? oldData.history
    : [];

  const entry = {
    ...rates,
    date: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  history.unshift(entry);

  const newData = {
    ...rates,
    updatedAt: entry.updatedAt,
    history: history.slice(0, 365)
  };

  if (!saveData(RATE_KEY, newData)) return;

  alert("Gold and Silver rates saved!");
  showRateHistory();
}

/* SHOW RATE HISTORY */

function showRateHistory() {
  const container = document.getElementById("rateHistory");
  if (!container) return;

  const data = readData(RATE_KEY, {});
  const history = Array.isArray(data.history) ? data.history : [];

  if (!history.length) {
    container.innerHTML = "<p>Rate history abhi available nahi hai.</p>";
    return;
  }

  container.innerHTML = `
    <h3>Previous Rate Updates</h3>
    <div style="overflow-x:auto">
      <table style="width:100%;border-collapse:collapse">
        <tr>
          <th>Date</th>
          <th>24K</th>
          <th>22K</th>
          <th>18K</th>
          <th>Silver</th>
        </tr>
        ${history.map(item => `
          <tr>
            <td>${safe(new Date(item.date).toLocaleString("en-IN"))}</td>
            <td>${money(item.gold24)}</td>
            <td>${money(item.gold22)}</td>
            <td>${money(item.gold18)}</td>
            <td>${money(item.silver)}</td>
          </tr>
        `).join("")}
      </table>
    </div>
  `;
}

/* ORDERS MANAGEMENT */

function showAdminOrders() {
  const container = document.getElementById("adminOrderList");
  if (!container) return;

  const orders = adminOrders();

  if (!orders.length) {
    container.innerHTML = "<p>No customer orders available.</p>";
    return;
  }

  container.innerHTML = orders.map(order => {
    const id = order.orderId || order.id || "";
    const customer = order.customer || order.name || "Customer";
    const phone = order.mobile || order.phone || "";
    const status = order.status || "New";

    return `
      <div class="admin-order">
        <h3>Order: ${safe(id)}</h3>
        <p>Customer: ${safe(customer)}</p>
        <p>Mobile: ${safe(phone)}</p>
        <p>Total: ${money(order.total)}</p>
        <p>Date: ${safe(order.date || "")}</p>

        <label>Order Status</label>
        <select data-order-status="${safe(id)}">
          ${["New", "Preparing", "Complete", "Delivered", "Cancelled"]
            .map(s => `
              <option value="${s}" ${status === s ? "selected" : ""}>
                ${s}
              </option>
            `).join("")}
        </select>
      </div>
    `;
  }).join("");
}

function updateOrderStatus(id, status) {
  const allowed = ["New", "Preparing", "Complete", "Delivered", "Cancelled"];

  if (!allowed.includes(status)) return;

  const orders = adminOrders();
  const order = orders.find(o =>
    String(o.orderId || o.id) === String(id)
  );

  if (!order) return;

  order.status = status;

  if (!saveData(ORDER_KEY, orders)) return;

  showAdminOrders();
  updateDashboard();
  alert("Order status updated.");
}

/* CREATE ADMIN PANEL */

function createAdminPanel() {
  const main = document.getElementById("adminDashboard");

  if (!main || document.getElementById("adminManagement")) return;

  const section = document.createElement("section");
  section.id = "adminManagement";

  section.innerHTML = `
    <style>
      #adminManagement {
        margin-top: 35px;
      }

      #adminManagement .manage-box {
        background: white;
        padding: 22px;
        margin-bottom: 22px;
        border-radius: 10px;
        box-shadow: 0 4px 15px rgba(0,0,0,.06);
      }

      #adminManagement h2 {
        color: #a77a30;
        margin-bottom: 18px;
      }

      #adminManagement input,
      #adminManagement select,
      #adminManagement textarea {
        width: 100%;
        padding: 13px;
        margin: 7px 0 14px;
        border: 1px solid #ddd;
        border-radius: 5px;
        font-size: 15px;
      }

      #adminManagement button {
        background: #c69b45;
        color: #17130e;
        border: 0;
        padding: 12px 18px;
        border-radius: 5px;
        font-weight: bold;
        cursor: pointer;
        margin: 4px 0;
      }

      #adminManagement button:disabled {
        opacity: .6;
      }

      #adminManagement .admin-product,
      #adminManagement .admin-order {
        border-bottom: 1px solid #eee;
        padding: 18px 0;
      }

      #adminManagement .admin-photo-gallery {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 12px;
      }

      #adminManagement .admin-photo-gallery img {
        width: 95px;
        height: 95px;
        object-fit: cover;
        border-radius: 7px;
        border: 1px solid #ddd;
      }

      #adminManagement .admin-product-info p,
      #adminManagement .admin-order p {
        margin: 6px 0;
        color: #666;
      }

      #adminManagement .photo-help {
        color: #777;
        font-size: 13px;
      }

      #adminManagement table th,
      #adminManagement table td {
        border: 1px solid #eee;
        padding: 9px;
        text-align: left;
        font-size: 13px;
      }

      #adminManagement table th {
        background: #f5f2eb;
      }
    </style>

    <div class="manage-box">
      <h2 id="productFormHeading">Add New Jewellery Product</h2>

      <form id="productForm">
        <label>Product Name</label>
        <input id="pName" required placeholder="Enter product name">

        <label>Category</label>
        <select id="pCategory" required>
          <option value="Gold">Gold</option>
          <option value="Silver">Silver</option>
          <option value="Diamond">Diamond</option>
          <option value="Bridal">Bridal</option>
          <option value="Artificial">Artificial Jewellery</option>
        </select>

        <label>Product Type</label>
        <select id="pType" required>
          <option value="fine">Fine Jewellery</option>
          <option value="artificial">Artificial Jewellery</option>
        </select>

        <label>Product Price (₹)</label>
        <input id="pPrice" type="number" min="1" required>

        <label>Available Stock</label>
        <input id="pStock" type="number" min="0" value="0" required>

        <label>Product Photos (Gallery)</label>
        <input id="pPhotos" type="file" accept="image/*" multiple required>

        <p class="photo-help">
          Gallery se maximum 3 photos select karo.
          Photos automatically optimize hongi.
          Edit karte waqt nayi photo select karna optional hai.
        </p>

        <div id="photoPreview"
          style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:15px">
        </div>

        <label>Product Description</label>
        <textarea id="pDescription" rows="3"
          placeholder="Enter product details"></textarea>

        <button type="submit" id="productSaveButton">
          Save Product
        </button>

        <button type="button" id="cancelEditButton"
          style="display:none;background:#555;color:white">
          Cancel Edit
        </button>
      </form>
    </div>

    <div class="manage-box">
      <h2>Manage Products & Stock</h2>
      <div id="adminProductList"></div>
    </div>

    <div class="manage-box">
      <h2>Update Gold & Silver Rates</h2>

      <form id="ratesForm">
        <label>24K Gold Rate (₹ per gram)</label>
        <input id="gold24" type="number" min="1" required>

        <label>22K Gold Rate (₹ per gram)</label>
        <input id="gold22" type="number" min="1" required>

        <label>18K Gold Rate (₹ per gram)</label>
        <input id="gold18" type="number" min="1" required>

        <label>Silver Rate (₹ per gram)</label>
        <input id="silver" type="number" min="1" required>

        <button type="submit">Save Rates</button>
      </form>

      <div id="rateHistory"></div>
    </div>

    <div class="manage-box">
      <h2>Customer Orders Management</h2>
      <p>Order status ko yahin se update kar sakte ho.</p>
      <div id="adminOrderList"></div>
    </div>
  `;

  main.appendChild(section);

  document.getElementById("productForm")
    .addEventListener("submit", addProduct);

  document.getElementById("ratesForm")
    .addEventListener("submit", saveRates);

