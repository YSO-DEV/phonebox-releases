// Eye break widget: the 20-20-20 rule (every 20 minutes, look 20 feet away for 20 seconds).
import { h, haptic, store, tp, toast } from '../main.js';
import { W } from '../registry.js';

W.eyebreak = {
  needs: ['tick'],
  create(box, { o, page, w }) {
    const every = Math.max(5, Math.min(120, parseInt(o.everyMin, 10) || 20)) * 60_000;
    const rest = Math.max(10, Math.min(300, parseInt(o.restSec, 10) || 20)) * 1000;
    const key = `eye:${page.id}/${w.id}`;
    let st = store.get(key, null) || { next: Date.now() + every, resting: 0 };
    const big = h('div', 'eb-t'), sub = h('div', 't-sub'), btn = h('button', 'xbtn', tp('Start the break'));
    box.style.setProperty('--c', o.color || '#38bdf8');
    box.append(h('div', 't-label', tp('EYE BREAK')), big, sub, btn);
    const save = () => store.set(key, st);
    const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const render = () => {
      const now = Date.now();
      if (st.resting) {
        if (now >= st.resting) { st = { next: now + every, resting: 0 }; save(); haptic(); toast(tp('Break over. Back to it.'), 'ok', 4); }
        else { big.textContent = mmss(st.resting - now); sub.textContent = tp('Look at something 20 feet (6 m) away'); btn.hidden = true; box.classList.add('eb-rest'); return; }
      }
      box.classList.remove('eb-rest'); btn.hidden = false;
      const left = st.next - now;
      big.textContent = left > 0 ? mmss(left) : tp('Now');
      sub.textContent = left > 0 ? tp('until your next break') : tp('Look away from the screen');
      if (left <= 0 && !st.warned) { st.warned = true; save(); haptic(); }
    };
    btn.onclick = () => { haptic(); st = { next: 0, resting: Date.now() + rest }; save(); render(); };
    render();
    return { update: render };
  },
};
