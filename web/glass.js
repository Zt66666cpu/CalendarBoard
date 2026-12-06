(function () {
  'use strict';
  const brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
  const isChromium = brands.some((b) => /Chromium/i.test(b.brand));
  const root = document.documentElement;
  root.classList.add(isChromium ? 'glass-lens' : 'glass-lite');
  if (!isChromium) return;

  const NS = 'http://www.w3.org/2000/svg';
  const BAND = 18;
  const SCALE = 24;
  let seq = 0;

  function buildMap(w, h, r) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const qx = Math.max(r - x, x - (w - 1 - r), 0);
        const qy = Math.max(r - y, y - (h - 1 - r), 0);
        let dist; let nx = 0; let ny = 0;
        if (qx > 0 && qy > 0) {
          const len = Math.hypot(qx, qy) || 1;
          dist = r - len;
          nx = (x < r ? -qx : qx) / len;
          ny = (y < r ? -qy : qy) / len;
        } else {
          const dl = x; const dr = w - 1 - x; const dt = y; const db = h - 1 - y;
          dist = Math.min(dl, dr, dt, db);
          if (dist === dl) nx = -1; else if (dist === dr) nx = 1; else if (dist === dt) ny = -1; else ny = 1;
        }
        const t = dist >= BAND ? 0 : Math.pow(1 - Math.max(0, dist) / BAND, 2);
        const i = (y * w + x) * 4;
        d[i] = 128 + Math.round(-nx * t * 127);
        d[i + 1] = 128 + Math.round(-ny * t * 127);
        d[i + 2] = 128;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  function apply(el) {
    const rect = el.getBoundingClientRect();
    const w = Math.round(rect.width); const h = Math.round(rect.height);
    if (w < 8 || h < 8) return;
    const prev = el._glass;
    if (prev && Math.abs(prev.w - w) < 4 && Math.abs(prev.h - h) < 4) return;
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
    const id = prev ? prev.id : 'glass-lens-' + (++seq);
    let f = document.getElementById(id);
    if (!f) {
      f = document.createElementNS(NS, 'filter');
      f.setAttribute('id', id);
      f.setAttribute('x', '0'); f.setAttribute('y', '0');
      f.setAttribute('width', '100%'); f.setAttribute('height', '100%');
      f.setAttribute('color-interpolation-filters', 'sRGB');
      document.getElementById('glassDefs').appendChild(f);
    }
    f.innerHTML = '<feImage href="' + buildMap(w, h, r) + '" x="0" y="0" width="' + w + '" height="' + h
      + '" preserveAspectRatio="none" result="map"/>'
      + '<feDisplacementMap in="SourceGraphic" in2="map" scale="' + SCALE
      + '" xChannelSelector="R" yChannelSelector="G"/>';
    el.style.setProperty('--glass-filter', 'url(#' + id + ')');
    el._glass = { id, w, h };
  }

  const pending = new Set();
  let timer = 0;
  const ro = new ResizeObserver((entries) => {
    entries.forEach((e) => pending.add(e.target));
    clearTimeout(timer);
    timer = setTimeout(() => { pending.forEach(apply); pending.clear(); }, 150);
  });
  function observeAll() { document.querySelectorAll('.panel, dialog').forEach((el) => ro.observe(el)); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observeAll);
  else observeAll();
})();
