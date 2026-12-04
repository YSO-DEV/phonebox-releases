// Unit converter widget (one file per widget: see widgets/README.md).
import { D, chart, fmtRate, h, haptic, hist, netMax, store, tp, toast } from '../main.js';
import { W } from '../registry.js';

const UNITS = {
  length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  weight: { kg: 1, g: 0.001, lb: 0.45359237, oz: 0.028349523 },
  volume: { L: 1, mL: 0.001, gal: 3.785411784, 'fl oz': 0.0295735296, cup: 0.2365882365 },
  data: { B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1048576, GiB: 1073741824 },
  temp: { '°C': 1, '°F': 1, K: 1 },
};
const toC = (v, u) => (u === '°F' ? (v - 32) * 5 / 9 : u === 'K' ? v - 273.15 : v);
const fromC = (c, u) => (u === '°F' ? c * 9 / 5 + 32 : u === 'K' ? c + 273.15 : c);
W.converter = {
  needs: [],
  create(box, { o }) {
    const kind = UNITS[o.kind] ? o.kind : 'length';
    const names = Object.keys(UNITS[kind]);
    const input = h('input', 'cv-in'); input.type = 'number'; input.inputMode = 'decimal'; input.value = '1';
    const mk = (i) => { const s = h('select', 'cv-u'); names.forEach((n) => s.append(new Option(n, n))); s.value = names[i] || names[0]; return s; };
    const from = mk(0), to = mk(1);
    const out = h('div', 'cv-out');
    const calc = () => {
      const v = parseFloat(input.value);
      if (!Number.isFinite(v)) { out.textContent = '—'; return; }
      const r = kind === 'temp' ? fromC(toC(v, from.value), to.value) : v * UNITS[kind][from.value] / UNITS[kind][to.value];
      out.textContent = +r.toPrecision(7) + ' ' + to.value;
    };
    [input, from, to].forEach((e) => e.addEventListener('input', calc));
    box.append(h('div', 'w-title', tp('Converter')), h('div', 'cv-row', input, from), h('div', 'cv-eq', '='), h('div', 'cv-row', out, to));
    calc();
    return {};
  },
};
