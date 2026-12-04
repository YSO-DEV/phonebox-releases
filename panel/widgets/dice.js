// Dice widget (one file per widget: see widgets/README.md).
import { D, chart, fmtRate, h, haptic, hist, netMax, store, tp, toast } from '../main.js';
import { W } from '../registry.js';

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
    const b = h('button', 'xbtn', tp(sides === 2 ? 'Flip' : 'Roll'));
    b.onclick = roll;
    box.append(h('div', 'w-title', sides === 2 ? tp('Coin') : count + '×d' + sides), out, sum, b);
    out.append(h('b', 'die', '·'));
    return {};
  },
};
