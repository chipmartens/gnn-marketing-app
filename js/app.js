// GNN app core: state (browser storage), router, sidebar, shared UI bits. The look is Company OS V2 (css/os.css).
const KEY = 'gnn-app', PKEY = 'gnn-plays';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 10);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- dates (local, never UTC)
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const fmt = (s, o = { month: 'short', day: 'numeric' }) => (s ? parse(s).toLocaleDateString('en-CA', o) : '');
const fmtY = (s) => fmt(s, { month: 'short', day: 'numeric', year: 'numeric' });
const dow = (s) => fmt(s, { weekday: 'short' });
const money = (n) => '$' + Number(n).toLocaleString('en-CA', { minimumFractionDigits: 0 });
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ---------- channels and statuses (colours match the shared xlsx calendar)
const CH = {
  social: { label: 'Social', full: 'Instagram + Facebook', c: '#7A3E9D' },
  email: { label: 'Email', full: 'Marsello email', c: '#1F5F8B' },
  blog: { label: 'Blog', full: 'Marsello blog (the store site)', c: '#8A5A14' },
  store: { label: 'In store', full: 'In store', c: '#2F6B2F' },
  web: { label: 'Website', full: 'Website', c: '#0F6E6E' },
  google: { label: 'Google', full: 'Google Business Profile', c: '#A23B3B' },
  shoot: { label: 'Shoot day', full: 'Shoot day', c: '#555555' },
};
const STATUS = ['Drafted', 'With Leane', 'Changes asked', 'Approved', 'Scheduled', 'Live'];
const ST = {
  'Drafted': { cls: 's-draft', tip: 'Written. Ready to go to Leane for review.' },
  'With Leane': { cls: 's-review', tip: 'Waiting on the store to approve' },
  'Changes asked': { cls: 's-changes', tip: 'The store asked for changes' },
  'Approved': { cls: 's-ok', tip: 'Approved by the store' },
  'Scheduled': { cls: 's-sched', tip: 'Queued to go out on its date' },
  'Live': { cls: 's-live', tip: 'Out in the world' },
};
const stTag = (s) => `<span class="st ${ST[s]?.cls || ''}" title="${esc(ST[s]?.tip || '')}">${esc(s)}</span>`;
// content types: the store's key on the Calendar (Chip 2026-12-01), each tied to its channel colour
const TYPES = {
  post: ['Instagram + Facebook post', 'social'], carousel: ['Carousel', 'social'], reel: ['Reel', 'social'], video: ['Video', 'social'],
  email: ['Email', 'email'], blog: ['Blog post', 'blog'], banner: ['Website banner', 'web'], flash: ['Flash sale', 'web'], google: ['Google post', 'google'],
  display: ['In-store display', 'store'], sampling: ['Sampling', 'store'], popup: ['Pop-up', 'store'], billboard: ['Billboard', 'store'], till: ['Till screen', 'store'],
  shoot: ['Shoot day', 'shoot'],
};
function ctype(it) {
  const t = it.type;
  if (it.ch === 'social') return /Carousel/.test(t) ? 'carousel' : /Reel/.test(t) ? 'reel' : /Phone clip/.test(t) ? 'video' : 'post';
  if (it.ch === 'web') return /flash/i.test(t) ? 'flash' : 'banner';
  if (it.ch === 'store') return /Billboard/.test(t) ? 'billboard' : /Till/.test(t) ? 'till' : /Friday/.test(t) ? 'sampling' : /pop-up/i.test(t) ? 'popup' : 'display';
  return it.ch; // email, blog, google, shoot
}
const TSHORT = { post: 'Post', carousel: 'Carousel', reel: 'Reel', video: 'Video', email: 'Email', blog: 'Blog', banner: 'Web banner', flash: 'Flash sale', google: 'Google', display: 'Display', sampling: 'Sampling', popup: 'Pop-up', billboard: 'Billboard', till: 'Till screen', shoot: 'Shoot day' };
const tyLbl = (it) => { const k = ctype(it), c = CH[TYPES[k][1]].c; return `<span class="lbl chl" style="--c:${c}"><i style="background:${c}"></i>${TYPES[k][0]}</span>`; };
const chLbl = (k) => `<span class="lbl chl" style="--c:${CH[k].c}"><i style="background:${CH[k].c}"></i>${CH[k].label}</span>`;

// ---------- icons (Company OS stroke set, 16px)
const I = {
  home: '<path d="M2.75 7.25 8 2.75l5.25 4.5V13a.75.75 0 0 1-.75.75H10V10H6v3.75H3.5a.75.75 0 0 1-.75-.75V7.25Z"/>',
  cal: '<rect x="2.5" y="3.25" width="11" height="10.25" rx="1.75"/><path d="M2.5 6.5h11M5.5 1.75v3M10.5 1.75v3"/>',
  vend: '<path d="M2.5 6 3.6 2.75h8.8L13.5 6M2.5 6v7.25h11V6M2.5 6h11M6.5 13.25v-4h3v4"/>',
  tv: '<rect x="2" y="3" width="12" height="8.5" rx="1.5"/><path d="M5.5 14h5M8 11.5V14"/>',
  chart: '<path d="M2.75 13.25h10.5M4.5 11V7.5M8 11V4M11.5 11V8.5"/>',
  team: '<circle cx="6" cy="5.5" r="2.25"/><path d="M2.25 13c.4-2.2 1.9-3.5 3.75-3.5S9.35 10.8 9.75 13"/><circle cx="11.25" cy="6.25" r="1.75"/><path d="M10.5 9.6c1.6.1 2.8 1.2 3.25 3.4"/>',
  grid: '<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M2.5 6.25h11M2.5 9.75h11M6.25 2.5v11M9.75 2.5v11"/>',
  list: '<path d="M5.5 4.5h8M5.5 8h8M5.5 11.5h8M2.5 4.5h.5M2.5 8h.5M2.5 11.5h.5"/>',
  board: '<rect x="2.5" y="2.5" width="3" height="11" rx="1"/><rect x="6.5" y="2.5" width="3" height="7" rx="1"/><rect x="10.5" y="2.5" width="3" height="9" rx="1"/>',
  left: '<path d="M10 3.5 5.5 8l4.5 4.5"/>', right: '<path d="M6 3.5 10.5 8 6 12.5"/>',
  plus: '<path d="M8 3v10M3 8h10"/>', x: '<path d="m4 4 8 8M12 4l-8 8"/>',
  check: '<path d="m3.5 8.5 3 3 6-7"/>', pdf: '<path d="M4 1.75h5.5l3 3v9.5H4z"/><path d="M9.25 1.75v3.25h3.25M6 9h4M6 11.25h4"/>',
  mail: '<rect x="2" y="3.5" width="12" height="9" rx="1.5"/><path d="m2.5 4.5 5.5 4.25 5.5-4.25"/>',
  info: '<circle cx="8" cy="8" r="5.75"/><path d="M8 7.25v4M8 5v.25"/>', play: '<path d="M5 3.5v9l7-4.5-7-4.5Z"/>',
  link: '<path d="M6.75 9.25a2.5 2.5 0 0 0 3.5 0l2-2a2.5 2.5 0 0 0-3.5-3.5l-.75.75M9.25 6.75a2.5 2.5 0 0 0-3.5 0l-2 2a2.5 2.5 0 0 0 3.5 3.5l.75-.75"/>',
  dl: '<path d="M8 2.5v8M4.75 7.5 8 10.75l3.25-3.25M3 13.5h10"/>', up: '<path d="M8 13.5v-8M4.75 8.5 8 5.25l3.25 3.25M3 2.5h10"/>',
  edit: '<path d="m10.5 2.75 2.75 2.75-7.5 7.5H3v-2.75l7.5-7.5Z"/>',
  spark: '<path d="M8 2v3M8 11v3M2 8h3M11 8h3M4 4l1.75 1.75M10.25 10.25 12 12M12 4l-1.75 1.75M5.75 10.25 4 12"/>',
  sun: '<circle cx="8" cy="8" r="2.75"/><path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1 1M11.4 11.4l1 1M3.6 12.4l1-1M11.4 4.6l1-1"/>',
  week: '<rect x="2.5" y="3.25" width="11" height="10.25" rx="1.75"/><path d="M2.5 6.5h11M5 9h6M5 11.25h4"/>',
  flag: '<path d="M3.5 14V2.5M3.5 3h8l-1.75 3 1.75 3h-8"/>',
  folder: '<path d="M2 4.25c0-.7.55-1.25 1.25-1.25h3l1.5 1.5h5c.7 0 1.25.55 1.25 1.25v6.5c0 .7-.55 1.25-1.25 1.25h-9.5C2.55 13.5 2 12.95 2 12.25z"/>',
  book: '<path d="M3 2.75h7.5a1.5 1.5 0 0 1 1.5 1.5v9.5H4.5A1.5 1.5 0 0 1 3 12.25z"/><path d="M3 12.25a1.5 1.5 0 0 1 1.5-1.5H12"/>',
  ext: '<path d="M9.5 2.5h4v4M13.5 2.5 8 8M11.5 9.5v3.25c0 .4-.35.75-.75.75h-7.5a.75.75 0 0 1-.75-.75v-7.5c0-.4.35-.75.75-.75H6.5"/>',
  cog: '<path d="M6.6 1.75h2.8l.4 1.7 1.3.75 1.65-.55 1.4 2.4-1.3 1.15v1.5l1.3 1.15-1.4 2.4-1.65-.55-1.3.75-.4 1.7H6.6l-.4-1.7-1.3-.75-1.65.55-1.4-2.4 1.3-1.15V7.2L1.85 6.05l1.4-2.4 1.65.55 1.3-.75z"/><circle cx="8" cy="8" r="2"/>',
  inbox: '<path d="M2.5 9.5 4 3.25h8l1.5 6.25v3.25h-11z"/><path d="M2.5 9.5h3.25l.75 1.5h3l.75-1.5h3.25"/>',
  send: '<path d="M8 13V3M3.75 7.25 8 3l4.25 4.25"/>', sched: '<circle cx="8" cy="8" r="5.75"/><path d="M8 4.75V8l2.25 1.5"/>',
};
const ico = (k) => `<svg viewBox="0 0 16 16" aria-hidden="true">${I[k]}</svg>`;

// ---------- state
let S, PLAYS;
function fresh() {
  const D = clone(window.SEED);
  return migrate({ v: 1, items: D.items, master: D.master, vendors: D.vendors, team: D.team,
    tv: { slides: D.tv.slides, advertisers: D.tv.advertisers, default_seconds: D.tv.default_seconds },
    store: { name: 'Good + Natural', address: '116 Park Road West, Steinbach', phone: '' }, statements: [], requests: [] });
}
function migrate(d) { // v1 -> v2: vendor contacts become a list; blog pieces go to Marsello
  if (!d || d.v !== 1) return d;
  for (const x of d.vendors || []) {
    x.contacts = x.contacts || (x.contact_name || x.contact_email ? [{ name: x.contact_name || '', role: 'Billing', email: x.contact_email || '', phone: '' }] : []);
    delete x.contact_name; delete x.contact_email; x.notes = x.notes || '';
  }
  for (const i of d.items || []) if (i.ch === 'blog') i.publish = CH.blog.full;
  d.v = 2; return d;
}
// every load: plan wording and signed amounts follow the seed (one team to the client; no amount that is not on file)
function refresh(d) {
  if (!d || d.v !== 2) return d;
  d.requests = Array.isArray(d.requests) ? d.requests.filter((r) => r && typeof r === 'object' && typeof r.id === 'string' && typeof r.title === 'string' && typeof r.status === 'string') : [];
  for (const i of d.items || []) {
    const s = window.SEED.items.find((x) => x.id === i.id);
    if (s && typeof i.what === 'string' && /chez koop/i.test(i.what)) i.what = s.what;
  }
  for (const x of d.vendors || []) {
    const s = window.SEED.vendors.find((v) => v.name === x.name);
    if (!Array.isArray(x.years) || !x.years.every((y) => typeof y === 'string')) x.years = s?.years || ['2027'];
    delete x.price; if (/\$\s?\d/.test(x.billing || '')) x.billing = s?.billing || ''; // no amounts are kept in the app, including in data saved before Dec 7
    if (s) { x.signed = s.signed; if (s.tier) x.tier = s.tier; }
  }
  return d;
}
function load() {
  try { S = refresh(migrate(JSON.parse(localStorage.getItem(KEY)))); } catch (_) { S = null; }
  if (!validState(S)) { try { const raw = localStorage.getItem(KEY); if (raw) { localStorage.setItem(KEY + '-unreadable', raw); setTimeout(() => toast('Saved changes in this browser could not be read, so the app started from the plan. The old copy is kept: Settings, Data, Download the unreadable copy.'), 400); } } catch (_) {} S = fresh(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} } // never drop saved work silently: keep the unreadable copy for the team // the TV player reads it
  try { PLAYS = JSON.parse(localStorage.getItem(PKEY)); } catch (_) { PLAYS = null; }
  if (!PLAYS || typeof PLAYS !== 'object') PLAYS = {}; // real plays only; sample counts are a switch in Settings
}
let savedAt = null;
function save(msg) {
  try { localStorage.setItem(KEY, JSON.stringify(S)); savedAt = new Date(); }
  catch (e) { toast('Not saved: this browser is out of room. Export a backup in Settings, then remove a large photo.'); return false; }
  syncLine();
  if (msg) toast(msg);
  return true;
}
const mailHref = (to, q = '') => 'mailto:' + encodeURIComponent(to || '') + q; // never put raw data in an href
// state shape check for imports and boot: anything else is refused, never half-loaded
function validState(d) {
  return !!d && d.v === 2 && Array.isArray(d.items) && Array.isArray(d.vendors) && d.vendors.every((x) => x && typeof x.name === 'string' && Array.isArray(x.contacts)) && Array.isArray(d.team) && Array.isArray(d.statements)
    && d.master && typeof d.master === 'object' && d.store && typeof d.store === 'object' && d.tv && Array.isArray(d.tv.slides) && Array.isArray(d.tv.advertisers)
    && d.vendors.every((x) => x.contacts.every((c) => c && typeof c === 'object')) && d.items.every((i) => i && typeof i.what === 'string' && (i.copy == null || typeof i.copy === 'string') && typeof i.vendor === 'string' && CH[i.ch] && STATUS.includes(i.status) && /^\d{4}-\d{2}-\d{2}$/.test(i.date) && Array.isArray(i.log))
    && d.tv.slides.every((s) => s && GNN.TEMPLATES[s.type]);
}
function syncLine() {
  const t = savedAt ? savedAt.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' }) : null;
  $('#sync').innerHTML = `<a href="#/settings" data-tip="Changes save in this browser only. Export a copy in Settings to share them.">${t ? 'Saved in this browser at ' + t : 'Saved in this browser'}</a>`;
}

// ---------- shared UI
let toastT;
function toast(text, undo) {
  const el = $('#toast');
  el.innerHTML = esc(text) + (undo ? ' <button class="tu">Undo</button>' : '');
  el.classList.add('on'); clearTimeout(toastT);
  if (undo) el.querySelector('.tu').onclick = () => { undo(); el.classList.remove('on'); };
  toastT = setTimeout(() => el.classList.remove('on'), undo ? 6000 : 2600);
}
function modal(html, { wide, onClose } = {}) {
  const w = document.createElement('div');
  w.className = 'modal-wrap';
  w.innerHTML = `<div class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { w.remove(); document.removeEventListener('keydown', key); onClose && onClose(); };
  const key = (e) => { if (e.key === 'Escape') close(); };
  w.addEventListener('mousedown', (e) => { if (e.target === w) close(); });
  document.addEventListener('keydown', key);
  document.body.appendChild(w);
  w.querySelectorAll('[data-close]').forEach((b) => (b.onclick = close));
  setTimeout(() => (w.querySelector('input,select,textarea,button.pri') || w.querySelector('.modal')).focus(), 0);
  return { el: w, close };
}
function menu(anchor, opts, pick) {
  $$('.menu').forEach((m) => m.remove());
  const m = document.createElement('div');
  m.className = 'menu'; m.tabIndex = -1; m.setAttribute('role', 'menu');
  m.innerHTML = `<div class="ml">${opts.map((o, i) => o.sep ? `<div class="msep">${esc(o.sep)}</div>` :
    `<button class="mi${o.on ? ' on' : ''}${o.danger ? ' danger' : ''}" role="menuitem" data-i="${i}">${o.dot ? `<i class="mdot" style="background:${o.dot}"></i>` : ''}<span class="mt">${esc(o.label)}</span>${o.sub ? `<span class="ms">${esc(o.sub)}</span>` : ''}</button>`).join('')}</div>`;
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect();
  m.style.left = Math.min(r.left, innerWidth - m.offsetWidth - 8) + 'px';
  m.style.top = (r.bottom + m.offsetHeight + 8 > innerHeight ? Math.max(8, r.top - m.offsetHeight - 4) : r.bottom + 4) + 'px';
  m.focus();
  const off = (e) => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', off, true); } };
  setTimeout(() => document.addEventListener('mousedown', off, true), 0);
  m.addEventListener('keydown', (e) => {
    const b = $$('.mi', m), i = b.indexOf(document.activeElement);
    if (e.key === 'Escape') { m.remove(); anchor.focus(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); b[(i - 1 + b.length) % b.length].focus(); }
  });
  m.onclick = (e) => { const b = e.target.closest('.mi'); if (!b) return; m.remove(); pick(opts[+b.dataset.i]); };
}
const field = (label, input, hint) => `<div class="field"><label>${label}${input}</label>${hint ? `<span class="fh">${hint}</span>` : ''}</div>`; // the control sits inside its label
const vh = (title, right = '', tabs = '') => `<div class="vh"><span class="t">${title}</span>${tabs}<div class="grow"></div>${right}</div>`;
const tabsHtml = (list, on) => `<div class="tabs" role="tablist">${list.map(([href, label, icon]) => `<a class="pill${on === href ? ' on' : ''}" href="${href}" role="tab" aria-selected="${on === href}">${icon ? ico(icon) : ''}${label}</a>`).join('')}</div>`;
const empty = (icon, title, text, btn = '') => `<div class="empty"><div><div class="big">${ico(icon)}</div><h3>${title}</h3><p>${text}</p>${btn}</div></div>`;

// ---------- copy docs (loaded on first use; 270 KB)
let copyP;
const copyDocs = () => copyP || (copyP = new Promise((ok) => { const s = document.createElement('script'); s.src = 'js/copy.js'; s.onload = () => ok(window.COPY); s.onerror = () => ok({}); document.head.appendChild(s); }));
// a link in a wiki page points at a .docx/.md twin: open the wiki page when one has that name
const wikiId = (href) => { let f; try { f = decodeURIComponent(href); } catch (_) { f = href; } f = f.split('/').pop().replace(/\.(md|docx)$/, ''); return (window.WIKI || []).find((w) => w.title === f)?.id || ''; };
function md(src) { // the copy docs use a small markdown subset: headings, bold, quotes, lists, tables
  const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, txt, href) => { const id = wikiId(href); return id ? `<a href="#/wiki/${id}">${txt}</a>` : txt; });
  const out = []; let tbl = null, list = null, quote = null;
  const flush = () => {
    if (tbl) { out.push(`<table class="mdt"><thead><tr>${tbl[0].map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${tbl.slice(2).map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`); tbl = null; }
    if (list) { out.push(`<ul>${list.map((l) => `<li>${inline(l)}</li>`).join('')}</ul>`); list = null; }
    if (quote) { out.push(`<blockquote>${quote.map(inline).join('<br>')}</blockquote>`); quote = null; }
  };
  for (const line of src.split('\n')) {
    if (/^\|/.test(line)) { if (!tbl) { flush(); tbl = []; } tbl.push(line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())); continue; }
    if (/^([-*]|\d+\.) /.test(line)) { if (!list) { flush(); list = []; } list.push(line.replace(/^([-*]|\d+\.) /, '')); continue; }
    if (/^> ?/.test(line)) { if (!quote) { flush(); quote = []; } quote.push(line.replace(/^> ?/, '')); continue; }
    flush();
    const h = line.match(/^(#{1,4}) (.*)/);
    if (h) out.push(`<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>`);
    else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
  }
  flush();
  return out.join('');
}

// ---------- router
const NAV = [
  ['helper', 'Helper', 'spark'], ['week', 'This week', 'week'], ['calendar', 'Calendar', 'cal'], ['content', 'Content', 'list'], ['approvals', 'Approvals', 'check'], ['requests', 'Requests', 'inbox'],
  { sec: 'Store' }, ['campaigns', 'Campaigns', 'flag'], ['vendors', 'Vendors', 'vend'], ['tv', 'In-store TV', 'tv'], ['reports', 'Reports', 'chart'],
  { sec: 'Library' }, ['drive', 'Drive', 'folder'], ['wiki', 'Wiki', 'book'], ['team', 'Team', 'team'],
];
const ALIAS = { home: 'week', today: 'week', item: 'content', mail: 'content', vendor: 'vendors', master: 'vendors', print: 'vendors', campaign: 'campaigns' };
const VIEWS = {};
function nav(on) {
  if (on === 'settings') {
    let part = location.hash.split('/')[2]; if (!SETPARTS.some(([k]) => k === part)) part = 'store';
    $('#nav').innerHTML = `<a class="nv" href="#/week">${ico('left')}Back to the app</a><div class="sec" role="presentation">Settings</div>` +
      SETPARTS.map(([k, n, i]) => `<a class="nv${k === part ? ' on' : ''}" href="#/settings/${k}"${k === part ? ' aria-current="page"' : ''}>${ico(i)}${n}</a>`).join('');
    return;
  }
  const waiting = waitingCount();
  $('#nav').innerHTML = NAV.map((n) => n.sec ? `<div class="sec" role="presentation">${n.sec}</div>` :
    `<a class="nv${on === n[0] ? ' on' : ''}" href="#/${n[0]}"${on === n[0] ? ' aria-current="page"' : ''}>${ico(n[2])}${n[1]}${n[0] === 'approvals' && waiting ? `<span class="cnt" title="Pieces that need the store">${waiting}</span>` : ''}</a>`).join('');
}
function route() {
  $$('.menu').forEach((m) => m.remove());
  let parts;
  try { parts = (location.hash.replace(/^#\/?/, '') || 'week').split('/').map(decodeURIComponent); } catch (_) { parts = ['week']; }
  $('#printdoc').innerHTML = '';
  const name = ALIAS[parts[0]] || parts[0];
  const fn = VIEWS[parts[0]] || VIEWS.week;
  const v = $('#view');
  v.innerHTML = ''; v.className = '';
  $('#s2').innerHTML = ''; $('#s2').onclick = null;
  try { nav(VIEWS[parts[0]] ? name : 'week'); fn(v, ...parts.slice(1)); }
  catch (e) { console.error(e); v.innerHTML = vh('Good + Natural') + empty('info', 'This page could not open', 'Something in the saved data does not fit. Export a copy for the team, then use Start over in Settings.', '<a class="btn" href="#/settings">Open Settings</a>'); }
  const sd = SIDE[VIEWS[parts[0]] ? parts[0] : 'week']; // the secondary sidebar never takes the page down with it
  if (sd) { try { Promise.resolve(sd(...parts.slice(1))).catch((e) => console.error(e)); } catch (e) { console.error(e); } }
  document.title = (v.querySelector('.vh .t')?.textContent || 'This week').split('›').pop().trim() + ' · Good + Natural';
  if (innerWidth < 760) $('#app').classList.add('noside');
}
const go = (h) => { if (location.hash === h) route(); else location.hash = h; };
const rerender = () => route();

const lookLabel = () => { const b = $('#lookbtn'); if (b) b.textContent = document.documentElement.dataset.look === 'warm' ? 'Look: store' : 'Look: current'; };
function boot() {
  load(); syncLine(); lookLabel();
  setTimeout(() => { if (!ME()) whoAmI(); }, 0);
  addEventListener('hashchange', route);
  addEventListener('storage', (e) => { // another tab, or the TV player logging plays: pick up its changes
    if (e.key === PKEY) { try { PLAYS = JSON.parse(e.newValue) || PLAYS; } catch (_) {} }
    if (e.key === KEY) { try { const d = refresh(migrate(JSON.parse(e.newValue))); if (validState(d)) { S = d; if (!$('.modal-wrap')) route(); } } catch (_) {} }
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'sidebar') $('#app').classList.toggle('noside');
    if (a.dataset.act === 'look') { const w = document.documentElement.dataset.look === 'warm'; if (w) delete document.documentElement.dataset.look; else document.documentElement.dataset.look = 'warm'; try { w ? localStorage.removeItem('gnn-look') : localStorage.setItem('gnn-look', 'warm'); } catch (_) {} lookLabel(); }
    if (a.dataset.act === 'back') history.back();
    if (a.dataset.act === 'fwd') history.forward();
  });
  // tooltips (Company OS #tip)
  document.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-tip]'), tip = $('#tip');
    if (!t) return tip.classList.remove('on');
    tip.textContent = t.dataset.tip; tip.classList.add('on');
    const r = t.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(r.left + r.width / 2 - tip.offsetWidth / 2, innerWidth - tip.offsetWidth - 8)) + 'px';
    tip.style.top = (r.bottom + 6 + tip.offsetHeight > innerHeight ? r.top - tip.offsetHeight - 6 : r.bottom + 6) + 'px';
  });
  if (innerWidth < 760) $('#app').classList.add('noside');
  route();
}

// ---------- shared lookups
const itemVendors = (it) => it.vendor.split(/,\s*/).map((n) => n.replace(' (brand to pick)', '').trim()).filter(Boolean);
// a piece's vendor line: unsigned brands are marked as placeholders everywhere they show
const vendLine = (it) => it.vendor.split(/,\s*/).map((n) => { const x = S.vendors.find((v) => v.name === n.replace(' (brand to pick)', '')); return x && !x.signed && !/brand to pick/.test(n) ? n + ' (placeholder)' : n; }).join(', ');
// "taken care of" pattern (Chip 2026-12-01): one plain status line on top, done first, small sized asks, no alarm words
const statusLine = (html) => `<p class="sline">${ico('check')}<span>${html}</span></p>`;
const asksFor = (its) => its.filter((i) => i.status !== 'Live' && (i.status === 'With Leane' || (needsAnswer(i) && !i.answered)));
const mins = (n) => `about ${n} minute${n === 1 ? '' : 's'}`; // ponytail: one minute per ask, a rough size, always worded "about"
// sized, never a tally that reads like debt: past three it is "a few small things"
const askLine = (n) => !n ? 'Nothing needs you.' : n === 1 ? `One thing needs you, ${mins(1)}.` : n <= 3 ? `${n} small things need you, ${mins(n)}.` : `A few small things need you, ${mins(n)} in all.`;
const whoHas = (it) => it.status === 'With Leane' ? 'Ready for your yes' : it.status === 'Scheduled' ? 'Scheduled' : it.status === 'Approved' ? 'Approved, the team schedules it' : 'The team has this';
const vendorBySlug = (s) => S.vendors.find((v) => slug(v.name) === s);
const itemsFor = (name) => S.items.filter((it) => itemVendors(it).includes(name));
function setStatus(it, st, note) {
  if (it.status === st && !note) return;
  it.log.push({ at: new Date().toISOString(), what: note ? `${st}: ${note}` : `Moved to ${st}`, from: it.status });
  it.status = st;
}

// who is using this browser: signs moves and approvals, and only the store side approves
const meSide = () => S.team.find((t) => t.id === ME())?.side || '';
function whoAmI() {
  const m = modal(`<div class="mh">Who is using this browser?</div>
    <div class="mb"><p class="muted">Approvals, moves and comments are signed with your name. You can change it in Settings.</p>
      <div class="opts">${S.team.filter((t) => t.side !== 'team' || t.id !== 'photo').map((t) => `<button class="opt" data-me="${esc(t.id)}"><b>${esc(t.name)}</b><span class="muted">${esc(t.role)}</span></button>`).join('')}</div></div>`);
  m.el.querySelector('.opts').onclick = (e) => { const b = e.target.closest('[data-me]'); if (!b) return; try { localStorage.setItem('gnn-me', b.dataset.me); } catch (_) {} m.close(); rerender(); };
}
