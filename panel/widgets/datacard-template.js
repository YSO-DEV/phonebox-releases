// The little template language of the Data card widget (no imports, so it can be tested on its own with node).
//   {{main.temp}}            a value from the reply: dotted path, array positions as numbers (items.0.name)
//   {{items.length}}         how many items an array has
//   {{main.temp|round}}      filters, chained with |: round, round1, round2, upper, lower, bytes, duration, ago, date, percent
//   {{.}} / {{@index}}       inside a list item: the item itself / its position (starting at 1)
//   {{status|default:n/a}}   a fallback when the value is missing

export function pick(root, path) {
  if (path === '.' || path === '') return root;
  let node = root;
  for (const part of String(path).split('.')) {
    if (node == null) return undefined;
    if (part === 'length' && (Array.isArray(node) || typeof node === 'string')) { node = node.length; continue; }
    node = node[part];
  }
  return node;
}

const bytes = (n) => { n = Number(n); if (!Number.isFinite(n)) return ''; const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (Math.abs(n) >= 1024 && i < 4) { n /= 1024; i++; } return (n >= 100 || i === 0 ? Math.round(n) : n.toFixed(1)) + ' ' + u[i]; };
const duration = (s) => { s = Math.round(Number(s)); if (!Number.isFinite(s)) return ''; const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : m ? `${m}m ${s % 60}s` : `${s}s`; };
const toDate = (v) => new Date(typeof v === 'number' ? (v < 1e12 ? v * 1000 : v) : v);
const ago = (v) => { const d = toDate(v); if (isNaN(d)) return ''; const s = Math.round((Date.now() - d) / 1000); return s < 60 ? 'now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : Math.floor(s / 86400) + ' d ago'; };

const FILTERS = {
  round: (v) => Math.round(Number(v)), round1: (v) => Number(v).toFixed(1), round2: (v) => Number(v).toFixed(2),
  upper: (v) => String(v).toUpperCase(), lower: (v) => String(v).toLowerCase(),
  bytes, duration, ago, date: (v) => { const d = toDate(v); return isNaN(d) ? '' : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); },
  percent: (v) => { const n = Number(v); return Number.isFinite(n) ? Math.round(n <= 1 ? n * 100 : n) + '%' : ''; },
};

export function render(template, root, extra = {}) {
  return String(template ?? '').replace(/\{\{\s*([^}]*?)\s*\}\}/g, (_, expr) => {
    const [path, ...filters] = expr.split('|').map((x) => x.trim());
    let v = path in extra ? extra[path] : pick(root, path);
    for (const f of filters) {
      const [name, arg] = f.split(':');
      if (name === 'default') { if (v == null || v === '') v = arg ?? ''; continue; }
      if (v == null) break;
      const fn = FILTERS[name]; if (fn) { try { v = fn(v); } catch { v = ''; } }
    }
    if (v == null) return '';
    return typeof v === 'object' ? JSON.stringify(v).slice(0, 80) : String(v);
  });
}

export function number(root, path) {
  const v = pick(root, path);
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
