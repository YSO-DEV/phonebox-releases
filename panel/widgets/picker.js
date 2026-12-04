// Random picker widget: tap to choose one item from a list (lunch, who goes first, which task).
import { h, haptic, tp } from '../main.js';
import { W } from '../registry.js';

W.picker = {
  needs: [],
  create(box, { o }) {
    const items = (Array.isArray(o.items) ? o.items : String(o.items ?? 'Pizza\nSushi\nSalad\nBurgers').split('\n')).map((x) => String(x).trim()).filter(Boolean).slice(0, 40);
    const out = h('div', 'pk-out', '?'), btn = h('button', 'xbtn', tp('Pick one'));
    let timer = 0;
    btn.onclick = () => {
      if (!items.length) return;
      haptic(); clearInterval(timer);
      let n = 0;
      timer = setInterval(() => {
        out.textContent = items[Math.floor(Math.random() * items.length)];
        if (++n >= 12) { clearInterval(timer); haptic(); out.classList.add('done'); }
      }, 70);
      out.classList.remove('done');
    };
    box.append(h('div', 'w-title', o.label || tp('Picker')), out, btn);
    return { destroy() { clearInterval(timer); } };
  },
};
