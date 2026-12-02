const productData = {
  "product-01": {
    titleKey: "product.basic001.detailTitle",
    descriptionKey: "product.basic001.description",
    modelNumber: "001",
    images: [
      "../assets/products/basic_001/1.jpg",
      "../assets/products/basic_001/2.jpg",
      "../assets/products/basic_001/3.jpg",
      "../assets/products/basic_001/4.jpg",
      "../assets/products/basic_001/5.jpg",
      "../assets/products/basic_001/6.jpg",
    ],
    sku: "BM-001",
    typeKey: "product.basic001.type",
    dimensions: "30 x 100 x 200",
    origin: "01.2027",
    priceKey: "product.comingSoon",
    reference: "001 / 2026",
  },

  "product-02": {
    titleKey: "product.basic002.detailTitle",
    descriptionKey: "product.basic002.description",
    modelNumber: "002",
    images: [
      "../assets/products/basic_002/1.jpg",
      "../assets/products/basic_002/2.jpg",
      "../assets/products/basic_002/3.jpg",
      "../assets/products/basic_002/4.jpg",
      "../assets/products/basic_002/5.jpg",
      "../assets/products/basic_002/6.jpg",
    ],
    sku: "BM-002",
    typeKey: "product.basic002.type",
    dimensions: "30 x 100 x 300",
    origin: "01.2027",
    priceKey: "product.comingSoon",
    reference: "002 / 2026",
  },
};

const overlay = document.querySelector("#product-overlay");
const detailPanel = overlay?.querySelector(".product-detail");
const closeButton = overlay?.querySelector(".product-detail__close");
const backdrop = overlay?.querySelector(".product-overlay__backdrop");

const backgroundElements = [
  document.querySelector(".site-header"),
  document.querySelector("main"),
].filter(Boolean);

let previousFocus = null;
let closeTimer;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function setProductField(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function translateProductField(key, fallback = "") {
  return window.i18n?.t(key) || fallback;
}

function openProduct(card) {
  const product = productData[card.dataset.product];
  if (!product || !overlay) return;

  clearTimeout(closeTimer);
  previousFocus = card;

  setProductField("product-title", translateProductField(product.titleKey));
  setProductField(
    "product-description",
    translateProductField(product.descriptionKey),
  );
  setProductField("product-sku", product.sku);
  setProductField(
    "product-type",
    translateProductField(product.typeKey),
  );
  setProductField("product-dimensions", product.dimensions);
  setProductField("product-origin", product.origin);
  setProductField("product-price", translateProductField(product.priceKey));
  setProductField("product-reference", product.reference);

  productModelViewer?.setAttribute("data-product-3d", product.modelNumber);
  setProductImages(product.images);
  const enquiry = document.querySelector("#product-enquiry");

  if (enquiry) {
    const subject = encodeURIComponent(`Enquiry about ${product.title}`);

    enquiry.href = `mailto:contact@basicmaterials.studio?subject=${subject}`;
  }

  card.scrollIntoView({
    behavior: reducedMotion.matches ? "instant" : "smooth",
    block: "center",
  });
  overlay.setAttribute("aria-hidden", "false");
  overlay.classList.add("is-open");
  document.body.classList.add("overlay-open");

  backgroundElements.forEach((el) => (el.inert = true));
  closeButton?.focus({ preventScroll: true });
}

function closeProduct() {
  if (!overlay?.classList.contains("is-open")) return;

  overlay.classList.remove("is-open");
  document.body.classList.remove("overlay-open");

  const duration = reducedMotion.matches ? 0 : 700;

  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    if (overlay.classList.contains("is-open")) return;

    overlay.setAttribute("aria-hidden", "true");
    backgroundElements.forEach((el) => (el.inert = false));
    previousFocus?.focus({ preventScroll: true });
  }, duration);
}

// Product cards
document.querySelectorAll("[data-product]").forEach((card) => {
  const open = () => openProduct(card);

  card.addEventListener("click", open);

  // For article elements with role="button"
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open();
    }
  });
});

// Close overlay
closeButton?.addEventListener("click", closeProduct);
backdrop?.addEventListener("click", closeProduct);

// Keyboard navigation
document.addEventListener("keydown", (event) => {
  if (!overlay?.classList.contains("is-open")) return;

  if (event.key === "Escape") {
    closeProduct();
    return;
  }

  if (event.key !== "Tab") return;

  const focusable = [
    ...detailPanel.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex="0"]',
    ),
  ];

  if (!focusable.length) {
    event.preventDefault();
    detailPanel.focus();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

const galleryImage = document.querySelector("#product-image");
const galleryCurrent = document.querySelector("#gallery-current");
const galleryTotal = document.querySelector("#gallery-total");

const prevButton = document.querySelector(".product-gallery__arrow--prev");
const nextButton = document.querySelector(".product-gallery__arrow--next");
const productGallery = document.querySelector(".product-gallery");
const galleryDots = document.querySelector(".product-gallery__dots");
const productModel = document.querySelector(".product-detail__product-3d");
const productModelViewer = productModel?.querySelector("[data-product-3d]");
const productModelHome = productModel?.parentElement;
const productModelNextSibling = productModel?.nextSibling;
const mobileGalleryMedia = window.matchMedia("(max-width: 700px)");

let currentImages = [];
let currentImageIndex = 0;
let galleryTimer;
let touchStart = null;
let ignoreModelClick = false;

function formatImageNumber(number) {
  return String(number).padStart(2, "0");
}

function updateGalleryPosition() {
  if (!galleryCurrent || !galleryTotal) return;

  galleryCurrent.textContent = formatImageNumber(currentImageIndex + 1);
  const slideCount = currentImages.length + Number(mobileGalleryMedia.matches);
  galleryTotal.textContent = formatImageNumber(slideCount);

  galleryDots?.querySelectorAll("span").forEach((dot, index) => {
    dot.classList.toggle("is-active", index === currentImageIndex);
  });
}

function updateProductModelPlacement() {
  if (!productModel || !productModelHome || !productGallery) return;

  if (mobileGalleryMedia.matches) {
    productGallery.append(productModel);
    productModel.classList.add("is-gallery-slide");
  } else {
    productModel.classList.remove("is-gallery-slide");
    productModelHome.insertBefore(productModel, productModelNextSibling);
    if (currentImageIndex >= currentImages.length) currentImageIndex = 0;
  }

  galleryDots?.replaceChildren(
    ...Array.from(
      { length: currentImages.length + Number(mobileGalleryMedia.matches) },
      () => document.createElement("span"),
    ),
  );
  renderGalleryImage();
}

function renderGalleryImage(direction = 0) {
  if (!currentImages.length || !galleryImage) return;

  clearTimeout(galleryTimer);
  galleryImage.onload = null;

  const imageIndex = currentImageIndex;
  const isModelSlide = mobileGalleryMedia.matches &&
    imageIndex === currentImages.length;
  if (isModelSlide && direction) {
    galleryImage.style.setProperty(
      "--gallery-exit-x",
      direction > 0 ? "-12%" : "12%",
    );
    galleryImage.classList.remove("is-entering");
    galleryImage.classList.add("is-changing");
    productModel?.classList.remove("is-gallery-entering");
    productModel?.style.setProperty(
      "--gallery-enter-x",
      direction > 0 ? "12%" : "-12%",
    );
    updateGalleryPosition();
    galleryTimer = setTimeout(() => {
      if (imageIndex !== currentImageIndex) return;
      galleryImage.hidden = true;
      if (!productModel) return;
      productModel.hidden = false;
      productModel.classList.add("is-gallery-entering");
      productModel.offsetWidth;
      requestAnimationFrame(() => {
        productModel.classList.remove("is-gallery-entering");
      });
    }, 140);
    return;
  }

  if (productModel) {
    productModel.classList.remove("is-gallery-entering");
    productModel.hidden = mobileGalleryMedia.matches && !isModelSlide;
  }
  galleryImage.hidden = isModelSlide;
  updateGalleryPosition();

  if (isModelSlide) return;

  galleryImage.style.setProperty(
    "--gallery-exit-x",
    direction > 0 ? "-12%" : direction < 0 ? "12%" : "0",
  );
  galleryImage.style.setProperty(
    "--gallery-enter-x",
    direction > 0 ? "12%" : direction < 0 ? "-12%" : "0",
  );
  galleryImage.classList.add("is-changing");

  galleryTimer = setTimeout(() => {
    // Ignore images that are no longer selected
    if (imageIndex !== currentImageIndex) return;

    galleryImage.src = currentImages[imageIndex];
    galleryImage.alt = `Product image ${imageIndex + 1} of ${currentImages.length}`;
    updateGalleryPosition();

    const revealImage = () => {
      if (direction) {
        galleryImage.classList.add("is-entering");
        galleryImage.classList.remove("is-changing");
        galleryImage.offsetWidth;
        requestAnimationFrame(() => {
          galleryImage.classList.remove("is-entering");
        });
      } else {
        galleryImage.classList.remove("is-changing");
      }
    };

    if (galleryImage.complete) {
      revealImage();
    } else {
      galleryImage.onload = revealImage;
    }
  }, direction ? 140 : 0);
}

function setProductImages(images) {
  currentImages = images;
  currentImageIndex = 0;
  updateProductModelPlacement();

  renderGalleryImage();

  const showControls = images.length > 1;

  prevButton.hidden = !showControls;
  nextButton.hidden = !showControls;
}

function changeGalleryImage(direction) {
  const slideCount = currentImages.length + Number(mobileGalleryMedia.matches);
  if (slideCount < 2) return;

  currentImageIndex =
    (currentImageIndex + direction + slideCount) % slideCount;

  renderGalleryImage(direction);
}

mobileGalleryMedia.addEventListener("change", updateProductModelPlacement);

prevButton?.addEventListener("click", () => {
  changeGalleryImage(-1);
});

nextButton?.addEventListener("click", () => {
  changeGalleryImage(1);
});

productGallery?.addEventListener("touchstart", (event) => {
  if (event.touches.length !== 1) {
    touchStart = null;
    return;
  }

  const touch = event.touches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });

productGallery?.addEventListener("touchend", (event) => {
  if (!touchStart) return;

  const touch = event.changedTouches[0];
  const deltaX = touch.clientX - touchStart.x;
  const deltaY = touch.clientY - touchStart.y;
  touchStart = null;

  if (!window.matchMedia("(max-width: 700px)").matches) return;
  if (Math.abs(deltaX) < 40 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

  if (event.target.closest(".product-detail__product-3d")) {
    ignoreModelClick = true;
    setTimeout(() => {
      ignoreModelClick = false;
    }, 400);
  }

  changeGalleryImage(deltaX < 0 ? 1 : -1);
}, { passive: true });

productGallery?.addEventListener("touchcancel", () => {
  touchStart = null;
}, { passive: true });

productGallery?.addEventListener("click", (event) => {
  if (!ignoreModelClick || !event.target.closest(".product-3d__stage")) return;

  event.preventDefault();
  event.stopPropagation();
  ignoreModelClick = false;
}, true);

document.addEventListener("keydown", (event) => {
  if (
    !document.querySelector("#product-overlay")?.classList.contains("is-open")
  )
    return;

  if (event.key === "ArrowLeft") {
    changeGalleryImage(-1);
  }

  if (event.key === "ArrowRight") {
    changeGalleryImage(1);
  }
});
const contactBtn = document.querySelector("#product-contact-btn");
const contactSection = document.querySelector("#contact");

contactBtn?.addEventListener("click", (event) => {
  event.preventDefault();

  closeProduct();

  const duration = reducedMotion.matches ? 0 : 700;

  setTimeout(() => {
    contactSection?.scrollIntoView({
      behavior: reducedMotion.matches ? "instant" : "smooth",
      block: "start",
    });
  }, duration);
});
