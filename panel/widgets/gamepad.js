import { API, PANEL_HEADERS, curPage, h, haptic, pages, t } from '../main.js';
import { W } from '../registry.js';

// The phone as a PS4-style controller for the computer: D-pad, two sticks, ✕ ○ □ △, L1 R1 L2 R2, Share, PS, Options and the
// touchpad button. It sends a snapshot of the buttons and sticks whenever they change (and every 0.4 s while something is held,
// so the agent knows the phone is still there); the agent turns it into a virtual controller or keyboard and mouse, and
// lets go of everything if the phone goes quiet. Only an on-screen widget with "Allow controlling the PC" sends anything.

// bit numbers: the same as PadState on the agent
const BIT = { cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, share: 8, options: 9, l3: 10, r3: 11, ps: 12, touchpad: 13, up: 14, down: 15, left: 16, right: 17 };

W.gamepad = {
  needs: [],
  create(box, { o, page, w }) {
    box.classList.add('gp');
    const control = o.control === true;
    const wq = 'widget=' + encodeURIComponent(`${page.id}/${w.id}`);
    const state = { b: 0, lx: 0, ly: 0, rx: 0, ry: 0 };
    let alive = true, inflight = 0, dirty = false, lastSent = 0, told = '', seq = 0;
    const MAX_INFLIGHT = 3; // a request waits for the app's transport and the Wi-Fi: a few at once keep the controller quick
    const status = h('div', 'gp-status', control ? '' : t('w.gp.off'));

    const neutral = () => state.b === 0 && !state.lx && !state.ly && !state.rx && !state.ry;
    async function flush() {
      if (!alive || inflight >= MAX_INFLIGHT || !dirty || !control) return;
      inflight++; dirty = false; lastSent = Date.now();
      // numbered, so the agent drops a snapshot that arrives after a newer one (and one from before this page was opened)
      seq = Math.max(seq + 1, Date.now());
      try {
        const q = `${wq}&n=${seq}&b=${state.b}&lx=${state.lx}&ly=${state.ly}&rx=${state.rx}&ry=${state.ry}`;
        const r = await fetch(`${API}/gamepad?${q}`, { method: 'POST', cache: 'no-store', headers: PANEL_HEADERS });
        if (!r.ok) {
          let error = 'HTTP ' + r.status;
          try { error = (await r.json()).error || error; } catch (_) {}
          if (error !== told) { told = error; status.textContent = error; status.classList.add('bad'); }
        } else if (told) { told = ''; status.textContent = ''; status.classList.remove('bad'); }
      } catch (_) { /* a dropped request: the next change (or the heartbeat) sends the state again */ }
      finally { inflight--; if (dirty) flush(); }
    }
    const mark = () => { dirty = true; flush(); };
    const release = () => { // everything up: another page, the widget leaving the screen
      const had = !neutral();
      state.b = 0; state.lx = state.ly = state.rx = state.ry = 0;
      for (const el of box.querySelectorAll('.gp-btn.on')) el.classList.remove('on');
      for (const k of box.querySelectorAll('.gp-knob')) k.style.transform = '';
      if (had) mark();
    };

    // a button: down while a finger is on it (several at once: each has its own pointer)
    const button = (cls, bit, label, extra = '') => {
      const el = h('button', `gp-btn ${cls}`, label);
      el.type = 'button';
      if (extra) el.dataset.k = extra;
      const set = (on) => {
        const mask = 1 << BIT[bit];
        if (on === ((state.b & mask) !== 0)) return;
        state.b = on ? (state.b | mask) : (state.b & ~mask);
        el.classList.toggle('on', on);
        if (on && o.haptics !== false) haptic();
        mark();
      };
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} set(true); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => set(false));
      el.addEventListener('contextmenu', (e) => e.preventDefault());
      return el;
    };

    // a stick: the knob follows the finger inside the ring; the value is its offset (-100..100), y down positive
    const stick = (name, press) => {
      const knob = h('div', 'gp-knob');
      const ring = h('div', 'gp-stick ' + name, knob);
      const kx = name === 'l' ? 'lx' : 'rx', ky = name === 'l' ? 'ly' : 'ry';
      let id = null, downAt = 0, moved = false;
      const move = (e) => {
        const r = ring.getBoundingClientRect();
        const R = r.width / 2, reach = R * 0.62;
        let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
        const len = Math.hypot(dx, dy);
        if (len > reach) { dx = dx * reach / len; dy = dy * reach / len; }
        if (len > reach * 0.15) moved = true;
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        const nx = Math.round(dx / reach * 100), ny = Math.round(dy / reach * 100);
        if (nx !== state[kx] || ny !== state[ky]) { state[kx] = nx; state[ky] = ny; mark(); }
      };
      ring.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; downAt = Date.now(); moved = false; try { ring.setPointerCapture(id); } catch (_) {} move(e); });
      ring.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
      const end = (e) => {
        if (e.pointerId !== id) return;
        id = null; knob.style.transform = '';
        const tap = !moved && Date.now() - downAt < 250; // a quick tap on the stick clicks it (L3 / R3)
        if (state[kx] || state[ky]) { state[kx] = 0; state[ky] = 0; mark(); }
        if (tap) {
          const mask = 1 << BIT[press];
          state.b |= mask; mark();
          setTimeout(() => { state.b &= ~mask; mark(); }, 80);
        }
      };
      for (const ev of ['pointerup', 'pointercancel']) ring.addEventListener(ev, end);
      ring.addEventListener('lostpointercapture', end);
      return ring;
    };

    const shape = (g) => h('span', 'gp-g', g);
    const dpad = h('div', 'gp-dpad', button('gp-up', 'up', shape('')), button('gp-left', 'left', shape('')), button('gp-right', 'right', shape('')), button('gp-down', 'down', shape('')));
    const faces = h('div', 'gp-faces', button('gp-tri', 'triangle', shape('△')), button('gp-sq', 'square', shape('□')), button('gp-ci', 'circle', shape('○')), button('gp-cr', 'cross', shape('✕')));
    const shoulderL = h('div', 'gp-sh l', button('gp-l2', 'l2', 'L2'), button('gp-l1', 'l1', 'L1'));
    const shoulderR = h('div', 'gp-sh r', button('gp-r2', 'r2', 'R2'), button('gp-r1', 'r1', 'R1'));
    const mid = h('div', 'gp-mid', button('gp-share', 'share', 'SHARE'), button('gp-psb', 'ps', 'PS'), button('gp-opt', 'options', 'OPTIONS'),
      button('gp-touch', 'touchpad', ''));
    const pad = h('div', 'gp-pad', shoulderL, shoulderR, dpad, faces, stick('l', 'l3'), stick('r', 'r3'), mid);
    box.append(pad, h('div', 'gp-rotate', t('w.gp.rotate')), status);
    box.style.touchAction = 'none';

    // what the computer can do: a virtual controller (driver installed) or keyboard and mouse
    if (control) fetch(`${API}/gamepad`, { cache: 'no-store', headers: PANEL_HEADERS }).then((r) => r.json()).then((j) => {
      if (!alive || told) return;
      if (j.supported === false) { status.textContent = t('w.gp.windows'); status.classList.add('bad'); return; }
      const mode = o.mode === 'keyboard' ? 'keyboard' : (j.driver ? 'virtual' : (o.mode === 'virtual' ? 'nodriver' : 'keyboard'));
      status.textContent = mode === 'virtual' ? t('w.gp.virtual') : mode === 'keyboard' ? t('w.gp.keyboard') : t('w.gp.nodriver');
      status.classList.toggle('bad', mode === 'nodriver');
    }).catch(() => {});

    const beat = setInterval(() => { if (!neutral() && Date.now() - lastSent > 400) { dirty = true; flush(); } }, 250);
    const visible = () => !document.hidden && !document.body.classList.contains('night') && pages[curPage] === page && !box.closest('.stack-item:not(.active)');
    const onHide = () => { if (document.hidden) release(); };
    document.addEventListener('visibilitychange', onHide);

    return {
      update() { if (!visible()) release(); },
      destroy() { alive = false; clearInterval(beat); document.removeEventListener('visibilitychange', onHide); state.b = 0; state.lx = state.ly = state.rx = state.ry = 0; if (control) { dirty = true; inflight = 0; alive = true; flush(); alive = false; } },
    };
  },
};
