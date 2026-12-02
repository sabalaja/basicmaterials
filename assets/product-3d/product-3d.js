const SVG_NS = "http://www.w3.org/2000/svg";
const LAYERS = ["back", "inside", "front"];
const MODEL_ATTRIBUTE = "data-product-3d";
const instances = new Map();

async function loadLayer(modelNumber, name, signal) {
  const url = new URL(`./basic_${modelNumber}/${modelNumber}_${name}.svg`, import.meta.url);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Could not load ${url.pathname}`);

  const source = new DOMParser().parseFromString(await response.text(), "image/svg+xml");
  if (source.documentElement.namespaceURI !== SVG_NS) {
    throw new Error(`Invalid SVG at ${url.pathname}`);
  }

  const layer = document.createElementNS(SVG_NS, "g");
  layer.classList.add("product-3d__layer");
  const artwork = document.createElementNS(SVG_NS, "g");
  // These exports share the same coordinates. Omit only the white page rectangle.
  for (const element of source.documentElement.children) {
    if (element.localName !== "rect") artwork.append(document.importNode(element, true));
  }
  layer.append(artwork);
  return { layer, artwork };
}

function initOne(root, modelNumber) {
  root.innerHTML = `
    <div class="product-3d__stage" tabindex="0"
      aria-label="Interaktywny model produktu. Najedź kursorem, aby rozłożyć części, lub użyj przycisku poniżej.">
      <svg class="product-3d__drawing" aria-hidden="true">
        <rect class="product-3d__hit-area" fill="transparent" />
      </svg>
      <div class="product-3d__loading" role="status">Wczytywanie modelu…</div>
      <div class="product-3d__message" role="status" hidden></div>
    </div>
    <div class="product-3d__footer">
      <button class="product-3d__button" type="button" aria-pressed="false" disabled></button>
    </div>
  `;

  const stage = root.querySelector(".product-3d__stage");
  const drawing = root.querySelector(".product-3d__drawing");
  const hitArea = root.querySelector(".product-3d__hit-area");
  const button = root.querySelector(".product-3d__button");
  const loading = root.querySelector(".product-3d__loading");
  const message = root.querySelector(".product-3d__message");
  const expandLabel = window.i18n?.t("product.3d.expand") || "Expand model";
  const collapseLabel = window.i18n?.t("product.3d.collapse") || "Collapse model";
  const controller = new AbortController();
  const { signal } = controller;

  let hovered = false;
  let pinned = false;

  function updateState() {
    stage.classList.toggle("is-exploded", hovered || pinned);
    button.textContent = pinned ? collapseLabel : expandLabel;
    button.setAttribute("aria-pressed", String(pinned));
  }

  function clearHover() {
    hovered = false;
    updateState();
  }

  function toggle() {
    if (button.disabled) return;
    pinned = !pinned;
    clearHover();
  }

  hitArea.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || hovered || pinned) return;
    hovered = true;
    updateState();
  }, { signal });
  stage.addEventListener("pointerleave", clearHover, { signal });
  stage.addEventListener("pointercancel", clearHover, { signal });
  stage.addEventListener("click", (event) => {
    if (event.pointerType === "touch" || matchMedia("(hover: none)").matches) toggle();
  }, { signal });
  stage.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggle();
    } else if (event.key === "Escape") {
      pinned = false;
      clearHover();
    }
  }, { signal });
  button.addEventListener("click", toggle, { signal });
  updateState();

  let layers;
  let fitDrawing;

  function layout({ width, height }) {
    if (!width || !height) {
      clearHover();
      return;
    }
    if (!layers) return;
    fitDrawing ??= prepareDrawing();
    fitDrawing(width, height);
    if (button.disabled) {
      button.disabled = false;
      loading.hidden = true;
    }
  }

  function prepareDrawing() {
    // Append in paint order, keeping the stationary hover target on top.
    hitArea.before(...layers.map(({ layer }) => layer));
    const bounds = layers.map(({ artwork }) => artwork.getBBox());
    const left = Math.min(...bounds.map(({ x }) => x));
    const right = Math.max(...bounds.map(({ x, width }) => x + width));
    const top = Math.min(...bounds.map(({ y }) => y));
    const bottom = Math.max(...bounds.map(({ y, height }) => y + height));
    const centerX = (left + right) / 2;
    const centerY = (top + bottom) / 2;
    const height = bottom - top;
    const gap = height * 0.065;
    const rise = height * 0.10;
    const [back, inside, front] = bounds;
    const offsets = [
      [inside.x - back.x - back.width - gap, -rise],
      [0, 0],
      [inside.x + inside.width - front.x + gap, rise],
    ];

    const explodedHalfWidth = Math.max(...bounds.map(({ x, width }, i) =>
      Math.max(centerX - x - offsets[i][0], x + width + offsets[i][0] - centerX)));
    const explodedTop = Math.max(...bounds.map(({ y }, i) => centerY - y - offsets[i][1]));
    const explodedBottom = Math.max(...bounds.map(({ y, height }, i) =>
      y + height + offsets[i][1] - centerY));
    const explodedHalfHeight = Math.max(explodedTop, explodedBottom);

    for (const { artwork } of layers) {
      artwork.setAttribute("transform", `translate(${-centerX} ${-centerY})`);
    }

    return (width, stageHeight) => {
      const isGallerySlide = root.closest(".is-gallery-slide") !== null;
      const verticalFill = isGallerySlide ? 0.94 : 0.88;
      const explodedFill = isGallerySlide ? 0.96 : 0.9;
      const maxHeight = isGallerySlide ? Infinity : 420;
      const scale = Math.min(
        stageHeight * verticalFill / height,
        width * 0.9 / (right - left),
        maxHeight / height,
      );
      const explodedScale = Math.min(
        scale,
        width * explodedFill / (2 * explodedHalfWidth),
        stageHeight * explodedFill / (2 * explodedHalfHeight),
        maxHeight / (explodedTop + explodedBottom),
      );
      const topClearance = (stageHeight / 2) - Math.max(
        height * scale / 2,
        explodedTop * explodedScale,
      );
      const lift = isGallerySlide ? 0 : Math.min(40, Math.max(0, topClearance - 8) * 0.9);

      drawing.setAttribute("viewBox", `${-width / 2} ${lift - stageHeight / 2} ${width} ${stageHeight}`);
      drawing.style.setProperty("--assembled-scale", scale);
      drawing.style.setProperty("--exploded-scale", explodedScale);
      layers.forEach(({ layer }, i) => {
        layer.style.setProperty("--explode-x", `${offsets[i][0] * explodedScale}px`);
        layer.style.setProperty("--explode-y", `${offsets[i][1] * explodedScale}px`);
      });
      const hitWidth = (right - left) * scale + 16;
      const hitHeight = height * scale + 16;
      hitArea.setAttribute("x", -hitWidth / 2);
      hitArea.setAttribute("y", -hitHeight / 2);
      hitArea.setAttribute("width", hitWidth);
      hitArea.setAttribute("height", hitHeight);
    };
  }

  const resizeObserver = new ResizeObserver(([entry]) => layout(entry.contentRect));
  resizeObserver.observe(stage);

  Promise.all(LAYERS.map((name) => loadLayer(modelNumber, name, signal))).then((loadedLayers) => {
    if (signal.aborted) return;
    layers = loadedLayers;
    layout({ width: stage.clientWidth, height: stage.clientHeight });
  }).catch((error) => {
    if (signal.aborted) return;
    console.error(error);
    loading.hidden = true;
    message.hidden = false;
    message.textContent = "Nie udało się wczytać ilustracji produktu.";
  });

  return () => {
    controller.abort();
    resizeObserver.disconnect();
  };
}

function refresh() {
  for (const [root, instance] of instances) {
    if (root.isConnected && root.getAttribute(MODEL_ATTRIBUTE) === instance.modelNumber) continue;
    instance.dispose();
    instances.delete(root);
    root.replaceChildren();
  }

  for (const root of document.querySelectorAll(`[${MODEL_ATTRIBUTE}]`)) {
    const modelNumber = root.getAttribute(MODEL_ATTRIBUTE);
    if (!modelNumber || instances.has(root)) continue;
    instances.set(root, { modelNumber, dispose: initOne(root, modelNumber) });
  }
}

refresh();
const domObserver = new MutationObserver(refresh);
domObserver.observe(document.documentElement, {
  childList: true,
  subtree: true,
  attributeFilter: [MODEL_ATTRIBUTE],
});
window.initProduct3D = refresh;
