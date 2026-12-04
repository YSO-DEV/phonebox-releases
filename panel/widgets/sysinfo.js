// System info widget (one file per widget: see widgets/README.md).
import { D, chart, fmtRate, h, haptic, hist, netMax, store, tp, toast } from '../main.js';
import { W } from '../registry.js';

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
