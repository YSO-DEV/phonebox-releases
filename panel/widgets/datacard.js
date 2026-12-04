// Data card: a widget you build yourself, with no code. It shows data from one of your own API calls (Settings › API monitor):
// pick the call, choose a look, and write what to show with {{field}} placeholders (see datacard-template.js).
// The agent makes the call (the address, headers and tokens stay on the computer) and sends the reply here.
import { API, PANEL_HEADERS, PREVIEW, h, ringSvg, t, tp } from '../main.js';
import { W } from '../registry.js';
import { number, pick, render } from './datacard-template.js';

// what the preview in the widget picker shows, since it has no call to make
const SAMPLE = { name: 'Paris', main: { temp: 18.4, humidity: 62 }, status: 'ok', load: 0.42, items: [
  { title: 'Order #1042', total: 59.9, state: 'paid' }, { title: 'Order #1041', total: 12.5, state: 'sent' }, { title: 'Order #1040', total: 230, state: 'paid' }] };

W.datacard = {
  needs: [],
  create(box, { o }) {
    const look = ['value', 'gauge', 'list', 'text', 'status'].includes(o.look) ? o.look : 'value';
    box.classList.add('dc', 'dc-' + look);
    box.style.setProperty('--dc', o.color || '#2dd4bf');
    const title = h('div', 'dc-title', o.title || '');
    const main = h('div', 'dc-main'), sub = h('div', 'dc-sub'), note = h('div', 'dc-note');
    box.append(title, main, sub, note);

    const every = Math.max(5, Math.min(3600, Number(o.refresh) || 30)) * 1000;
    const id = String(o.endpoint || '');
    let alive = true, busy = false, timer = 0, ring = null;

    const level = (n) => (n == null ? '' : o.badAbove !== '' && o.badAbove != null && n >= Number(o.badAbove) ? 'bad'
      : o.warnAbove !== '' && o.warnAbove != null && n >= Number(o.warnAbove) ? 'warn' : '');

    function paint(data) {
      note.textContent = '';
      const num = o.numberPath ? number(data, o.numberPath) : null;
      box.dataset.level = level(num);
      if (look === 'list') {
        box.dataset.level = '';
        const rows = pick(data, o.listPath || '.');
        const max = Math.max(1, Math.min(30, Number(o.maxItems) || 6));
        main.replaceChildren(...(Array.isArray(rows) ? rows : []).slice(0, max).map((it, i) =>
          h('div', 'dc-row', render(o.itemTemplate || '{{.}}', it, { '@index': i + 1 }))));
        if (!main.children.length) main.textContent = tp('Nothing to show');
        sub.textContent = render(o.subTemplate || '', data);
        return;
      }
      const text = render(o.valueTemplate || '{{value}}', data);
      if (look === 'gauge') {
        const min = Number(o.min) || 0, max = Number(o.max) || 100;
        const p = num == null ? 0 : Math.max(0, Math.min(100, ((num - min) / (max - min || 1)) * 100));
        ring?.remove();
        main.replaceChildren();
        main.insertAdjacentHTML('afterbegin', `<div class="g-dial dc-dial">${ringSvg(p)}<b>${''}</b></div>`);
        ring = main.firstElementChild;
        ring.querySelector('b').textContent = text + (o.unit ? ' ' + o.unit : '');
      } else if (look === 'status') {
        main.replaceChildren(h('span', 'dc-dot'), h('span', 'dc-stat', text));
      } else {
        main.textContent = text + (o.unit && look === 'value' ? ' ' + o.unit : '');
      }
      sub.textContent = render(o.subTemplate || '', data);
    }

    async function call() {
      if (!alive || busy) return;
      if (PREVIEW) { paint(SAMPLE); return; }
      if (!id) { main.textContent = tp('Choose an API call in the widget settings'); return; }
      busy = true;
      try {
        const ctl = new AbortController();
        const kill = setTimeout(() => ctl.abort(), 70_000);
        const r = await fetch(`${API}/apimon?id=${encodeURIComponent(id)}&full=1`, { signal: ctl.signal, cache: 'no-store', headers: PANEL_HEADERS });
        clearTimeout(kill);
        const d = await r.json();
        if (!alive) return;
        if (d.error) { main.textContent = tp(d.error === 'unreachable' ? 'Cannot reach it' : d.error === 'timeout' ? 'Timed out' : 'Not set up'); sub.textContent = ''; box.dataset.level = 'bad'; return; }
        let data = null;
        try { data = JSON.parse(d.data); } catch { data = { value: d.value ?? d.status, status: d.status, text: d.body }; }
        if (d.tooBig) { note.textContent = tp('The reply is too big'); return; }
        paint(data);
        if (!d.ok) { box.dataset.level = 'bad'; note.textContent = 'HTTP ' + d.status; }
      } catch (_) {
        if (alive) { main.textContent = t('w.offline'); box.dataset.level = 'bad'; }
      } finally { busy = false; }
    }

    call();
    if (!PREVIEW) timer = setInterval(() => { if (!document.hidden && box.offsetParent !== null) call(); }, every);
    return { update() {}, destroy() { alive = false; clearInterval(timer); } };
  },
};
