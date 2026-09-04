/* Dika Snack — front-end catalog, detail, cart and WhatsApp ordering logic. */
const PRODUCTS = [
  {
    id: "basreng",
    name: "Basreng Stick",
    category: "Snack Pedas & Gurih",
    price: 5000,
    description:
      "Teman ngemil yang pas buat nemenin waktu santai. Basreng berbentuk stick yang renyah dan seru dinikmati kapan saja.",
    variants: ["Original", "Pedas"],
    stock: 50,
    bestseller: true,
    image: "assets/img/data/dikasnack-basreng.jpeg",
  },
  {
    id: "mie-gulung",
    name: "Mie Gulung",
    category: "Snack Pedas & Gurih",
    price: 5000,
    description:
      "Camilan klasik yang cocok buat nemenin berbagai momen. Bentuknya unik, renyah saat digigit, dan bikin waktu ngemil jadi makin seru.",
    variants: ["Original", "Pedas"],
    stock: 50,
    bestseller: true,
    image: "assets/img/data/dikasnack-mie-gulung.jpeg",
  },
];

const CART_KEY = "dikaSnackCart";

/* =========================================
   DIKA SNACK — PROMO & VOUCHER
========================================= */

const DIKA_PROMO_STORAGE_KEY = "dikaSnackActivePromo";

const PROMOS = [
  {
    code: "HEMATDONG",
    type: "percent",
    value: 10,
    minPurchase: 50000,
    label: "Diskon 10%",
  },

  {
    code: "JADILAPAR",
    type: "fixed",
    value: 3000,
    minPurchase: 40000,
    label: "Hemat Rp3.000",
  },

  {
    code: "JAMKRIUK",
    type: "percent",
    value: 15,
    minPurchase: 75000,
    label: "Diskon 15%",
  },

  {
    code: "KRIUKDULU",
    type: "fixed",
    value: 2500,
    minPurchase: 35000,
    label: "Potongan Rp2.500",
  },

  {
    code: "LAPERPOL",
    type: "percent",
    value: 20,
    minPurchase: 100000,
    label: "Diskon Weekend 20%",
  },
];

/* =========================================
   PROMO STORAGE
========================================= */

function getActivePromoCode() {
  return localStorage.getItem(DIKA_PROMO_STORAGE_KEY) || "";
}

function saveActivePromoCode(code) {
  localStorage.setItem(
    DIKA_PROMO_STORAGE_KEY,
    String(code || "").toUpperCase(),
  );
}

function removeActivePromoCode() {
  localStorage.removeItem(DIKA_PROMO_STORAGE_KEY);
}

function getActivePromo() {
  const code = getActivePromoCode().trim().toUpperCase();

  if (!code) {
    return null;
  }

  return PROMOS.find((promo) => promo.code === code) || null;
}

/* =========================================
   CALCULATE PROMO
========================================= */

function calculatePromoDiscount(subtotal, promo) {
  if (!promo) {
    return {
      valid: false,
      discount: 0,
      reason: "",
    };
  }

  /*
   * Cek minimum pembelian.
   */

  if (subtotal < Number(promo.minPurchase || 0)) {
    return {
      valid: false,
      discount: 0,

      reason: `Minimal belanja ${rupiah(promo.minPurchase)}`,
    };
  }

  let discount = 0;

  /*
   * Diskon persentase.
   */

  if (promo.type === "percent") {
    discount = Math.round(subtotal * (Number(promo.value || 0) / 100));
  }

  /*
   * Diskon nominal.
   */

  if (promo.type === "fixed") {
    discount = Number(promo.value || 0);
  }

  /*
   * Diskon tidak boleh melebihi subtotal.
   */

  discount = Math.min(discount, subtotal);

  return {
    valid: true,

    discount: discount,

    reason: "",
  };
}

/* =========================================
   PROMO DISKON JUMLAH PEMBELIAN
========================================= */

const BULK_DISCOUNT_MIN_QTY = 12;
const BULK_DISCOUNT_RATE = 0.1;

const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
const getCart = () => {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
};
/* =========================================
   PERHITUNGAN HARGA KERANJANG
========================================= */

/* =========================================
   CART PRICING
========================================= */

function calculateCartPricing(cart) {
  const totalQty = cart.reduce(
    (total, item) => total + Number(item.qty || 0),
    0,
  );

  const subtotal = cart.reduce(
    (total, item) =>
      total + (Number(item.price) || 0) * (Number(item.qty) || 0),

    0,
  );

  /* =======================================
     DISKON JUMLAH PEMBELIAN
  ======================================= */

  const discountActive = totalQty >= BULK_DISCOUNT_MIN_QTY;

  const bulkDiscount = discountActive
    ? Math.round(subtotal * BULK_DISCOUNT_RATE)
    : 0;

  /* =======================================
     PROMO CODE
  ======================================= */

  const activePromo = getActivePromo();

  /*
   * Promo dihitung dari subtotal setelah
   * diskon quantity diterapkan.
   */

  const subtotalAfterBulkDiscount = Math.max(0, subtotal - bulkDiscount);

  const promoResult = calculatePromoDiscount(
    subtotalAfterBulkDiscount,
    activePromo,
  );

  const promoDiscount = promoResult.valid ? promoResult.discount : 0;

  /* =======================================
     TOTAL
  ======================================= */

  const total = Math.max(
    0,

    subtotal - bulkDiscount - promoDiscount,
  );

  return {
    totalQty,

    subtotal,

    /*
     * Kompatibilitas dengan sistem lama.
     */

    discount: bulkDiscount,

    discountActive,

    /*
     * Detail diskon quantity.
     */

    bulkDiscount,

    /*
     * Detail promo.
     */

    activePromo,

    promoValid: promoResult.valid,

    promoReason: promoResult.reason,

    promoDiscount,

    total,
  };
}

/* =========================================
   HAMPIR DAPAT DISKON
========================================= */

function getBulkDiscountProgress(cart) {
  const pricing = calculateCartPricing(cart);

  const target = BULK_DISCOUNT_MIN_QTY;
  const current = pricing.totalQty;

  const remaining = Math.max(0, target - current);

  const progress = Math.min(100, Math.round((current / target) * 100));

  return {
    current,
    target,
    remaining,
    progress,
    active: pricing.discountActive,
    discount: pricing.discount,
  };
}

const saveCart = (c) => {
  localStorage.setItem(CART_KEY, JSON.stringify(c));
  updateCartUI();
};

function updateCartUI() {
  const cart = getCart();
  const pricing = calculateCartPricing(cart);

  document.querySelectorAll("[data-cart-count]").forEach((e) => {
    e.textContent = pricing.totalQty;
  });

  document.querySelectorAll("[data-cart-total]").forEach((e) => {
    e.textContent = rupiah(pricing.total);
  });
}
/* =========================================
   DIKA SNACK — PRODUCT STOCK STATUS
========================================= */

function getProductStockStatus(product) {
  /*
   * Jika stock belum ditambahkan pada produk,
   * anggap produk masih tersedia.
   */
  const stock = Number.isFinite(Number(product.stock))
    ? Number(product.stock)
    : null;

  /*
   * Tidak menggunakan sistem stok.
   */
  if (stock === null) {
    return {
      type: "available",
      label: "Tersedia",
      icon: "fa-circle-check",
      stock: null,
    };
  }

  /*
   * Produk habis.
   */
  if (stock <= 0) {
    return {
      type: "out",
      label: "Habis",
      icon: "fa-circle-xmark",
      stock: 0,
    };
  }

  /*
   * Stok sedikit.
   */
  if (stock <= 5) {
    return {
      type: "low",
      label: `Tersisa ${stock}`,
      icon: "fa-fire",
      stock: stock,
    };
  }

  /*
   * Stok masih tersedia.
   */
  return {
    type: "available",

    label: "Tersedia",

    icon: "fa-circle-check",

    stock: stock,
  };
}
/* =========================================
   DIKA SNACK — PRODUCT CARD
========================================= */

function productCard(p) {
  const stockStatus = getProductStockStatus(p);

  const isOutOfStock = stockStatus.type === "out";

  const bestsellerBadge = p.bestseller
    ? `
                <span class="
                    product-badge
                    bestseller
                ">
                    <i class="
                        fa-solid
                        fa-star
                    "></i>

                    Best Seller
                </span>
            `
    : "";

  return `

        <article class="
            product-card
            ${isOutOfStock ? "product-out-of-stock" : ""}
        ">


            <div class="product-image-wrap">

                <img
                    class="product-image"
                    src="${p.image}"
                    alt="${p.name}"
                    data-lightbox="${p.image}"
                    loading="lazy"
                >


                <div class="product-badges">

                    ${bestsellerBadge}

                </div>

            </div>


            <div class="product-body">


                <h3>
                    ${p.name}
                </h3>


                <p>
                    ${p.description}
                </p>


                <div class="variants">

                    ${p.variants
      .map(
        (v) => `
                                <span class="chip">
                                    ${v}
                                </span>
                            `,
      )
      .join("")}

                </div>


                <div class="product-price-stock">


                    <div class="price">

                        ${rupiah(p.price)}

                    </div>


                    <div class="product-stock-group">

    <div class="
        product-stock
        ${stockStatus.type}
    ">

        <i class="
            fa-solid
            ${stockStatus.icon}
        "></i>

        <span>
            ${stockStatus.label}
        </span>

    </div>


    ${stockStatus.type === "low"
      ? `
                <div class="product-almost-sold">

                    <i class="
                        fa-solid
                        fa-bolt
                    "></i>

                    <span>
                        Hampir habis!
                    </span>

                </div>
            `
      : ""
    }

</div>


                </div>


                <a
                    class="
                        btn
                        btn-primary
                        btn-block
                        ${isOutOfStock ? "disabled" : ""}
                    "

                    href="${isOutOfStock
      ? "#"
      : `detail.html?id=${encodeURIComponent(p.id)}`
    }"

                    ${isOutOfStock
      ? `
                                aria-disabled="true"
                                tabindex="-1"
                            `
      : ""
    }
                >

                    <i class="
                        fa-solid
                        ${isOutOfStock ? "fa-ban" : "fa-plus"}
                    "></i>


                    ${isOutOfStock ? "Stok Habis" : "Pilih"}

                </a>


            </div>

        </article>

    `;
}
function renderProducts(list = PRODUCTS) {
  const grid = document.getElementById("productGrid");
  if (!grid) return;
  grid.innerHTML = list.length
    ? list.map(productCard).join("")
    : `<div class="empty" style="grid-column:1/-1"><i class="fa-solid fa-box-open"></i><h3>Produk tidak ditemukan</h3><p>Coba gunakan kata pencarian atau kategori lain.</p></div>`;
  bindLightbox();
}
function initCatalog() {
  const grid = document.getElementById("productGrid");
  if (!grid) return;

  renderProducts();

  const cat = document.getElementById("categoryFilter");
  const search = document.getElementById("searchInput");

  if (cat) {
    [...new Set(PRODUCTS.map((p) => p.category))].forEach((c) => {
      cat.insertAdjacentHTML("beforeend", `<option value="${c}">${c}</option>`);
    });
  }

  const filter = () => {
    const query = search?.value || "";
    const category = cat?.value || "all";

    const results = smartSearchProducts(query, category);

    renderProducts(results);
  };

  search?.addEventListener("input", filter);
  cat?.addEventListener("change", filter);
}

/* =========================================
   DIKA SNACK — DETAIL PRODUK
   + COCOK JUGA DENGAN
========================================= */

function initDetail() {
  const holder = document.getElementById("detail");

  if (!holder) {
    return;
  }

  /*
   * Ambil ID produk dari URL.
   * Contoh:
   * detail.html?id=basreng
   */
  const id = new URLSearchParams(location.search).get("id");

  /*
   * Cari produk berdasarkan ID.
   * Jika ID tidak ditemukan, gunakan produk pertama.
   */
  const p = PRODUCTS.find((x) => x.id === id) || PRODUCTS[0];

  /*
   * Render detail produk utama.
   */
  holder.innerHTML = `
        <section class="detail-card">

            <img
                src="${p.image}"
                alt="${p.name}"
                data-lightbox="${p.image}"
            >

            <div class="detail-info">

                <span class="eyebrow">
                    ${p.category.toUpperCase()}
                </span>

                <h1>
                    ${p.name}
                </h1>

                <p class="desc">
                    ${p.description}
                </p>

                <h3>
                    Pilih varian
                </h3>

                <div class="variant-options">

                    ${p.variants
      .map(
        (v, i) => `
                            <label>
                                <input
                                    type="radio"
                                    name="variant"
                                    value="${v}"
                                    ${i === 0 ? "checked" : ""}
                                >
                                <span>
                                    ${v}
                                </span>
                            </label>
                        `,
      )
      .join("")}

                </div>

                <h3>
                    Jumlah
                </h3>

                <div class="qty">

                    <button
                        id="minus"
                        type="button"
                        aria-label="Kurangi jumlah"
                    >
                        −
                    </button>

                    <span id="qty">
                        1
                    </span>

                    <button
                        id="plus"
                        type="button"
                        aria-label="Tambah jumlah"
                    >
                        +
                    </button>

                </div>

                <div
                    class="price"
                    style="font-size:24px;margin-bottom:16px"
                >
                    ${rupiah(p.price)}
                </div>

                <button
                    id="addDetail"
                    type="button"
                    class="btn btn-primary btn-block"
                >
                    <i class="fa-solid fa-cart-plus"></i>
                    Tambahkan ke Keranjang
                </button>

                <p
                    id="addedMsg"
                    class="gallery-note"
                    aria-live="polite"
                ></p>

            </div>

        </section>
    `;

  let qty = 1;
  let toastTimer;

  const qEl = document.getElementById("qty");
  const addedMsg = document.getElementById("addedMsg");

  /*
   * Kurangi jumlah.
   */
  document.getElementById("minus").onclick = () => {
    qty = Math.max(1, qty - 1);

    qEl.textContent = qty;
  };

  /*
   * Tambah jumlah.
   */
  document.getElementById("plus").onclick = () => {
    qty += 1;

    qEl.textContent = qty;
  };

  /*
   * Tambahkan produk utama ke keranjang.
   */
  document.getElementById("addDetail").onclick = () => {
    const selectedVariant = document.querySelector(
      'input[name="variant"]:checked',
    );

    const variant = selectedVariant
      ? selectedVariant.value
      : "";

    const cart = getCart();

    const existing = cart.find(
      (item) =>
        item.id === p.id &&
        item.variant === variant,
    );

    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({
        id: p.id,
        name: p.name,
        variant,
        qty,
        price: p.price,
        image: p.image,
      });
    }

    saveCart(cart);

    clearTimeout(toastTimer);

    addedMsg.innerHTML = `
        <i class="fa-solid fa-circle-check"></i>
        <span>
            ${p.name} (${variant}) ditambahkan ke keranjang.
        </span>
    `;

    addedMsg.classList.remove("show");

    requestAnimationFrame(() => {
      addedMsg.classList.add("show");
    });

    toastTimer = setTimeout(() => {
      addedMsg.classList.remove("show");
    }, 3000);
  };

  /*
   * Aktifkan lightbox produk.
   */
  bindLightbox();

  /*
   * Render produk cross-selling.
   */
  initRelatedProducts(p);
}


/* =========================================
   COCOK JUGA DENGAN
   Cross-selling produk
========================================= */

function initRelatedProducts(currentProduct) {
  const section = document.getElementById("relatedProducts");
  const list = document.getElementById("relatedProductsList");
  const title = document.getElementById("relatedProductsTitle");
  const subtitle = document.getElementById("relatedProductsSubtitle");

  /*
   * Pastikan elemen rekomendasi tersedia.
   */
  if (!section || !list || !currentProduct) {
    return;
  }

  /*
   * Ambil produk lain.
   * Produk yang sedang dilihat tidak boleh muncul
   * sebagai rekomendasi untuk dirinya sendiri.
   */
  const relatedProducts = PRODUCTS
    .filter((product) => product.id !== currentProduct.id)
    .filter((product) => {
      const stockStatus = getProductStockStatus(product);

      return stockStatus.type !== "out";
    })
    .slice(0, 4);

  /*
   * Jika tidak ada produk lain,
   * sembunyikan seluruh bagian cross-selling.
   */
  if (!relatedProducts.length) {
    section.hidden = true;
    return;
  }

  /*
   * Tampilkan section rekomendasi.
   */
  section.hidden = false;

  /*
   * Judul dibuat kontekstual dengan produk
   * yang sedang dibuka.
   */
  title.textContent = "Cocok Juga Dengan...";

  subtitle.textContent =
    `Lagi lihat ${currentProduct.name}? Cocok juga buat nemenin 👇`;

  /*
   * Render setiap produk rekomendasi.
   */
  list.innerHTML = relatedProducts
    .map((product) => {
      const stockStatus = getProductStockStatus(product);

      const isOutOfStock =
        stockStatus.type === "out";

      return `
        <article
            class="related-product-item"
            data-related-product-id="${product.id}"
        >

            <img
                class="related-product-image"
                src="${product.image}"
                alt="${product.name}"
                loading="lazy"
            >

            <div class="related-product-content">

                <div class="related-product-info">

                    <strong class="related-product-name">
                        ${product.name}
                    </strong>

                    <span class="related-product-category">
                        ${product.category || "Jajanan"}
                    </span>

                    <span class="related-product-price">
                        ${rupiah(product.price)}
                    </span>

                </div>

                <button
                    type="button"
                    class="related-product-add"
                    data-related-add="${product.id}"
                    ${isOutOfStock ? "disabled" : ""}
                >
                    <i
                        class="fa-solid
                        ${isOutOfStock
          ? "fa-ban"
          : "fa-plus"}"
                    ></i>

                    ${isOutOfStock
          ? "Habis"
          : "Tambah"
        }
                </button>

            </div>

        </article>
      `;
    })
    .join("");

  /*
   * Gunakan event delegation agar semua tombol
   * rekomendasi dapat ditangani dengan satu listener.
   */
  list.addEventListener("click", (event) => {
    const button = event.target.closest(
      "[data-related-add]",
    );

    if (!button || button.disabled) {
      return;
    }

    const productId =
      button.dataset.relatedAdd;

    const product = PRODUCTS.find(
      (item) => item.id === productId,
    );

    if (!product) {
      return;
    }

    addRelatedProductToCart(
      product,
      button,
    );
  });
}


/* =========================================
   TAMBAH PRODUK CROSS-SELLING
========================================= */

function addRelatedProductToCart(
  product,
  button,
) {
  /*
   * Ambil varian pertama sebagai varian default.
   * Karena tombol "Tambah" berada di halaman
   * rekomendasi dan tidak membuka pemilihan varian.
   */
  const variant =
    Array.isArray(product.variants) &&
      product.variants.length
      ? product.variants[0]
      : "";

  /*
   * Ambil isi keranjang terbaru.
   */
  const cart = getCart();

  /*
   * Cek apakah produk dengan varian yang sama
   * sudah ada di keranjang.
   */
  const existing = cart.find(
    (item) =>
      item.id === product.id &&
      item.variant === variant,
  );

  /*
   * Jika sudah ada, tambahkan satu jumlah.
   */
  if (existing) {
    existing.qty =
      Number(existing.qty || 0) + 1;
  } else {
    /*
     * Jika belum ada, buat item baru.
     */
    cart.push({
      id: product.id,
      name: product.name,
      variant,
      qty: 1,
      price: Number(product.price || 0),
      image: product.image || "",
    });
  }

  /*
   * Gunakan sistem saveCart yang sudah ada
   * agar badge dan total keranjang ikut diperbarui.
   */
  saveCart(cart);

  /*
   * Berikan feedback visual singkat.
   */
  const originalHTML =
    button.innerHTML;

  button.innerHTML = `
        <i class="fa-solid fa-check"></i>
        Ditambah
    `;

  button.classList.add("is-added");
  button.disabled = true;

  /*
   * Kembalikan tombol ke keadaan awal
   * setelah beberapa saat.
   */
  setTimeout(() => {
    button.innerHTML =
      originalHTML;

    button.classList.remove(
      "is-added",
    );

    button.disabled = false;
  }, 1400);
}

/* =========================================
   APPLY PROMO
========================================= */

function applyDikaPromo() {
  const input = document.getElementById("promoCodeInput");

  const feedback = document.getElementById("promoFeedback");

  if (!input) {
    return;
  }

  const code = input.value.trim().toUpperCase();

  /*
   * Input kosong.
   */

  if (!code) {
    if (feedback) {
      feedback.className = "promo-feedback error";

      feedback.innerHTML = `

        <i class="
          fa-solid
          fa-circle-exclamation
        "></i>

        <span>
          Masukkan kode promo terlebih dahulu.
        </span>

      `;
    }

    return;
  }

  /*
   * Cari promo.
   */

  const promo = PROMOS.find((item) => item.code === code);

  /*
   * Promo tidak ditemukan.
   */

  if (!promo) {
    removeActivePromoCode();

    if (feedback) {
      feedback.className = "promo-feedback error";

      feedback.innerHTML = `

        <i class="
          fa-solid
          fa-circle-xmark
        "></i>

        <span>
          Kode promo tidak ditemukan.
        </span>

      `;
    }

    return;
  }

  /*
   * Ambil subtotal keranjang.
   */

  const cart = getCart();

  const subtotal = cart.reduce(
    (total, item) => total + Number(item.price || 0) * Number(item.qty || 0),

    0,
  );

  /*
   * Validasi minimum pembelian.
   */

  if (subtotal < Number(promo.minPurchase || 0)) {
    removeActivePromoCode();

    if (feedback) {
      feedback.className = "promo-feedback error";

      feedback.innerHTML = `

        <i class="
          fa-solid
          fa-circle-exclamation
        "></i>

        <span>

          Minimal belanja
          ${rupiah(promo.minPurchase)}

          untuk menggunakan
          ${promo.code}.

        </span>

      `;
    }

    return;
  }

  /*
   * Simpan promo.
   */

  saveActivePromoCode(promo.code);

  /*
   * Render ulang supaya:
   * - Diskon berubah
   * - Total berubah
   * - Status promo tampil
   */

  renderCart();

  updateCartUI();
}
function renderCart() {
  const root = document.getElementById("cartPage");

  if (!root) return;

  const cart = getCart();

  /* =========================================
     CART KOSONG
  ========================================= */

  /* =========================================
   CART KOSONG
========================================= */

  if (!cart.length) {
    root.innerHTML = `
    <section class="dika-cart-empty">

      <!-- Visual utama empty state -->
      <div
        class="dika-cart-empty-visual"
        aria-hidden="true"
      >
        <div class="dika-cart-empty-glow"></div>

        <div class="dika-cart-empty-icon">
          <i class="fa-solid fa-basket-shopping"></i>
        </div>

        <span class="dika-cart-empty-dot dika-cart-empty-dot-one"></span>
        <span class="dika-cart-empty-dot dika-cart-empty-dot-two"></span>
        <span class="dika-cart-empty-dot dika-cart-empty-dot-three"></span>
      </div>


      <!-- Konten empty state -->
      <div class="dika-cart-empty-content">

        <span class="dika-cart-empty-eyebrow">
          <i class="fa-solid fa-bag-shopping"></i>
          KERANJANG BELANJA
        </span>


        <h2 class="dika-cart-empty-title">
          Keranjangmu masih kosong
        </h2>


        <p class="dika-cart-empty-description">
          Belum ada camilan yang masuk ke keranjang.
          Yuk pilih jajanan favoritmu dan mulai
          bikin momen ngemil jadi lebih seru! 😋
        </p>


        <!-- Tombol utama -->
        <a
          href="index.html#produk"
          class="dika-cart-empty-primary"
        >
          <span>
            <i class="fa-solid fa-store"></i>
            Mulai Belanja
          </span>

          <i class="fa-solid fa-arrow-right"></i>
        </a>


        <!-- Tombol alternatif -->
        <a
          href="index.html"
          class="dika-cart-empty-secondary"
        >
          <i class="fa-solid fa-house"></i>
          Kembali ke Beranda
        </a>

      </div>


      <!-- Informasi kecil di bagian bawah -->
      <div class="dika-cart-empty-benefits">

        <div class="dika-cart-empty-benefit">
          <div class="dika-cart-empty-benefit-icon">
            <i class="fa-solid fa-cookie-bite"></i>
          </div>

          <div>
            <strong>
              Banyak Pilihan
            </strong>

            <span>
              Snack favorit untukmu
            </span>
          </div>
        </div>


        <div class="dika-cart-empty-benefit">
          <div class="dika-cart-empty-benefit-icon">
            <i class="fa-solid fa-tags"></i>
          </div>

          <div>
            <strong>
              Harga Bersahabat
            </strong>

            <span>
              Cocok untuk berbagai budget
            </span>
          </div>
        </div>


        <div class="dika-cart-empty-benefit">
          <div class="dika-cart-empty-benefit-icon">
            <i class="fa-solid fa-heart"></i>
          </div>

          <div>
            <strong>
              Pesan dengan Mudah
            </strong>

            <span>
              Tinggal pilih dan pesan
            </span>
          </div>
        </div>

      </div>

    </section>
  `;

    return;
  }

  /* =========================================
     PRICING
  ========================================= */

  const pricing = calculateCartPricing(cart);

  /* =========================================
     CART ITEMS
  ========================================= */

  const rows = cart
    .map(
      (i, idx) => `

      <div class="cart-row">

        <img
          src="${i.image}"
          alt="${i.name}"
        >

        <div>

          <h3>
            ${i.name}
          </h3>

          <p>
            Varian:
            <strong>
              ${i.variant}
            </strong>
          </p>

          <p>
            ${rupiah(i.price)}
            ×
            ${i.qty}

            =

            <strong>
              ${rupiah(i.price * i.qty)}
            </strong>
          </p>

        </div>


        <div class="cart-actions">

          <div class="qty">

            <button
              data-minus="${idx}"
              aria-label="Kurangi"
            >
              −
            </button>


            <span>
              ${i.qty}
            </span>


            <button
              data-plus="${idx}"
              aria-label="Tambah"
            >
              +
            </button>

          </div>


          <button
            class="btn btn-danger"
            data-remove="${idx}"
            aria-label="Hapus ${i.name}"
          >
            <i class="fa-solid fa-trash"></i>
          </button>

        </div>

      </div>

    `,
    )
    .join("");

  /* =========================================
     SUMMARY ITEMS
  ========================================= */

  const summaryItems = cart
    .map(
      (i) => `

      <div class="summary-line">

        <span>
          ${i.name}
          ·
          ${i.variant}
          ×
          ${i.qty}
        </span>

        <b>
          ${rupiah(i.price * i.qty)}
        </b>

      </div>

    `,
    )
    .join("");

  /* =========================================
     BULK DISCOUNT
  ========================================= */

  const bulkProgress = getBulkDiscountProgress(cart);

  const discountInfo = bulkProgress.active
    ? `
        <div
          class="
            bulk-discount-card
            bulk-discount-active
          "
        >

          <div class="bulk-discount-top">

            <div class="bulk-discount-icon">
              <i class="fa-solid fa-check"></i>
            </div>


            <div class="bulk-discount-content">

              <div class="bulk-discount-title-row">

                <h3>
                  Diskon 10% Aktif!
                </h3>

                <span class="bulk-discount-badge">
                  AKTIF
                </span>

              </div>


              <p>

                Kamu hemat

                <strong>
                  ${rupiah(bulkProgress.discount)}
                </strong>

                dari pesanan ini 🎉

              </p>

            </div>

          </div>


          <div class="bulk-discount-progress">

            <div class="bulk-discount-progress-info">

              <span>

                ${bulkProgress.current}
                /
                ${bulkProgress.target}

                item

              </span>

              <strong>
                100%
              </strong>

            </div>


            <div class="bulk-discount-progress-track">

              <div
                class="bulk-discount-progress-bar"
                style="width:100%"
              ></div>

            </div>

          </div>


          <div class="bulk-discount-benefit">

            <i class="fa-solid fa-tag"></i>

            <span>

              Potongan

              <strong>
                ${rupiah(bulkProgress.discount)}
              </strong>

              sudah diterapkan otomatis.

            </span>

          </div>

        </div>
      `
    : `
        <div class="bulk-discount-card">

          <div class="bulk-discount-top">

            <div class="bulk-discount-icon">
              <i class="fa-solid fa-tag"></i>
            </div>


            <div class="bulk-discount-content">

              <div class="bulk-discount-title-row">

                <h3>
                  Hampir Dapat Diskon!
                </h3>

                <span class="bulk-discount-badge">
                  10%
                </span>

              </div>


              <p>

                Tinggal

                <strong>
                  ${bulkProgress.remaining} item
                </strong>

                lagi untuk mendapatkan diskon.

              </p>

            </div>

          </div>


          <div class="bulk-discount-progress">

            <div class="bulk-discount-progress-info">

              <span>

                ${bulkProgress.current}
                /
                ${bulkProgress.target}

                item

              </span>


              <strong>
                ${bulkProgress.progress}%
              </strong>

            </div>


            <div class="bulk-discount-progress-track">

              <div
                class="bulk-discount-progress-bar"
                style="
                  width:
                  ${bulkProgress.progress}%
                "
              ></div>

            </div>

          </div>


          <div class="bulk-discount-benefit">

            <i class="fa-solid fa-bolt"></i>

            <span>

              Tambah

              <strong>
                ${bulkProgress.remaining} item
              </strong>

              lagi → hemat 10%

            </span>

          </div>

        </div>
      `;

  /* =========================================
     RENDER CART
  ========================================= */

  root.innerHTML = `

    ${discountInfo}


    <div class="cart-list">

      ${rows}

    </div>


    <aside class="summary-card">

      <h2>
        Ringkasan Pesanan
      </h2>


      ${summaryItems}


      <!-- ===============================
           VOUCHER / KODE PROMO
      ================================ -->

      <div class="promo-card">


        <div class="promo-card-header">

          <div class="promo-icon">
            <i class="fa-solid fa-ticket"></i>
          </div>


          <div>

            <strong>
              Punya kode promo?
            </strong>

            <span>
              Masukkan kode promo untuk mendapatkan diskon.
            </span>

          </div>

        </div>


        <div class="promo-input-group">

          <input
            type="text"
            id="promoCodeInput"
            placeholder="Masukan Voucher..."
            value="${pricing.activePromo
      ? pricing.activePromo.code
      : getActivePromoCode()
    }"
            autocomplete="off"
            maxlength="30"
          >


          <button
            type="button"
            id="applyPromo"
            class="promo-apply-btn"
          >
            Pakai
          </button>

        </div>


        <div
          id="promoFeedback"
          class="
            promo-feedback
            ${pricing.activePromo && pricing.promoValid
      ? "success"
      : getActivePromoCode()
        ? "error"
        : ""
    }
          "
        >

          ${pricing.activePromo && pricing.promoValid
      ? `

      <i class="
        fa-solid
        fa-circle-check
      "></i>

      <span>

        ${pricing.activePromo.code}
        berhasil digunakan —

        ${pricing.activePromo.label}

      </span>


      <button
        type="button"
        id="removePromo"
        class="promo-remove-btn"
        aria-label="Hapus promo"
      >
        <i class="
          fa-solid
          fa-xmark
        "></i>
      </button>

    `
      : getActivePromoCode()
        ? `

        <i class="
          fa-solid
          fa-circle-exclamation
        "></i>

        <span>

          ${pricing.activePromo
          ? pricing.promoReason
          : "Kode promo tidak ditemukan."
        }

        </span>


        <button
          type="button"
          id="removePromo"
          class="promo-remove-btn"
          aria-label="Hapus promo"
        >
          <i class="
            fa-solid
            fa-xmark
          "></i>
        </button>

      `
        : ""
    }

        </div>

      </div>


      <!-- ===============================
           SUBTOTAL
      ================================ -->

      <div
        class="
          summary-line
          summary-subtotal
        "
      >

        <span>
          Subtotal
        </span>

        <b>
          ${rupiah(pricing.subtotal)}
        </b>

      </div>


      <!-- ===============================
           DISKON JUMLAH ITEM
      ================================ -->

      ${pricing.discountActive
      ? `

            <div
              class="
                summary-line
                summary-discount
              "
            >

              <span>

                <i class="
                  fa-solid
                  fa-tag
                "></i>

                Diskon 10%

              </span>

              <b>

                -${rupiah(pricing.discount)}

              </b>

            </div>

          `
      : ""
    }


      <!-- ===============================
           DISKON VOUCHER
      ================================ -->

      ${pricing.promoValid
      ? `

            <div
              class="
                summary-line
                summary-promo-discount
              "
            >

              <span>

                <i class="
                  fa-solid
                  fa-ticket
                "></i>

                Voucher
                ${pricing.activePromo.code}

              </span>

              <b>

                -${rupiah(pricing.promoDiscount)}

              </b>

            </div>

          `
      : ""
    }


      <!-- ===============================
           TOTAL
      ================================ -->

      <div
        class="
          summary-line
          summary-total
        "
      >

        <span>
          Total
        </span>

        <b>
          ${rupiah(pricing.total)}
        </b>

      </div>


      <button
        id="waOrder"
        class="
          btn
          btn-primary
          btn-block
        "
        style="margin-top:15px"
      >

        <i class="
          fa-brands
          fa-whatsapp
        "></i>

        Pesan via WhatsApp

      </button>


      <button
        id="clearCart"
        class="
          btn
          btn-secondary
          btn-block
        "
        style="margin-top:8px"
      >

        Kosongkan Keranjang

      </button>

    </aside>

  `;

  /* =========================================
     QUANTITY MINUS
  ========================================= */

  root.querySelectorAll("[data-minus]").forEach((button) => {
    button.onclick = () => {
      changeQty(Number(button.dataset.minus), -1);
    };
  });

  /* =========================================
     QUANTITY PLUS
  ========================================= */

  root.querySelectorAll("[data-plus]").forEach((button) => {
    button.onclick = () => {
      changeQty(Number(button.dataset.plus), 1);
    };
  });

  /* =========================================
     REMOVE ITEM
  ========================================= */

  root.querySelectorAll("[data-remove]").forEach((button) => {
    button.onclick = () => {
      const currentCart = getCart();

      currentCart.splice(Number(button.dataset.remove), 1);

      saveCart(currentCart);

      renderCart();
    };
  });

  /* =========================================
     APPLY PROMO
  ========================================= */

  document
    .getElementById("applyPromo")
    ?.addEventListener("click", applyDikaPromo);

  document
    .getElementById("promoCodeInput")
    ?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();

        applyDikaPromo();
      }
    });

  /* =========================================
     REMOVE PROMO
  ========================================= */

  document.getElementById("removePromo")?.addEventListener("click", () => {
    removeActivePromoCode();

    renderCart();

    updateCartUI();
  });

  /* =========================================
     CLEAR CART
  ========================================= */

  document.getElementById("clearCart")?.addEventListener("click", () => {
    saveCart([]);

    removeActivePromoCode();

    renderCart();

    updateCartUI();
  });

  /* =========================================
     WHATSAPP
  ========================================= */

  document.getElementById("waOrder")?.addEventListener("click", sendWhatsApp);
}
function changeQty(index, delta) {
  const c = getCart();
  c[index].qty = Math.max(1, c[index].qty + delta);
  saveCart(c);
  renderCart();
}
function sendWhatsApp() {
  const cart = getCart();

  if (!cart.length) return;

  const pricing = calculateCartPricing(cart);

  /*
   * =========================================
   * SIMPAN RIWAYAT PESANAN
   * =========================================
   */

  let savedOrder = null;

  if (typeof saveDikaOrderToHistory === "function") {
    savedOrder = saveDikaOrderToHistory(cart);
  }

  /*
   * =========================================
   * BUAT PESAN WHATSAPP
   * =========================================
   */

  let msg =
    "Halo Dika, saya ingin melakukan pemesanan melalui DikaSnack.%0A%0A";

  cart.forEach((i, n) => {
    msg +=
      `${n + 1}. ${i.name}%0A` +
      `   Varian: ${i.variant}%0A` +
      `   Jumlah: ${i.qty}%0A` +
      `   Harga Satuan: ${rupiah(i.price)}%0A` +
      `   Subtotal: ${rupiah(i.price * i.qty)}%0A%0A`;
  });

  /*
   * =========================================
   * RINGKASAN HARGA
   * =========================================
   */

  msg += `SUBTOTAL: ${rupiah(pricing.subtotal)}%0A`;

  if (pricing.discountActive) {
    msg += `DISKON 10%: -${rupiah(pricing.discount)}%0A`;
  }

  msg += `TOTAL PESANAN: ${rupiah(pricing.total)}%0A%0A`;

  /*
   * =========================================
   * NOMOR PESANAN
   * =========================================
   */

  if (savedOrder?.id) {
    msg += `NOMOR PESANAN: ${savedOrder.id}%0A%0A`;
  }

  msg +=
    "Mohon dibantu untuk mengonfirmasi " +
    "ketersediaan produk dan detail pesanan saya.%0A";

  msg +=
    "Setelah dikonfirmasi, saya siap melanjutkan " +
    "proses pembayarannya.%0A%0A";

  msg += "Terima kasih atas pelayanan DikaSnack. 🙏";

  /*
   * =========================================
   * REDIRECT WHATSAPP
   * =========================================
   */

  if (
    window.DikaStoreHours &&
    !window.DikaStoreHours.requireOpen()
  ) {
    return;
  }

  location.href = `https://wa.me/6285706800428?text=${msg}`;
}
function bindLightbox() {
  document.querySelectorAll("[data-lightbox]").forEach(
    (img) =>
    (img.onclick = () => {
      const box = document.createElement("div");
      box.className = "lightbox";
      box.innerHTML = `<button aria-label="Tutup"><i class="fa-solid fa-xmark"></i></button><img src="${img.dataset.lightbox}" alt="${img.alt}">`;
      box.onclick = (e) => {
        if (e.target === box || e.target.closest("button")) box.remove();
      };
      document.body.appendChild(box);
    }),
  );
}

/* =========================================
   DIKA SNACK — PO / REQUEST JAJANAN
========================================= */

const DIKA_PO_WHATSAPP = "6285706800428";

/* =========================================
   CREATE PO MODAL
========================================= */

function createDikaPOModal() {
  if (document.getElementById("dikaPOModal")) return;

  const modal = document.createElement("div");

  modal.id = "dikaPOModal";
  modal.className = "dika-po-modal-overlay";

  modal.innerHTML = `
        <div
            class="dika-po-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dikaPOModalTitle"
        >

            <div class="dika-po-modal-head">

                <div>
                    <span class="eyebrow">
                        REQUEST / PO
                    </span>

                    <h2 id="dikaPOModalTitle">
                        Jajanan apa yang kamu cari?
                    </h2>

                    <p>
                        Isi sedikit detailnya, nanti kami bantu
                        cek ketersediaannya. 😊
                    </p>
                </div>

                <button
                    type="button"
                    class="dika-po-modal-close"
                    id="dikaPOClose"
                    aria-label="Tutup"
                >
                    <i class="fa-solid fa-xmark"></i>
                </button>

            </div>


            <form
                class="dika-po-form"
                id="dikaPOForm"
            >

                <div class="dika-po-form-field">

                    <label for="dikaPOName">
                        Nama / Panggilan
                    </label>

                    <input
                        type="text"
                        id="dikaPOName"
                        placeholder="Contoh: Dika"
                        autocomplete="name"
                        required
                    >

                </div>


                <div class="dika-po-form-field">

                    <label for="dikaPOProduct">
                        Jajanan yang ingin di-PO
                    </label>

                    <input
                        type="text"
                        id="dikaPOProduct"
                        placeholder="Contoh: Makaroni, keripik, basreng..."
                        required
                    >

                </div>


                <div class="dika-po-form-row">

                    <div class="dika-po-form-field">

                        <label for="dikaPOVariant">
                            Varian
                            <span>(opsional)</span>
                        </label>

                        <input
                            type="text"
                            id="dikaPOVariant"
                            placeholder="Contoh: Pedas"
                        >

                    </div>


                    <div class="dika-po-form-field">

                        <label for="dikaPOQuantity">
                            Jumlah
                        </label>

                        <input
                            type="number"
                            id="dikaPOQuantity"
                            min="1"
                            value="1"
                            required
                        >

                    </div>

                </div>


                <div class="dika-po-form-field">

                    <label for="dikaPONote">
                        Catatan
                        <span>(opsional)</span>
                    </label>

                    <textarea
                        id="dikaPONote"
                        rows="3"
                        placeholder="Misalnya ukuran, rasa, atau permintaan lainnya..."
                    ></textarea>

                </div>


                <button
                    type="submit"
                    class="btn btn-primary btn-block dika-po-submit"
                >
                    <i class="fa-brands fa-whatsapp"></i>
                    Lanjut ke WhatsApp
                </button>

                <p class="dika-po-modal-note">
                    Request akan dikirim ke WhatsApp Dika Snack
                    untuk dicek dan dikonfirmasi.
                </p>

            </form>

        </div>
    `;

  document.body.appendChild(modal);

  /* Close button */

  document
    .getElementById("dikaPOClose")
    ?.addEventListener("click", closeDikaPOModal);

  /* Click outside */

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeDikaPOModal();
    }
  });

  /* Form */

  document
    .getElementById("dikaPOForm")
    ?.addEventListener("submit", submitDikaPO);

  /* ESC */

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("show")) {
      closeDikaPOModal();
    }
  });
}

/* =========================================
   OPEN
========================================= */

function openDikaPOModal() {
  createDikaPOModal();

  const modal = document.getElementById("dikaPOModal");

  if (!modal) return;

  modal.classList.add("show");

  document.body.style.overflow = "hidden";

  setTimeout(() => {
    document.getElementById("dikaPOName")?.focus();
  }, 150);
}

/* =========================================
   CLOSE
========================================= */

function closeDikaPOModal() {
  const modal = document.getElementById("dikaPOModal");

  if (!modal) return;

  modal.classList.remove("show");

  document.body.style.overflow = "";
}

/* =========================================
   SUBMIT
========================================= */

function submitDikaPO(event) {
  event.preventDefault();

  const name = document.getElementById("dikaPOName")?.value.trim();

  const product = document.getElementById("dikaPOProduct")?.value.trim();

  const variant = document.getElementById("dikaPOVariant")?.value.trim();

  const quantity = document.getElementById("dikaPOQuantity")?.value.trim();

  const note = document.getElementById("dikaPONote")?.value.trim();

  if (!name || !product || !quantity) {
    return;
  }

  let message = `Halo Dika Snack! 👋

Saya ingin request / PO jajanan yang belum tersedia di katalog.

📋 *Detail Request*
Nama: ${name}
Jajanan: ${product}`;

  if (variant) {
    message += `
Varian: ${variant}`;
  }

  message += `
Jumlah: ${quantity}`;

  if (note) {
    message += `
Catatan: ${note}`;
  }

  message += `

Mohon dibantu untuk mengecek ketersediaan dan estimasi harganya ya. 😊

Kalau produknya tersedia, saya siap melanjutkan pesanannya.

Terima kasih, Dika Snack! 🙏`;

  if (
    window.DikaStoreHours &&
    !window.DikaStoreHours.requireOpen()
  ) {
    return;
  }

  const whatsappURL = `https://wa.me/${DIKA_PO_WHATSAPP}?text=${encodeURIComponent(message)}`;

  window.location.href = whatsappURL;
}

/* ================================
   DIKA SNACK — IMAGE AD SYSTEM
================================ */

const DIKA_ADS = [
  "assets/img/data/dikasnack-ads-basreng.jpeg",
  "assets/img/data/dikasnack-ads-mie-gulung.jpeg",
];

// Jeda kemunculan iklan secara acak.
// Saat ini 3–7 menit.
const DIKA_AD_MIN_DELAY = 1 * 60 * 1000;
const DIKA_AD_MAX_DELAY = 3 * 60 * 1000;

// Durasi iklan hanya memiliki 2 kemungkinan:
// 15 detik atau 30 detik.
const DIKA_AD_DURATIONS = [15, 30];

let dikaAdLastIndex = -1;

let dikaAdTimer = null;
let dikaAdCountdownTimer = null;

// Durasi yang sedang digunakan oleh iklan aktif.
let dikaAdDuration = 15;
let dikaAdRemaining = 15;

/* ================================
   RANDOM DURASI IKLAN
================================ */

function getRandomDikaAdDuration() {
  const randomIndex = Math.floor(Math.random() * DIKA_AD_DURATIONS.length);

  return DIKA_AD_DURATIONS[randomIndex];
}

/* ================================
   BUAT OVERLAY IKLAN
================================ */

function createDikaAd() {
  // Jangan membuat overlay dua kali.
  if (document.getElementById("dikaAdOverlay")) return;

  const overlay = document.createElement("div");

  overlay.id = "dikaAdOverlay";
  overlay.className = "dika-ad-overlay";

  overlay.innerHTML = `
    <div class="dika-ad-container">

      <button
        type="button"
        class="dika-ad-close"
        id="dikaAdClose"
        aria-label="Reset durasi iklan"
      >
        <i class="fa-solid fa-xmark"></i>
      </button>

      <img
        id="dikaAdImage"
        class="dika-ad-image"
        src=""
        alt="Iklan Dika Snack"
      >

      <div
        id="dikaAdCountdown"
        class="dika-ad-countdown"
      >
        15s
      </div>

    </div>
  `;

  document.body.appendChild(overlay);

  const closeButton = document.getElementById("dikaAdClose");

  if (closeButton) {
    closeButton.addEventListener("click", resetDikaAdCountdown);
  }
}

/* ================================
   RANDOM GAMBAR IKLAN
================================ */

function getRandomDikaAd() {
  if (!DIKA_ADS.length) return "";

  let randomIndex;

  do {
    randomIndex = Math.floor(Math.random() * DIKA_ADS.length);
  } while (DIKA_ADS.length > 1 && randomIndex === dikaAdLastIndex);

  dikaAdLastIndex = randomIndex;

  return DIKA_ADS[randomIndex];
}

/* ================================
   TAMPILKAN IKLAN
================================ */

function showDikaAd() {
  createDikaAd();

  const overlay = document.getElementById("dikaAdOverlay");
  const image = document.getElementById("dikaAdImage");
  const countdown = document.getElementById("dikaAdCountdown");

  if (!overlay || !image || !countdown) {
    console.warn("Dika Ad: elemen iklan tidak ditemukan.");
    startDikaAdTimer();
    return;
  }

  // Random gambar.
  image.src = getRandomDikaAd();

  // Random durasi:
  // hanya 15 atau 30 detik.
  dikaAdDuration = getRandomDikaAdDuration();

  // Countdown dimulai dari durasi yang sudah dipilih.
  dikaAdRemaining = dikaAdDuration;

  countdown.textContent = `${dikaAdRemaining}s`;

  // Tampilkan iklan.
  overlay.classList.add("show");

  // Bersihkan timer countdown sebelumnya.
  clearInterval(dikaAdCountdownTimer);

  // Mulai countdown.
  dikaAdCountdownTimer = setInterval(() => {
    dikaAdRemaining--;

    countdown.textContent = `${dikaAdRemaining}s`;

    if (dikaAdRemaining <= 0) {
      finishDikaAd();
    }
  }, 1000);
}

/* ================================
   RESET COUNTDOWN
================================ */

function resetDikaAdCountdown() {
  const countdown = document.getElementById("dikaAdCountdown");

  if (!countdown) return;

  // Kembali ke DURASI IKLAN YANG SEDANG AKTIF.
  // Tidak melakukan random ulang.
  dikaAdRemaining = dikaAdDuration;

  countdown.textContent = `${dikaAdRemaining}s`;

  clearInterval(dikaAdCountdownTimer);

  dikaAdCountdownTimer = setInterval(() => {
    dikaAdRemaining--;

    countdown.textContent = `${dikaAdRemaining}s`;

    if (dikaAdRemaining <= 0) {
      finishDikaAd();
    }
  }, 1000);
}

/* ================================
   SELESAIKAN IKLAN
================================ */

function finishDikaAd() {
  clearInterval(dikaAdCountdownTimer);

  dikaAdCountdownTimer = null;

  const overlay = document.getElementById("dikaAdOverlay");

  if (overlay) {
    overlay.classList.remove("show");
  }

  // Jadwalkan iklan berikutnya
  // dengan delay acak baru.
  startDikaAdTimer();
}

/* ================================
   TIMER KEMUNCULAN IKLAN
================================ */

function startDikaAdTimer() {
  clearTimeout(dikaAdTimer);

  const randomDelay =
    Math.floor(Math.random() * (DIKA_AD_MAX_DELAY - DIKA_AD_MIN_DELAY + 1)) +
    DIKA_AD_MIN_DELAY;

  dikaAdTimer = setTimeout(() => {
    showDikaAd();
  }, randomDelay);
}

/* =========================================
   DIKA SNACK — SMART SEARCH
========================================= */

/**
 * Normalisasi teks agar pencarian lebih fleksibel.
 * Contoh:
 * "  BASRENG!!! " → "basreng"
 * "Mie-Gulung"   → "mie gulung"
 */
function normalizeSearchText(text = "") {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Menghitung kemiripan dua kata menggunakan
 * Levenshtein Distance.
 */
function levenshteinDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix = Array.from({ length: b.length + 1 }, () =>
    Array(a.length + 1).fill(0),
  );

  for (let i = 0; i <= b.length; i++) {
    matrix[i][0] = i;
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      const cost = b[i - 1] === a[j - 1] ? 0 : 1;

      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }

  return matrix[b.length][a.length];
}

/**
 * Mengecek apakah sebuah kata memiliki
 * kemiripan yang cukup dengan query.
 */
function isSimilarWord(queryWord, targetWord) {
  if (!queryWord || !targetWord) return false;

  // Sama persis
  if (queryWord === targetWord) return true;

  // Salah satu merupakan bagian dari yang lain
  if (
    queryWord.length >= 3 &&
    (targetWord.includes(queryWord) || queryWord.includes(targetWord))
  ) {
    return true;
  }

  // Jangan terlalu longgar untuk kata pendek.
  if (queryWord.length <= 3) return false;

  const distance = levenshteinDistance(queryWord, targetWord);

  let allowedDistance = 1;

  if (queryWord.length >= 7) {
    allowedDistance = 2;
  }

  return distance <= allowedDistance;
}

/**
 * Menghitung skor relevansi sebuah produk.
 *
 * Semakin tinggi skor, semakin relevan hasilnya.
 */
function getSmartSearchScore(product, query) {
  const normalizedQuery = normalizeSearchText(query);

  if (!normalizedQuery) return 0;

  const queryWords = normalizedQuery.split(" ");

  const name = normalizeSearchText(product.name);
  const category = normalizeSearchText(product.category);
  const description = normalizeSearchText(product.description);
  const variants = normalizeSearchText(
    Array.isArray(product.variants) ? product.variants.join(" ") : "",
  );

  const searchableText = [name, category, description, variants].join(" ");

  const searchableWords = searchableText.split(" ");

  let score = 0;

  /* -----------------------------------------
     EXACT PHRASE
  ----------------------------------------- */

  if (name === normalizedQuery) {
    score += 1000;
  }

  if (name.includes(normalizedQuery)) {
    score += 500;
  }

  if (category.includes(normalizedQuery)) {
    score += 250;
  }

  if (variants.includes(normalizedQuery)) {
    score += 200;
  }

  if (description.includes(normalizedQuery)) {
    score += 100;
  }

  /* -----------------------------------------
     PER WORD SEARCH
  ----------------------------------------- */

  queryWords.forEach((queryWord) => {
    if (!queryWord) return;

    let bestWordScore = 0;

    searchableWords.forEach((targetWord) => {
      if (!targetWord) return;

      if (targetWord === queryWord) {
        bestWordScore = Math.max(bestWordScore, 100);
        return;
      }

      if (name.split(" ").includes(targetWord)) {
        if (targetWord.includes(queryWord)) {
          bestWordScore = Math.max(bestWordScore, 85);
        }
      }

      if (targetWord.includes(queryWord)) {
        bestWordScore = Math.max(bestWordScore, 70);
      }

      if (isSimilarWord(queryWord, targetWord)) {
        bestWordScore = Math.max(bestWordScore, 50);
      }
    });

    score += bestWordScore;
  });

  /* -----------------------------------------
     PRIORITAS NAMA PRODUK
  ----------------------------------------- */

  const nameWords = name.split(" ");

  queryWords.forEach((queryWord) => {
    nameWords.forEach((nameWord) => {
      if (nameWord === queryWord) {
        score += 150;
      } else if (nameWord.includes(queryWord)) {
        score += 100;
      } else if (isSimilarWord(queryWord, nameWord)) {
        score += 60;
      }
    });
  });

  return score;
}

/**
 * Smart search utama.
 */
function smartSearchProducts(query, category = "all") {
  const normalizedQuery = normalizeSearchText(query);

  let products = PRODUCTS.filter((product) => {
    return category === "all" || product.category === category;
  });

  // Jika pencarian kosong, tampilkan semua produk.
  if (!normalizedQuery) {
    return products;
  }

  const scoredProducts = products
    .map((product) => ({
      product,
      score: getSmartSearchScore(product, normalizedQuery),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }

      return a.product.name.localeCompare(b.product.name, "id");
    });

  return scoredProducts.map((item) => item.product);
}

/* =========================================
   DIKA SNACK — RANDOM SNACK RECOMMENDER
========================================= */

let dikaRecommendedProduct = null;
let dikaRecommendedHistory = [];

/* =========================================
   RANDOM PRODUCT
========================================= */

function getRandomDikaSnack() {
  if (!Array.isArray(PRODUCTS) || !PRODUCTS.length) {
    return null;
  }

  /*
   * Jika semua produk sudah pernah muncul,
   * reset history agar bisa mulai dari awal.
   */
  if (dikaRecommendedHistory.length >= PRODUCTS.length) {
    dikaRecommendedHistory = [];
  }

  /*
   * Cari produk yang belum muncul
   * dalam sesi rekomendasi ini.
   */
  const availableProducts = PRODUCTS.filter(
    (product) => !dikaRecommendedHistory.includes(product.id),
  );

  /*
   * Fallback jika somehow tidak ada produk.
   */
  if (!availableProducts.length) {
    dikaRecommendedHistory = [];

    return PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
  }

  const randomIndex = Math.floor(Math.random() * availableProducts.length);

  const product = availableProducts[randomIndex];

  /*
   * Simpan ID produk ke history.
   */
  dikaRecommendedHistory.push(product.id);

  return product;
}

/* =========================================
   OPEN MODAL
========================================= */

function openDikaSnackRecommender() {
  const modal = document.getElementById("snackRecommenderModal");

  if (!modal) return;

  modal.classList.add("show");

  modal.setAttribute("aria-hidden", "false");

  document.body.style.overflow = "hidden";

  /*
   * Setiap kali modal pertama dibuka,
   * pilih rekomendasi baru.
   */
  if (!dikaRecommendedProduct) {
    showDikaSnackRecommendation();
  }
}

/* =========================================
   CLOSE MODAL
========================================= */

function closeDikaSnackRecommender() {
  const modal = document.getElementById("snackRecommenderModal");

  if (!modal) return;

  modal.classList.remove("show");

  modal.setAttribute("aria-hidden", "true");

  document.body.style.overflow = "";
}

/* =========================================
   SHOW RECOMMENDATION
========================================= */

function showDikaSnackRecommendation() {
  const result = document.getElementById("snackRecommenderResult");

  const addButton = document.getElementById("snackRecommenderAdd");

  const detailButton = document.getElementById("snackRecommenderDetail");

  if (!result) return;

  const product = getRandomDikaSnack();

  if (!product) {
    result.innerHTML = `
            <div class="snack-recommender-loading">

                <i class="fa-solid fa-box-open"></i>

                <span>
                    Belum ada produk yang bisa direkomendasikan.
                </span>

            </div>
        `;

    if (addButton) {
      addButton.disabled = true;
    }

    return;
  }

  dikaRecommendedProduct = product;

  /*
   * Ambil varian pertama sebagai default.
   */
  const defaultVariant =
    Array.isArray(product.variants) && product.variants.length
      ? product.variants[0]
      : null;

  /*
   * Tampilkan loading sebentar agar efek
   * "random picker" terasa lebih hidup.
   */
  result.innerHTML = `
        <div class="snack-recommender-loading">

            <i class="fa-solid fa-dice"></i>

            <span>
                Memilih jajanan buat kamu...
            </span>

        </div>
    `;

  if (addButton) {
    addButton.disabled = true;
  }

  /*
   * Efek random.
   */
  setTimeout(() => {
    result.innerHTML = `
            <div class="snack-recommender-product">

                <div class="snack-recommender-image-wrap">

                    <img
                        class="snack-recommender-image"
                        src="${product.image}"
                        alt="${product.name}"
                        loading="lazy"
                    >

                    <span
                        class="snack-recommender-product-label"
                    >
                        PILIHAN BUAT KAMU
                    </span>

                </div>


                <p class="snack-recommender-result-title">
                    🎲 Hari ini kamu dapat:
                </p>


                <h3
                    class="snack-recommender-product-name"
                >
                    ${product.name}
                </h3>


                <p
                    class="snack-recommender-product-description"
                >
                    Kayaknya ini saatnya ngemil
                    yang satu ini! 😋
                </p>


                <div
                    class="snack-recommender-product-price"
                >
                    ${rupiah(product.price)}
                </div>

            </div>
        `;

    if (addButton) {
      addButton.disabled = false;
    }

    if (detailButton) {
      detailButton.href = `detail.html?id=${encodeURIComponent(product.id)}`;
    }
  }, 450);
}

/* =========================================
   ADD TO CART
========================================= */

function addRecommendedSnackToCart() {
  if (!dikaRecommendedProduct) return;

  const product = dikaRecommendedProduct;

  const variant =
    Array.isArray(product.variants) && product.variants.length
      ? product.variants[0]
      : "";

  const cart = getCart();

  const existing = cart.find(
    (item) => item.id === product.id && item.variant === variant,
  );

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,

      name: product.name,

      variant: variant,

      qty: 1,

      price: product.price,

      image: product.image,
    });
  }

  saveCart(cart);

  /*
   * Ubah tampilan tombol sebentar sebagai feedback.
   */
  const button = document.getElementById("snackRecommenderAdd");

  if (!button) return;

  const originalHTML = button.innerHTML;

  button.innerHTML = `
        <i class="fa-solid fa-circle-check"></i>
        Ditambahkan!
    `;

  button.disabled = true;

  setTimeout(() => {
    button.innerHTML = originalHTML;

    button.disabled = false;
  }, 1800);
}

/* =========================================
   TRY AGAIN
========================================= */

function tryAnotherDikaSnack() {
  const result = document.getElementById("snackRecommenderResult");

  if (!result) return;

  showDikaSnackRecommendation();
}

/* =========================================
   INITIALIZE
========================================= */

function initDikaSnackRecommender() {
  const openButton = document.getElementById("snackRecommenderOpen");

  const closeButton = document.getElementById("snackRecommenderClose");

  const backdrop = document.getElementById("snackRecommenderBackdrop");

  const againButton = document.getElementById("snackRecommenderAgain");

  const addButton = document.getElementById("snackRecommenderAdd");

  /*
   * Open
   */
  openButton?.addEventListener("click", openDikaSnackRecommender);

  /*
   * Close
   */
  closeButton?.addEventListener("click", closeDikaSnackRecommender);

  /*
   * Click backdrop
   */
  backdrop?.addEventListener("click", closeDikaSnackRecommender);

  /*
   * Try again
   */
  againButton?.addEventListener("click", tryAnotherDikaSnack);

  /*
   * Add to cart
   */
  addButton?.addEventListener("click", addRecommendedSnackToCart);

  /*
   * ESC
   */
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const modal = document.getElementById("snackRecommenderModal");

      if (modal?.classList.contains("show")) {
        closeDikaSnackRecommender();
      }
    }
  });
}

/* =========================================
   LAGI BANYAK DICARI
========================================= */

/* =========================================
   LAGI BANYAK DICARI
========================================= */

function renderPopularSnacks() {
  const section = document.getElementById("popularSnacksSection");

  const grid = document.getElementById("popularSnackGrid");

  /*
   * Pastikan section dan grid tersedia.
   */
  if (!section || !grid) {
    return;
  }

  /*
   * Ambil produk yang ditandai:
   *
   * bestseller: true
   */
  const popularProducts = PRODUCTS.filter(
    (product) => product.bestseller === true,
  );

  /*
   * Tidak ada produk populer.
   * Sembunyikan section.
   */
  if (popularProducts.length === 0) {
    section.classList.add("is-hidden");

    grid.innerHTML = "";

    return;
  }

  /*
   * Ada produk populer.
   * Tampilkan section.
   */
  section.classList.remove("is-hidden");

  /*
   * Render produk.
   */
  grid.innerHTML = popularProducts
    .map((product) => {
      const image = product.image || "assets/img/data/dikasnack-basreng.jpeg";

      const category = product.category || "Jajanan";

      const description =
        product.description || "Cocok buat nemenin waktu santai.";

      return `

          <article
            class="popular-snack-card"
            data-product-id="${product.id}"
          >

            <div
              class="popular-snack-image-wrapper"
            >

              <img
                src="${image}"
                alt="${product.name}"
                class="popular-snack-image"
                loading="lazy"
              >

              <span
                class="popular-snack-badge"
              >
                🔥 Populer
              </span>

            </div>


            <div
              class="popular-snack-content"
            >

              <span
                class="popular-snack-category"
              >
                ${category}
              </span>


              <h3
                class="popular-snack-name"
              >
                ${product.name}
              </h3>


              <p
                class="popular-snack-description"
              >
                ${description}
              </p>


              <div
                class="popular-snack-footer"
              >

                <span
                  class="popular-snack-price"
                >
                  ${rupiah(product.price)}
                </span>


                <button
                  type="button"
                  class="popular-snack-button"
                  data-popular-product-id="${product.id}"
                  aria-label="Tambah ${product.name} ke keranjang"
                >

                  <i
                    class="fa-solid fa-plus"
                  ></i>

                </button>

              </div>

            </div>

          </article>

        `;
    })
    .join("");
}

/* =========================================
   POPULAR SNACK CART ACTION
========================================= */

/* =========================================
   POPULAR SNACK → CART
========================================= */

function initPopularSnackCartButtons() {
  const grid = document.getElementById("popularSnackGrid");

  if (!grid) {
    return;
  }

  /*
   * Event delegation.
   * Tidak perlu memasang event satu-satu
   * ke setiap tombol.
   */
  grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-popular-product-id]");

    if (!button) {
      return;
    }

    const productId = button.dataset.popularProductId;

    const product = PRODUCTS.find(
      (item) => String(item.id) === String(productId),
    );

    if (!product) {
      return;
    }

    /*
     * Gunakan varian pertama sebagai
     * varian default.
     */
    const variant =
      Array.isArray(product.variants) && product.variants.length
        ? product.variants[0]
        : "";

    /*
     * Ambil cart yang sudah ada.
     */
    const cart = getCart();

    /*
     * Cari produk + varian yang sama.
     */
    const existing = cart.find(
      (item) => item.id === product.id && item.variant === variant,
    );

    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: product.id,

        name: product.name,

        variant: variant,

        qty: 1,

        price: Number(product.price),

        image: product.image,
      });
    }

    /*
     * Simpan ke localStorage
     * menggunakan sistem cart
     * Dika Snack yang sudah ada.
     */
    saveCart(cart);

    /*
     * Feedback tombol.
     */
    const originalHTML = button.innerHTML;

    button.innerHTML = `
        <i class="fa-solid fa-check"></i>
      `;

    button.disabled = true;

    setTimeout(() => {
      button.innerHTML = originalHTML;

      button.disabled = false;
    }, 1200);
  });
}

function initGlobal() {
  updateCartUI();

  document.getElementById("currentYear").textContent = new Date().getFullYear();

  document
    .querySelector(".menu-toggle")
    ?.addEventListener("click", () =>
      document.querySelector(".nav-links")?.classList.toggle("open"),
    );

  const top = document.getElementById("backTop");

  window.addEventListener(
    "scroll",
    () => {
      if (!top) return;

      if (scrollY > 350) {
        top.style.display = "grid";

        requestAnimationFrame(() => {
          top.style.opacity = "1";
          top.style.transform = "translateY(0) scale(1)";
        });
      } else {
        top.style.opacity = "0";
        top.style.transform = "translateY(12px) scale(.9)";

        setTimeout(() => {
          if (scrollY <= 350) {
            top.style.display = "none";
          }
        }, 300);
      }
    },
    { passive: true },
  );

  top?.addEventListener("click", () =>
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    }),
  );
  initCatalog();
  initDetail();
  renderCart();
  createDikaPOModal();
  document
    .getElementById("dikaPOOpen")
    ?.addEventListener("click", openDikaPOModal);
  createDikaAd();
  startDikaAdTimer();
  initDikaSnackRecommender();
  renderPopularSnacks();
  initPopularSnackCartButtons();
}
document.addEventListener("DOMContentLoaded", initGlobal);

/* =========================================
   NGEMIL BUDGET SEGini
========================================= */

/*
 * Produk hasil rekomendasi budget
 * disimpan sementara di sini.
 */
let budgetSnackRecommendation = [];

/* =========================================
   FORMAT RUPIAH
========================================= */

function formatBudgetRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

/* =========================================
   NORMALIZE PRODUCTS
========================================= */

function getBudgetSnackProducts() {
  /*
   * Menggunakan PRODUCTS yang sudah ada
   * di website Dika Snack.
   */
  if (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS)) {
    return PRODUCTS.filter((product) => {
      return product && Number(product.price) > 0;
    }).map((product) => ({
      ...product,

      price: Number(product.price),
    }));
  }

  return [];
}

/* =========================================
   FIND BEST COMBINATION
========================================= */

function findBestBudgetCombination(products, budget) {
  if (!products.length || budget <= 0) {
    return [];
  }

  /*
   * Produk yang harganya lebih besar dari
   * budget tidak mungkin dipakai.
   */
  const availableProducts = products.filter(
    (product) => product.price <= budget,
  );

  if (!availableProducts.length) {
    return [];
  }

  /*
   * Kita batasi jumlah produk agar proses
   * pencarian tetap ringan.
   */
  const MAX_ITEMS = 8;

  let bestCombination = [];

  let bestTotal = 0;

  /*
   * =================================================
   * BACKTRACKING
   * =================================================
   *
   * Mencari kombinasi yang totalnya paling dekat
   * dengan budget tanpa melewatinya.
   */

  function search(startIndex, combination, total) {
    /*
     * Kalau total lebih baik daripada
     * kombinasi sebelumnya, simpan.
     */
    if (total > bestTotal) {
      bestTotal = total;

      bestCombination = [...combination];
    }

    /*
     * Sudah mencapai batas item.
     */
    if (combination.length >= MAX_ITEMS) {
      return;
    }

    for (let i = startIndex; i < availableProducts.length; i++) {
      const product = availableProducts[i];

      const newTotal = total + product.price;

      /*
       * Jangan melewati budget.
       */
      if (newTotal > budget) {
        continue;
      }

      combination.push(product);

      search(i + 1, combination, newTotal);

      combination.pop();
    }
  }

  /*
   * Acak urutan produk terlebih dahulu.
   *
   * Ini membuat tombol
   * "Coba Kombinasi Lain"
   * bisa memberikan kombinasi berbeda
   * ketika terdapat beberapa kombinasi
   * dengan nilai yang sama.
   */

  const shuffledProducts = [...availableProducts].sort(
    () => Math.random() - 0.5,
  );

  search(0, [], 0);

  /*
   * Kalau kombinasi ditemukan dari urutan
   * awal, kita cek kembali menggunakan
   * produk yang sudah diacak.
   */

  if (shuffledProducts.length !== availableProducts.length) {
    bestCombination = [];

    bestTotal = 0;
  }

  return bestCombination;
}

/* =========================================
   ALTERNATIVE SMART ALGORITHM
========================================= */

function calculateBudgetRecommendation(products, budget) {
  if (!products.length || budget <= 0) {
    return [];
  }

  /*
   * Untuk katalog kecil, kombinasi produk
   * unik lebih menarik daripada produk yang
   * sama berkali-kali.
   */
  const uniqueProducts = products
    .filter((product) => product.price <= budget)
    .sort((a, b) => b.price - a.price);

  let best = [];

  let bestTotal = 0;

  /*
   * Recursive combination search.
   */
  function search(index, current, total) {
    if (total > bestTotal) {
      bestTotal = total;

      best = [...current];
    }

    if (index >= uniqueProducts.length) {
      return;
    }

    /*
     * Maksimal 6 produk berbeda.
     */
    if (current.length >= 6) {
      return;
    }

    for (let i = index; i < uniqueProducts.length; i++) {
      const product = uniqueProducts[i];

      if (total + product.price > budget) {
        continue;
      }

      current.push(product);

      search(i + 1, current, total + product.price);

      current.pop();
    }
  }

  search(0, [], 0);

  return best;
}

/* =========================================
   RANDOMIZE EQUAL RESULT
========================================= */

function getRandomBudgetRecommendation(products, budget) {
  /*
   * Pertama gunakan pencarian kombinasi.
   */
  const result = calculateBudgetRecommendation(products, budget);

  if (result.length) {
    return result;
  }

  /*
   * Jika tidak ada kombinasi beberapa produk,
   * coba satu produk terbaik yang masih masuk
   * budget.
   */
  const affordable = products
    .filter((product) => product.price <= budget)
    .sort((a, b) => b.price - a.price);

  if (affordable.length) {
    return [affordable[0]];
  }

  return [];
}

/* =========================================
   RENDER RESULT
========================================= */

function renderBudgetSnackResult(products, budget) {
  const result = document.getElementById("budgetSnackResult");

  const productsContainer = document.getElementById("budgetSnackProducts");

  const budgetAmount = document.getElementById("budgetResultAmount");

  const totalElement = document.getElementById("budgetSnackTotal");

  const differenceElement = document.getElementById("budgetResultDifference");

  if (!result || !productsContainer) {
    return;
  }

  if (!products.length) {
    productsContainer.innerHTML = `

            <div class="budget-empty-result">

                <i class="fa-solid fa-face-sad-tear"></i>

                <p>
                    Belum ada kombinasi jajanan
                    yang cocok dengan budget kamu.
                </p>

            </div>

        `;

    result.hidden = false;

    return;
  }

  const total = products.reduce(
    (sum, product) => sum + Number(product.price),
    0,
  );

  const difference = budget - total;

  budgetAmount.textContent = formatBudgetRupiah(budget);

  totalElement.textContent = formatBudgetRupiah(total);

  /*
   * Tampilkan selisih budget.
   */
  if (difference === 0) {
    differenceElement.textContent = "🎯 Pas banget!";
  } else {
    differenceElement.textContent = `Sisa ${formatBudgetRupiah(difference)}`;
  }

  productsContainer.innerHTML = products
    .map((product) => {
      const image =
        product.image ||
        product.img ||
        "assets/img/data/dikasnack-basreng.jpeg";

      return `

                        <div
                            class="budget-snack-product"
                        >

                            <img
                                class="
                                    budget-snack-product-image
                                "
                                src="${image}"
                                alt="${product.name}"
                                loading="lazy"
                            >


                            <div
                                class="
                                    budget-snack-product-info
                                "
                            >

                                <strong>
                                    ${product.name}
                                </strong>

                                <span>
                                    ${product.category || "Jajanan"}
                                </span>

                            </div>


                            <div
                                class="
                                    budget-snack-product-price
                                "
                            >

                                <strong>
                                    ${formatBudgetRupiah(product.price)}
                                </strong>

                                <span>
                                    1 item
                                </span>

                            </div>

                        </div>

                    `;
    })
    .join("");

  result.hidden = false;

  /*
   * Simpan hasil agar bisa dimasukkan
   * ke keranjang.
   */
  budgetSnackRecommendation = products;
}

/* =========================================
   GENERATE RECOMMENDATION
========================================= */

function generateBudgetSnackRecommendation() {
  const input = document.getElementById("budgetSnackInput");

  if (!input) {
    return;
  }

  const budget = Number(input.value);

  /*
   * Minimal budget.
   */
  if (!budget || budget <= 0) {
    input.focus();

    return;
  }

  const products = getBudgetSnackProducts();

  if (!products.length) {
    return;
  }

  const recommendation = getRandomBudgetRecommendation(products, budget);

  renderBudgetSnackResult(recommendation, budget);
}

/* =========================================
   ADD ALL TO CART
========================================= */

function addBudgetRecommendationToCart() {
  if (!budgetSnackRecommendation.length) {
    return;
  }

  /*
   * Ambil cart yang sudah ada.
   */
  let cart = typeof getCart === "function" ? getCart() : [];

  budgetSnackRecommendation.forEach((product) => {
    /*
     * Cari apakah produk tersebut
     * sudah ada di keranjang.
     */
    const existing = cart.find((item) => item.id === product.id);

    if (existing) {
      existing.qty = Number(existing.qty || 0) + 1;
    } else {
      cart.push({
        id: product.id,

        name: product.name,

        price: Number(product.price),

        image: product.image || product.img || "",

        variant: product.variants?.[0] || product.variant || "",

        qty: 1,
      });
    }
  });

  /*
   * Simpan menggunakan fungsi cart
   * yang sudah ada.
   */
  if (typeof saveCart === "function") {
    saveCart(cart);
  } else {
    /*
     * Fallback jika nama fungsi
     * penyimpanan cart berbeda.
     */
    localStorage.setItem("dikaSnackCart", JSON.stringify(cart));
  }

  /*
   * Refresh tampilan cart.
   */
  if (typeof renderCart === "function") {
    renderCart();
  }

  if (typeof updateCartCount === "function") {
    updateCartCount();
  }

  /*
   * Beri feedback.
   */
  const button = document.getElementById("budgetAddAllButton");

  if (button) {
    const originalHTML = button.innerHTML;

    button.innerHTML = `
            <i class="fa-solid fa-check"></i>
            Berhasil Masuk Keranjang
        `;

    button.disabled = true;

    setTimeout(() => {
      button.innerHTML = originalHTML;

      button.disabled = false;
    }, 1800);
  }
}

/* =========================================
   INIT
========================================= */

function initBudgetSnackFeature() {
  const input = document.getElementById("budgetSnackInput");

  const searchButton = document.getElementById("budgetSnackButton");

  const addButton = document.getElementById("budgetAddAllButton");

  const retryButton = document.getElementById("budgetRetryButton");

  if (!input || !searchButton) {
    return;
  }

  /*
   * Cari kombinasi.
   */
  searchButton.addEventListener("click", generateBudgetSnackRecommendation);

  /*
   * Enter pada input.
   */
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      generateBudgetSnackRecommendation();
    }
  });

  /*
   * Masukkan semua ke cart.
   */
  addButton?.addEventListener("click", addBudgetRecommendationToCart);

  /*
   * Coba lagi.
   */
  retryButton?.addEventListener("click", generateBudgetSnackRecommendation);
}

document.addEventListener("DOMContentLoaded", initBudgetSnackFeature);

/* =========================================
   DIKA SNACK
   🧺 BIKIN PAKET NGEMILKU
   =========================================
   Generator paket berdasarkan:
   - Budget
   - Mood
   - Jumlah orang

   Quantity dibuat dinamis dan randomized,
   tetapi tetap tidak boleh melewati budget.
========================================= */


/* =========================================
   PENYIMPANAN PAKET TERAKHIR
========================================= */

/*
 * Menyimpan hasil paket terakhir.
 *
 * Format:
 * [
 *   {
 *      id: "...",
 *      name: "...",
 *      variant: "...",
 *      price: 5000,
 *      qty: 2
 *   }
 * ]
 */
let snackPackageRecommendation = [];


/* =========================================
   KONFIGURASI PAKET
========================================= */

const SNACK_PACKAGE_CONFIG = {
  /*
   * Konfigurasi jumlah orang.
   *
   * minItems:
   * Jumlah minimal item dalam paket.
   *
   * targetItems:
   * Jumlah item yang paling ideal.
   *
   * maxItems:
   * Jumlah maksimal item.
   *
   * quantity:
   * Batas quantity per produk.
   */
  people: {
    1: {
      minItems: 2,
      targetItems: 3,
      maxItems: 5,
      maxQuantityPerProduct: 3,
    },

    2: {
      minItems: 3,
      targetItems: 4,
      maxItems: 7,
      maxQuantityPerProduct: 4,
    },

    4: {
      minItems: 4,
      targetItems: 6,
      maxItems: 10,
      maxQuantityPerProduct: 6,
    },
  },

  /*
   * Minimal harga yang masih dianggap
   * layak untuk membentuk paket.
   */
  minimumBudget: 5000,

  /*
   * Jumlah percobaan random.
   *
   * Semakin besar:
   * - kombinasi semakin bervariasi
   * - peluang mendekati budget semakin tinggi
   *
   * Namun tetap dibuat terbatas agar ringan.
   */
  randomAttempts: 500,
};


/* =========================================
   UTILITAS RANDOM
========================================= */

/*
 * Menghasilkan angka random integer
 * antara min dan max.
 */
function snackPackageRandomInt(
  min,
  max,
) {
  if (max <= min) {
    return min;
  }

  return Math.floor(
    Math.random() *
    (max - min + 1),
  ) + min;
}


/*
 * Mengacak array tanpa mengubah array asli.
 */
function snackPackageShuffle(
  array,
) {
  const result = [...array];

  for (
    let i = result.length - 1;
    i > 0;
    i--
  ) {
    const j =
      Math.floor(
        Math.random() * (i + 1),
      );

    [
      result[i],
      result[j],
    ] = [
        result[j],
        result[i],
      ];
  }

  return result;
}


/* =========================================
   AMBIL MOOD DARI VARIANT
========================================= */

/*
 * Mood tidak disimpan sebagai metadata baru.
 *
 * Sistem membaca:
 *
 * variants: [
 *   "Original",
 *   "Pedas"
 * ]
 *
 * lalu menentukan variant mana yang
 * cocok dengan mood pengguna.
 */
function getSnackPackageMoodVariants(
  product,
  selectedMood,
) {
  const variants =
    Array.isArray(product?.variants)
      ? product.variants
      : [];


  /*
   * Random:
   * seluruh variant dianggap valid.
   */
  if (
    selectedMood === "random"
  ) {
    return variants.length
      ? [...variants]
      : [""];
  }


  /*
   * Keyword mood.
   *
   * Variant produk menjadi sumber utama.
   */
  const moodKeywords = {
    pedas: [
      "pedas",
      "spicy",
      "balado",
      "cabe",
      "cabai",
      "mercon",
      "extra hot",
      "hot",
    ],

    gurih: [
      "original",
      "gurih",
      "asin",
      "keju",
      "cheese",
      "bbq",
      "balado",
      "jagung bakar",
    ],

    manis: [
      "manis",
      "coklat",
      "cokelat",
      "chocolate",
      "strawberry",
      "stroberi",
      "sweet",
      "karamel",
      "caramel",
    ],
  };


  const keywords =
    moodKeywords[selectedMood] ||
    [];


  /*
   * Cari variant yang cocok.
   */
  const matchingVariants =
    variants.filter(
      (variant) => {
        const normalized =
          String(variant)
            .toLowerCase()
            .trim();

        return keywords.some(
          (keyword) =>
            normalized.includes(keyword),
        );
      },
    );


  return matchingVariants;
}


/* =========================================
   CEK MOOD PRODUK
========================================= */

function isSnackPackageMoodMatch(
  product,
  selectedMood,
) {
  /*
   * Produk cocok apabila mempunyai
   * minimal satu variant yang sesuai.
   */
  return (
    getSnackPackageMoodVariants(
      product,
      selectedMood,
    ).length > 0
  );
}


/* =========================================
   AMBIL JUMLAH ORANG
========================================= */

function getSnackPackagePeopleCount() {
  const selected =
    document.querySelector(
      'input[name="snackPackagePeople"]:checked',
    );

  const people =
    Number(
      selected?.value || 1,
    );


  /*
   * Pastikan hanya konfigurasi
   * yang tersedia yang digunakan.
   */
  if (
    SNACK_PACKAGE_CONFIG.people[
    people
    ]
  ) {
    return people;
  }

  return 1;
}


/* =========================================
   FILTER PRODUK
========================================= */

function getSnackPackageProducts(
  mood,
  budget,
) {
  if (
    typeof PRODUCTS === "undefined" ||
    !Array.isArray(PRODUCTS)
  ) {
    return [];
  }


  return PRODUCTS
    .filter((product) => {
      if (!product) {
        return false;
      }


      /*
       * Produk harus memiliki ID.
       */
      if (!product.id) {
        return false;
      }


      /*
       * Harga harus valid.
       */
      const price =
        Number(
          product.price || 0,
        );

      if (
        !Number.isFinite(price) ||
        price <= 0
      ) {
        return false;
      }


      /*
       * Harga produk tidak boleh
       * melebihi budget.
       */
      if (
        price > budget
      ) {
        return false;
      }


      /*
       * Hormati sistem stock Dika Snack.
       */
      if (
        typeof getProductStockStatus ===
        "function"
      ) {
        const stockStatus =
          getProductStockStatus(
            product,
          );

        if (
          stockStatus?.type ===
          "out"
        ) {
          return false;
        }
      }


      /*
       * Produk harus cocok dengan mood.
       */
      return isSnackPackageMoodMatch(
        product,
        mood,
      );
    })
    .map((product) => {
      /*
       * Simpan variant yang cocok.
       *
       * Ini penting supaya saat paket dibuat,
       * sistem tidak hanya memilih produk,
       * tetapi juga variant.
       */
      const matchingVariants =
        getSnackPackageMoodVariants(
          product,
          mood,
        );


      return {
        ...product,

        price:
          Number(
            product.price || 0,
          ),

        packageVariants:
          matchingVariants,
      };
    });
}


/* =========================================
   HITUNG TARGET ITEM
========================================= */

function getSnackPackageTarget(
  peopleCount,
) {
  return (
    SNACK_PACKAGE_CONFIG.people[
    peopleCount
    ] ||
    SNACK_PACKAGE_CONFIG.people[1]
  );
}


/* =========================================
   HITUNG SKOR PAKET
========================================= */

function scoreSnackPackage(
  items,
  total,
  budget,
  target,
) {
  /*
   * Tidak ada paket.
   */
  if (!items.length) {
    return -Infinity;
  }


  const itemCount =
    items.reduce(
      (sum, item) =>
        sum + item.qty,
      0,
    );


  const uniqueProductCount =
    items.length;


  const remaining =
    budget - total;


  /*
   * Seberapa dekat total dengan budget.
   *
   * Semakin kecil sisa,
   * semakin bagus.
   */
  const budgetUsage =
    total / budget;


  const budgetScore =
    budgetUsage * 1000;


  /*
   * Bonus untuk beberapa produk berbeda.
   *
   * Kita ingin paket terasa seperti
   * kumpulan snack, bukan satu produk.
   */
  const varietyScore =
    uniqueProductCount * 500;


  /*
   * Bonus jika jumlah item dekat
   * dengan target jumlah orang.
   */
  const itemDistance =
    Math.abs(
      target.targetItems -
      itemCount,
    );


  const itemScore =
    Math.max(
      0,
      500 -
      itemDistance * 150,
    );


  /*
   * Penalti jika sisa budget terlalu besar.
   */
  const remainingPenalty =
    (remaining / budget) * 400;


  /*
   * Quantity yang terlalu terkonsentrasi
   * pada satu produk sedikit diberi penalti.
   */
  const largestQuantity =
    items.reduce(
      (max, item) =>
        Math.max(
          max,
          item.qty,
        ),
      0,
    );


  const quantityPenalty =
    largestQuantity >= 4
      ? 150
      : largestQuantity >= 3
        ? 50
        : 0;


  return (
    budgetScore +
    varietyScore +
    itemScore -
    remainingPenalty -
    quantityPenalty
  );
}


/* =========================================
   BUAT SATU PAKET RANDOM
========================================= */

function createRandomSnackPackage(
  products,
  budget,
  target,
) {
  /*
   * Tidak cukup produk untuk membentuk
   * paket minimal.
   */
  if (
    !products.length ||
    budget <= 0
  ) {
    return null;
  }


  /*
   * Acak produk.
   */
  const shuffled =
    snackPackageShuffle(
      products,
    );


  /*
   * Map untuk mencegah produk yang sama
   * dimasukkan dua kali sebagai baris.
   */
  const selected =
    new Map();


  let total = 0;


  /*
   * Jumlah produk berbeda yang ingin
   * dicoba untuk paket ini.
   *
   * Dibuat random antara min dan max.
   */
  const desiredUniqueProducts =
    snackPackageRandomInt(
      target.minItems,
      Math.min(
        target.maxItems,
        shuffled.length,
      ),
    );


  /*
   * Ambil produk secara random.
   */
  for (
    const product of shuffled
  ) {
    /*
     * Berhenti jika sudah cukup
     * produk berbeda.
     */
    if (
      selected.size >=
      desiredUniqueProducts
    ) {
      break;
    }


    const price =
      Number(
        product.price || 0,
      );


    /*
     * Produk tidak boleh melewati budget.
     */
    if (
      total + price >
      budget
    ) {
      continue;
    }


    /*
     * Pilih variant yang cocok.
     */
    const variants =
      Array.isArray(
        product.packageVariants,
      )
        ? product.packageVariants
        : [];


    const variant =
      variants.length
        ? variants[
        snackPackageRandomInt(
          0,
          variants.length - 1,
        )
        ]
        : "";


    /*
     * Tambahkan quantity awal.
     *
     * Awalnya selalu 1 supaya paket
     * mempunyai variasi produk.
     */
    selected.set(
      product.id,
      {
        ...product,
        variant,
        qty: 1,
      },
    );


    total += price;
  }


  /*
   * Minimal paket harus mempunyai
   * minimal 2 produk berbeda.
   */
  if (
    selected.size < 2
  ) {
    return null;
  }


  /*
   * =======================================
   * TAMBAHKAN QUANTITY SECARA RANDOM
   * =======================================
   *
   * Setelah variasi produk terbentuk,
   * sisa budget digunakan untuk menambah
   * quantity secara random.
   */
  let safetyCounter = 0;

  while (
    safetyCounter < 100 &&
    total < budget
  ) {
    safetyCounter++;


    /*
     * Ambil produk yang masih bisa
     * ditambah quantity-nya.
     */
    const candidates =
      Array.from(
        selected.values(),
      ).filter(
        (item) => {
          const currentQty =
            Number(
              item.qty || 1,
            );

          const maxQty =
            target.maxQuantityPerProduct;

          const nextPrice =
            Number(
              item.price || 0,
            );


          return (
            currentQty <
            maxQty &&
            total + nextPrice <=
            budget
          );
        },
      );


    /*
     * Tidak ada produk yang bisa
     * ditambah lagi.
     */
    if (!candidates.length) {
      break;
    }


    /*
     * Pilih produk random.
     */
    const selectedProduct =
      candidates[
      snackPackageRandomInt(
        0,
        candidates.length - 1,
      )
      ];


    /*
     * Tambahkan quantity.
     */
    selectedProduct.qty += 1;

    total += Number(
      selectedProduct.price || 0,
    );
  }


  /*
   * =======================================
   * REBALANCING
   * =======================================
   *
   * Kalau paket masih terlalu sedikit,
   * coba isi dengan quantity tambahan.
   */
  let rebalancingCounter = 0;

  while (
    total < budget &&
    rebalancingCounter < 50
  ) {
    rebalancingCounter++;


    const candidates =
      Array.from(
        selected.values(),
      ).filter(
        (item) =>
          item.qty <
          target.maxQuantityPerProduct &&
          total +
          Number(item.price) <=
          budget,
      );


    if (!candidates.length) {
      break;
    }


    /*
     * Pilih produk dengan harga yang
     * masih memungkinkan dimasukkan.
     */
    const affordable =
      candidates.filter(
        (item) =>
          total +
          Number(item.price) <=
          budget,
      );


    if (!affordable.length) {
      break;
    }


    const product =
      affordable[
      snackPackageRandomInt(
        0,
        affordable.length - 1,
      )
      ];


    product.qty += 1;

    total += Number(
      product.price,
    );
  }


  /*
   * Ubah Map menjadi array.
   */
  const items =
    Array.from(
      selected.values(),
    );


  return {
    items,
    total,
  };
}


/* =========================================
   CARI PAKET TERBAIK DENGAN RANDOM SEARCH
========================================= */

function findBestSnackPackage(
  products,
  budget,
  peopleCount,
) {
  if (
    !products.length ||
    budget <= 0
  ) {
    return [];
  }


  const target =
    getSnackPackageTarget(
      peopleCount,
    );


  let bestPackage = [];
  let bestTotal = 0;
  let bestScore = -Infinity;


  /*
   * Jalankan banyak simulasi random.
   *
   * Setiap simulasi dapat menghasilkan
   * kombinasi dan quantity yang berbeda.
   */
  for (
    let attempt = 0;
    attempt <
    SNACK_PACKAGE_CONFIG.randomAttempts;
    attempt++
  ) {
    const candidate =
      createRandomSnackPackage(
        products,
        budget,
        target,
      );


    if (!candidate) {
      continue;
    }


    /*
     * Safety:
     * Jangan pernah menerima paket
     * yang melewati budget.
     */
    if (
      candidate.total >
      budget
    ) {
      continue;
    }


    const score =
      scoreSnackPackage(
        candidate.items,
        candidate.total,
        budget,
        target,
      );


    /*
     * Simpan kandidat terbaik.
     */
    if (
      score > bestScore
    ) {
      bestScore = score;

      bestTotal =
        candidate.total;

      bestPackage =
        candidate.items.map(
          (item) => ({
            ...item,
            qty: Number(
              item.qty || 1,
            ),
          }),
        );
    }
  }


  /*
   * Jika tidak menemukan paket,
   * coba fallback sederhana.
   */
  if (
    !bestPackage.length
  ) {
    const cheapest =
      [...products]
        .sort(
          (a, b) =>
            a.price - b.price,
        )
        .slice(
          0,
          Math.min(
            2,
            products.length,
          ),
        );


    let fallbackTotal = 0;

    const fallback =
      cheapest.filter(
        (product) => {
          if (
            fallbackTotal +
            product.price >
            budget
          ) {
            return false;
          }

          fallbackTotal +=
            product.price;

          return true;
        },
      );


    bestPackage =
      fallback.map(
        (product) => ({
          ...product,
          variant:
            product.packageVariants?.[0] ||
            product.variants?.[0] ||
            "",
          qty: 1,
        }),
      );

    bestTotal =
      fallbackTotal;
  }


  return bestPackage;
}


/* =========================================
   RENDER HASIL PAKET
========================================= */

function renderSnackPackage(
  products,
  budget,
) {
  const result =
    document.getElementById(
      "snackPackageResult",
    );

  const itemsContainer =
    document.getElementById(
      "snackPackageItems",
    );

  const totalElement =
    document.getElementById(
      "snackPackageTotal",
    );

  const remainingElement =
    document.getElementById(
      "snackPackageRemaining",
    );

  const message =
    document.getElementById(
      "snackPackageMessage",
    );


  if (
    !result ||
    !itemsContainer ||
    !totalElement ||
    !remainingElement
  ) {
    return;
  }


  /*
   * Reset message.
   */
  if (message) {
    message.hidden = true;
    message.textContent = "";
    message.className =
      "snack-package-message";
  }


  /*
   * Tidak ditemukan paket.
   */
  if (!products.length) {
    result.hidden = true;

    if (message) {
      message.hidden = false;

      message.className =
        "snack-package-message is-error";

      message.innerHTML = `
        <i class="fa-solid fa-circle-exclamation"></i>
        Belum ditemukan kombinasi produk
        yang cocok dengan pilihanmu.
        Coba naikkan budget atau pilih
        <strong>Random</strong>.
      `;
    }

    snackPackageRecommendation = [];

    return;
  }


  /*
   * Hitung total berdasarkan quantity.
   */
  const total =
    products.reduce(
      (sum, product) =>
        sum +
        Number(product.price || 0) *
        Number(product.qty || 1),
      0,
    );


  /*
   * Safety check.
   *
   * Jangan pernah menampilkan paket
   * yang melebihi budget.
   */
  if (
    total > budget
  ) {
    result.hidden = true;

    if (message) {
      message.hidden = false;

      message.className =
        "snack-package-message is-error";

      message.innerHTML = `
        <i class="fa-solid fa-circle-exclamation"></i>
        Kombinasi paket tidak valid karena
        melebihi budget.
      `;
    }

    snackPackageRecommendation = [];

    return;
  }


  /*
   * Hitung sisa budget.
   */
  const remaining =
    Math.max(
      0,
      budget - total,
    );


  /*
   * Simpan hasil untuk cart.
   */
  snackPackageRecommendation =
    products.map(
      (product) => ({
        ...product,
        qty: Number(
          product.qty || 1,
        ),
        variant:
          product.variant ||
          product.packageVariants?.[0] ||
          product.variants?.[0] ||
          "",
      }),
    );


  /*
   * Render daftar produk.
   */
  itemsContainer.innerHTML =
    snackPackageRecommendation
      .map((product) => {
        const image =
          product.image ||
          product.img ||
          "";


        const itemTotal =
          Number(
            product.price || 0,
          ) *
          Number(
            product.qty || 1,
          );


        return `
          <div class="snack-package-item">

              <div class="snack-package-item-icon">

                  ${image
            ? `
                        <img
                            src="${image}"
                            alt="${product.name}"
                            style="
                                width:100%;
                                height:100%;
                                object-fit:cover;
                                border-radius:inherit;
                            "
                        >
                      `
            : `
                        <i
                            class="fa-solid
                            fa-cookie-bite"
                        ></i>
                      `
          }

              </div>


              <div class="snack-package-item-info">

                  <strong
                      class="snack-package-item-name"
                  >
                      ${product.name}
                  </strong>


                  <span
                      class="snack-package-item-category"
                  >
                      ${product.variant
            ? `Varian: ${product.variant}`
            : (
              product.category ||
              "Jajanan"
            )
          }
                  </span>

              </div>


              <span
                  class="snack-package-item-qty"
              >
                  × ${product.qty}
              </span>


              <span
                  class="snack-package-item-price"
              >
                  ${rupiah(itemTotal)}
              </span>

          </div>
        `;
      })
      .join("");


  /*
   * Update total.
   */
  totalElement.textContent =
    rupiah(total);


  /*
   * Update sisa budget.
   */
  remainingElement.textContent =
    rupiah(remaining);


  /*
   * Tampilkan hasil.
   */
  result.hidden = false;
}


/* =========================================
   GENERATE PAKET
========================================= */

function generateSnackPackage() {
  const budgetInput =
    document.getElementById(
      "snackPackageBudget",
    );

  const generateButton =
    document.getElementById(
      "snackPackageGenerate",
    );

  const message =
    document.getElementById(
      "snackPackageMessage",
    );


  if (!budgetInput) {
    return;
  }


  /*
   * Ambil budget.
   */
  const budget =
    Number(
      budgetInput.value,
    );


  /*
   * Validasi budget.
   */
  if (
    !Number.isFinite(budget) ||
    budget <
    SNACK_PACKAGE_CONFIG.minimumBudget
  ) {
    budgetInput.focus();

    if (message) {
      message.hidden = false;

      message.className =
        "snack-package-message is-error";

      message.innerHTML = `
        <i class="fa-solid fa-circle-exclamation"></i>
        Masukkan budget minimal
        <strong>${rupiah(
        SNACK_PACKAGE_CONFIG.minimumBudget,
      )}</strong>.
      `;
    }

    return;
  }


  /*
   * Ambil mood.
   */
  const mood =
    document.querySelector(
      'input[name="snackPackageMood"]:checked',
    )?.value ||
    "random";


  /*
   * Ambil jumlah orang.
   */
  const peopleCount =
    getSnackPackagePeopleCount();


  /*
   * Loading state.
   */
  const originalButtonHTML =
    generateButton
      ? generateButton.innerHTML
      : "";


  if (generateButton) {
    generateButton.disabled = true;

    generateButton.innerHTML = `
      <i class="fa-solid fa-spinner fa-spin"></i>
      Sedang Membuat Paket...
    `;
  }


  /*
   * Beri kesempatan browser untuk
   * menampilkan loading.
   */
  setTimeout(() => {

    /*
     * Ambil produk yang cocok.
     */
    const products =
      getSnackPackageProducts(
        mood,
        budget,
      );


    /*
     * Cari kombinasi random terbaik.
     */
    const recommendation =
      findBestSnackPackage(
        products,
        budget,
        peopleCount,
      );


    /*
     * Render hasil.
     */
    renderSnackPackage(
      recommendation,
      budget,
    );


    /*
     * Kembalikan tombol.
     */
    if (generateButton) {
      generateButton.disabled = false;

      generateButton.innerHTML =
        originalButtonHTML;
    }

  }, 120);
}


/* =========================================
   MASUKKAN SEMUA KE KERANJANG
========================================= */

function addSnackPackageToCart() {
  if (
    !snackPackageRecommendation.length
  ) {
    return;
  }


  /*
   * Ambil cart saat ini.
   */
  const cart =
    typeof getCart === "function"
      ? getCart()
      : [];


  /*
   * Masukkan setiap produk paket.
   */
  snackPackageRecommendation.forEach(
    (product) => {

      const variant =
        product.variant ||
        product.packageVariants?.[0] ||
        product.variants?.[0] ||
        "";


      const quantity =
        Number(
          product.qty || 1,
        );


      /*
       * Cari item yang sama berdasarkan
       * product ID + variant.
       */
      const existing =
        cart.find(
          (item) =>
            item.id === product.id &&
            item.variant === variant,
        );


      /*
       * Jika sudah ada:
       * quantity digabungkan.
       */
      if (existing) {
        existing.qty =
          Number(
            existing.qty || 0,
          ) + quantity;

        return;
      }


      /*
       * Jika belum ada:
       * masukkan item baru.
       */
      cart.push({
        id: product.id,

        name: product.name,

        variant,

        qty: quantity,

        price:
          Number(
            product.price || 0,
          ),

        image:
          product.image ||
          product.img ||
          "",
      });
    },
  );


  /*
   * Gunakan sistem cart utama.
   */
  if (
    typeof saveCart === "function"
  ) {
    saveCart(cart);
  } else {
    /*
     * Fallback jika saveCart belum tersedia.
     */
    localStorage.setItem(
      "dikaSnackCart",
      JSON.stringify(cart),
    );
  }


  /*
   * Render ulang cart jika fungsi tersedia.
   */
  if (
    typeof renderCart === "function"
  ) {
    renderCart();
  }


  /*
   * Feedback tombol.
   */
  const button =
    document.getElementById(
      "snackPackageAddAll",
    );


  if (button) {
    const originalHTML =
      button.innerHTML;


    button.disabled = true;


    button.innerHTML = `
      <i class="fa-solid fa-check"></i>
      Paket Berhasil Ditambahkan
    `;


    setTimeout(() => {
      button.disabled = false;

      button.innerHTML =
        originalHTML;
    }, 1800);
  }


  /*
   * Feedback sukses.
   */
  const message =
    document.getElementById(
      "snackPackageMessage",
    );


  if (message) {
    message.hidden = false;

    message.className =
      "snack-package-message is-success";

    message.innerHTML = `
      <i class="fa-solid fa-circle-check"></i>
      Semua isi paket sudah dimasukkan
      ke keranjang. Selamat menikmati! 😋
    `;
  }
}


/* =========================================
   INISIALISASI FITUR
========================================= */

function initSnackPackageBuilder() {
  const section =
    document.getElementById(
      "snackPackageBuilder",
    );


  /*
   * Jangan melakukan apa pun jika
   * section tidak ada di halaman.
   */
  if (!section) {
    return;
  }


  const budgetInput =
    document.getElementById(
      "snackPackageBudget",
    );

  const generateButton =
    document.getElementById(
      "snackPackageGenerate",
    );

  const retryButton =
    document.getElementById(
      "snackPackageRetry",
    );

  const addAllButton =
    document.getElementById(
      "snackPackageAddAll",
    );


  /*
   * Tombol utama generate.
   */
  generateButton?.addEventListener(
    "click",
    generateSnackPackage,
  );


  /*
   * Enter pada input budget.
   */
  budgetInput?.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Enter") {
        generateSnackPackage();
      }
    },
  );


  /*
   * Buat kombinasi baru.
   */
  retryButton?.addEventListener(
    "click",
    generateSnackPackage,
  );


  /*
   * Masukkan semua produk paket.
   */
  addAllButton?.addEventListener(
    "click",
    addSnackPackageToCart,
  );
}


/* =========================================
   DOM READY
========================================= */

document.addEventListener(
  "DOMContentLoaded",
  initSnackPackageBuilder,
);