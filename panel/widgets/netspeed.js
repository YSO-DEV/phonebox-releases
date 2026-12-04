// Network speed widget (one file per widget: see widgets/README.md).
import { D, chart, fmtRate, h, haptic, hist, netMax, store, tp, toast } from '../main.js';
import { W } from '../registry.js';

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
