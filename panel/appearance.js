// Shared by the panel and desktop editor. Omitted values preserve the original look.
(() => {
  'use strict';
  const presets = Object.freeze({
    default: {},
    cards: { radius: 18, gap: 12, padding: 12, border: true, shadow: false },
    flat: { radius: 12, gap: 12, padding: 12, border: false, shadow: false },
    borderless: { radius: 0, gap: 12, padding: 12, border: false, shadow: false },
    seamless: { radius: 0, gap: 0, padding: 12, border: true, shadow: false },
    // border and shadow stay unset: the glass surface draws its own rim and depth (appearance.css), and resolve()
    // drops a border or shadow inherited from an earlier layer
    glass: { radius: 20, gap: 10, padding: 12 },
  });
  const fonts = Object.freeze({
    default: '',
    sans: 'Roboto, "Segoe UI", system-ui, sans-serif',
    rounded: '"SF Pro Rounded", "Hiragino Maru Gothic ProN", Quicksand, Nunito, "Trebuchet MS", Roboto, system-ui, sans-serif',
    condensed: '"Roboto Condensed", "Arial Narrow", "Liberation Sans Narrow", sans-serif',
    serif: 'Georgia, "Times New Roman", "Noto Serif", serif',
    mono: '"Roboto Mono", "Cascadia Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  });
  const limits = { radius: 32, gap: 24, padding: 24, pagePadding: 32 };
  const scaledSheets = new WeakSet();
  const skipScale = /^(inherit|initial|unset|revert|revert-layer|xx-small|x-small|small|medium|large|x-large|xx-large|smaller|larger|-?\d*\.?\d+(em|%))$/i;

  function scaleRuleList(rules) {
    if (!rules) return;
    for (const rule of rules) {
      if (rule.cssRules) scaleRuleList(rule.cssRules);
      const size = rule.style && rule.style.fontSize;
      if (!size || size.includes('--widget-font-scale') || skipScale.test(size.trim())) continue;
      if (rule.selectorText && /^(?:html|body|:root)(?:[\s,{[]|$)/i.test(rule.selectorText.trim())) continue;
      const priority = rule.style.getPropertyPriority('font-size');
      rule.style.setProperty('font-size', 'calc((' + size + ') * var(--widget-font-scale, 1))', priority);
    }
  }

  function scalePanelSheets() {
    if (typeof document === 'undefined' || !document.styleSheets) return;
    for (const sheet of document.styleSheets) {
      if (scaledSheets.has(sheet)) continue;
      const href = sheet.href || '';
      if (!/\/(?:style|controls)\.css(?:[?#]|$)/i.test(href)) continue;
      try {
        scaleRuleList(sheet.cssRules);
        scaledSheets.add(sheet);
      } catch (_) {}
    }
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    scalePanelSheets();
    window.addEventListener('load', scalePanelSheets, { once: true });
  }

  function resolve(...layers) {
    let result = {};
    for (const layer of layers) {
      if (!layer || typeof layer !== 'object') continue;
      if (typeof layer.style === 'string' && Object.prototype.hasOwnProperty.call(presets, layer.style)) {
        result = layer.style === 'default' ? { style: 'default' } : { ...result, ...presets[layer.style], style: layer.style };
        // an inherited border: false or shadow: false (a Flat global appearance with a Glass page, say) would hide the glass rim
        // and depth; a value set on this layer or a later one is applied below and still wins
        if (layer.style === 'glass') { delete result.border; delete result.shadow; }
      }
      if (typeof layer.font === 'string' && Object.prototype.hasOwnProperty.call(fonts, layer.font)) {
        result.font = layer.font;
      }
      if (typeof layer.fontScale === 'number' && Number.isFinite(layer.fontScale)) {
        result.fontScale = Math.max(50, Math.min(200, Math.round(layer.fontScale)));
      }
      for (const [key, max] of Object.entries(limits))
        if (typeof layer[key] === 'number' && Number.isFinite(layer[key])) result[key] = Math.max(0, Math.min(max, Math.round(layer[key])));
      for (const key of ['border', 'shadow']) if (typeof layer[key] === 'boolean') result[key] = layer[key];
      if (typeof layer.background === 'string' && layer.background) result.background = layer.background;
      if (typeof layer.backgroundDim === 'number' && Number.isFinite(layer.backgroundDim)) result.backgroundDim = Math.max(0, Math.min(90, Math.round(layer.backgroundDim)));
      if (layer.backgroundFit === 'cover' || layer.backgroundFit === 'contain') result.backgroundFit = layer.backgroundFit;
      for (const [key, lo, hi] of [['backgroundX', 0, 100], ['backgroundY', 0, 100], ['backgroundZoom', 100, 400]])
        if (typeof layer[key] === 'number' && Number.isFinite(layer[key])) result[key] = Math.max(lo, Math.min(hi, Math.round(layer[key])));
    }
    return result;
  }
  // a background is the id of an uploaded picture (served by the agent) or an http(s) address
  const bgUrl = (v) => /^[a-f0-9]{16}$/.test(v) ? '/agent/api/bg?id=' + v : /^https?:\/\//i.test(v) ? v : '';
  // Where a picture sits in a box: "cover" fills it (cropping), "contain" fits it whole, scaled up by zoom %; x / y (0-100) choose
  // which part shows. Used by the panel (a CSS background, so a GIF keeps playing) and by the settings preview.
  function bgLayout(cw, ch, iw, ih, fit, x = 50, y = 50, zoom = 100) {
    const base = fit === 'contain' ? Math.min(cw / iw, ch / ih) : Math.max(cw / iw, ch / ih);
    const s = base * zoom / 100, w = iw * s, h = ih * s;
    return { w, h, x: (cw - w) * x / 100, y: (ch - h) * y / 100 };
  }
  const sizes = new Map(); // picture address -> natural size
  function naturalSize(url, done) {
    const hit = sizes.get(url);
    if (hit) { done(hit); return; }
    const img = new Image();
    img.onload = () => { const size = { w: img.naturalWidth || 1, h: img.naturalHeight || 1 }; sizes.set(url, size); done(size); };
    img.src = url;
  }
  function background(element, appearance, cls) {
    const url = appearance.background ? bgUrl(appearance.background) : '';
    element.classList.toggle(cls, !!url);
    if (element._bgWatch) { element._bgWatch.disconnect(); element._bgWatch = null; }
    for (const v of ['--bg-image', '--bg-dim', '--bg-fit', '--bg-size', '--bg-pos']) element.style.removeProperty(v);
    if (!url) return;
    element.style.setProperty('--bg-image', 'url("' + url.replace(/"/g, '%22') + '")');
    element.style.setProperty('--bg-dim', String((appearance.backgroundDim ?? 30) / 100));
    element.style.setProperty('--bg-fit', appearance.backgroundFit === 'contain' ? 'contain' : 'cover');
    const place = (size) => {
      if (!element.isConnected || !element.clientWidth) return;
      const l = bgLayout(element.clientWidth, element.clientHeight, size.w, size.h, appearance.backgroundFit, appearance.backgroundX ?? 50, appearance.backgroundY ?? 50, appearance.backgroundZoom ?? 100);
      element.style.setProperty('--bg-size', l.w.toFixed(1) + 'px ' + l.h.toFixed(1) + 'px');
      element.style.setProperty('--bg-pos', l.x.toFixed(1) + 'px ' + l.y.toFixed(1) + 'px');
    };
    const token = element._bgToken = {};
    naturalSize(url, (size) => {
      if (element._bgToken !== token) return; // the background changed while the picture loaded
      place(size);
      if (typeof ResizeObserver === 'function') {
        element._bgWatch = new ResizeObserver(() => place(size));
        element._bgWatch.observe(element);
      }
    });
  }
  function widget(element, appearance = {}) {
    scalePanelSheets();
    background(element, appearance, 'has-widget-bg');
    const fontStack = appearance.font ? fonts[appearance.font] : '';
    element.classList.toggle('has-widget-font', Boolean(fontStack));
    if (fontStack) element.style.setProperty('--widget-font', fontStack);
    else element.style.removeProperty('--widget-font');
    const scaled = appearance.fontScale != null && appearance.fontScale !== 100;
    element.classList.toggle('has-widget-font-scale', scaled);
    if (scaled) element.style.setProperty('--widget-font-scale', String(appearance.fontScale / 100));
    else element.style.removeProperty('--widget-font-scale');
    for (const key of ['radius', 'padding']) {
      const active = appearance[key] != null;
      element.classList.toggle('has-widget-' + key, active);
      if (active) element.style.setProperty('--widget-' + key, appearance[key] + 'px');
      else element.style.removeProperty('--widget-' + key);
    }
    for (const key of ['border', 'shadow']) {
      if (appearance[key] != null) element.dataset['widget' + key[0].toUpperCase() + key.slice(1)] = String(appearance[key]);
      else delete element.dataset['widget' + key[0].toUpperCase() + key.slice(1)];
    }
    if (appearance.style && appearance.style !== 'default') element.dataset.widgetSurface = appearance.style;
    else delete element.dataset.widgetSurface;
  }
  function page(element, grid, appearance = {}) {
    background(element, appearance, 'has-page-bg');
    grid.style.gap = appearance.gap != null ? appearance.gap + 'px' : '';
    if (appearance.pagePadding != null) {
      const n = appearance.pagePadding + 'px';
      element.style.padding = 'max(' + n + ', env(safe-area-inset-top)) max(' + n + ', env(safe-area-inset-right)) max(' + n + ', 17px, env(safe-area-inset-bottom)) max(' + n + ', env(safe-area-inset-left))';
    } else element.style.padding = '';
  }
  globalThis.PhoneBoxAppearance = Object.freeze({ presets, fonts, resolve, widget, page, bgLayout, bgUrl });
})();
