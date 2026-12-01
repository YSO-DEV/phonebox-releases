import { API, PANEL_HEADERS, bridge, cfg, curPage, h, haptic, icon, pages, store, t, toast } from '../main.js';
import { W } from '../registry.js';

// A chat with the AI models set up on the computer (Ollama, OpenAI-compatible servers, the Claude API) and with the Claude
// Code sessions running there. A message starts a job on the agent and this widget asks for the result, because a Claude Code
// turn can take minutes and the phone's transport waits only 30 s. Nothing but the text travels; the addresses and keys stay
// on the computer. "Hands-free" keeps the microphone going: it listens, sends when you stop talking, waits for the reply (and
// for it to be read out loud), then listens again. The microphone is open only while the widget is on screen.

const MAX_CHARS = 1500;
const POLL_MS = 1200;
const MAX_WAIT_MS = 6 * 60_000;
const sessions = new Map();
const previousSpeech = window.onAndroidSpeech;
window.onAndroidSpeech = (kind, text, id) => {
  const handler = sessions.get(id);
  if (handler) handler(kind, text);
  else if (typeof previousSpeech === 'function') previousSpeech(kind, text, id);
};

const ERRORS = {
  '1': 'w.ai.noSpeech', '2': 'w.ai.noSpeech', '4': 'w.ai.noSpeech',
  '6': 'w.ai.error', '7': 'w.ai.error', '9': 'w.ai.permission',
  permission: 'w.ai.permission', 'permission-blocked': 'w.ai.permission',
  unavailable: 'w.ai.noSpeech', 'offline-unsupported': 'w.ai.speechUpdate', 'offline-unavailable': 'w.ai.noSpeech',
};
const NO_MATCH = new Set(['6', '7']); // nothing was said: in hands-free mode it just listens again, a few times

function errorText(e) {
  if (e?.name === 'AbortError') return 'timeout';
  return e?.message || t('w.offline');
}

/** Text with ``` fences, `code` and **bold**, built from nodes (never innerHTML): a reply may hold anything. */
function renderText(text) {
  const frag = document.createDocumentFragment();
  const parts = String(text).split(/```/);
  parts.forEach((part, i) => {
    if (i % 2 === 1) {
      const body = part.replace(/^[^\n]*\n/, ''); // the language name after the fence
      frag.append(h('pre', 'ai-code', (body || part).replace(/\n$/, '')));
      return;
    }
    const re = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g;
    let last = 0, m;
    const p = h('div', 'ai-p');
    while ((m = re.exec(part))) {
      if (m.index > last) p.append(part.slice(last, m.index));
      const tok = m[0];
      p.append(tok[0] === '`' ? h('code', 'ai-ic', tok.slice(1, -1)) : h('b', '', tok.slice(2, -2)));
      last = m.index + tok.length;
    }
    if (last < part.length) p.append(part.slice(last));
    if (p.childNodes.length) frag.append(p);
  });
  return frag;
}

function copyText(text) {
  try { if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text); } catch (_) {}
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.append(ta); ta.select();
  try { document.execCommand('copy'); } catch (_) {}
  ta.remove();
  return Promise.resolve();
}

W['ai-chat'] = {
  needs: [],
  create(box, { o, page, w }) {
    box.classList.add('ai-chat');
    const log = h('div', 'ai-log');
    const note = h('div', 'ai-note', cfg.ai?.chat !== true ? t('w.ai.setup') : '');
    const pick = h('select', 'ai-target');
    pick.setAttribute('aria-label', t('w.ai.target'));
    pick.hidden = true;
    const input = h('input', 'ai-input');
    input.type = 'text';
    input.placeholder = t('w.ai.placeholder');
    input.maxLength = MAX_CHARS;
    const send = h('button', 'ai-send', icon('arrow-up'));
    send.type = 'submit';
    send.setAttribute('aria-label', t('w.ai.send'));
    const mic = o.mic === true ? h('button', 'ai-mic', icon('mic')) : null;
    if (mic) { mic.type = 'button'; mic.setAttribute('aria-label', t('w.ai.mic')); }
    // hands-free: keep listening between turns
    const auto = o.mic === true ? h('button', 'ai-auto', icon('radio')) : null;
    if (auto) { auto.type = 'button'; auto.setAttribute('aria-label', t('w.ai.handsfree')); auto.title = t('w.ai.handsfree'); }
    const silenceMs = Math.round(Math.max(0.5, Math.min(5, Number(o.vadSilence) || 1.5)) * 1000);
    const speak = h('button', 'ai-speak', icon('volume-2'));
    speak.type = 'button'; speak.setAttribute('aria-label', t('w.ai.speak'));
    const clear = h('button', 'ai-clear', icon('rotate-ccw'));
    clear.type = 'button'; clear.setAttribute('aria-label', t('w.ai.clear')); clear.title = t('w.ai.clear');
    // the voice level while listening: voice detection made visible
    const level = h('div', 'ai-level', h('i'));
    const audio = h('audio', 'ai-audio');
    audio.preload = 'none';
    const form = h('form', 'ai-form', input, send, mic, auto, speak);
    box.append(h('div', 'ai-head', h('span', 'ai-name', o.title || t('w.ai.title')), pick, clear), log, note, form, level, audio);

    const prefKey = `ai-target:${page.id}/${w.id}`;
    let autoStarted = false, alive = true, busy = false, session = 0, watch = 0, audioUrl = null, lastReply = '', targets = [], hands = false, misses = 0, pollTimer = 0;
    const can = !!(bridge && bridge.listen && bridge.canListen && bridge.stopListening);
    const visible = () => !document.body.classList.contains('night') && pages[curPage] === page
        && !box.closest('.stack-item:not(.active)');
    const done = () => { sessions.delete(session); session = 0; mic?.classList.remove('on'); clearInterval(watch); watch = 0; };
    const guard = () => { if (session && !visible()) { bridge.cancelListening(session); done(); note.textContent = ''; } };
    const target = () => pick.value || '';

    const add = (role, text) => {
      const line = h('div', `ai-msg ${role}`);
      if (role === 'bot') {
        line.append(renderText(text));
        const copy = h('button', 'ai-copy', icon('copy'));
        copy.type = 'button'; copy.setAttribute('aria-label', t('w.ai.copy'));
        copy.addEventListener('click', () => { haptic(); copyText(text).then(() => { toast(t('w.ai.copied'), 'ok'); }); });
        line.append(copy);
      } else line.textContent = text;
      log.append(line);
      log.scrollTop = log.scrollHeight;
      // a long conversation never grows without bound on a phone
      while (log.childElementCount > 40) log.firstElementChild.remove();
      return line;
    };

    async function loadTargets() {
      try {
        const r = await fetch(`${API}/ai/targets`, { cache: 'no-store', headers: PANEL_HEADERS });
        const j = await r.json().catch(() => ({}));
        if (!alive) return;
        if (!r.ok) { note.textContent = j.error || t('w.ai.setup'); return; }
        targets = j.targets || [];
        const models = targets.filter((x) => x.kind !== 'claude-code'), live = targets.filter((x) => x.kind === 'claude-code');
        const opt = (x) => { const o2 = h('option', '', x.name); o2.value = x.id; return o2; };
        const groups = [];
        if (models.length) groups.push(h('optgroup', '', ...models.map(opt)));
        if (live.length) groups.push(h('optgroup', '', ...live.map(opt)));
        groups.forEach((g, i) => { g.label = (i === 0 && models.length) ? t('w.ai.models') : t('w.ai.sessions'); });
        const keep = pick.value || store.get(prefKey, '');
        pick.replaceChildren(...groups);
        pick.value = targets.some((x) => x.id === keep) ? keep : (targets[0]?.id || '');
        pick.hidden = targets.length < 2;
        note.textContent = targets.length ? '' : t('w.ai.setup');
      } catch (_) { /* the agent may be restarting: tried again at the next refresh */ }
    }
    pick.addEventListener('change', () => { store.set(prefKey, pick.value); note.textContent = ''; });
    loadTargets();

    async function speakReply(text) {
      if (!text || !alive) return;
      speak.disabled = true;
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 19_000);
      try {
        const r = await fetch(`${API}/ai/speak?text=${encodeURIComponent(text.slice(0, 1500))}`, {
          signal: ctl.signal, cache: 'no-store', headers: PANEL_HEADERS,
        });
        if (!r.ok) {
          let error = 'HTTP ' + r.status;
          try { error = (await r.json()).error || error; } catch (_) {}
          throw new Error(error);
        }
        const blob = await r.blob();
        if (!alive) return;
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        audioUrl = URL.createObjectURL(blob);
        audio.src = audioUrl;
        audio.onended = () => { speak.classList.remove('on'); listenAgain(); };
        await audio.play();
        speak.classList.add('on');
        return true;
      } catch (e) {
        if (alive) { note.textContent = t('w.ai.speakError') + ' ' + errorText(e); toast(note.textContent, 'err'); }
      } finally { clearTimeout(timer); speak.disabled = false; }
      return false;
    }

    // hands-free: after a turn (and after the reply was read out) the microphone opens again
    function listenAgain() {
      if (!hands || !alive || busy || session || !visible()) return;
      setTimeout(() => { if (hands && alive && !busy && !session && visible() && audio.paused) startListening(); }, 450);
    }

    const wait = (ms) => new Promise((r) => { pollTimer = setTimeout(r, ms); });

    async function ask(text) {
      const question = (text || '').trim();
      if (busy || !question) return;
      if (question.length > MAX_CHARS) { note.textContent = t('w.ai.tooLong'); return; }
      busy = true;
      send.disabled = true;
      input.value = '';
      add('user', question);
      const thinking = add('bot thinking', '');
      thinking.append(h('span', 'ai-dots', h('i'), h('i'), h('i')));
      const began = Date.now();
      const ticker = setInterval(() => {
        const s = Math.round((Date.now() - began) / 1000);
        note.textContent = s < 4 ? t('w.ai.thinking') : `${t('w.ai.working')} ${s}s`;
      }, 1000);
      note.textContent = t('w.ai.thinking');
      let reply = '';
      try {
        const sent = await fetch(`${API}/ai/send?text=${encodeURIComponent(question)}&target=${encodeURIComponent(target())}`, {
          method: 'POST', cache: 'no-store', headers: PANEL_HEADERS,
        });
        const sj = await sent.json().catch(() => ({}));
        if (!sent.ok) throw new Error(sj.error || 'HTTP ' + sent.status);
        while (alive && Date.now() - began < MAX_WAIT_MS) {
          await wait(POLL_MS);
          if (!alive) return;
          let pj;
          try {
            const r = await fetch(`${API}/ai/poll?job=${encodeURIComponent(sj.job)}`, { cache: 'no-store', headers: PANEL_HEADERS });
            pj = await r.json();
          } catch (_) { continue; } // a dropped request: ask again
          if (pj.state === 'done') { reply = pj.reply || ''; break; }
          if (pj.state === 'error') throw new Error(pj.error || t('w.ai.error'));
        }
        if (!reply) throw new Error('timeout');
        if (!alive) return;
        thinking.remove();
        add('bot', reply);
        lastReply = reply;
        note.textContent = '';
        if (o.speak !== false && reply && !(await speakReply(reply))) listenAgain();
        else if (o.speak === false) listenAgain();
      } catch (e) {
        if (alive) {
          thinking.remove();
          note.textContent = t('w.ai.error') + ' ' + errorText(e);
          toast(note.textContent, 'err');
          hands = false; auto?.classList.remove('on'); // a failed turn ends hands-free: it would listen into an error loop
        }
      } finally { clearInterval(ticker); busy = false; send.disabled = false; }
    }

    function onSpeech(kind, text) {
      if (!alive) return;
      if (kind === 'level') { const v = Math.max(0, Math.min(1, (parseFloat(text) + 2) / 12)); level.firstChild.style.transform = `scaleX(${v})`; level.classList.toggle('talk', v > 0.25); return; }
      if (kind === 'ready') note.textContent = t('w.ai.listening');
      else if (kind === 'partial') input.value = text;
      else if (kind === 'final') {
        done(); level.classList.remove('on', 'talk');
        input.value = text;
        misses = 0;
        if (text.trim()) ask(text); else { note.textContent = ''; listenAgain(); }
      } else if (kind === 'error') {
        done(); level.classList.remove('on', 'talk');
        if (hands && NO_MATCH.has(String(text)) && ++misses < 4) { note.textContent = ''; listenAgain(); return; }
        if (hands) { hands = false; auto?.classList.remove('on'); }
        note.textContent = t(ERRORS[text] || 'w.ai.error');
      }
    }

    function startListening() {
      if (!can) { note.textContent = t('w.ai.speechUpdate'); return false; }
      if (session) return true;
      if (!bridge.canListen()) { note.textContent = t('w.ai.noSpeech'); return false; }
      // hands-free asks for the pause length that ends a sentence (the app's voice detection) when this app version has it
      session = (hands && bridge.listenVad ? bridge.listenVad('', false, silenceMs) : bridge.listen('', false)) || 0;
      if (!session) return false;
      level.classList.add('on');
      sessions.set(session, onSpeech);
      watch = setInterval(guard, 500);
      mic?.classList.add('on');
      note.textContent = t('w.ai.listening');
      return true;
    }

    form.onsubmit = (e) => { e.preventDefault(); haptic(); ask(input.value); };
    clear.onclick = () => {
      haptic();
      log.replaceChildren();
      note.textContent = '';
      lastReply = '';
      fetch(`${API}/ai/reset`, { method: 'POST', cache: 'no-store', headers: PANEL_HEADERS }).catch(() => {});
    };
    speak.onclick = () => {
      haptic();
      if (!lastReply) { if (audio.src) audio.play().catch(() => {}); return; }
      if (!audio.paused) { audio.pause(); speak.classList.remove('on'); return; }
      if (audio.src) audio.play().then(() => { speak.classList.add('on'); }).catch(() => speakReply(lastReply));
      else speakReply(lastReply);
    };
    if (mic) mic.onclick = () => {
      haptic();
      if (session) { bridge.stopListening(session); return; }
      startListening();
    };
    if (auto) auto.onclick = () => {
      haptic();
      hands = !hands;
      auto.classList.toggle('on', hands);
      misses = 0;
      if (hands) { if (!busy && !startListening()) { hands = false; auto.classList.remove('on'); } }
      else if (session) { bridge.cancelListening(session); done(); note.textContent = ''; }
    };

    return {
      update() {
        guard();
        if (!targets.length) loadTargets();
        // voice detection that starts by itself when the widget is shown (opt-in), and carries on after another page
        if (auto && o.vadAuto === true && cfg.ai?.chat === true && !autoStarted && visible() && can) { autoStarted = true; auto.onclick(); }
        else if (hands && !busy && !session && visible() && audio.paused) startListening();
      },
      destroy() {
        alive = false;
        clearTimeout(pollTimer);
        if (session) bridge.cancelListening(session);
        done();
        if (audioUrl) URL.revokeObjectURL(audioUrl);
      },
    };
  },
};
