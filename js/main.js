
const navLinks = [...document.querySelectorAll(".nav-link")];
const sections = [...document.querySelectorAll("main > section[id]")];
const header = document.querySelector(".small");
const products = document.querySelector("#products");
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");

function setMenuOpen(isOpen) {
  if (!menuToggle || !navigation) return;

  menuToggle.setAttribute("aria-expanded", String(isOpen));
  if (window.innerWidth <= 700) {
    navigation.setAttribute("aria-hidden", String(!isOpen));
  } else {
    navigation.removeAttribute("aria-hidden");
  }
  document.body.classList.toggle("menu-open", isOpen);

  const label = menuToggle.querySelector(".menu-toggle__label");
  if (label) {
    label.textContent = isOpen
      ? window.i18n?.t("menu.close") || "Close X"
      : window.i18n?.t("menu.open") || "Menu";
  }
}

menuToggle?.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  setMenuOpen(!isOpen);
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => setMenuOpen(false));
});

navigation?.querySelectorAll("[data-legal]").forEach((link) => {
  link.addEventListener("click", () => setMenuOpen(false));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenuOpen(false);
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 700) setMenuOpen(false);
});

if (window.innerWidth <= 700) {
  setMenuOpen(false);
} else {
  navigation?.removeAttribute("aria-hidden");
}

// Update active navigation and logo visibility
function updateOnScroll() {
  // Active navigation
  const viewportCenter = window.innerHeight * 0.5;

  const activeSection = sections.find((section) => {
    const rect = section.getBoundingClientRect();

    return rect.top <= viewportCenter &&
           rect.bottom > viewportCenter;
  });

  if (activeSection) {
    navLinks.forEach((link) => {
      const isActive =
        link.getAttribute("href") === `#${activeSection.id}`;

      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  // Logo visibility
  if (products && header) {
    const productsTop = products.getBoundingClientRect().top;
    const triggerPoint = window.innerHeight * 0.5;

    header.classList.toggle(
      "show-logo",
      productsTop <= triggerPoint
    );
  }
}

// One scroll handler for both features
window.addEventListener("scroll", updateOnScroll, {
  passive: true,
});

window.addEventListener("resize", updateOnScroll);

// Initialize on page load
updateOnScroll();


// Copy email
const copyButton = document.querySelector("[data-copy-email]");
const copyStatus = document.querySelector(".copy-status");

copyButton?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copyButton.dataset.copyEmail);

    if (copyStatus) {
      copyStatus.textContent = "Email copied to clipboard.";
    }
  } catch {
    if (copyStatus) {
      copyStatus.textContent =
        "Could not copy. Please use the email link above.";
    }
  }
});
