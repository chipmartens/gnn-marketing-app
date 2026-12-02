// Calendar: the Q1 plan as Month (drag a piece to a new day), List (the xlsx month tabs) and Board (drag between statuses).
const ME = () => { try { return localStorage.getItem('gnn-me') || ''; } catch (_) { return ''; } };
const meName = () => S.team.find((t) => t.id === ME())?.name || '';
const layersOn = () => { try { const v = JSON.parse(localStorage.getItem('gnn-types')); return Array.isArray(v) ? v : Object.keys(TYPES); } catch (_) { return Object.keys(TYPES); } };
const setLayers = (on) => { try { localStorage.setItem('gnn-types', JSON.stringify(on)); } catch (_) {} };
const ym = (s) => s.slice(0, 7);
function monthsSpan() {
  const ds = S.items.map((i) => i.date).sort();
  const out = []; let d = parse(ds[0].slice(0, 7) + '-01');
  const last = parse(ds.at(-1).slice(0, 7) + '-01');
  while (d <= last) { out.push(iso(d).slice(0, 7)); d.setMonth(d.getMonth() + 1); }
  return out;
}
function defaultMonth() { // the month of the next piece; a near-empty month (the December hand-off) skips ahead
  const ds = S.items.map((i) => i.date).sort(), next = (ds.find((d) => d >= today()) || ds[0]).slice(0, 7);
  const ms = monthsSpan(), i = ms.indexOf(next);
  return ds.filter((d) => d.startsWith(next)).length < 3 && ms[i + 1] ? ms[i + 1] : next;
}
const monthLabel = (m) => `${MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}`;
const themeOf = (m) => ((m.startsWith('2027-0') && S.items.find((i) => ym(i.date) === m && !i.date.startsWith('2026'))?.theme) || '').replace(/ \(.*\)$/, '');
// planning notes ([brackets], "(to confirm)") stay out of the calendar; the piece page flags them as needing an answer
const cleanWhat = (it) => it.what.replace(/\s*\((?:[^)]*confirm[^)]*|held this month)\)/gi, '').replace(/\[[^\]]*\]/g, '…').replace(/\s{2,}/g, ' ').replace(/\s+([.,;])/g, '$1').replace(/\.{2,}/g, '.').trim();
const needsAnswer = (it) => /\[|confirm\)/i.test(it.what);
const shortWhat = (it) => it.what.length > 70 ? it.what.slice(0, 68).replace(/\s\S*$/, '') + '…' : it.what;

function moveItem(it, date) {
  const was = it.date; if (was === date) return;
  const entry = { at: new Date().toISOString(), what: `Moved from ${fmt(was)} to ${fmt(date)}`, by: meName() };
  it.date = date; it.log.push(entry);
  save(); rerender();
  toast(`Moved to ${fmt(date, { weekday: 'short', month: 'short', day: 'numeric' })}`, () => { it.date = was; it.log.splice(it.log.indexOf(entry), 1); save(); rerender(); });
}
function changeStatus(it, st, note) {
  const was = it.status; if (was === st && !note) return;
  setStatus(it, st, note); const entry = it.log.at(-1); entry.by = meName();
  save(); rerender();
  toast(st === 'With Leane' ? 'Marked ready for Leane. It shows on Today in this browser.' : `${shortWhat(it).slice(0, 40)}: ${st}`, () => { it.status = was; it.log.splice(it.log.indexOf(entry), 1); save(); rerender(); });
}
function statusMenu(btn, it) {
  menu(btn, STATUS.map((s) => ({ label: s, on: s === it.status, sub: ST[s].tip })), (o) => {
    if (o.label === 'Changes asked') askChanges(it); else changeStatus(it, o.label);
  });
}
function askChanges(it) {
  const m = modal(`<div class="mh">Ask for changes<div class="grow"></div><button class="ib" data-close aria-label="Close">${ico('x')}</button></div>
    <div class="mb"><p class="muted">${esc(shortWhat(it))}</p>${field('What should change?', '<textarea id="chg" rows="5" placeholder="e.g. Use the new bottle photo and say open until 6."></textarea>')}</div>
    <div class="mfoot2"><button class="btn" data-close>Cancel</button><button class="btn pri" id="chgGo">Save and mark Changes asked</button></div>`);
  $('#chgGo', m.el).onclick = () => {
    const t = $('#chg', m.el).value.trim();
    if (!t) { $('#chg', m.el).focus(); return toast('Say what should change first.'); }
    m.close(); changeStatus(it, 'Changes asked', t);
  };
}

function contentHeader(mode, m) {
  const ms = monthsSpan(), i = ms.indexOf(m);
  const right = mode === 'board' && !m ? '' : `<div class="mnav">
      <a class="ib" href="#/calendar/${mode}/${ms[i - 1] || m}" aria-label="Previous month" ${i > 0 ? '' : 'aria-disabled="true" tabindex="-1"'}>${ico('left')}</a>
      <span class="mlab">${monthLabel(m)}</span>
      <a class="ib" href="#/calendar/${mode}/${ms[i + 1] || m}" aria-label="Next month" ${i < ms.length - 1 ? '' : 'aria-disabled="true" tabindex="-1"'}>${ico('right')}</a></div>`;
  return vh('Calendar', right)
    + `<div class="cbar"><div class="tkey" role="group" aria-label="Content types: click to show or hide">${typeKey()}</div>
      <div class="grow"></div>${themeOf(m) ? `<span class="theme">${esc(themeOf(m))}</span>` : ''}</div>`;
}
// the key: every content type, grouped by channel; a channel name toggles its whole group, "Show all" resets
function typeKey() {
  const on = layersOn(), used = new Set(S.items.map(ctype));
  const grp = Object.entries(CH).map(([ck, c]) => {
    const ks = Object.keys(TYPES).filter((k) => TYPES[k][1] === ck && used.has(k)); if (!ks.length) return '';
    return `<div class="tkg"><button class="tkh" data-ch="${ck}" aria-pressed="${ks.every((k) => on.includes(k))}">${c.label}</button>${ks.map((k) => `<button class="lyr${on.includes(k) ? ' on' : ''}" data-layer="${k}" aria-pressed="${on.includes(k)}"><i style="background:${c.c}"></i>${TYPES[k][0]}</button>`).join('')}</div>`;
  }).join('');
  return grp + (on.length < Object.keys(TYPES).length ? '<button class="lnk tkall" data-all>Show all</button>' : '');
}
function bindLayers(v) {
  $('.cbar', v).addEventListener('click', (e) => {
    let on = layersOn();
    const b = e.target.closest('[data-layer]'), h = e.target.closest('[data-ch]');
    if (b) { const k = b.dataset.layer; on = on.includes(k) ? on.filter((x) => x !== k) : [...on, k]; }
    else if (h) { const ks = Object.keys(TYPES).filter((k) => TYPES[k][1] === h.dataset.ch), all = ks.every((k) => on.includes(k)); on = all ? on.filter((k) => !ks.includes(k)) : [...new Set([...on, ...ks])]; }
    else if (e.target.closest('[data-all]')) on = Object.keys(TYPES);
    else return;
    setLayers(on); rerender();
  });
}
const visible = (m) => S.items.filter((i) => layersOn().includes(ctype(i)) && (!m || ym(i.date) === m)).sort((a, b) => a.date.localeCompare(b.date) || a.ch.localeCompare(b.ch));

VIEWS.calendar = (v, mode, m) => {
  mode = innerWidth < 760 ? 'list' : 'month'; // a phone reads the month as a list; List and Board views live in Approvals
  if (!m || !monthsSpan().includes(m)) m = defaultMonth();
  v.innerHTML = contentHeader(mode, m) + '<div class="scroll" id="cbody"></div>';
  bindLayers(v);
  ({ month: monthGrid, list: listView, board: boardView })[mode]($('#cbody', v), m);
};

function chip(it) {
  const mark = { Approved: 'check', Scheduled: 'sched', Live: 'check' }[it.status];
  return `<a class="cchip k-${it.ch} ${ST[it.status].cls}" style="--c:${CH[TYPES[ctype(it)][1]].c}" href="#/item/${it.id}" draggable="true" data-id="${it.id}" title="${esc(TYPES[ctype(it)][0] + ' · ' + it.type + ' · ' + it.status + '\n' + it.what)}">
    <span class="cn"><b class="cty">${TSHORT[ctype(it)]}:</b> ${esc(cleanWhat(it))}</span>${mark ? `<span class="cmk">${ico(mark)}</span>` : ''}</a>`;
}
function monthGrid(el, m) {
  const first = parse(m + '-01'), start = addDays(m + '-01', -first.getDay());
  const weeks = Math.ceil((first.getDay() + new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()) / 7);
  const items = visible();
  const t = today();
  let cells = '';
  for (let k = 0; k < weeks * 7; k++) {
    const d = addDays(start, k), mine = items.filter((i) => i.date === d);
    cells += `<div class="mday${ym(d) !== m ? ' other' : ''}${d === t ? ' today' : ''}" data-day="${d}" role="gridcell" aria-label="${fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}, ${mine.length} piece${mine.length === 1 ? '' : 's'}">
      <span class="mdn">${parse(d).getDate()}</span>${mine.map(chip).join('')}</div>`;
  }
  el.innerHTML = `<div class="month gmonth"><div class="mhead">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => `<span>${d}</span>`).join('')}</div>
    <div class="mgrid" role="grid" style="grid-template-rows:repeat(${weeks},minmax(128px,auto))">${cells}</div></div>
    <p class="hint pad">Drag a piece to another day to move it. Open a piece to read the copy, approve it or ask for changes.</p>`;
  dnd(el, '.cchip', '.mday', (id, day) => moveItem(S.items.find((i) => i.id === id), day.dataset.day));
  peekOn(el);
}
function dnd(el, dragSel, dropSel, done) {
  let id = null;
  el.addEventListener('dragstart', (e) => { const c = e.target.closest(dragSel); if (!c) return; id = c.dataset.id; e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; c.classList.add('drag'); });
  el.addEventListener('dragend', (e) => { id = null; e.target.closest(dragSel)?.classList.remove('drag'); $$('.over', el).forEach((x) => x.classList.remove('over')); });
  el.addEventListener('dragover', (e) => { const d = e.target.closest(dropSel); if (!d || !id) return; e.preventDefault(); $$('.over', el).forEach((x) => x !== d && x.classList.remove('over')); d.classList.add('over'); });
  el.addEventListener('drop', (e) => { const d = e.target.closest(dropSel); if (!d || !id) return; e.preventDefault(); const x = id; id = null; done(x, d); });
}
function listView(el, m) {
  const items = visible(m);
  if (!items.length) { el.innerHTML = empty('list', 'Nothing in this month', 'Every type is hidden or nothing is planned. Turn types back on in the key above.'); return; }
  const days = [...new Set(items.map((i) => i.date))];
  el.innerHTML = days.map((d) => `<div class="gh"><b>${fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}</b><span class="c">${items.filter((i) => i.date === d).length}</span></div>` +
    items.filter((i) => i.date === d).map((it) => `<div class="row crow">
      ${tyLbl(it)}<a class="ttl" href="#/item/${it.id}" title="${esc(it.what)}">${esc(cleanWhat(it))}</a>
      <span class="meta"><span class="ty">${esc(it.type)}</span>${it.vendor ? `<span class="vn">${esc(vendLine(it))}</span>` : ''}
      <button class="stbtn" data-st="${it.id}" aria-label="Status: ${esc(it.status)}. Change">${stTag(it.status)}</button></span></div>`).join('')).join('');
  el.onclick = (e) => { const b = e.target.closest('[data-st]'); if (b) statusMenu(b, S.items.find((i) => i.id === b.dataset.st)); };
  peekOn(el);
}
function boardView(el, m, items = visible(m)) {
  el.innerHTML = `<div class="board">${STATUS.map((s) => {
    const mine = items.filter((i) => i.status === s);
    return `<section class="col" data-col="${s}" aria-label="${s}"><div class="ch">${stTag(s)}<span class="c">${mine.length}</span></div>
      <div class="cards">${mine.map((it) => `<a class="kc" href="#/item/${it.id}" draggable="true" data-id="${it.id}">
        <span class="kt">${esc(shortWhat({ what: cleanWhat(it) }))}</span>
        <span class="km">${tyLbl(it)}<span>${fmt(it.date)}</span>${it.vendor ? `<span class="kp">${esc(vendLine(it))}</span>` : ''}</span></a>`).join('') || '<p class="colempty">Nothing here</p>'}</div></section>`;
  }).join('')}</div>`;
  dnd(el, '.kc', '.col', (id, col) => {
    const it = S.items.find((i) => i.id === id), st = col.dataset.col;
    if (st === 'Changes asked') askChanges(it); else changeStatus(it, st);
  });
}

// ---------- one piece
const NEXT = {
  'Drafted': [['With Leane', 'Mark ready for Leane', 'pri']],
  'Changes asked': [['With Leane', 'Mark ready for Leane again', 'pri']],
  'With Leane': [['Approved', 'Approve', 'pri'], ['Changes asked', 'Ask for changes', '']],
  'Approved': [['Scheduled', 'Schedule it', 'pri']],
  'Scheduled': [['Live', 'Mark as live', 'pri']],
  'Live': [],
};
VIEWS.item = (v, id) => {
  const it = S.items.find((i) => i.id === id);
  if (!it) { v.innerHTML = vh('Calendar') + empty('cal', 'That piece is gone', 'It may have been removed. Go back to the calendar.', '<a class="btn" href="#/calendar">Open the calendar</a>'); return; }
  const m = ym(it.date);
  v.innerHTML = `${vh(`<a class="crumb" href="#/content">Content</a><span class="sep">›</span><a class="crumb" href="#/content/${ctype(it)}">${TYPES[ctype(it)][0]}</a><span class="sep">›</span>${fmt(it.date, { weekday: 'short', month: 'short', day: 'numeric' })}`)}
    <div class="split itemsplit open"><div class="detail"><div class="doc">
      <h1>${esc(it.what)}</h1>
      <div class="sub">${tyLbl(it)}${stTag(it.status)}<span>${esc(it.type)}</span>${needsAnswer(it) && !it.answered ? '<span class="st s-review" title="Has a [blank] or (to confirm) the store fills in before it goes out">Needs your answer</span>' : ''}</div>
      ${it.status === 'Changes asked' ? `<div class="note warn">${ico('info')}<span><b>Changes asked.</b> ${esc([...it.log].reverse().find((l) => l.what.startsWith('Changes asked'))?.what.replace(/^Changes asked: /, '') || '')}</span></div>` : ''}
      <div class="acts">${NEXT[it.status].filter(([st]) => !(meSide() === 'team' && it.status === 'With Leane') && !(meSide() !== 'team' && st === 'With Leane')).map(([st, label, cls]) => `<button class="btn ${cls}" data-next="${st}">${label}</button>`).join('')}${meSide() === 'team' && it.status === 'With Leane' ? '<span class="hint">Waiting on the store to approve.</span>' : ''}
        ${['Social', 'Blog', 'Email', 'Google'].includes(CH[it.ch].label) && it.status === 'Approved' ? `<span class="hint">Publishing to ${esc(it.publish)} is not connected yet. Scheduling marks it ready for the team to post.</span>` : ''}</div>
      ${needsAnswer(it) && !it.answered ? `<div class="note warn">${ico('info')}<span><b>Needs your answer:</b> ${esc(blanks(it).join('; '))}</span></div>
        <div class="cmt ansbox"><textarea id="ans" rows="2" aria-label="Your answer" placeholder="Your answer, e.g. 20% off, 11 a.m. to 3 p.m."></textarea><button class="btn pri" id="ansGo">Save the answer</button></div>` : ''}
      ${it.answered ? `<div class="note">${ico('check')}<span><b>Answered:</b> ${esc(it.answered)}</span></div>` : ''}
      <div class="h2row"><h2 class="h2">Copy${it.copy != null ? ' <span class="st s-review" title="Changed in this app; the original is kept">Edited</span>' : ''}</h2><div class="grow"></div>
        ${it.status !== 'Live' ? `<button class="btn sm" id="edCopy">${ico('edit')}Edit</button>` : ''}</div>
      <div class="copy" id="copy"><div class="skel"></div></div>
      <h2 class="h2">Activity</h2><div class="acty">${[...it.log].reverse().map((l) => `<div class="lg"><span>${esc(l.what)}</span><span class="muted">${l.by ? esc(l.by) + ' · ' : ''}${new Date(l.at).toLocaleString('en-CA', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span></div>`).join('') || '<p class="muted">No changes yet. Moves, approvals and comments show here.</p>'}
        <div class="cmt"><textarea id="cmt" rows="2" placeholder="Leave a comment"></textarea><button class="btn" id="cmtGo">Comment</button></div></div>
    </div></div>
    <aside class="props"><h4>Details</h4>
      <div class="prop"><span class="k">Status</span><button class="stbtn" id="pst">${stTag(it.status)}</button></div>
      <label class="prop"><span class="k">Date</span><input type="date" id="pdate" value="${it.date}"></label>
      <div class="prop"><span class="k">Type</span>${tyLbl(it)}</div>
      <div class="prop"><span class="k">Goes to</span><span>${esc(it.publish)}</span></div>
      <label class="prop"><span class="k">Vendor</span><input id="pvend" value="${esc(it.vendor)}" placeholder="None"></label>
      <div class="prop tall"><span class="k">Campaign</span><a href="#/campaign/${slug(campOf(it))}">${esc(it.theme)}</a></div>
      <div class="prop tall"><span class="k">Copy file</span><span class="muted">${esc(it.doc.split('/').pop())}</span></div>
      ${itemVendors(it).some((n) => !S.vendors.find((x) => x.name === n)?.signed) ? '<p class="hint">Vendor names are placeholders until each brand signs.</p>' : ''}
    </aside></div>`;
  $$('[data-next]', v).forEach((b) => (b.onclick = () => b.dataset.next === 'Changes asked' ? askChanges(it) : changeStatus(it, b.dataset.next)));
  $('#pst', v).onclick = (e) => statusMenu(e.currentTarget, it);
  $('#pdate', v).onchange = (e) => e.target.value && moveItem(it, e.target.value);
  $('#pvend', v).onchange = (e) => { it.vendor = e.target.value.trim(); it.log.push({ at: new Date().toISOString(), what: `Vendor set to ${it.vendor || 'none'}`, by: meName() }); save('Vendor saved'); };
  if ($('#ansGo', v)) $('#ansGo', v).onclick = () => { const t = $('#ans', v).value.trim(); if (!t) { $('#ans', v).focus(); return toast('Type the answer first.'); } it.answered = t; it.log.push({ at: new Date().toISOString(), what: 'Answer: ' + t, by: meName() }); save('Answer saved on this piece.'); rerender(); };
  $('#cmtGo', v).onclick = () => { const t = $('#cmt', v).value.trim(); if (!t) return; it.log.push({ at: new Date().toISOString(), what: 'Comment: ' + t, by: meName() }); save(); rerender(); };
  copyDocs().then((C) => {
    const el = $('#copy'); if (!el) return;
    const orig = origCopy(C, it), cur = it.copy ?? orig;
    el.innerHTML = cur ? md(cur) + (it.copy != null ? '<p class="hint"><button class="lnk" id="cpBack">Put back the original copy</button></p>' : '') : '<p class="muted">The copy for this piece is not in the app yet.</p>';
    if ($('#cpBack', el)) $('#cpBack', el).onclick = () => { const was = it.copy; delete it.copy; it.log.push({ at: new Date().toISOString(), what: 'Copy put back to the original', by: meName() }); save(); rerender(); toast('Original copy back', () => { it.copy = was; it.log.pop(); save(); rerender(); }); };
    const btn = $('#edCopy'); if (!btn) return;
    btn.onclick = () => {
      btn.hidden = true;
      el.innerHTML = `<label class="edl">Title<input id="edT" value="${esc(it.what)}"></label>
        <label class="edl">Copy<textarea id="edC" rows="16">${esc(cur)}</textarea></label>
        <p class="hint">Lines starting with &gt; are the words that get posted. Save keeps the original, so it can be put back.</p>
        <div class="acts"><button class="btn pri" id="edSave">Save changes</button><button class="btn" id="edX">Cancel</button></div>`;
      $('#edC', el).focus();
      $('#edX', el).onclick = () => rerender();
      $('#edSave', el).onclick = () => {
        const t = $('#edT', el).value.trim(), c = $('#edC', el).value.replace(/\s+$/, '');
        if (!t) { $('#edT', el).focus(); return toast('The title cannot be empty.'); }
        const changes = [];
        if (t !== it.what) { changes.push('title'); it.what = t; }
        if (c !== cur) { changes.push('copy'); if (c === orig) delete it.copy; else it.copy = c; }
        if (!changes.length) return rerender();
        it.log.push({ at: new Date().toISOString(), what: `Edited the ${changes.join(' and ')}`, by: meName() });
        save('Saved. Approve it when it reads right.'); rerender();
      };
    };
  });
};
// the original copy for one piece: a weekly social doc gives just this day's post
function origCopy(C, it) {
  const src = C[it.doc]; if (!src) return '';
  if (it.ch !== 'social') return src;
  const at = src.search(new RegExp(`^## ${dow(it.date)} ${fmt(it.date, { month: 'short' })} ${parse(it.date).getDate()}\\b.*$`, 'm'));
  if (at < 0) return src;
  const rest = src.slice(at), nx = rest.slice(3).search(/^## /m);
  return nx >= 0 ? rest.slice(0, nx + 3) : rest;
}

// ---------- quick look: a piece from This week or the Calendar opens over the page; the full page is one click away
function peekOn(el) {
  el.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#/item/"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); peek(a.getAttribute('href').split('/').pop());
  });
}
function peek(id) {
  const it = S.items.find((i) => i.id === id); if (!it) return;
  const acts = NEXT[it.status].filter(([st]) => !(meSide() === 'team' && it.status === 'With Leane') && !(meSide() !== 'team' && st === 'With Leane'));
  const m = modal(`<div class="mh">${tyLbl(it)}<span class="muted pk-when">${fmt(it.date, { weekday: 'long', month: 'long', day: 'numeric' })}</span><div class="grow"></div><button class="ib" data-close aria-label="Close">${ico('x')}</button></div>
    <div class="mb pk">
      <h2 class="pk-t">${esc(cleanWhat(it))}</h2>
      <div class="sub">${stTag(it.status)}${needsAnswer(it) && !it.answered ? '<span class="st s-review">Needs your answer</span>' : ''}</div>
      <dl class="pk-d"><div><dt>Vendor</dt><dd>${esc(vendLine(it)) || 'None'}</dd></div><div><dt>Campaign</dt><dd>${esc(campOf(it))}</dd></div><div><dt>Goes to</dt><dd>${esc(it.publish)}</dd></div></dl>
      <h3 class="pk-h">Copy</h3><div class="copy pk-c"><div class="skel"></div></div></div>
    <div class="mfoot2">${acts.map(([st, label, cls]) => `<button class="btn ${cls}" data-pk="${st}">${label}</button>`).join('')}<div class="grow"></div><a class="btn" href="#/item/${it.id}" data-open>Open full page</a></div>`, { wide: true });
  $$('[data-pk]', m.el).forEach((b) => (b.onclick = () => { m.close(); b.dataset.pk === 'Changes asked' ? askChanges(it) : changeStatus(it, b.dataset.pk); }));
  $('[data-open]', m.el).onclick = () => m.close();
  copyDocs().then((C) => { const el = $('.pk-c', m.el); if (!el) return; const cur = it.copy ?? origCopy(C, it); el.innerHTML = cur ? md(cur) : '<p class="muted">The copy for this piece is not in the app yet.</p>'; });
}
