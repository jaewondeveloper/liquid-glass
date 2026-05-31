/**
 * Wires physics displacement maps into per-panel SVG filters for backdrop-filter.
 */
(() => {
  const FILTER_ROOT_ID = "glass-filter-root";
  const SELECTOR = ".glass[data-refract]";

  let uid = 0;
  const panels = new Map();

  function parseRadius(el) {
    const attr = el.getAttribute("data-radius");
    if (attr) return parseFloat(attr);
    const br = getComputedStyle(el).borderRadius;
    const n = parseFloat(br);
    return Number.isFinite(n) ? n : 20;
  }

  function parseNumber(el, name, fallback) {
    const v = el.getAttribute(name);
    if (v == null) return fallback;
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function ensureFilterRoot() {
    let svg = document.getElementById(FILTER_ROOT_ID);
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.id = FILTER_ROOT_ID;
      svg.setAttribute("aria-hidden", "true");
      svg.classList.add("svg-filters");
      const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
      svg.appendChild(defs);
      document.body.prepend(svg);
    }
    return svg.querySelector("defs");
  }

  function buildFilter(defs, id, dataUrl, scale, ripple) {
    let filter = document.getElementById(id);
    if (!filter) {
      filter = document.createElementNS("http://www.w3.org/2000/svg", "filter");
      filter.id = id;
      filter.setAttribute("x", "-25%");
      filter.setAttribute("y", "-25%");
      filter.setAttribute("width", "150%");
      filter.setAttribute("height", "150%");
      filter.setAttribute("color-interpolation-filters", "sRGB");
      defs.appendChild(filter);
    }

    filter.innerHTML = "";

    const feImage = document.createElementNS("http://www.w3.org/2000/svg", "feImage");
    feImage.setAttribute("href", dataUrl);
    feImage.setAttribute("result", "dispMap");

    const feDisp = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "feDisplacementMap"
    );
    feDisp.setAttribute("in", "SourceGraphic");
    feDisp.setAttribute("in2", "dispMap");
    feDisp.setAttribute("scale", String(scale));
    feDisp.setAttribute("xChannelSelector", "R");
    feDisp.setAttribute("yChannelSelector", "G");
    feDisp.setAttribute("result", "refracted");

    filter.appendChild(feImage);
    filter.appendChild(feDisp);

    if (ripple) {
      const turb = document.createElementNS("http://www.w3.org/2000/svg", "feTurbulence");
      turb.setAttribute("type", "fractalNoise");
      turb.setAttribute("baseFrequency", "0.009");
      turb.setAttribute("numOctaves", "1");
      turb.setAttribute("seed", "4");
      turb.setAttribute("result", "noise");

      const feRipple = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "feDisplacementMap"
      );
      feRipple.setAttribute("in", "refracted");
      feRipple.setAttribute("in2", "noise");
      feRipple.setAttribute("scale", "3");
      feRipple.setAttribute("xChannelSelector", "R");
      feRipple.setAttribute("yChannelSelector", "G");

      filter.appendChild(turb);
      filter.appendChild(feRipple);
    }
  }

  function updatePanel(el) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) return;

    const id = el.dataset.filterId || `glass-filter-${++uid}`;
    el.dataset.filterId = id;

    const { dataUrl, scale } = LiquidRefraction.generateMap({
      width: rect.width,
      height: rect.height,
      borderRadius: parseRadius(el),
      ior: parseNumber(el, "data-ior", 1.48),
      bezel: parseNumber(el, "data-bezel", 0.42),
      strength: parseNumber(el, "data-strength", 1),
      supersample: window.devicePixelRatio > 1 ? 2 : 1.5,
    });

    const defs = ensureFilterRoot();
    const ripple = el.getAttribute("data-ripple") !== "false";
    buildFilter(defs, id, dataUrl, scale, ripple);

    el.style.setProperty("--glass-filter", `url(#${id})`);
    el.classList.add("glass--refract-ready");
  }

  function debounce(fn, ms) {
    let t;
    return () => {
      clearTimeout(t);
      t = setTimeout(fn, ms);
    };
  }

  function init() {
    const elements = document.querySelectorAll(SELECTOR);
    if (!elements.length) return;

    const refreshAll = () => elements.forEach(updatePanel);
    const debouncedRefresh = debounce(refreshAll, 120);

    elements.forEach((el) => {
      panels.set(el, true);
      updatePanel(el);
    });

    const ro = new ResizeObserver(debouncedRefresh);
    elements.forEach((el) => ro.observe(el));
    window.addEventListener("resize", debouncedRefresh, { passive: true });
    window.addEventListener("scroll", debouncedRefresh, { passive: true });

    if (document.fonts?.ready) {
      document.fonts.ready.then(refreshAll);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
