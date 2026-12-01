import { API, PANEL_HEADERS, bridge, curPage, h, haptic, icon, pages, t, toast } from '../main.js';

// A message box for the AI sessions widget: type or dictate a message, check it, and send it. The agent types it into the
// app in front on the computer (the terminal or editor running the coding agent) and presses Enter. Only when the widget's
// "Message button" option is on; the phone never sends anything until Send is pressed.

const MAX_CHARS = 1000; // Dictation.MaxChars on the agent
const sessions = new Map();
const previousSpeech = window.onAndroidSpeech;
window.onAndroidSpeech = (kind, text, id) => {
  const handler = sessions.get(id);
  if (handler) handler(kind, text);
  else if (typeof previousSpeech === 'function') previousSpeech(kind, text, id);
};

const ERRORS = {
  '1': 'w.dictate.network', '2': 'w.dictate.network', '4': 'w.dictate.network', '13': 'w.dictate.network',
  '6': 'w.dictate.noMatch', '7': 'w.dictate.noMatch',
  '9': 'w.dictate.permission', permission: 'w.dictate.permission', 'permission-blocked': 'w.dictate.permissionBlocked',
  unavailable: 'w.dictate.unavailable', 'offline-unsupported': 'w.dictate.offlineUnsupported', 'offline-unavailable': 'w.dictate.network',
};

/** Adds the message button to `head` and its box to `box`; returns a function that closes the microphone. */
export function attachMessage(box, head, { o, page, w }) {
  if (o.message !== true) return () => {};
  const wq = 'widget=' + encodeURIComponent(`${page.id}/${w.id}`);
  const open = h('button', 'sm-open', icon('message-square'));
  open.type = 'button';
  open.setAttribute('aria-label', t('w.sm.title'));
  head.append(open);

  const input = h('textarea', 'sm-input');
  input.rows = 2; input.maxLength = MAX_CHARS; input.placeholder = t('w.sm.placeholder');
  const note = h('div', 'sm-note');
  const mic = h('button', 'sm-mic', icon('mic')); mic.type = 'button'; mic.setAttribute('aria-label', t('w.dictate.tap'));
  const send = h('button', 'sm-send', t('w.ai.send')); send.type = 'button';
  const close = h('button', 'sm-close', icon('x')); close.type = 'button'; close.setAttribute('aria-label', t('w.sm.close'));
  const panel = h('div', 'sm-panel', h('div', 'sm-head', h('b', '', t('w.sm.title')), close), input, h('div', 'sm-row', mic, note, send));
  panel.hidden = true;
  box.append(panel);

  let session = 0, watch = 0, busy = false;
  const can = !!(bridge && bridge.listen && bridge.canListen && bridge.stopListening);
  const visible = () => !document.body.classList.contains('night') && pages[curPage] === page && !box.closest('.stack-item:not(.active)');
  const done = () => { sessions.delete(session); session = 0; mic.classList.remove('on'); clearInterval(watch); watch = 0; };
  const stop = () => { if (session) { bridge.cancelListening?.(session); done(); } };
  const guard = () => { if (session && (!visible() || panel.hidden)) { stop(); note.textContent = ''; } };

  const onSpeech = (kind, text) => {
    if (kind === 'ready') note.textContent = t('w.dictate.listening');
    else if (kind === 'partial') note.textContent = text;
    else if (kind === 'final') {
      done();
      if (text.trim()) { input.value = (input.value ? input.value.trimEnd() + ' ' : '') + text.trim(); note.textContent = t('w.sm.check'); }
      else note.textContent = t('w.dictate.noMatch');
    } else if (kind === 'error') {
      done();
      note.textContent = text === 'cancelled' ? '' : t(ERRORS[text] || 'w.dictate.noMatch');
    }
  };

  open.addEventListener('click', (e) => {
    e.stopPropagation(); haptic();
    panel.hidden = !panel.hidden;
    if (panel.hidden) stop(); else input.focus();
  });
  close.addEventListener('click', () => { panel.hidden = true; stop(); note.textContent = ''; });
  mic.addEventListener('click', () => {
    haptic();
    if (!can) { note.textContent = t('w.dictate.update'); return; }
    if (session) { bridge.stopListening(session); return; }
    if (!bridge.canListen()) { note.textContent = t('w.dictate.unavailable'); return; }
    session = bridge.listen('', false) || 0;
    if (!session) return;
    sessions.set(session, onSpeech);
    watch = setInterval(guard, 500);
    mic.classList.add('on');
    note.textContent = t('w.dictate.listening');
  });
  send.addEventListener('click', async () => {
    const text = input.value.trim();
    if (!text || busy) return;
    const query = encodeURIComponent(text);
    if (text.length > MAX_CHARS || query.length > 12_000) { note.textContent = t('w.dictate.tooLong'); return; }
    busy = true; send.disabled = true; stop();
    note.textContent = t('w.sm.sending');
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 30_000);
    try {
      const r = await fetch(`${API}/dictate?${wq}&text=${query}`, { method: 'POST', cache: 'no-store', signal: ctl.signal, headers: PANEL_HEADERS });
      if (!r.ok) {
        let error = 'HTTP ' + r.status;
        try { error = (await r.json()).error || error; } catch (_) {}
        throw new Error(error);
      }
      input.value = '';
      note.textContent = t('w.sm.sent');
      haptic();
    } catch (e) {
      note.textContent = '';
      toast(e?.message || t('w.offline'), 'err');
    } finally { clearTimeout(timer); busy = false; send.disabled = false; }
  });
  return stop;
}
