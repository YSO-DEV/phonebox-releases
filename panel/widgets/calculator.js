// Calculator widget (one file per widget: see widgets/README.md).
import { D, chart, fmtRate, h, haptic, hist, netMax, store, tp, toast } from '../main.js';
import { W } from '../registry.js';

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
