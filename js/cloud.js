// Shared saving (Chip 2026-12-07). Signed in = everyone sees the same app. Basecamp is the source of truth:
// the Mac posts the store's decisions to the team's to-dos and brings back their status, dates and copy edits
// every 15 minutes. Not signed in = browser-only, as before.
// Sign-in is a private link: <app>/#/join/<key>. The key stays in this browser.
//
// Merging: we remember the last shared copy we saw (the base). A newer shared copy is merged INTO the
// open app, never swapped in: a piece or section this browser has not changed takes the shared version;
// one it has changed keeps its own fields and gains the other person's activity lines. Objects keep
// their identity, so a page that is open keeps working on live data.
const API = 'https://gnn-app.chip-m40.workers.dev', CKEY = 'gnn-key';
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (_) { return false; } }, del: (k) => { try { localStorage.removeItem(k); } catch (_) {} } };
let ckey = ls.get(CKEY) || '';
let cver = +ls.get('gnn-ver') || 0, cdirty = !!ls.get('gnn-dirty'), cbusy = false, cfail = '', ctimer = null, cAt = null, cwho = '';
let cbase = (() => { try { return JSON.parse(ls.get('gnn-base')); } catch (_) { return null; } })();
window.BCS = (() => { try { return JSON.parse(ls.get('gnn-bcs')) || {}; } catch (_) { return {}; } })(); window.BCSAT = ls.get('gnn-bcsat') || ''; // the team's Basecamp to-dos by piece id: { url, status, due, done, who, comments }

async function capi(method, path, body) {
  const r = await fetch(API + path, { method, headers: { authorization: 'Bearer ' + ckey, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401) { signOut('That sign-in link no longer works. Ask the team for a new one.'); throw new Error('signin'); }
  return { status: r.status, data: await r.json().catch(() => ({})) };
}
function signOut(msg) { ckey = ''; ls.del(CKEY); ls.del('gnn-bcs'); ls.del('gnn-bcsat'); window.BCS = {}; syncLine(); if (msg) toast(msg); }

// ids end up in links and data attributes: the shared copy is refused unless every one is plain
const SAFE = /^[A-Za-z0-9_-]{1,40}$/;
const safeIds = (d) => [...d.items, ...d.team, ...(d.requests || []), ...(d.statements || [])].every((x) => !x || x.id == null || SAFE.test(String(x.id)));
function readShared(body) {
  const d = refresh(migrate(body));
  return validState(d) && safeIds(d) ? d : null;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const lineKey = (l) => `${l.at}|${l.what}`;
function mergeInto(d) {
  const base = cbase || {};
  for (const k of Object.keys(d)) if (k !== 'items' && same(S[k], base[k])) S[k] = d[k]; // sections this browser left alone
  const baseItems = new Map((base.items || []).map((i) => [i.id, i]));
  const mine = new Map(S.items.map((i) => [i.id, i]));
  for (const si of d.items) {
    const li = mine.get(si.id);
    if (!li) { S.items.push(si); continue; }
    if (same(li, baseItems.get(si.id))) { for (const k of Object.keys(li)) if (!(k in si)) delete li[k]; Object.assign(li, si); continue; }
    const bi = baseItems.get(si.id) || {}; // both changed it: per field, the side that changed it wins (ours if both did)
    for (const k of Object.keys(si)) if (k !== 'log' && same(li[k], bi[k])) li[k] = si[k];
    const have = new Set(li.log.map(lineKey)); // activity: everyone's lines
    li.log = [...li.log, ...si.log.filter((l) => !have.has(lineKey(l)))].sort((a, b) => String(a.at).localeCompare(String(b.at)));
  }
}
function setBase(d, r) {
  cbase = JSON.parse(JSON.stringify(d)); cver = r.ver; cwho = r.by || ''; cAt = r.at ? new Date(r.at) : null;
  if (!ls.set('gnn-base', JSON.stringify(cbase)) && !setBase.warned) { setBase.warned = true; toast('This browser is out of storage space. Sharing still works, but reload less often until it is cleared.'); }
  ls.set('gnn-ver', String(cver));
}
const safeToRender = () => !$('.modal-wrap') && !document.activeElement?.matches('input, textarea, select');
function keepMine() { const mine = ls.get(KEY); if (mine && !ls.get(KEY + '-before-sharing')) ls.set(KEY + '-before-sharing', mine); } // once: this browser's own copy from before sharing

// take a newer shared copy: merge it in, keep local storage in step, redraw unless someone is typing
function take(r) {
  const d = readShared(r.body);
  if (!d) { toast('The shared copy could not be read. Your changes stay in this browser.'); return false; }
  if (!cbase) { keepMine(); S = d; } else mergeInto(d);
  setBase(d, r);
  ls.set(KEY, JSON.stringify(S));
  if (safeToRender()) route();
  return true;
}

async function push() {
  if (!ckey || cbusy) return;
  if (!safeIds(S)) { cdirty = true; cfail = 'net'; syncLine(); return toast('Not shared: a piece has an id the app cannot use. Export a copy for the team.'); }
  cbusy = true; cdirty = false;
  try {
    for (let tries = 0; ; tries++) {
      if (tries === 3) { cdirty = true; cfail = 'net'; break; } // three saves lost the race: try again on the next pull
      const sent = JSON.stringify(S);
      const { status, data } = await capi('PUT', '/state', { ver: cver, body: JSON.parse(sent) });
      if (status === 200) { setBase(JSON.parse(sent), data); cfail = ''; if (!cdirty) ls.del('gnn-dirty'); break; }
      if (status === 409) { const g = await capi('GET', '/state'); if (g.status === 200) bcOverlay(g.data.body); if (g.status !== 200 || !take(g.data)) { cdirty = true; cfail = 'net'; break; } continue; } // merge theirs, then save ours on top
      if (status === 400 || status === 403) { cdirty = false; ls.del('gnn-dirty'); cfail = ''; toast('The shared copy refused this change. It stays in this browser only; export a copy for the team.'); break; }
      cdirty = true; cfail = status === 413 ? 'big' : 'net';
      if (status === 413) toast(data.message || 'Too big to share. Remove a large photo.');
      break;
    }
  } catch (e) { if (e.message !== 'signin') { cdirty = true; cfail = 'net'; } }
  cbusy = false; syncLine();
  if (cdirty && !cfail) push();
}

async function pull() {
  if (!ckey || cbusy) return;
  if (cdirty) return push();
  try {
    const [st, bc] = await Promise.all([capi('GET', '/state'), capi('GET', '/basecamp')]);
    let bcNew = false;
    if (bc.status === 200 && bc.data.body && bc.data.body.items && typeof bc.data.body.items === 'object') { const t = JSON.stringify(bc.data.body.items); bcNew = t !== ls.get('gnn-bcs'); window.BCS = bc.data.body.items; window.BCSAT = String(bc.data.body.at || ''); ls.set('gnn-bcs', t); ls.set('gnn-bcsat', window.BCSAT); }
    if (st.status !== 200 || cbusy || cdirty) return; // a save started meanwhile: its answer is newer
    const moved = bcOverlay(S); bcOverlay(cbase); bcOverlay(st.data.body); // Basecamp's status and dates, on every copy we compare
    if (st.data.ver === 0) { keepMine(); S = fresh(); cver = 0; cbase = null; ls.set(KEY, JSON.stringify(S)); route(); return push(); } // first sign-in anywhere: the shared copy starts from the plan
    if (st.data.ver > cver) take(st.data);
    else if (moved || bcNew) { ls.set(KEY, JSON.stringify(S)); if (safeToRender()) route(); }
    cfail = '';
  } catch (e) { if (e.message !== 'signin') cfail = 'net'; }
  syncLine();
}

// ---------- hook into the app without changing how it saves locally
const saveLocal = save;
save = function (msg) { const ok = saveLocal(msg); if (ok && ckey) { cdirty = true; ls.set('gnn-dirty', '1'); clearTimeout(ctimer); ctimer = setTimeout(push, 600); } return ok; };
const syncLocal = syncLine;
syncLine = function () {
  if (!ckey) return syncLocal();
  const t = (cAt || savedAt) ? (cAt || savedAt).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' }) : '';
  const txt = cfail === 'big' ? 'Not shared: too big to save for everyone. Remove a large photo.'
    : cfail ? 'Not shared yet: no connection. Your changes are safe here and go up when it is back.'
    : cdirty || cbusy ? 'Saving for everyone…' : `Shared${t ? ' · saved ' + t : ''}${cwho && cwho !== 'sync' ? ' by ' + cwho : ''}`;
  $('#sync').innerHTML = `<a href="#/settings" data-tip="Everyone signed in sees the same app. Status, dates and the team&#39;s edits come from Basecamp every 15 minutes.">${esc(txt)}</a>`;
};
// ---------- Basecamp is the source of truth (Chip 2026-12-07); the store approves in the app (Chip, option 2).
// The store: approve, ask for changes and comment here; the Mac posts each to the piece's Basecamp to-do
// within 15 minutes. The team: everything opens the to-do. Dates are the to-do's due date, for everyone.
// Chip is not in the loop: the store approves the copy, then the store and the Koop team do the graphic.
const bcUrl = (id) => { const u = window.BCS[id]?.url || ''; return /^https:\/\/app\.basecamp\.com\/\d+\/buckets\/\d+\/todos\/\d+$/.test(u) ? u : ''; };
const isTeam = () => meSide() === 'team';
function bcOverlay(d) { // the to-do's status and due date win over what the app last saved
  let n = 0;
  const at = Date.parse(window.BCSAT || '') || 0;
  for (const it of d?.items || []) {
    const b = window.BCS[it.id]; if (!b || !bcUrl(it.id)) continue;
    const waiting = (it.log || []).some((l) => Date.parse(l.at) > at); // a decision made since the Mac last looked: keep it until Basecamp has it
    if (!waiting && STATUS.includes(b.status) && it.status !== b.status && !(b.status === 'Approved' && ['Scheduled', 'Live'].includes(it.status))) { it.status = b.status; n++; }
    if (/^\d{4}-\d{2}-\d{2}$/.test(b.due || '') && it.date !== b.due) { it.date = b.due; n++; }
  }
  return n;
}
const bcOpen = (it) => { const u = bcUrl(it.id); if (!u) return false; open(u, '_blank', 'noopener'); toast('This happens in Basecamp. No new tab? Use the Basecamp link on the piece.'); return true; };
const bcBtn = (id, label) => `<a class="btn pri" href="${esc(bcUrl(id))}" target="_blank" rel="noopener" aria-label="${label} (opens in a new tab)">${label}</a>`;
const teamToBc = (fn, pick) => function (...a) { const it = pick(a); if (it && isTeam() && bcOpen(it)) return; return fn.apply(this, a); };
changeStatus = teamToBc(changeStatus, (a) => a[0]);
const statusTeam = changeStatus; // the store only approves or asks for changes on a linked piece (board drags included)
changeStatus = function (it, st, ...r) {
  if (it && !isTeam() && bcUrl(it.id) && !['Approved', 'Changes asked'].includes(st)) { toast('The team moves pieces along. You can approve the copy or ask for changes.'); rerender(); return; }
  return statusTeam.call(this, it, st, ...r);
};
askChanges = teamToBc(askChanges, (a) => a[0]);
const moveLocal = moveItem;
moveItem = function (it, date) {
  if (!it || !bcUrl(it.id)) return moveLocal(it, date);
  if (isTeam()) return bcOpen(it);
  toast('The team sets the dates. Leave a comment on the piece to ask for a different day.'); rerender();
};
const menuLocal = statusMenu;
statusMenu = function (btn, it) {
  if (!it || !bcUrl(it.id)) return menuLocal(btn, it);
  if (isTeam()) return bcOpen(it);
  menu(btn, [{ label: 'Approve the copy', on: it.status === 'Approved' }, { label: 'Ask for changes', on: it.status === 'Changes asked' }], (o) => (o.label === 'Ask for changes' ? askChanges(it) : changeStatus(it, 'Approved')));
};

// an edited copy from Basecamp, as plain formatted text: no links, no attributes, nothing that runs
const BC_TAGS = new Set(['P', 'BR', 'STRONG', 'B', 'EM', 'I', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'DIV']);
function bcCopyHtml(src) {
  const doc = new DOMParser().parseFromString(String(src), 'text/html');
  const walk = (n) => [...n.childNodes].map((c) => c.nodeType === 3 ? esc(c.textContent) : c.nodeType === 1 && BC_TAGS.has(c.tagName) ? `<${c.tagName.toLowerCase()}>${c.tagName === 'BR' ? '' : walk(c) + `</${c.tagName.toLowerCase()}>`}` : c.nodeType === 1 ? walk(c) : '').join('');
  let h = walk(doc.body).replace(/<br><\/br>/g, '<br>');
  h = h.replace(/<h1>Specs from the team<\/h1>[\s\S]*$/, '').replace(/<p>\s*GNN-ID:\s*p\d+\s*<\/p>/g, ''); // the team's own notes stay in Basecamp
  return h;
}
// the store's buttons on a linked piece: approve the copy or ask for changes, nothing else (the team schedules)
function storeActs(box, attr) {
  for (const b of $$(`[${attr}]`, box || document.createElement('i'))) {
    const st = b.getAttribute(attr);
    if (st === 'Approved') b.textContent = 'Approve the copy'; else if (st !== 'Changes asked') b.remove();
  }
}
const itemView = VIEWS.item;
VIEWS.item = (v, id) => {
  itemView(v, id);
  const u = bcUrl(id), b = window.BCS[id]; if (!u) return;
  const d = $('#pdate', v);
  if (d) { d.disabled = true; d.title = isTeam() ? "The date is the to-do's due date in Basecamp." : 'The team sets the dates. Leave a comment to ask for a different day.'; }
  const ed = $('#edCopy', v);
  if (isTeam()) {
    const acts = $('.acts', v); if (acts) acts.innerHTML = bcBtn(id, 'Open in Basecamp') + '<span class="hint">The store approves the copy here in the app. Their decisions arrive on the to-do as comments.</span>';
    d?.closest('.prop')?.insertAdjacentHTML('afterend', `<div class="prop"><span class="k">Basecamp</span><a href="${esc(u)}" target="_blank" rel="noopener">Open the to-do</a></div>`);
    if (ed) ed.outerHTML = `<a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener">Change it in Basecamp</a>`;
    const c = $('.acty .cmt', v); if (c) c.innerHTML = `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">Comment in Basecamp</a>`;
  } else {
    if (ed) ed.remove(); // the store asks for changes; the team edits the copy in Basecamp
    storeActs($('.acts', v), 'data-next');
    const acts = $('.acts', v); if (acts && $('[data-next]', acts)) acts.insertAdjacentHTML('beforeend', '<span class="hint">The team gets your decision within 15 minutes.</span>');
  }
  if (b && typeof b.copy === 'string') copyDocs().then(() => { // after the app's own copy has drawn
    const el = $('#copy', v); if (!el || !el.isConnected) return;
    el.innerHTML = '<p class="hint">Updated by the team. This is the copy as it stands now.</p>' + bcCopyHtml(b.copy);
  });
};
const peekBc = peek;
peek = function (id) {
  peekBc(id);
  if (!bcUrl(id)) return;
  const f = $('.modal-wrap .mfoot2'); if (!f) return;
  if (!isTeam()) return storeActs(f, 'data-pk');
  $$('[data-pk]', f).forEach((x) => x.remove());
  f.insertAdjacentHTML('afterbegin', bcBtn(id, 'Open in Basecamp'));
};
// list rows (Approvals, Content, the store timeline) get a Basecamp link, on the team's side only
new MutationObserver(() => {
  if (!isTeam()) return;
  for (const a of $$('.aprow a.ttl[href^="#/item/"]:not([data-bc])')) {
    const u = bcUrl(a.getAttribute('href').split('/').pop()); if (!u) continue;
    a.dataset.bc = '1'; a.closest('.aprow').querySelector('.meta')?.insertAdjacentHTML('afterbegin', `<a class="bcl" href="${esc(u)}" target="_blank" rel="noopener" title="Open the to-do in Basecamp">Basecamp</a>`);
  }
}).observe(document.body, { childList: true, subtree: true });
let cstarted = false;
function join() { // <app>/#/join/<key>: keep the key in this browser, never in the address bar
  const j = location.hash.match(/^#\/join\/([A-Za-z0-9_-]{32,})$/);
  if (!j) return false;
  ckey = j[1]; cver = 0; cdirty = false; cbase = null;
  ls.set(CKEY, ckey); ls.del('gnn-ver'); ls.del('gnn-dirty'); ls.del('gnn-base');
  history.replaceState(null, '', location.pathname + '#/week');
  return true;
}
function cstart(joined) {
  if (!ckey) return;
  capi('GET', '/me').then(({ data }) => {
    if (!data.name) return;
    const t = S.team.find((x) => x.name.split(' ')[0] === data.name); // the link says who you are
    if (t) ls.set('gnn-me', t.id);
    if (joined) toast(`Signed in as ${data.name}. Changes now save for everyone.`);
  }).catch(() => {});
  if (cdirty && cver && cbase) push().then(pull); else { cdirty = false; pull(); } // unsaved changes from last time go up first, merged over anything newer
  if (cstarted) return; cstarted = true;
  setInterval(() => { if (document.visibilityState === 'visible') pull(); }, 60000); // ponytail: a minute's poll; a push channel if two people edit at once often
  addEventListener('online', pull);
}
const bootLocal = boot;
boot = function () {
  const joined = join();
  bootLocal();
  addEventListener('hashchange', () => { if (join()) { route(); cstart(true); } }); // a link pasted into an open app
  cstart(joined);
};
