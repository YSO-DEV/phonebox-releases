import { API, PANEL_HEADERS, h, icon, t } from '../main.js';
import { W } from '../registry.js';

// Shows one API call set up in Settings › API monitor: a status light, the picked value, the reply time and, on a tap,
// the start of the reply. The phone names the endpoint by id; the address, headers and body stay on the computer.

const ERRORS = { unknown: 'w.api.unknown', 'no-widget': 'w.api.unknown', manual: 'w.api.manual', timeout: 'w.api.timeout', unreachable: 'w.api.down' };

W['api-monitor'] = {
  needs: [],
  create(box, { o }) {
    box.classList.add('api-mon');
    const light = h('span', 'api-light');
    const title = h('span', 'api-name', o.title || t('w.api.title'));
    const run = h('button', 'api-run', icon('play')); run.setAttribute('aria-label', t('w.api.run'));
    run.type = 'button';
    run.hidden = o.actions !== true;
    const value = h('div', 'api-value', '…');
    const meta = h('div', 'api-meta');
    const body = h('pre', 'api-body');
    body.hidden = true;
    box.append(h('div', 'api-head', light, title, run), value, meta, body);

    const id = String(o.endpoint || '');
    const every = Math.max(5, Math.min(3600, Number(o.refresh) || 30)) * 1000;
    let alive = true, busy = false, timer = 0, lastBody = '';

    async function call(press) {
      if (!alive || busy || !id) return;
      busy = true;
      box.classList.add('busy');
      try {
        const ctl = new AbortController();
        const kill = setTimeout(() => ctl.abort(), 70_000);
        const r = await fetch(`${API}/apimon?id=${encodeURIComponent(id)}`, {
          method: press ? 'POST' : 'GET', signal: ctl.signal, cache: 'no-store', headers: PANEL_HEADERS,
        });
        clearTimeout(kill);
        const d = await r.json();
        if (!alive) return;
        if (d.status == null && d.error) {
          light.className = 'api-light ' + (d.error === 'manual' ? 'idle' : 'bad');
          value.textContent = t(ERRORS[d.error] || 'w.offline');
          meta.textContent = d.method ? d.method : '';
          lastBody = '';
        } else {
          light.className = 'api-light ' + (d.ok ? 'ok' : 'bad');
          value.textContent = d.value != null ? `${d.value}${d.unit ? ' ' + d.unit : ''}` : String(d.status);
          meta.textContent = `${d.method} · HTTP ${d.status} · ${d.ms} ms · ${new Date(d.at * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
          lastBody = d.body || '';
        }
        if (!body.hidden) body.textContent = lastBody;
      } catch (_) {
        if (!alive) return;
        light.className = 'api-light bad';
        value.textContent = t('w.offline');
      } finally {
        busy = false;
        box.classList.remove('busy');
      }
    }

    const visible = () => !document.hidden && box.offsetParent !== null;
    const tick = () => { if (visible()) call(false); };
    box.addEventListener('click', (e) => {
      if (e.target === run) return;
      body.hidden = !body.hidden;
      body.textContent = body.hidden ? '' : (lastBody || '—');
    });
    run.addEventListener('click', () => call(true));
    if (!id) value.textContent = t('w.api.setup');
    else { call(false); timer = setInterval(tick, every); }

    return {
      update() {},
      destroy() { alive = false; clearInterval(timer); },
    };
  },
};
