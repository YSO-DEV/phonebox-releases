import { $, API, PANEL_HEADERS, cfg, curPage, h, haptic, icon, pager, pages, toast, buildLayout, closeOverview, setLayoutEditing } from './main.js';

// Edit the layout on the phone: from the overview, "Edit layout" lets you drag the widgets of the page on screen, resize them
// from the corner handle (or with the buttons), and remove some. Done sends the positions to the agent (/api/layout), which
// saves them like the settings page does. Adding a widget and changing its options stay on the computer.
let session = null;

function cells() {
  const cs = getComputedStyle(document.documentElement);
  return { cols: +cs.getPropertyValue('--pb-cols') || 12, rows: +cs.getPropertyValue('--pb-rows') || 6 };
}

function place(box, w) { box.style.gridArea = `${w.y + 1} / ${w.x + 1} / span ${w.h} / span ${w.w}`; }

export function startLayoutEdit() {
  if (session) return;
  const page = pages[curPage];
  const sec = pager.children[curPage];
  const grid = sec?.querySelector('.grid');
  if (!page || !grid) return;
  if (window.innerHeight > window.innerWidth * 1.05) { toast('Hold the phone sideways to edit the layout'); return; }
  closeOverview();
  const { cols, rows } = cells();
  const boxes = new Map(); // widget id -> its box
  for (const b of grid.querySelectorAll(':scope > .w[data-wid]')) boxes.set(b.dataset.wid, b);
  const widgets = page.widgets.filter((w) => boxes.has(w.id));
  const snap = new Map(widgets.map((w) => [w.id, { x: w.x ?? 0, y: w.y ?? 0, w: w.w ?? 1, h: w.h ?? 1 }]));
  const removed = new Set();
  let sel = null;
  setLayoutEditing(true);
  pager.style.overflowX = 'hidden';

  const bar = h('div', 'le-bar',
    h('b', null, `Editing: ${page.title}`),
    h('span', 'le-sp'),
    h('button', 'le-btn', 'Cancel'),
    h('button', 'le-btn le-primary', 'Done'));
  const tools = h('div', 'le-tools', h('span', 'le-hint', 'Tap a widget · drag to move · drag the corner to resize'));
  const mk = (label, fn, cls = '') => { const b = h('button', 'le-btn ' + cls, label); b.addEventListener('click', (e) => { e.stopPropagation(); haptic(); fn(); }); return b; };
  const clamp = (w) => { w.w = Math.max(1, Math.min(cols, w.w)); w.h = Math.max(1, Math.min(rows, w.h)); w.x = Math.max(0, Math.min(cols - w.w, w.x)); w.y = Math.max(0, Math.min(rows - w.h, w.y)); };
  const apply = (w) => { clamp(w); place(boxes.get(w.id), w); };
  const nudge = (dx, dy, dw, dh) => { if (!sel) return; sel.x += dx; sel.y += dy; sel.w += dw; sel.h += dh; apply(sel); };
  const buttons = [
    mk('←', () => nudge(-1, 0, 0, 0)), mk('↑', () => nudge(0, -1, 0, 0)), mk('↓', () => nudge(0, 1, 0, 0)), mk('→', () => nudge(1, 0, 0, 0)),
    mk('W−', () => nudge(0, 0, -1, 0)), mk('W+', () => nudge(0, 0, 1, 0)), mk('H−', () => nudge(0, 0, 0, -1)), mk('H+', () => nudge(0, 0, 0, 1)),
    mk('Remove', () => { if (!sel) return; removed.add(sel.id); boxes.get(sel.id).hidden = true; select(null); }, 'le-danger'),
  ];
  tools.append(...buttons);
  const select = (w) => {
    sel = w;
    for (const [id, b] of boxes) b.classList.toggle('le-selected', !!w && id === w.id);
    tools.classList.toggle('has-sel', !!w);
  };

  for (const w of widgets) {
    const box = boxes.get(w.id);
    box.classList.add('le-box');
    const shield = h('div', 'le-shield', h('span', 'le-name', w.type));
    const handle = h('div', 'le-handle');
    shield.append(handle);
    box.append(shield);
    let drag = null;
    const down = (mode) => (e) => {
      e.preventDefault(); e.stopPropagation();
      try { shield.setPointerCapture(e.pointerId); } catch (_) {}
      select(w);
      const r = grid.getBoundingClientRect();
      drag = { mode, sx: e.clientX, sy: e.clientY, x: w.x, y: w.y, w: w.w, h: w.h, cw: r.width / cols, ch: r.height / rows };
    };
    shield.addEventListener('pointerdown', down('move'));
    handle.addEventListener('pointerdown', down('size'));
    shield.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = Math.round((e.clientX - drag.sx) / drag.cw), dy = Math.round((e.clientY - drag.sy) / drag.ch);
      if (drag.mode === 'move') { w.x = drag.x + dx; w.y = drag.y + dy; } else { w.w = drag.w + dx; w.h = drag.h + dy; }
      apply(w);
    });
    for (const ev of ['pointerup', 'pointercancel']) shield.addEventListener(ev, () => { drag = null; });
    // a tap must not reach the widget under the overlay (a stat tile jumps to Processes, a button runs its action)
    for (const ev of ['click', 'dblclick', 'contextmenu', 'touchend']) shield.addEventListener(ev, (e) => { e.stopPropagation(); e.preventDefault(); });
  }
  document.body.append(bar, tools);

  const finish = () => {
    for (const box of boxes.values()) { box.classList.remove('le-box', 'le-selected'); box.querySelector(':scope > .le-shield')?.remove(); }
    bar.remove(); tools.remove();
    pager.style.overflowX = '';
    session = null;
    setLayoutEditing(false);
  };
  const [cancel, done] = bar.querySelectorAll('button');
  cancel.addEventListener('click', () => {
    for (const w of widgets) { Object.assign(w, snap.get(w.id)); const b = boxes.get(w.id); place(b, w); b.hidden = false; }
    finish();
  });
  done.addEventListener('click', async () => {
    done.disabled = true; done.textContent = 'Saving…';
    const l = widgets.filter((w) => !removed.has(w.id)).map((w) => [w.id, w.x, w.y, w.w, w.h].join('.')).join('~');
    const rm = [...removed].join('~');
    try {
      const r = await fetch(`${API}/layout?page=${encodeURIComponent(page.id)}&l=${encodeURIComponent(l)}&rm=${encodeURIComponent(rm)}`, { method: 'POST', cache: 'no-store', headers: PANEL_HEADERS });
      if (!r.ok) { let e = 'HTTP ' + r.status; try { e = (await r.json()).error || e; } catch (_) {} throw new Error(e); }
      page.widgets = page.widgets.filter((w) => !removed.has(w.id));
      finish();
      toast('Layout saved');
      buildLayout();
    } catch (e) {
      done.disabled = false; done.textContent = 'Done';
      toast('Could not save: ' + (e.message || e), 'err');
    }
  });
  session = { cancel };
  select(null);
}

window.startLayoutEdit = startLayoutEdit;
$('ovEdit')?.replaceChildren(icon('pen', 'm'), 'Edit layout');
$('ovEdit')?.addEventListener('click', (e) => { e.stopPropagation(); startLayoutEdit(); });
