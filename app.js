(() => {
  "use strict";

  const products = window.URBAN_GARDENIA_PRODUCTS || [];
  const productById = new Map(products.map((product) => [product.id, product]));
  const CART_KEY = "urban-gardenia-cart-v1";
  const STAGE_KEY = "urban-gardenia-stage-v1";
  const WHATSAPP_NUMBER = "6289622520476";
  const money = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  });

  const el = {
      siteHeader: document.querySelector(".site-header"),
      grid: document.getElementById("productGrid"),
    empty: document.getElementById("emptyState"),
    count: document.getElementById("resultCount"),
    filters: document.getElementById("categoryFilters"),
    search: document.getElementById("searchInput"),
    sort: document.getElementById("sortSelect"),
    cartOpen: document.getElementById("cartOpen"),
    cartCount: document.getElementById("cartCount"),
    dragCart: document.getElementById("dragCart"),
    dragCartCount: document.getElementById("dragCartCount"),
    cartDrawer: document.getElementById("cartDrawer"),
    cartBackdrop: document.getElementById("drawerBackdrop"),
    cartClose: document.getElementById("cartClose"),
    cartItems: document.getElementById("cartItems"),
    cartEmpty: document.getElementById("cartEmpty"),
    cartSubtotal: document.getElementById("cartSubtotal"),
    checkoutBtn: document.getElementById("checkoutBtn"),
    checkoutModal: document.getElementById("checkoutModal"),
    checkoutClose: document.getElementById("checkoutClose"),
    checkoutFormView: document.getElementById("checkoutFormView"),
    checkoutReview: document.getElementById("checkoutReview"),
    checkoutForm: document.getElementById("checkoutForm"),
    checkoutSummary: document.getElementById("checkoutSummary"),
    checkoutError: document.getElementById("checkoutError"),
    reviewSummary: document.getElementById("reviewSummary"),
    copySummary: document.getElementById("copySummary"),
    whatsappLink: document.getElementById("whatsappLink"),
    continueShopping: document.getElementById("continueShopping"),
    toast: document.getElementById("toast"),
    navToggle: document.getElementById("navToggle"),
    siteNav: document.getElementById("siteNav"),
    scrollProgress: document.getElementById("scrollProgress"),
    contactCart: document.getElementById("contactCart"),
    stageCards: document.getElementById("stageCards"),
        productStage: document.getElementById("productStage"),
        stageReset: document.getElementById("stageReset"),
        sceneTrack: document.getElementById("sceneTrack"),
        sceneViewport: document.getElementById("sceneViewport"),
        scenePrev: document.getElementById("scenePrev"),
        sceneNext: document.getElementById("sceneNext"),
        sceneCount: document.getElementById("sceneCount"),
        sceneEmpty: document.getElementById("sceneEmpty"),
        sceneVideo: document.getElementById("sceneVideo"),
    panggung: document.getElementById("panggung"),
    panggungCopy: document.getElementById("panggungCopy"),
    panggungText: document.getElementById("panggungText"),
    panggungProgress: document.getElementById("panggungProgress"),
    panggungPercent: document.getElementById("panggungPercent"),
    photoPopup: document.getElementById("photoPopup"),
    popupImage: document.getElementById("popupImage"),
    popupName: document.getElementById("popupName"),
    popupPrice: document.getElementById("popupPrice"),
    popupSummary: document.getElementById("popupSummary"),
    cutoffStatus: document.getElementById("cutoffStatus"),
    heroCutoffStatus: document.getElementById("heroCutoffStatus"),
    checkoutCutoff: document.getElementById("checkoutCutoff"),
    checkoutReviewCutoff: document.getElementById("checkoutReviewCutoff")
  };

  let cart = loadCart();
  let activeFilter = "Semua";
  let query = "";
  let sortMode = "rekomendasi";
  let toastTimer = null;
  let lastFocused = null;
  let lastModalFocus = null;
  let stagePositions = loadStagePositions();
  let stageDrag = null;
  let stageRaf = 0;
  let panggungRaf = 0;
  let prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function loadCart() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(CART_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .filter((item) => productById.has(item?.id) && Number.isInteger(item?.qty) && item.qty > 0)
        .map((item) => ({ id: item.id, qty: Math.min(item.qty, 99) }));
    } catch (error) {
      return [];
    }
  }

  function saveCart() {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (error) {
      // Keranjang tetap berjalan untuk sesi ini jika penyimpanan tidak tersedia.
    }
  }

  function loadStagePositions() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(STAGE_KEY) || "{}");
      if (!raw || typeof raw !== "object") return {};
      return Object.fromEntries(
        Object.entries(raw).map(([id, position]) => [
          id,
          {
            dx: Number.isFinite(position?.dx) ? position.dx : 0,
            dy: Number.isFinite(position?.dy) ? position.dy : 0
          }
        ])
      );
    } catch (error) {
      return {};
    }
  }

  function saveStagePositions() {
    try {
      window.localStorage.setItem(STAGE_KEY, JSON.stringify(stagePositions));
    } catch (error) {
      // Posisi tetap berjalan untuk sesi ini.
    }
  }

  function formatMoney(value) {
    return money.format(value);
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    el.toast.textContent = message;
    el.toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => {
      el.toast.classList.remove("is-visible");
    }, 2400);
  }

  function legacyCopy(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    area.remove();
    return copied;
  }

  function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function filteredProducts() {
    const needle = query.trim().toLowerCase();
    let list = products.filter((product) => {
      const matchesFilter = activeFilter === "Semua" || product.category === activeFilter;
      const haystack = [
        product.name,
        product.category,
        product.summary,
        product.care,
        ...(product.suit || [])
      ]
        .join(" ")
        .toLowerCase();
      return matchesFilter && (needle === "" || haystack.includes(needle));
    });

    if (sortMode === "price-asc") {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortMode === "price-desc") {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (sortMode === "rating") {
      list = [...list].sort((a, b) => b.rating - a.rating || a.price - b.price);
    }
    return list;
  }

  function imageAlt(product) {
    return product.imageAlt || `Foto ${product.name}`;
  }

  function hidePhotoPopup() {
    if (!el.photoPopup) return;
    el.photoPopup.classList.remove("is-visible");
    el.photoPopup.setAttribute("aria-hidden", "true");
  }

  function wibParts(date) {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
    const parts = {};
    for (const part of formatter.formatToParts(date)) {
      if (part.type !== "literal") parts[part.type] = Number(part.value);
    }
    if (parts.hour === 24) parts.hour = 0;
    return parts;
  }

  function secondsUntilCutoff(date = new Date()) {
    const now = wibParts(date);
    const wibOffset = 7 * 60 * 60 * 1000;
    const targetMs = Date.UTC(now.year, now.month - 1, now.day, 19, 50, 0) - wibOffset;
    const nowMs = Date.UTC(now.year, now.month - 1, now.day, now.hour, now.minute, now.second) - wibOffset;
    return Math.round((targetMs - nowMs) / 1000);
  }

  function formatCutoffDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours === 0) return `${minutes} menit`;
    if (minutes === 0) return `${hours} jam`;
    return `${hours} jam ${minutes} menit`;
  }

  function setCutoffNotice(node, text, passed) {
    if (!node) return;
    node.textContent = text;
    node.classList.toggle("is-passed", passed);
    node.hidden = false;
  }

  function updateCutoff() {
    if (!el.cutoffStatus && !el.heroCutoffStatus && !el.checkoutCutoff && !el.checkoutReviewCutoff) return;

    const seconds = secondsUntilCutoff(new Date());
    const passed = seconds < 0;
    document.body.dataset.cutoff = passed ? "passed" : "open";

    const fullStatus = passed
      ? "Batas 19.50 WIB (WIB) telah lewat. Kirim ringkasan ke WhatsApp admin untuk konfirmasi manual; checkout tetap simulasi."
      : `Sisa sekitar ${formatCutoffDuration(seconds)} sampai batas 19.50 WIB (WIB), mengikuti jam device.`;

    if (el.cutoffStatus) el.cutoffStatus.textContent = fullStatus;
    if (el.heroCutoffStatus) {
      el.heroCutoffStatus.textContent = passed
        ? "Batas lewat"
        : `Sisa ${formatCutoffDuration(seconds)}`;
    }
    const heroCutoff = document.getElementById("heroCutoff");
    if (heroCutoff) heroCutoff.title = fullStatus;

    const notice = passed
      ? "Batas 19.50 WIB sudah lewat. Kirim ringkasan ke WhatsApp admin untuk konfirmasi manual; checkout ini tetap simulasi."
      : `Batas konfirmasi 19.50 WIB. Sisa sekitar ${formatCutoffDuration(seconds)}. Setelah batas ini, konfirmasi tetap bisa dikirim manual ke admin.`;

    setCutoffNotice(el.checkoutCutoff, notice, passed);
    setCutoffNotice(el.checkoutReviewCutoff, notice, passed);
  }

  function attachTilt(card, image) {
    if (prefersReducedMotion) return;
    card.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-2px)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
    card.addEventListener("focusin", () => {
      card.style.transform = "perspective(900px) rotateX(-1deg) rotateY(1deg) translateY(-2px)";
    });
    card.addEventListener("focusout", () => {
      card.style.transform = "";
    });
  }

  function renderProducts() {
      hidePhotoPopup();
      const list = filteredProducts();
      el.grid.replaceChildren();
      renderScene();

      if (list.length === 0) {
        el.empty.hidden = false;
        el.count.textContent = "0 produk";
        return;
      }

      el.empty.hidden = true;
      el.count.textContent = `${list.length} produk`;

    for (const [index, product] of list.entries()) {
      const card = makeEl("article", "product-card");
      card.dataset.productId = product.id;
      card.style.animationDelay = `${Math.min(index, 11) * 25}ms`;

      const media = makeEl("div", "product-media");
      const image = document.createElement("img");
      image.src = product.image;
      image.alt = imageAlt(product);
      image.width = 1200;
      image.height = 1200;
      image.loading = "lazy";
      image.decoding = "async";
      image.draggable = false;
      image.addEventListener("error", () => {
        media.classList.add("image-missing");
      });
      media.append(image);
      card.append(media);

      const body = makeEl("div", "product-body");
      const top = makeEl("div", "product-top");
      if (product.badge) {
        top.append(makeEl("span", "badge", product.badge));
      } else {
        top.append(makeEl("span"));
      }
      top.append(makeEl("span", "rating", `★ ${product.rating.toFixed(1)}`));
      body.append(top);

      body.append(makeEl("h3", "", product.name));
      body.append(makeEl("p", "product-summary", product.summary));
      body.append(makeEl("p", "product-meta", `Cocok untuk: ${product.suit.join(" · ")}`));

      const bottom = makeEl("div", "product-bottom");
      bottom.append(makeEl("strong", "price", formatMoney(product.price)));
      const add = makeEl("button", "button button-small", "Tambah");
      add.type = "button";
      add.dataset.add = product.id;
      add.setAttribute("aria-label", `Tambah ${product.name} ke keranjang`);
      bottom.append(add);
      body.append(bottom);

      card.append(body);
            el.grid.append(card);
            attachTilt(card, image);
          }
        }

        function sceneCard(product) {
          const card = makeEl("article", "scene-card");
          card.dataset.productId = product.id;

          const media = makeEl("div", "scene-media");
          const image = document.createElement("img");
          image.src = product.image;
          image.alt = imageAlt(product);
          image.width = 1200;
          image.height = 1200;
          image.loading = "lazy";
          image.decoding = "async";
          image.addEventListener("error", () => media.classList.add("image-missing"));
          media.append(image);

          const body = makeEl("div", "scene-body");
          body.append(makeEl("span", "scene-kicker", product.category));
          body.append(makeEl("h3", "", product.name));
          body.append(makeEl("strong", "scene-price", formatMoney(product.price)));

          const add = makeEl("button", "button button-small scene-add", "Tambah");
          add.type = "button";
          add.dataset.add = product.id;
          add.setAttribute("aria-label", `Tambah ${product.name} ke keranjang`);
          body.append(add);

          card.append(media, body);
          return card;
        }

        function updateSceneButtons() {
          if (!el.sceneViewport || !el.sceneTrack) return;
          const max = el.sceneTrack.scrollWidth - el.sceneViewport.clientWidth;
          el.scenePrev.disabled = el.sceneViewport.scrollLeft <= 2;
          el.sceneNext.disabled = el.sceneViewport.scrollLeft >= max - 2;
        }

        function scrollScene(direction) {
          if (!el.sceneViewport) return;
          const amount = Math.max(220, el.sceneViewport.clientWidth * 0.8);
          el.sceneViewport.scrollBy({
            left: direction * amount,
            behavior: prefersReducedMotion ? "auto" : "smooth"
          });
        }

        function renderScene() {
          if (!el.sceneTrack) return;
          const list = filteredProducts();
          el.sceneTrack.replaceChildren(...list.map(sceneCard));
          el.sceneViewport.scrollLeft = 0;
          el.sceneCount.textContent = list.length ? `${list.length} produk` : "0 produk";
          if (el.sceneEmpty) el.sceneEmpty.hidden = list.length !== 0;
          updateSceneButtons();
        }

        function bindScene() {
          if (!el.sceneTrack || !el.sceneViewport) return;

          el.sceneTrack.addEventListener("click", (event) => {
            const button = event.target.closest("[data-add]");
            if (!button) return;
            addToCart(button.dataset.add);
          });

          el.scenePrev.addEventListener("click", () => scrollScene(-1));
          el.sceneNext.addEventListener("click", () => scrollScene(1));

          el.sceneViewport.addEventListener("scroll", updateSceneButtons, { passive: true });
          el.sceneViewport.addEventListener("keydown", (event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              scrollScene(-1);
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              scrollScene(1);
            }
          });

          let drag = null;
          el.sceneViewport.addEventListener("pointerdown", (event) => {
            if (event.pointerType !== "mouse" || event.button !== 0) return;
            if (event.target.closest("button, a, input, select, textarea")) return;
            drag = { startX: event.clientX, startLeft: el.sceneViewport.scrollLeft, moved: false };
          });
          el.sceneViewport.addEventListener("pointermove", (event) => {
            if (!drag) return;
            const dx = event.clientX - drag.startX;
            if (!drag.moved && Math.abs(dx) > 4) drag.moved = true;
            if (!drag.moved) return;
            event.preventDefault();
            el.sceneViewport.scrollLeft = drag.startLeft - dx;
          });
          const endSceneDrag = () => {
            drag = null;
          };
          el.sceneViewport.addEventListener("pointerup", endSceneDrag);
          el.sceneViewport.addEventListener("pointercancel", endSceneDrag);
          window.addEventListener("resize", updateSceneButtons);
          requestAnimationFrame(updateSceneButtons);
        }

        function cartCount() {
    return cart.reduce((total, item) => total + item.qty, 0);
  }

  function cartSubtotal() {
    return cart.reduce((total, item) => {
      const product = productById.get(item.id);
      return product ? total + product.price * item.qty : total;
    }, 0);
  }

  function renderCart() {
    el.cartItems.replaceChildren();
    el.cartCount.textContent = String(cartCount());
    if (el.dragCartCount) el.dragCartCount.textContent = String(cartCount());
    if (el.dragCart) {
      el.dragCart.setAttribute("aria-label", `Keranjang, ${cartCount()} item`);
    }
    el.cartSubtotal.textContent = formatMoney(cartSubtotal());

    if (cart.length === 0) {
      el.cartEmpty.hidden = false;
      el.cartItems.hidden = true;
      el.checkoutBtn.disabled = true;
      return;
    }

    el.cartEmpty.hidden = true;
    el.cartItems.hidden = false;
    el.checkoutBtn.disabled = false;

    for (const item of cart) {
      const product = productById.get(item.id);
      if (!product) continue;

      const row = makeEl("div", "cart-item");
      const image = document.createElement("img");
      image.src = product.image;
      image.alt = imageAlt(product);
      image.width = 72;
      image.height = 72;
      row.append(image);

      const info = makeEl("div");
      info.append(makeEl("h3", "", product.name));
      info.append(makeEl("p", "cart-item-meta", `${formatMoney(product.price)} · per item`));

      const qty = makeEl("div", "qty");
      const decrease = makeEl("button", "", "−");
      decrease.type = "button";
      decrease.dataset.dec = item.id;
      decrease.setAttribute("aria-label", `Kurangi ${product.name}`);

      const qtyLabel = makeEl("span", "", String(item.qty));
      qtyLabel.setAttribute("aria-live", "polite");

      const increase = makeEl("button", "", "+");
      increase.type = "button";
      increase.dataset.inc = item.id;
      increase.setAttribute("aria-label", `Tambah ${product.name}`);

      qty.append(decrease, qtyLabel, increase);
      info.append(qty);
      row.append(info);

      const remove = makeEl("button", "cart-remove", "Hapus");
      remove.type = "button";
      remove.dataset.remove = item.id;
      remove.setAttribute("aria-label", `Hapus ${product.name} dari keranjang`);
      row.append(remove);

      el.cartItems.append(row);
    }
  }

  function addToCart(id) {
    const product = productById.get(id);
    if (!product) return;

    const existing = cart.find((item) => item.id === id);
    if (existing) {
      existing.qty = Math.min(existing.qty + 1, 99);
    } else {
      cart.push({ id, qty: 1 });
    }

    saveCart();
    renderCart();
    showToast(`${product.name} ditambahkan ke keranjang.`);
  }

  function changeQty(id, delta) {
    const item = cart.find((entry) => entry.id === id);
    if (!item) return;

    const next = item.qty + delta;
    if (next <= 0) {
      cart = cart.filter((entry) => entry.id !== id);
    } else {
      item.qty = Math.min(next, 99);
    }

    saveCart();
    renderCart();
  }

  function removeItem(id) {
    const product = productById.get(id);
    cart = cart.filter((entry) => entry.id !== id);
    saveCart();
    renderCart();
    if (product) showToast(`${product.name} dihapus dari keranjang.`);
  }

  function openCart() {
    hidePhotoPopup();
    lastFocused = document.activeElement;
    renderCart();
    el.cartDrawer.classList.add("is-open");
    el.cartDrawer.setAttribute("aria-hidden", "false");
    el.cartBackdrop.hidden = false;
    document.body.classList.add("drawer-open");
        window.setTimeout(() => {
          if (el.cartDrawer.classList.contains("is-open")) el.cartClose.focus();
        }, 320);
  }

  function closeCart() {
    if (!el.cartDrawer.classList.contains("is-open")) return;
    el.cartDrawer.classList.remove("is-open");
    el.cartDrawer.setAttribute("aria-hidden", "true");
    el.cartBackdrop.hidden = true;
    document.body.classList.remove("drawer-open");
    const target = lastFocused instanceof HTMLElement ? lastFocused : el.cartOpen;
    target.focus();
  }

  function summaryLine(container, label, value, isTotal = false) {
    const line = makeEl("div", isTotal ? "summary-line is-total" : "summary-line");
    line.append(makeEl("span", "", label), makeEl("strong", "", value));
    container.append(line);
  }

  function orderText() {
    const form = el.checkoutForm;
    const name = form.elements.namedItem("name").value.trim();
    const phone = form.elements.namedItem("phone").value.trim();
    const address = form.elements.namedItem("address").value.trim();
    const payment = form.elements.namedItem("payment").value;
    const note = form.elements.namedItem("note").value.trim();

    const lines = [
      "Halo UrbanGardenia, saya mau konfirmasi pesanan simulasi:",
      "",
      `Nama: ${name}`,
      `Telepon: ${phone}`,
      `Alamat: ${address}`,
      `Metode bayar: ${payment}`,
      "",
      "Produk:"
    ];

    for (const item of cart) {
      const product = productById.get(item.id);
      if (!product) continue;
      lines.push(`- ${item.qty} x ${product.name} — ${formatMoney(product.price * item.qty)}`);
    }

    lines.push("", `Subtotal: ${formatMoney(cartSubtotal())}`);
    if (note) lines.push(`Catatan: ${note}`);
    lines.push(
      "",
      "Batas konfirmasi: 19.50 WIB (WIB, jam device).",
      document.body.dataset.cutoff === "passed"
        ? "Batas konfirmasi sudah lewat; mohon konfirmasi manual melalui admin."
        : "Konfirmasi dapat dikirim sebelum batas 19.50 WIB.",
      "",
      "Checkout ini simulasi; tidak ada pembayaran yang diproses otomatis.",
      "Mohon dicek/dikonfirmasi oleh admin atau team order."
    );
    return lines.join("\n");
  }

  function fillCheckoutSummary() {
    el.checkoutSummary.replaceChildren();
    for (const item of cart) {
      const product = productById.get(item.id);
      if (!product) continue;
      summaryLine(el.checkoutSummary, `${item.qty} x ${product.name}`, formatMoney(product.price * item.qty));
    }
    summaryLine(el.checkoutSummary, "Subtotal", formatMoney(cartSubtotal()), true);
  }

  function fillReview() {
    el.reviewSummary.replaceChildren();
    for (const item of cart) {
      const product = productById.get(item.id);
      if (!product) continue;
      summaryLine(el.reviewSummary, `${item.qty} x ${product.name}`, formatMoney(product.price * item.qty));
    }
    summaryLine(el.reviewSummary, "Subtotal", formatMoney(cartSubtotal()), true);
    el.whatsappLink.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(orderText())}`;
  }

  function openCheckout() {
    if (cart.length === 0) return;
    hidePhotoPopup();
    lastModalFocus = el.cartOpen instanceof HTMLElement ? el.cartOpen : document.activeElement;
    closeCart();
    fillCheckoutSummary();
    el.checkoutError.hidden = true;
    el.checkoutFormView.hidden = false;
    el.checkoutReview.hidden = true;
    el.checkoutModal.hidden = false;
    document.body.classList.add("drawer-open");
    window.setTimeout(() => el.checkoutForm.name.focus(), 0);
  }

  function closeCheckout() {
      if (el.checkoutModal.hidden) return;
      el.checkoutModal.hidden = true;
      document.body.classList.remove("drawer-open");
      const target = lastModalFocus instanceof HTMLElement ? lastModalFocus : el.checkoutBtn;
      target.focus();
    }

    function getFocusable(container) {
      if (!container) return [];
      return [...container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )].filter((node) => node.getClientRects().length > 0 && !node.hasAttribute("hidden"));
    }

    function trapFocus(container, event) {
      const focusable = getFocusable(container);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!container.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }

  // --- Panggung produk: kartu bisa ditarik/di geser -------------------------
  function stageCard(product) {
    const card = makeEl("article", "stage-card");
    card.dataset.stageId = product.id;
    card.dataset.productId = product.id;
    card.tabIndex = 0;
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", `${product.name}, ${formatMoney(product.price)}. Geser kartu ini untuk memindahkannya.`);

    const imageWrap = makeEl("div", "stage-image");
    const image = document.createElement("img");
    image.src = product.image;
    image.alt = imageAlt(product);
    image.width = 1200;
    image.height = 1200;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => imageWrap.classList.add("image-missing"));
    imageWrap.append(image);

    const body = makeEl("div", "stage-body");
    body.append(makeEl("span", "stage-name", product.name));
    body.append(makeEl("strong", "stage-price", formatMoney(product.price)));
    body.append(makeEl("span", "stage-suit", product.suit.slice(0, 2).join(" · ")));

    const add = makeEl("button", "stage-add", "Tambah");
    add.type = "button";
    add.dataset.add = product.id;
    add.setAttribute("aria-label", `Tambah ${product.name} ke keranjang`);

    card.append(imageWrap, body, add);
    return card;
  }

  function stagePoint(card, index, positions, base) {
    const stored = positions[card.dataset.stageId] || { dx: 0, dy: 0 };
    const maxX = Math.max(0, el.productStage.clientWidth - card.offsetWidth - base.x);
    const maxY = Math.max(0, el.productStage.clientHeight - card.offsetHeight - base.y);
    const dx = Math.min(Math.max(stored.dx, -base.x), maxX);
    const dy = Math.min(Math.max(stored.dy, -base.y), maxY);
    return { dx, dy };
  }

  function applyStageCard(card, base, positions) {
    const point = stagePoint(card, 0, positions, base);
    card.style.transform = `translate3d(${point.dx}px, ${point.dy}px, 0)`;
  }

  function layoutStage() {
    if (!el.productStage || !el.stageCards) return;
    if (stageDrag) return;

    const stage = el.productStage;
    const cards = [...el.stageCards.children];
    if (!cards.length) return;

    const narrow = stage.clientWidth < 520;
    const tablet = stage.clientWidth < 760;
    const margin = narrow ? 4 : tablet ? 10 : 16;
    const gap = narrow ? 8 : tablet ? 10 : 14;
    const requestedColumns = narrow ? 2 : tablet ? 3 : 4;
    const cardWidth = narrow
      ? stage.clientWidth < 340 ? 128 : 140
      : stage.clientWidth < 760
        ? 164
        : stage.clientWidth < 1050
          ? 190
          : 216;
    const maxColumns = Math.floor((stage.clientWidth - margin + gap) / (cardWidth + gap));
    const columns = Math.max(1, Math.min(requestedColumns, maxColumns));

    cards.forEach((card) => {
      card.style.width = `${cardWidth}px`;
    });

    // Ukur setelah lebar diterapkan; tinggi konten bisa berbeda antar produk.
    const heights = cards.map((card) => card.offsetHeight);
    const maxHeight = Math.max(...heights);
    const rows = Math.ceil(cards.length / columns);
    const totalHeight = margin * 2 + rows * (maxHeight + gap) + gap;
    stage.style.height = `${totalHeight}px`;

    cards.forEach((card, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const base = {
        x: margin + column * (cardWidth + gap),
        y: margin + row * (maxHeight + gap)
      };
      card.style.left = `${base.x}px`;
      card.style.top = `${base.y}px`;
      card.dataset.base = `${base.x},${base.y}`;
      applyStageCard(card, base, stagePositions);
    });
  }

  function saveCurrentStage() {
    if (!el.stageCards) return;
    for (const card of el.stageCards.children) {
      const base = card.dataset.base;
      if (!base) continue;
      const transform = card.style.transform;
      const match = transform.match(/translate3d\(([-\d.]+)px,\s*([-\d.]+)px/);
      const dx = match ? Number(match[1]) : 0;
      const dy = match ? Number(match[2]) : 0;
      stagePositions[card.dataset.stageId] = { dx, dy };
    }
    saveStagePositions();
  }

  function bindStage() {
    if (!el.stageCards || !el.productStage) return;

    el.stageCards.append(...products.map(stageCard));

    const onPointerDown = (event) => {
      const card = event.target.closest(".stage-card");
      if (!card || event.target.closest("button")) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (stageDrag) return;

      const base = card.dataset.base;
      const [x, y] = base ? base.split(",").map(Number) : [0, 0];
      const touch = event.pointerType === "touch";
      stageDrag = {
        card,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        dx: 0,
        dy: 0,
        moved: false,
        active: !touch,
        touch,
        base: { x, y }
      };
      if (!touch) {
        try {
          card.setPointerCapture?.(event.pointerId);
        } catch (error) {
          // Skenario sintetis/lingkungan tidak selalu mendukung pointer capture.
        }
        card.classList.add("is-dragging");
        event.preventDefault();
      }
    };

    const onPointerMove = (event) => {
      if (!stageDrag || event.pointerId !== stageDrag.pointerId) return;
      const dx = event.clientX - stageDrag.startX;
      const dy = event.clientY - stageDrag.startY;

      if (stageDrag.touch && !stageDrag.active) {
        // Geser vertikal di kartu tetap boleh menggulir halaman; geser
        // horizontal baru mulai memindahkan kartu.
        if (Math.abs(dx) < 8) return;
        if (Math.abs(dx) <= Math.abs(dy)) return;
        stageDrag.active = true;
        try {
          stageDrag.card.setPointerCapture?.(event.pointerId);
        } catch (error) {
          // Pointer capture sintetis/lingkungan tidak selalu tersedia.
        }
        stageDrag.card.classList.add("is-dragging");
        event.preventDefault();
      }

      if (!stageDrag.active) return;
      if (!stageDrag.moved && Math.hypot(dx, dy) > 4) {
        stageDrag.moved = true;
      }
      if (!stageDrag.moved) return;
      event.preventDefault();

      const card = stageDrag.card;
      const stageRect = el.productStage.getBoundingClientRect();
      const maxDx = Math.max(0, stageRect.width - card.offsetWidth - stageDrag.base.x);
      const maxDy = Math.max(0, stageRect.height - card.offsetHeight - stageDrag.base.y);
      stageDrag.dx = Math.min(Math.max(dx, -stageDrag.base.x), maxDx);
      stageDrag.dy = Math.min(Math.max(dy, -stageDrag.base.y), maxDy);

      card.style.transform = `translate3d(${stageDrag.dx}px, ${stageDrag.dy}px, 0)`;
    };

    const endDrag = (event) => {
      if (!stageDrag) return;
      if (event.pointerId !== stageDrag.pointerId) return;
      if (!stageDrag.active) {
        stageDrag = null;
        return;
      }
      const card = stageDrag.card;
      if (stageDrag.moved) saveCurrentStage();
      card.classList.remove("is-dragging");
      card.style.transform = "";
      // Terapkan posisi tersimpan agar transform 3D tidak menempel setelah drag.
      const base = card.dataset.base;
      if (base) {
        const [x, y] = base.split(",").map(Number);
        const pos = stagePositions[card.dataset.stageId] || { dx: 0, dy: 0 };
        card.style.transform = `translate3d(${pos.dx}px, ${pos.dy}px, 0)`;
      }
      stageDrag = null;
    };

    el.stageCards.addEventListener("pointerdown", onPointerDown);
    el.stageCards.addEventListener("pointermove", onPointerMove);
    el.stageCards.addEventListener("pointerup", endDrag);
    el.stageCards.addEventListener("pointercancel", endDrag);

    el.stageCards.addEventListener("click", (event) => {
      const button = event.target.closest("[data-add]");
      if (!button) return;
      addToCart(button.dataset.add);
    });

    el.stageReset?.addEventListener("click", () => {
      stagePositions = {};
      saveStagePositions();
      if (el.stageCards) {
        for (const card of el.stageCards.children) {
          card.style.transform = "";
          const base = card.dataset.base;
          if (base) {
            const [x, y] = base.split(",").map(Number);
            const pos = stagePositions[card.dataset.stageId] || { dx: 0, dy: 0 };
            card.style.transform = `translate3d(${pos.dx}px, ${pos.dy}px, 0)`;
          }
        }
      }
      showToast("Posisi panggung direset.");
    });

    window.addEventListener("resize", () => {
      window.clearTimeout(layoutStage._timer);
      layoutStage._timer = window.setTimeout(() => {
        for (const card of [...el.stageCards.children]) {
          const pos = stagePositions[card.dataset.stageId] || { dx: 0, dy: 0 };
          card.style.transform = `translate3d(${pos.dx}px, ${pos.dy}px, 0)`;
        }
        layoutStage();
      }, 120);
    });
  }

  // --- Panggung: video di-scrub oleh scroll --------------------------------
  function setPanggungVideoTime(progress) {
    const video = el.sceneVideo;
    if (!video || prefersReducedMotion) return;
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    if (video.readyState < 2 || video.seeking) return;

    const target = Math.min(0.999, Math.max(0, progress)) * video.duration;
    if (Math.abs(target - video.currentTime) < 0.02) return;

    try {
      video.currentTime = target;
    } catch (error) {
      // Browser menahan seek bila data belum siap; scroll berikutnya mencoba lagi.
    }
  }

  function updatePanggung() {
    if (!el.panggung || !el.sceneVideo || !el.panggungCopy) return;

    const rect = el.panggung.getBoundingClientRect();
    const travel = el.panggung.offsetHeight - window.innerHeight;
    const progress = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 0;
    const visible = rect.bottom > 0 && rect.top < window.innerHeight;

    if (!prefersReducedMotion && visible) setPanggungVideoTime(progress);

    if (progress < 0.36) {
      el.panggungText.textContent = "Skrol untuk menggeser video. Satu ruang, satu kebiasaan, dan tanaman yang benar-benar cocok.";
    } else if (progress < 0.72) {
      el.panggungText.textContent = "Tanaman, pot, dan perlengkapan dipilih berdasarkan ruang dan kebiasaan Anda — bukan cuma tren.";
    } else {
      el.panggungText.textContent = "Lanjut ke katalog untuk melihat pilihan yang paling pas, lalu tambahkan yang Anda cinta.";
    }

    el.panggungCopy.style.opacity = String(Math.min(1, Math.max(0, 1 - progress * 1.8)));
    el.panggungCopy.style.transform = `translateY(${(-progress * 34).toFixed(1)}px)`;
    if (el.panggungProgress) el.panggungProgress.style.width = `${progress * 100}%`;
    if (el.panggungPercent) el.panggungPercent.textContent = `${Math.round(progress * 100)}%`;
    syncPanggungVideo();
  }

  function syncPanggungVideo() {
    if (!el.panggung || !el.sceneVideo) return;

    if (prefersReducedMotion) {
      el.sceneVideo.pause();
      return;
    }

    const rect = el.panggung.getBoundingClientRect();
    const visible = rect.bottom > 0 && rect.top < window.innerHeight;

    if (!visible) {
      el.sceneVideo.pause();
      return;
    }

    // Video hanya bergerak saat scroll memindahkan currentTime.
    // Jangan auto-play/loop agar tidak tampil seperti video biasa.
    if (!el.sceneVideo.paused) el.sceneVideo.pause();
  }

  function requestPanggungUpdate() {
    if (panggungRaf) return;
    panggungRaf = window.requestAnimationFrame(() => {
      panggungRaf = 0;
      updatePanggung();
    });
  }

  function bindPanggung() {
    if (!el.panggung) return;
    el.sceneVideo?.addEventListener("loadedmetadata", () => {
      syncPanggungVideo();
      requestPanggungUpdate();
    });
    el.sceneVideo?.addEventListener("loadeddata", syncPanggungVideo);
    el.sceneVideo?.addEventListener("seeked", requestPanggungUpdate);
    el.sceneVideo?.addEventListener("pause", requestPanggungUpdate);
    window.addEventListener("scroll", requestPanggungUpdate, { passive: true });
    window.addEventListener("resize", requestPanggungUpdate);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        el.sceneVideo?.pause();
        return;
      }
      syncPanggungVideo();
      requestPanggungUpdate();
    });
    el.sceneVideo?.pause();
    syncPanggungVideo();
    requestPanggungUpdate();
  }

  function bindTilts() {
    document.querySelectorAll("[data-tilt], .value-card, .care-card, .steps li, .contact-card").forEach((visual) => {
      visual.addEventListener("pointermove", (event) => {
        if (prefersReducedMotion || event.pointerType === "touch") return;
        const rect = visual.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        visual.style.transform = `rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`;
      });
      visual.addEventListener("pointerleave", () => {
        visual.style.transform = "";
      });
    });
  }

  function bindDragToCart() {
    if (!el.grid || !el.dragCart) return;

    let drag = null;
    let ghost = null;
    let dragEndedAt = 0;

    const cartTargetRect = () => el.dragCart.getBoundingClientRect();

    const clearDragState = (notify = false) => {
      if (ghost) {
        ghost.remove();
        ghost = null;
      }
      if (drag) {
        drag.card.classList.remove("is-dragging", "is-drop-target");
        drag = null;
      }
      el.dragCart.classList.remove("is-over");
      document.body.classList.remove("is-dragging-product");
      dragEndedAt = performance.now();
      if (notify) showToast("Taruh produk di logo keranjang untuk menambahnya.");
    };

    const createGhost = (card, x, y) => {
      if (ghost) ghost.remove();
      ghost = card.cloneNode(true);
      ghost.classList.add("drag-ghost");
      ghost.classList.remove("is-dragging", "is-drop-target");
      ghost.querySelectorAll("button, a").forEach((control) => control.remove());
      ghost.querySelectorAll("img").forEach((image) => {
        image.loading = "eager";
        image.decoding = "sync";
      });
      ghost.style.animation = "none";
      ghost.style.animationDelay = "0ms";
      ghost.style.pointerEvents = "none";
      ghost.style.left = `${x}px`;
      ghost.style.top = `${y}px`;
      ghost.style.width = `${Math.round(card.getBoundingClientRect().width)}px`;
      document.body.append(ghost);
      requestAnimationFrame(() => {
        if (ghost) ghost.style.opacity = "0.97";
      });
    };

    const moveGhost = (x, y) => {
      if (!ghost || !drag) return;
      ghost.style.left = `${x}px`;
      ghost.style.top = `${y}px`;
      const rect = cartTargetRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const near =
        Math.abs(x - cx) < Math.max(rect.width * 0.95, 120) &&
        Math.abs(y - cy) < Math.max(rect.height * 1.45, 120);
      el.dragCart.classList.toggle("is-over", near);
      drag.card.classList.toggle("is-drop-target", near);
    };

    const beginDrag = (card, x, y, id) => {
      drag = { id, card, startX: x, startY: y, active: false };
      drag.card.classList.add("is-dragging");
      document.body.classList.add("is-dragging-product");
      hidePhotoPopup();
    };

    const moveDrag = (x, y) => {
      if (!drag) return;
      if (!drag.active) {
        if (Math.hypot(x - drag.startX, y - drag.startY) < 7) return;
        drag.active = true;
        createGhost(drag.card, x, y);
      }
      moveGhost(x, y);
    };

    const dropDrag = (x, y, notify = true) => {
      if (!drag) return;
      if (!drag.active) {
        drag = null;
        return;
      }

      const rect = cartTargetRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const near =
        Math.abs(x - cx) < Math.max(rect.width * 0.95, 120) &&
        Math.abs(y - cy) < Math.max(rect.height * 1.45, 120);

      if (near && ghost) {
        ghost.style.left = `${x}px`;
        ghost.style.top = `${y}px`;
        ghost.style.transform = "translate(-50%, -50%) rotate(2deg) scale(1.04)";
        ghost.style.opacity = "0.98";

        const finish = () => {
          if (!drag) return;
          if (ghost) ghost.remove();
          ghost = null;
          drag.card.classList.remove("is-dragging", "is-drop-target");
          drag = null;
          el.dragCart.classList.remove("is-over");
          document.body.classList.remove("is-dragging-product");
          dragEndedAt = performance.now();
          if (!el.cartDrawer.classList.contains("is-open")) {
            window.setTimeout(() => openCart(), 480);
          }
        };

        addToCart(drag.id);

        if (prefersReducedMotion || !ghost.animate) {
          finish();
        } else {
          const to = `translate(${cx - ghost.offsetWidth / 2}px, ${cy - ghost.offsetHeight / 2}px) scale(.12) rotate(0deg)`;
          const animation = ghost.animate(
            [
              { transform: "translate(-50%, -50%) rotate(2deg) scale(1.04)", opacity: 0.98 },
              { transform: to, opacity: 0 }
            ],
            { duration: 480, easing: "cubic-bezier(.22,.9,.24,1)", fill: "forwards" }
          );
          animation.onfinish = finish;
          window.setTimeout(finish, 900);
        }
      } else {
        if (ghost) {
          ghost.animate(
            [
              { transform: "translate(-50%, -50%) rotate(2deg) scale(1.04)", opacity: 0.98 },
              { transform: "translate(-50%, -50%) scale(.94)", opacity: 0 }
            ],
            { duration: 220, easing: "ease-in", fill: "forwards" }
          ).onfinish = () => {
            if (ghost) ghost.remove();
            ghost = null;
          };
        }
        if (drag) drag.card.classList.remove("is-dragging", "is-drop-target");
        drag = null;
        el.dragCart.classList.remove("is-over");
        document.body.classList.remove("is-dragging-product");
        dragEndedAt = performance.now();
        if (notify) showToast("Taruh produk di logo keranjang untuk menambahnya.");
      }
    };

    const startMouse = (event) => {
      if (event.button !== 0) return;
      if (event.target.closest("button, a, input, select, textarea")) return;
      const card = event.target.closest(".product-card");
      if (!card || !card.dataset.productId) return;
      beginDrag(card, event.clientX, event.clientY, card.dataset.productId);
    };

    const moveMouse = (event) => moveDrag(event.clientX, event.clientY);
    const dropMouse = (event) => dropDrag(event.clientX, event.clientY, true);

    let touch = null;

    const cancelTouch = () => {
      if (!touch) return;
      window.clearTimeout(touch.timer);
      touch = null;
      if (drag) {
        drag.card.classList.remove("is-dragging", "is-drop-target");
        drag = null;
      }
      if (ghost) {
        ghost.remove();
        ghost = null;
      }
      el.dragCart.classList.remove("is-over");
      document.body.classList.remove("is-dragging-product");
    };

    const startTouch = (event) => {
      if (event.target.closest("button, a, input, select, textarea")) return;
      const card = event.target.closest(".product-card");
      if (!card || !card.dataset.productId) return;
      const t = event.changedTouches[0];
      if (!t) return;
      touch = {
        id: card.dataset.productId,
        card,
        identifier: t.identifier,
        startX: t.clientX,
        startY: t.clientY,
        active: false,
        timer: window.setTimeout(() => {
          if (!touch || touch.identifier !== t.identifier) return;
          touch.active = true;
          beginDrag(touch.card, touch.startX, touch.startY, touch.id);
        }, 260)
      };
      hidePhotoPopup();
    };

    const moveTouch = (event) => {
      if (!touch) return;
      const t = [...event.changedTouches, ...event.touches].find((item) => item.identifier === touch.identifier);
      if (!t) return;
      if (!touch.active) {
        if (Math.hypot(t.clientX - touch.startX, t.clientY - touch.startY) > 12) {
          window.clearTimeout(touch.timer);
          touch = null;
        }
        return;
      }
      event.preventDefault();
      moveDrag(t.clientX, t.clientY);
    };

    const endTouch = (event) => {
      if (!touch) return;
      const t = [...event.changedTouches, ...event.touches].find((item) => item.identifier === touch.identifier);
      window.clearTimeout(touch.timer);
      if (!touch.active) {
        const id = touch.id;
        touch = null;
        addToCart(id);
        return;
      }
      if (t) {
        dropDrag(t.clientX, t.clientY, true);
      } else {
        cancelTouch();
      }
    };

    el.grid.addEventListener("mousedown", startMouse);
    window.addEventListener("mousemove", moveMouse, { passive: true });
    window.addEventListener("mouseup", dropMouse);
    el.grid.addEventListener("touchstart", startTouch, { passive: true });
    window.addEventListener("touchmove", moveTouch, { passive: false });
    window.addEventListener("touchend", endTouch);
    window.addEventListener("touchcancel", cancelTouch);
    window.addEventListener("blur", () => {
      clearDragState();
      touch = null;
    });
    el.grid.addEventListener(
      "click",
      (event) => {
        if (performance.now() - dragEndedAt < 700) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      true
    );
  }

  function bindEvents() {
      bindScene();
      el.grid.addEventListener("click", (event) => {
      const button = event.target.closest("[data-add]");
      if (!button) return;
      addToCart(button.dataset.add);
    });

    el.grid.addEventListener("pointerleave", hidePhotoPopup);
    window.addEventListener("scroll", hidePhotoPopup, { passive: true });
    window.addEventListener("resize", hidePhotoPopup);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") hidePhotoPopup();
    });

    el.filters.addEventListener("click", (event) => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;
      activeFilter = button.dataset.filter;
      el.filters.querySelectorAll(".filter").forEach((item) => {
        item.classList.toggle("is-active", item === button);
      });
      renderProducts();
    });

    el.search.addEventListener("input", () => {
      query = el.search.value;
      renderProducts();
    });

    el.sort.addEventListener("change", () => {
      sortMode = el.sort.value;
      renderProducts();
    });

    el.cartOpen.addEventListener("click", openCart);
    el.contactCart?.addEventListener("click", openCart);
    el.dragCart?.addEventListener("click", openCart);
    el.cartClose.addEventListener("click", closeCart);
    el.cartBackdrop.addEventListener("click", closeCart);
    el.checkoutBtn.addEventListener("click", openCheckout);

    el.cartItems.addEventListener("click", (event) => {
      const increment = event.target.closest("[data-inc]");
      if (increment) {
        changeQty(increment.dataset.inc, 1);
        return;
      }
      const decrement = event.target.closest("[data-dec]");
      if (decrement) {
        changeQty(decrement.dataset.dec, -1);
        return;
      }
      const remove = event.target.closest("[data-remove]");
      if (remove) removeItem(remove.dataset.remove);
    });

    el.checkoutClose.addEventListener("click", closeCheckout);
    el.checkoutModal.querySelector("[data-close-modal]").addEventListener("click", closeCheckout);
    el.continueShopping.addEventListener("click", () => {
      el.checkoutModal.hidden = true;
      document.body.classList.remove("drawer-open");
      el.cartOpen.focus();
    });

    el.checkoutForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = el.checkoutForm.elements.namedItem("name").value.trim();
      const phone = el.checkoutForm.elements.namedItem("phone").value.trim();
      const address = el.checkoutForm.elements.namedItem("address").value.trim();

      if (!name || !phone || !address) {
        el.checkoutError.textContent = "Lengkapi nama, nomor telepon, dan alamat lengkap.";
        el.checkoutError.hidden = false;
        if (!name) document.getElementById("customerName").focus();
        else if (!phone) document.getElementById("customerPhone").focus();
        else document.getElementById("customerAddress").focus();
        return;
      }

      el.checkoutError.hidden = true;
      el.checkoutFormView.hidden = true;
      el.checkoutReview.hidden = false;
      fillReview();
    });

    el.copySummary.addEventListener("click", async () => {
      const text = orderText();
      let copied = false;

      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch (error) {
          copied = legacyCopy(text);
        }
      } else {
        copied = legacyCopy(text);
      }

      if (!copied) {
        showToast("Gagal menyalin. Buka WhatsApp dan salin manual.");
        return;
      }

      el.copySummary.textContent = "Tersalin";
      window.setTimeout(() => {
        el.copySummary.textContent = "Salin ringkasan";
      }, 2000);
      showToast("Ringkasan disalin.");
    });

    el.navToggle.addEventListener("click", () => {
          const open = !el.siteNav.classList.contains("is-open");
          el.siteNav.classList.toggle("is-open", open);
          el.navToggle.setAttribute("aria-expanded", String(open));
          if (open) {
            window.setTimeout(() => el.siteNav.querySelector("a")?.focus(), 0);
          } else {
            el.navToggle.focus();
          }
        });

        el.siteNav.addEventListener("click", (event) => {
          if (event.target.closest("a")) {
            el.siteNav.classList.remove("is-open");
            el.navToggle.setAttribute("aria-expanded", "false");
          }
        });

        let scrollFrame = 0;
        const updateScrollUI = () => {
          scrollFrame = 0;
          const y = window.scrollY;
          if (el.siteHeader) el.siteHeader.classList.toggle("is-scrolled", y > 8);

          const max = document.documentElement.scrollHeight - window.innerHeight;
          if (el.scrollProgress) {
            el.scrollProgress.style.width = `${max > 0 ? (y / max) * 100 : 0}%`;
          }

          const links = [...(el.siteNav?.querySelectorAll("a") || [])];
          let active = links[0];
          for (const link of links) {
            const href = link.getAttribute("href");
            if (!href || !href.startsWith("#")) continue;
            const section = document.getElementById(href.slice(1));
            if (!section) continue;
            if (section.getBoundingClientRect().top <= 180) active = link;
          }
          links.forEach((link) => {
            if (link === active) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
          });
        };
        const requestScrollUI = () => {
          if (scrollFrame) return;
          scrollFrame = window.requestAnimationFrame(updateScrollUI);
        };
        requestScrollUI();
        window.addEventListener("scroll", requestScrollUI, { passive: true });

        document.addEventListener("keydown", (event) => {
          if (event.key === "Tab") {
            const modalOpen = !el.checkoutModal.hidden;
            const drawerOpen = el.cartDrawer.classList.contains("is-open");
            if (!modalOpen && !drawerOpen) return;
            trapFocus(modalOpen ? el.checkoutModal : el.cartDrawer, event);
            return;
          }
          if (event.key !== "Escape") return;
          if (el.siteNav?.classList.contains("is-open")) {
            el.siteNav.classList.remove("is-open");
            el.navToggle.setAttribute("aria-expanded", "false");
            el.navToggle.focus();
            return;
          }
          if (!el.checkoutModal.hidden) {
            closeCheckout();
            return;
          }
          if (el.cartDrawer.classList.contains("is-open")) closeCart();
        });
  }

  bindStage();
  bindPanggung();
  bindTilts();
  renderProducts();
  bindDragToCart();
  renderCart();
  bindEvents();
  layoutStage();
  updateCutoff();
  window.setInterval(updateCutoff, 30000);

  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (event) => {
    prefersReducedMotion = event.matches;
  });
})();