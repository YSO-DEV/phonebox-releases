// More small widgets: network speed, system info, habit tracker, calculator, dice and converter.
import { D, chart, fmtRate, h, haptic, hist, netMax, store, tp } from '../main.js';
import { W } from '../registry.js';

// ---- Network speed: download and upload with a graph, or two bars, or numbers only
W.netspeed = {
  needs: ['state'],
  create(box, { o }) {
    const look = o.look === 'bar' || o.look === 'number' ? o.look : 'chart';
    box.classList.add('ns-' + look);
    const canvas = h('canvas');
    const row = (cls, label) => { const v = h('b', null, '—'), u = h('small'), fill = h('i'); return { v, u, fill, el: h('div', 'ns-row ' + cls, h('span', 'ns-l', label), h('div', 'ns-val', v, u), ...(look === 'bar' ? [h('div', 'st-track', fill)] : [])) }; };
    const down = row('down', '↓ ' + tp('Download')), up = row('up', '↑ ' + tp('Upload'));
    const ping = h('div', 't-sub', ' ');
    box.append(...(look === 'chart' ? [canvas] : []), h('div', 't-label', tp('NETWORK')), down.el, up.el, ping);
    const paint = (r, bps) => {
      const [v, u] = fmtRate(bps);
      r.v.textContent = v; r.u.textContent = u;
      if (r.fill) r.fill.style.width = Math.max(0, Math.min(100, ((bps || 0) / netMax()) * 100)) + '%';
    };
    return {
      update() {
        const pc = D.state?.pc;
        if (!pc) return;
        paint(down, pc.netDownBps); paint(up, pc.netUpBps);
        const ms = D.state?.ping?.ms;
        ping.textContent = ms != null ? tp('Ping') + ' ' + Math.round(ms) + ' ms' : ' ';
        if (look === 'chart') chart(canvas, [{ data: hist.down, color: '#38bdf8', max: netMax() }, { data: hist.up, color: '#f59e0b', max: netMax() }]);
      },
    };
  },
};

// ---- System info: how long the computer has been on, and what it is made of
W.sysinfo = {
  needs: ['state'],
  create(box) {
    const up = h('div', 'si-up'), rows = h('div', 'si-rows');
    box.append(h('div', 't-label', tp('SYSTEM')), up, rows);
    return {
      update() {
        const pc = D.state?.pc;
        if (!pc) return;
        const s = pc.uptimeSec, d = Math.floor(s / 86400), hr = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
        up.textContent = (d ? d + 'd ' : '') + hr + 'h ' + m + 'm';
        const gpu = (D.state.pc.gpus?.[0] || pc.gpu)?.name;
        const line = (k, v) => h('div', 'si-r', h('span', null, tp(k)), h('b', null, v));
        rows.replaceChildren(...[['CPU', pc.cpuName], ['GPU', gpu], ['RAM', pc.ramTotalGb ? Math.round(pc.ramTotalGb) + ' ' + tp('GB') : null]]
          .filter(([, v]) => v).map(([k, v]) => line(k, v)));
      },
    };
  },
};

// ---- Habit tracker: tap a habit to check it today; the streak counts consecutive days
const dayKey = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
W.habits = {
  needs: ['tick'],
  create(box, { o, page, w }) {
    const names = (Array.isArray(o.habits) ? o.habits : String(o.habits ?? 'Exercise\nRead\nSleep before midnight').split('\n')).map((x) => String(x).trim()).filter(Boolean).slice(0, 8);
    const key = `habit:${page.id}/${w.id}`;
    let st = store.get(key, null) || {};
    const list = h('div', 'hb-list');
    const streak = (n) => { let c = 0; const d = new Date(); if (!st[n]?.includes(dayKey(d))) d.setDate(d.getDate() - 1); while (st[n]?.includes(dayKey(d))) { c++; d.setDate(d.getDate() - 1); } return c; };
    const render = () => {
      const today = dayKey(new Date());
      list.replaceChildren(...names.map((n) => {
        const done = st[n]?.includes(today), s = streak(n);
        const b = h('button', 'hb' + (done ? ' on' : ''), h('i', 'hb-box', done ? '✓' : ''), h('span', 'hb-n', n), h('small', 'hb-s', s ? s + ' ' + tp(s === 1 ? 'day' : 'days') : ''));
        b.onclick = () => {
          haptic();
          const days = (st[n] || []).filter((x) => x !== today);
          if (!done) days.push(today);
          st[n] = days.slice(-400); store.set(key, st); render();
        };
        return b;
      }));
    };
    box.style.setProperty('--q', o.color || '#34d399');
    box.append(h('div', 'w-title', o.label || tp('Habits')), names.length ? list : h('div', 't-sub', tp('Add habits in the widget settings')));
    render();
    return { update: () => { if (names.length) render(); } };
  },
};

// ---- Calculator
W.calculator = {
  needs: [],
  create(box) {
    const disp = h('div', 'calc-d', '0'), hint = h('div', 'calc-h', ' ');
    let cur = '0', acc = null, op = null, fresh = true;
    const fmt = (n) => (Number.isFinite(n) ? String(+n.toPrecision(12)) : 'Error');
    const run = () => { const b = parseFloat(cur); if (acc == null || !op) return b; return op === '+' ? acc + b : op === '−' ? acc - b : op === '×' ? acc * b : b === 0 ? NaN : acc / b; };
    const show = () => { disp.textContent = cur; hint.textContent = acc != null && op ? fmt(acc) + ' ' + op : ' '; };
    const press = (k) => {
      haptic();
      if (/\d/.test(k)) { cur = fresh || cur === '0' ? k : cur + k; fresh = false; }
      else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (!cur.includes('.')) cur += '.'; }
      else if (k === 'C') { cur = '0'; acc = null; op = null; fresh = true; }
      else if (k === '±') cur = fmt(-parseFloat(cur));
      else if (k === '%') cur = fmt(parseFloat(cur) / 100);
      else if (k === '=') { if (op) { cur = fmt(run()); acc = null; op = null; fresh = true; } }
      else { if (op && !fresh) cur = fmt(run()); acc = parseFloat(cur); op = k; fresh = true; }
      show();
    };
    const keys = ['C', '±', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '='];
    const pad = h('div', 'calc-p', ...keys.map((k) => { const b = h('button', 'calc-k' + (/[÷×−+=]/.test(k) ? ' op' : '') + (k === '0' ? ' zero' : ''), k); b.onclick = () => press(k); return b; }));
    box.append(hint, disp, pad);
    return {};
  },
};

// ---- Dice and coin
W.dice = {
  needs: [],
  create(box, { o }) {
    const sides = [2, 4, 6, 8, 10, 12, 20, 100].includes(+o.sides) ? +o.sides : 6;
    const count = Math.max(1, Math.min(6, parseInt(o.count, 10) || 1));
    const out = h('div', 'dice-out'), sum = h('div', 't-sub', ' ');
    const roll = () => {
      haptic();
      const r = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides));
      out.replaceChildren(...r.map((n) => h('b', 'die', sides === 2 ? tp(n === 1 ? 'Heads' : 'Tails') : String(n))));
      out.classList.remove('roll'); void out.offsetWidth; out.classList.add('roll');
      sum.textContent = count > 1 && sides !== 2 ? tp('Total') + ' ' + r.reduce((a, b) => a + b, 0) : ' ';
    };
    const b = h('button', 'pb main', tp(sides === 2 ? 'Flip' : 'Roll'));
    b.onclick = roll;
    box.append(h('div', 'w-title', sides === 2 ? tp('Coin') : count + '×d' + sides), out, sum, b);
    out.append(h('b', 'die', '·'));
    return {};
  },
};

// ---- Unit converter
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
