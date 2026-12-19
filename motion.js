(() => {
  "use strict";

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = motionQuery.matches;
  motionQuery.addEventListener?.("change", (event) => {
    reducedMotion = event.matches;
  });

  const products = window.URBAN_GARDENIA_PRODUCTS || [];
  const productById = new Map(products.map((product) => [product.id, product]));
  const money = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  });

  /* ---------------------------------------------------------------------
     1. Parallax halus pada tumpukan kartu hero
     ------------------------------------------------------------------ */
  const heroVisual = document.querySelector(".hero-visual");
  const heroStack = document.querySelector(".hero-stack");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (heroVisual && heroStack && canHover && !reducedMotion) {
    let frame = 0;
    let offsetX = 0;
    let offsetY = 0;

    const apply = () => {
      frame = 0;
      heroStack.style.setProperty("--px", `${offsetX.toFixed(2)}px`);
      heroStack.style.setProperty("--py", `${offsetY.toFixed(2)}px`);
    };

    heroVisual.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        const rect = heroVisual.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width - 0.5));
        const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height - 0.5));
        offsetX = -x * 12;
        offsetY = -y * 10;
        if (!frame) frame = window.requestAnimationFrame(apply);
      },
      { passive: true }
    );

    const reset = () => {
      offsetX = 0;
      offsetY = 0;
      if (!frame) frame = window.requestAnimationFrame(apply);
    };

    heroVisual.addEventListener("pointerleave", reset);
    heroVisual.addEventListener("pointercancel", reset);
  }

  /* ---------------------------------------------------------------------
     2. Tilt 3D halus pada foto hero, panggung, dan panggung produk
     ------------------------------------------------------------------ */
  function bindImageTilt(selector, maxDegrees = 7) {
    document.querySelectorAll(selector).forEach((holder) => {
      const image = holder.querySelector("img");
      if (!image) return;

      let frame = 0;
      let x = 0;
      let y = 0;

      const apply = () => {
        frame = 0;
        image.style.setProperty("--rx", `${(-y).toFixed(2)}deg`);
        image.style.setProperty("--ry", `${x.toFixed(2)}deg`);
      };

      holder.addEventListener(
        "pointermove",
        ( event ) => {
          if (event.pointerType === "touch" || reducedMotion) return;
          if (holder.classList.contains("is-dragging")) return;
          const rect = holder.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const nx = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width - 0.5));
          const ny = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height - 0.5));
          x = nx * maxDegrees;
          y = ny * maxDegrees;
          if (!frame) frame = window.requestAnimationFrame(apply);
        },
        { passive: true }
      );

      const reset = () => {
        x = 0;
        y = 0;
        if (!frame) frame = window.requestAnimationFrame(apply);
      };

      holder.addEventListener("pointerleave", reset);
      holder.addEventListener("pointercancel", reset);
    });
  }

  bindImageTilt(".hero-card", 7);
  bindImageTilt(".panggung-card", 6);
  bindImageTilt(".stage-card", 6);

  /* ---------------------------------------------------------------------
     3. Pratinjau foto saat kursor melewati (kursor mouse saja)
     ------------------------------------------------------------------ */
  const popup = document.getElementById("photoPopup");
  const popupImage = document.getElementById("popupImage");
  const popupName = document.getElementById("popupName");
  const popupPrice = document.getElementById("popupPrice");
  const popupSummary = document.getElementById("popupSummary");

  if (popup && popupImage && popupName && popupPrice && popupSummary) {
    let activeHolder = null;
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;

    const hidePopup = () => {
      popup.classList.remove("is-visible");
      popup.setAttribute("aria-hidden", "true");
      activeHolder = null;
      popupImage.style.setProperty("--rx", "0deg");
      popupImage.style.setProperty("--ry", "0deg");
    };

    const positionPopup = () => {
      frame = 0;
      const pad = 12;
      const rect = popup.getBoundingClientRect();
      let left = pointerX + 18;
      let top = pointerY + 18;

      if (left + rect.width > window.innerWidth - pad) {
        left = pointerX - rect.width - 18;
      }
      if (top + rect.height > window.innerHeight - pad) {
        top = pointerY - rect.height - 18;
      }

      left = Math.max(pad, Math.min(left, window.innerWidth - rect.width - pad));
      top = Math.max(pad, Math.min(top, window.innerHeight - rect.height - pad));
      popup.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    };

    const tiltPopup = () => {
      frame = 0;
      const rect = popup.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(-1, Math.min(1, (pointerX - rect.left) / rect.width - 0.5)) * 8;
      const y = Math.max(-1, Math.min(1, (pointerY - rect.top) / rect.height - 0.5)) * 8;
      popupImage.style.setProperty("--rx", `${(-y).toFixed(2)}deg`);
      popupImage.style.setProperty("--ry", `${x.toFixed(2)}deg`);
    };

    const requestMove = () => {
      if (!frame) frame = window.requestAnimationFrame(() => {
        frame = 0;
        positionPopup();
        tiltPopup();
      });
    };

    const fillPopup = (product) => {
      popupImage.src = product.image;
      popupImage.alt = product.imageAlt || `Foto ${product.name}`;
      popupName.textContent = product.name;
      popupPrice.textContent = money.format(product.price);
      popupSummary.textContent = product.summary;
    };

    const showFor = (holder, x, y) => {
      const product = productById.get(holder.dataset.productId);
      if (!product) {
        hidePopup();
        return;
      }

      if (activeHolder !== holder) {
        activeHolder = holder;
        fillPopup(product);
        popup.classList.add("is-visible");
        popup.setAttribute("aria-hidden", "false");
      }

      pointerX = x;
      pointerY = y;
      if (!frame) frame = window.requestAnimationFrame(() => {
        frame = 0;
        positionPopup();
        tiltPopup();
      });
    };

    document.addEventListener(
      "pointerover",
      (event) => {
        if (event.pointerType !== "mouse" || reducedMotion) return;
        if (event.target.closest(".cart-drawer, .modal, .photo-popup")) return;

        const holder = event.target.closest("[data-product-id]");
        if (!holder) {
          if (activeHolder) hidePopup();
          return;
        }
        showFor(holder, event.clientX, event.clientY);
      },
      { passive: true }
    );

    document.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse" || reducedMotion) return;
        if (!popup.classList.contains("is-visible")) return;

        const holder = event.target.closest("[data-product-id]");
        if (!holder || holder !== activeHolder) {
          hidePopup();
          return;
        }

        pointerX = event.clientX;
        pointerY = event.clientY;
        requestMove();
      },
      { passive: true }
    );

    document.addEventListener(
      "pointerout",
      (event) => {
        if (event.pointerType !== "mouse") return;
        const holder = event.target.closest("[data-product-id]");
        if (holder && holder.contains(event.relatedTarget)) return;
        if (activeHolder && (!holder || !activeHolder.contains(event.relatedTarget))) {
          hidePopup();
        }
      },
      { passive: true }
    );

    window.addEventListener("scroll", hidePopup, { passive: true });
    window.addEventListener("resize", hidePopup);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") hidePopup();
    });
  }

  /* ---------------------------------------------------------------------
     4. Reveal halus saat masuk viewport
     ------------------------------------------------------------------ */
  const revealTargets = document.querySelectorAll(
    ".section-head, .value-card, .care-card, .steps li, .contact-card, .order-notes, .faq-list, .footer-inner, [data-reveal]"
  );

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealTargets.forEach((element) => element.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealTargets.forEach((element) => {
      element.classList.add("reveal");
      observer.observe(element);
    });
  }

  /* ---------------------------------------------------------------------
     5. Menu mobile: tutup saat klik di luar atau saat melebar ke desktop
     ------------------------------------------------------------------ */
  const navToggle = document.getElementById("navToggle");
  const siteNav = document.getElementById("siteNav");

  const closeNav = () => {
    if (!siteNav) return;
    siteNav.classList.remove("is-open");
    navToggle?.setAttribute("aria-expanded", "false");
  };

  document.addEventListener("pointerdown", (event) => {
    if (!siteNav?.classList.contains("is-open")) return;
    if (event.target.closest(".site-header")) return;
    closeNav();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) closeNav();
  });
})();