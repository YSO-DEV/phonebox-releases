// Habit tracker widget (one file per widget: see widgets/README.md).
import { D, chart, fmtRate, h, haptic, hist, netMax, store, tp, toast } from '../main.js';
import { W } from '../registry.js';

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
