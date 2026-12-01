// In-store TV: the display admin (from 12-tv-display) as an area of the app. Slides keep the store's look; the tool around them is Company OS.
const T = () => S.tv;
const isLive = (s) => GNN.isLive(s);
const tvStatus = (s) => s.active === false ? ['Off', 's-draft'] : isLive(s) ? ['Playing', 's-live'] : s.start && today() < s.start ? ['Starts ' + fmt(s.start), 's-sched'] : ['Ended ' + fmt(s.end), 's-draft'];
const runs = (s) => (s.start || s.end ? `${s.start ? fmt(s.start) : 'Now'} to ${s.end ? fmt(s.end) : 'open'}` : 'Always on');
const advName = (s) => T().advertisers.find((a) => a.id === s.advertiser_id)?.name || '';
function thumb(el, s) {
  el.innerHTML = `<div class="stage">${GNN.render(s)}</div>`;
  const fit = () => GNN.fit(el.firstChild, el);
  fit(); new ResizeObserver(fit).observe(el);
}
let tvMode = (() => { try { return localStorage.getItem('gnn-tvmode') || 'list'; } catch (_) { return 'list'; } })();

VIEWS.tv = (v, tab = 'slides') => {
  if (!['slides', 'schedule', 'advertisers'].includes(tab)) tab = 'slides';
  const right = tab === 'slides' ? `<div class="seg" role="group" aria-label="Show as"><button class="${tvMode === 'list' ? 'on' : ''}" data-mode="list">List</button><button class="${tvMode === 'cards' ? 'on' : ''}" data-mode="cards">Cards</button></div>
      <button class="btn pri" id="addSlide">${ico('plus')}New slide</button>`
    : tab === 'advertisers' ? `<button class="btn" id="addAdv">${ico('plus')}Add advertiser</button>` : '';
  v.innerHTML = vh('In-store TV', right, tabsHtml([['#/tv', 'Slides', 'tv'], ['#/tv/schedule', 'Schedule', 'cal'], ['#/tv/advertisers', 'Advertisers', 'vend']], tab === 'slides' ? '#/tv' : '#/tv/' + tab))
    + '<div class="scroll" id="tvb"></div>';
  ({ slides: drawSlides, schedule: drawSchedule, advertisers: drawAdvertisers })[tab]($('#tvb', v));
  $$('[data-mode]', v).forEach((b) => (b.onclick = () => { tvMode = b.dataset.mode; try { localStorage.setItem('gnn-tvmode', tvMode); } catch (_) {} rerender(); }));
  if ($('#addSlide', v)) $('#addSlide', v).onclick = (e) => menu(e.currentTarget, Object.entries(GNN.TEMPLATES).map(([k, t]) => ({ label: t.name, sub: t.hint, k })), (o) =>
    edit(null, { id: uid(), type: o.k, active: true, department: o.k === 'product' ? 'supplements' : 'none', title: '' }));
  if ($('#addAdv', v)) $('#addAdv', v).onclick = () => editAdv(null);
};

function drawSlides(el) {
  const sl = T().slides, live = sl.filter(isLive).length;
  const head = `<div class="kpis"><div><b>${sl.length}</b><span>slides</span></div><div><b>${live}</b><span>playing now</span></div><div><b>${T().default_seconds}s</b><span>each, unless a slide says otherwise</span></div>
    <div class="kpinote">${ico('info')}<span>Sample slides, prices and dates: replace or turn them off before the TV goes live.</span></div></div>`;
  if (!sl.length) { el.innerHTML = head + empty('tv', 'No slides yet', 'Add a product, sale, event, featured company or store message.'); return; }
  if (tvMode === 'cards') {
    el.innerHTML = head + `<div class="tiles tvtiles">${sl.map((s, i) => { const [l, c] = tvStatus(s); return `<div class="tile${c === 's-draft' ? ' off' : ''}">
      <button class="tvth" data-edit="${i}" aria-label="Edit ${esc(s.title || s.sponsor_name || 'slide')}"></button>
      <div class="tn">${i + 1}. ${esc(s.title || s.sponsor_name || 'Untitled')}</div>
      <div class="tm2"><span class="st ${c}">${l}</span> ${esc(GNN.TEMPLATES[s.type]?.name || s.type)} · ${s.seconds || T().default_seconds}s</div>
      <div class="tacts">${acts(s, i)}</div></div>`; }).join('')}</div>`;
    $$('.tvth', el).forEach((b) => thumb(b, sl[+b.dataset.edit]));
  } else {
    el.innerHTML = head + `<div class="tvhead"><span>#</span><span>Slide</span><span>Advertiser</span><span>Runs</span><span>Secs</span><span>Status</span><span></span></div>` + sl.map((s, i) => { const [l, c] = tvStatus(s); return `<div class="tvrow${c === 's-draft' ? ' off' : ''}">
      <span class="num">${i + 1}</span><button class="tvt" data-edit="${i}"><span class="mini" data-t="${i}"></span><span class="tvn"><b>${esc(s.title || s.sponsor_name || 'Untitled')}</b><small>${esc(GNN.TEMPLATES[s.type]?.name || s.type)}</small></span></button>
      <span>${esc(advName(s)) || '<span class="muted">None</span>'}</span><span>${runs(s)}</span><span class="num">${s.seconds || T().default_seconds}</span><span><span class="st ${c}">${l}</span></span>
      <span class="tacts">${acts(s, i)}</span></div>`; }).join('');
    $$('.mini', el).forEach((m) => thumb(m, sl[+m.dataset.t]));
  }
  el.onclick = (e) => {
    const ed = e.target.closest('[data-edit]'); if (ed) return edit(+ed.dataset.edit);
    const b = e.target.closest('[data-a]'); if (!b) return;
    const i = +b.dataset.i, s = sl[i], a = b.dataset.a;
    if (a === 'more') return menu(b, [{ label: 'Edit', k: 'edit' }, { label: 'Make a copy', k: 'copy' }, { label: 'Delete', k: 'del', danger: true }], (o) => {
      if (o.k === 'edit') edit(i);
      if (o.k === 'copy') { sl.splice(i + 1, 0, { ...clone(s), id: uid(), title: (s.title || '') + ' (copy)' }); save('Copy made'); rerender(); }
      if (o.k === 'del') { sl.splice(i, 1); save(); rerender(); toast(`Deleted "${s.title || 'slide'}"`, () => { sl.splice(i, 0, s); save(); rerender(); }); }
    });
    if (a === 'toggle') s.active = s.active === false;
    if (a === 'up' && i) [sl[i - 1], sl[i]] = [sl[i], sl[i - 1]];
    if (a === 'down' && i < sl.length - 1) [sl[i + 1], sl[i]] = [sl[i], sl[i + 1]];
    save(); rerender();
  };
}
const acts = (s, i) => `<button class="btn sm" data-a="toggle" data-i="${i}">${s.active === false ? 'Turn on' : 'Turn off'}</button>
  <button class="ib" data-a="up" data-i="${i}" aria-label="Play earlier" ${i ? '' : 'disabled'}><svg viewBox="0 0 16 16"><path d="M8 13V3M4 7l4-4 4 4"/></svg></button>
  <button class="ib" data-a="down" data-i="${i}" aria-label="Play later" ${i < T().slides.length - 1 ? '' : 'disabled'}><svg viewBox="0 0 16 16"><path d="M8 3v10M4 9l4 4 4-4"/></svg></button>
  <button class="ib" data-a="more" data-i="${i}" aria-label="More"><svg viewBox="0 0 16 16"><circle cx="3.5" cy="8" r=".75"/><circle cx="8" cy="8" r=".75"/><circle cx="12.5" cy="8" r=".75"/></svg></button>`;

// ---------- slide editor: form on the left, the TV preview on the right
function fieldHTML(f, s) {
  const L = GNN.FIELD_LABELS[f], v = esc(s[f] ?? '');
  if (f === 'department') return field(L, `<select name="${f}">${Object.entries(GNN.DEPTS).map(([k, d]) => `<option value="${k}" ${s[f] === k ? 'selected' : ''}>${d.label || 'None (cream)'}</option>`).join('')}</select>`);
  if (f === 'image' || f === 'sponsor_logo') return field(L, `<div class="imgf"><img data-prev="${f}" src="${v}" alt="" ${v ? '' : 'hidden'}><label class="btn sm">${ico('up')}Upload<input type="file" accept="image/*" data-img="${f}" hidden></label><button type="button" class="btn sm" data-clear="${f}" ${v ? '' : 'hidden'}>Remove</button></div>`,
    f === 'sponsor_logo' ? 'No logo? The company name shows instead.' : s.type === 'product' ? 'Best look: the product alone on a see-through PNG.' : '');
  if (f === 'sponsor_name') return field('Advertiser (for co-op proof)', `<select name="advertiser_id"><option value="">None</option>${T().advertisers.map((a) => `<option value="${a.id}" ${s.advertiser_id === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>`, 'Linking the advertiser counts this slide in their proof of advertising.')
    + field(L, `<input name="${f}" value="${v}">`);
  if (f === 'description') return field(L, `<textarea name="${f}" maxlength="160" rows="2">${v}</textarea>`, 'One short line reads best from across the store.');
  return field(L, `<input name="${f}" value="${v}">`);
}
function edit(i, fresh) {
  const s = clone(fresh || T().slides[i]), t = GNN.TEMPLATES[s.type];
  if (!t) return toast('This slide uses a template this app does not know.');
  const m = modal(`<div class="mh">${fresh ? 'New' : 'Edit'} slide: ${t.name}<div class="grow"></div><button class="ib" data-close aria-label="Close">${ico('x')}</button></div>
    <div class="mb sedit"><form id="sf" class="sform"><p class="hint">${t.hint}</p>${t.fields.map((f) => fieldHTML(f, s)).join('')}
      <div class="fpair">${field('Seconds on screen', `<input name="seconds" type="number" min="3" max="120" inputmode="numeric" placeholder="${T().default_seconds}" value="${s.seconds || ''}">`)}<span></span></div>
      <div class="fpair">${field('Show from (optional)', `<input name="start" type="date" value="${s.start || ''}">`)}${field('Show until (optional)', `<input name="end" type="date" value="${s.end || ''}">`)}</div>
      <label class="ckl"><input type="checkbox" name="active" ${s.active === false ? '' : 'checked'}> Playing</label></form>
      <div class="pcol"><div class="pbox" id="pbox"><div class="stage" id="pstage"></div></div><p class="hint">This is exactly what the TV shows.</p></div></div>
    <div class="mfoot2"><button class="btn" data-close>Cancel</button><button class="btn pri" id="ssave">Save slide</button></div>`, { wide: true });
  const pv = () => { $('#pstage', m.el).innerHTML = GNN.render(s); GNN.fit($('#pstage', m.el), $('#pbox', m.el)); };
  const f = $('#sf', m.el);
  f.oninput = (e) => {
    const el = e.target; if (!el.name) return;
    s[el.name] = el.type === 'checkbox' ? el.checked : el.value;
    if (el.name === 'advertiser_id') { const a = T().advertisers.find((x) => x.id === el.value); if (a) { s.sponsor_name = a.name; if (f.sponsor_name) f.sponsor_name.value = a.name; if (a.logo) s.sponsor_logo = a.logo; } }
    pv();
  };
  f.onchange = async (e) => {
    const k = e.target.dataset.img; if (!k || !e.target.files[0]) return;
    const url = await shrink(e.target.files[0]); if (!url) return;
    s[k] = url; const im = $(`[data-prev="${k}"]`, f); im.src = url; im.hidden = false; $(`[data-clear="${k}"]`, f).hidden = false; pv();
  };
  f.onclick = (e) => { const k = e.target.dataset.clear; if (!k) return; s[k] = ''; $(`[data-prev="${k}"]`, f).hidden = true; e.target.hidden = true; pv(); };
  $('#ssave', m.el).onclick = () => {
    if (s.start && s.end && s.end < s.start) return toast('"Show until" is before "Show from". Fix the dates, then save.');
    if (!s.title && !s.sponsor_name) return toast('Add a headline so people know what the slide is about.');
    if (s.seconds && !(Number(s.seconds) >= 3 && Number(s.seconds) <= 120)) return toast('Seconds on screen: pick a number from 3 to 120, or leave it empty.');
    s.seconds = s.seconds ? Number(s.seconds) : undefined;
    if (i == null) T().slides.unshift(s); else T().slides[i] = s;
    m.close(); save('Slide saved'); rerender();
  };
  new ResizeObserver(pv).observe($('#pbox', m.el)); pv();
}
async function shrink(file) { // photos live in this browser, so keep them small (max 1600 px)
  if (file.size > 12 * 1024 * 1024) { toast('That image is over 12 MB. Try a smaller one.'); return ''; }
  const url = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); });
  const img = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
  if (!img) { toast('That file is not an image this browser can read.'); return ''; }
  const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return file.type === 'image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.85);
}

// ---------- schedule: one row per slide, one column per day; drag a bar to move it, drag its ends to change dates
const DAY = 30, SPAN = 63;
let schedStart = null;
function drawSchedule(el) {
  const sl = T().slides, t = today();
  if (!schedStart) { const d = parse(addDays(t, -7)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); schedStart = iso(d); }
  const days = Array.from({ length: SPAN }, (_, k) => addDays(schedStart, k)), end = days.at(-1), dB = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const months = []; days.forEach((d, k) => { const m = fmt(d, { month: 'long', year: 'numeric' }); if (!months.length || months.at(-1).m !== m) months.push({ m, k, n: 0 }); months.at(-1).n++; });
  const live = days.map((d) => sl.filter((s) => s.active !== false && (!s.start || s.start <= d) && (!s.end || s.end >= d)).length);
  let h = `<div class="schbar"><button class="btn sm" id="sp">${ico('left')}4 weeks</button><button class="btn sm" id="st">Today</button><button class="btn sm" id="sn">4 weeks${ico('right')}</button><span class="hint">Drag a bar to move it, drag its ends to change the dates, click it to edit. With a bar selected, the arrow keys move it a day.</span></div>
    <div class="sch" style="--days:${SPAN};--day:${DAY}px">${months.map((m) => `<div class="sch-m" style="grid-row:1;grid-column:${m.k + 2} / span ${m.n}">${m.m}</div>`).join('')}
    <div class="sch-l sch-h" style="grid-row:2">Slide</div>${days.map((d) => { const w = parse(d).getDay(); return `<div class="sch-d${w === 0 || w === 6 ? ' we' : ''}${d === t ? ' now' : ''}" style="grid-row:2;grid-column:${dB(schedStart, d) + 2}">${parse(d).getDate()}</div>`; }).join('')}`;
  sl.forEach((s, i) => {
    const a = s.start && s.start > schedStart ? s.start : schedStart, b = s.end && s.end < end ? s.end : end;
    const vis = (!s.start || s.start <= end) && (!s.end || s.end >= schedStart), row = `grid-row:${i + 3}`;
    h += `<div class="sch-l" style="${row}"><span class="num">${i + 1}</span>${esc(s.title || s.sponsor_name || 'Untitled')}</div><div class="sch-r" style="${row};grid-column:2 / span ${SPAN}"></div>
      ${vis ? `<button class="sch-b${s.active === false ? ' off' : ''}${!s.start && !s.end ? ' always' : ''}" data-i="${i}" style="${row};grid-column:${dB(schedStart, a) + 2} / ${dB(schedStart, b) + 3}" aria-label="${esc(s.title)}: ${runs(s)}">
        ${s.start && s.end ? '<span class="hd l" data-h="l"></span>' : ''}<span class="tx">${s.active === false ? 'Off · ' : ''}${runs(s)}</span>${s.start && s.end ? '<span class="hd r" data-h="r"></span>' : ''}</button>` : ''}`;
  });
  const fr = `grid-row:${sl.length + 3}`;
  h += `<div class="sch-l sch-f" style="${fr}">Slides playing</div>${live.map((n, k) => `<div class="sch-c" style="${fr};grid-column:${k + 2}">${n}</div>`).join('')}</div>`;
  el.innerHTML = h;
  $('#sp', el).onclick = () => { schedStart = addDays(schedStart, -28); drawSchedule(el); };
  $('#sn', el).onclick = () => { schedStart = addDays(schedStart, 28); drawSchedule(el); };
  $('#st', el).onclick = () => { schedStart = null; drawSchedule(el); };
  let drag = null;
  const g = $('.sch', el);
  g.onpointerdown = (e) => { const bar = e.target.closest('.sch-b'); if (!bar) return; const s = sl[+bar.dataset.i]; if (!(s.start && s.end)) return; drag = { bar, s, i: +bar.dataset.i, x: e.clientX, mode: e.target.dataset.h || 'move', start: s.start, end: s.end, moved: 0 }; if (s.start && s.end) bar.setPointerCapture(e.pointerId); };
  g.onpointermove = (e) => {
    if (!drag || !(drag.s.start && drag.s.end)) return;
    const n = Math.round((e.clientX - drag.x) / DAY); if (n === drag.moved) return; drag.moved = n;
    let a = drag.start, b = drag.end; if (drag.mode !== 'r') a = addDays(drag.start, n); if (drag.mode !== 'l') b = addDays(drag.end, n); if (a > b) return;
    drag.bar.style.gridColumn = `${Math.max(2, dB(schedStart, a) + 2)} / ${Math.min(SPAN + 2, dB(schedStart, b) + 3)}`; drag.bar.querySelector('.tx').textContent = `${fmt(a)} to ${fmt(b)}`; drag.next = [a, b];
  };
  g.onpointerup = () => { if (!drag) return; const d = drag; drag = null; if (!d.moved || !d.next) return edit(d.i); [d.s.start, d.s.end] = d.next; save('Dates changed'); drawSchedule(el); };
  g.onkeydown = (e) => {
    const bar = e.target.closest('.sch-b'); if (!bar || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const s = sl[+bar.dataset.i]; if (!(s.start && s.end)) return; e.preventDefault();
    const n = e.key === 'ArrowLeft' ? -1 : 1; s.start = addDays(s.start, n); s.end = addDays(s.end, n); save(); drawSchedule(el); $(`.sch-b[data-i="${bar.dataset.i}"]`, el)?.focus();
  };
  g.onpointercancel = () => (drag = null);
  g.onclick = (e) => { const bar = e.target.closest('.sch-b'); if (!bar) return; const s = sl[+bar.dataset.i]; if (e.detail === 0 || !(s.start && s.end)) edit(+bar.dataset.i); };
}

// ---------- advertisers and co-op proof of advertising
const shown = (id, from, to) => Object.entries(PLAYS[id] || {}).filter(([d]) => (!from || d >= from) && (!to || d <= to));
const total = (rows) => rows.reduce((n, [, c]) => n + c, 0);
const hrs = (sec) => { const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min`; };
function drawAdvertisers(el) {
  const A = T().advertisers, from30 = addDays(today(), -29);
  el.innerHTML = `<div class="kpinote pad2">${ico('info')}<span>Sample advertisers and play counts: every contact is a placeholder. Add the real advertiser and co-op rep before sending a proof.</span></div>` + (A.length ? `<div class="rgrid">${A.map((a) => {
    const ads = T().slides.filter((s) => s.advertiser_id === a.id), n30 = ads.reduce((n, s) => n + total(shown(s.id, from30)), 0), last = (a.proofs || []).at(-1);
    return `<section class="rcard adv"><div class="advh"><span class="vav">${initials(a.name)}</span><div><h3>${esc(a.name)}</h3><p class="rs">${ads.length} ad${ads.length === 1 ? '' : 's'} · shown ${n30.toLocaleString()} times in the last 30 days</p></div></div>
      <dl class="advc"><div><dt>Advertiser contact</dt><dd>${esc(a.contact_name || '')}<br>${a.contact_email ? `<a href="${esc(mailHref(a.contact_email))}">${esc(a.contact_email)}</a>` : '<span class="muted">No email</span>'}</dd></div>
        <div><dt>Co-op rep</dt><dd>${esc(a.coop_name || '')}<br>${a.coop_email ? `<a href="${esc(mailHref(a.coop_email))}">${esc(a.coop_email)}</a>` : '<span class="muted">No email</span>'}<br><span class="muted">${esc(a.coop_program || '')}</span></dd></div></dl>
      ${ads.map((s) => { const [l, c] = tvStatus(s); return `<div class="lg"><span>${esc(s.title || s.sponsor_name)}</span><span class="st ${c}">${l}</span></div>`; }).join('') || '<p class="muted">No ads linked yet. Pick this advertiser when you edit a slide.</p>'}
      ${last ? `<p class="hint">Last proof ${esc(last.how || 'sent')} ${fmtY(iso(new Date(last.at)))} (${fmt(last.from)} to ${fmt(last.to)})</p>` : ''}
      <div class="acb"><button class="btn pri sm" data-proof="${a.id}">${ico('pdf')}Proof of advertising</button><button class="btn sm" data-adv="${a.id}">Edit</button></div></section>`;
  }).join('')}</div>` : empty('vend', 'No advertisers yet', 'Add one, then link it to its slides.'));
  el.onclick = (e) => { const p = e.target.closest('[data-proof]'); if (p) return proof(p.dataset.proof); const a = e.target.closest('[data-adv]'); if (a) editAdv(a.dataset.adv); };
}
const ADV_FIELDS = [['name', 'Company name', 'organization'], ['contact_name', 'Advertiser contact name', 'name'], ['contact_email', 'Contact email', 'email'], ['contact_phone', 'Contact phone', 'tel'],
  ['coop_name', 'Co-op rep name', 'off'], ['coop_email', 'Co-op rep email', 'off'], ['coop_program', 'Co-op program or claim reference', 'off']];
function editAdv(id) {
  const A = T().advertisers, a = clone(A.find((x) => x.id === id) || { id: 'adv-' + uid(), name: '' });
  const m = modal(`<div class="mh">${id ? 'Edit' : 'Add'} advertiser<div class="grow"></div><button class="ib" data-close aria-label="Close">${ico('x')}</button></div>
    <div class="mb">${ADV_FIELDS.map(([k, L, ac]) => field(L, `<input data-k="${k}" value="${esc(a[k] || '')}" autocomplete="${ac}" ${k.includes('email') ? 'type="email"' : ''}>`)).join('')}</div>
    <div class="mfoot2">${id ? '<button class="btn danger" id="adel">Delete</button>' : ''}<div class="grow"></div><button class="btn" data-close>Cancel</button><button class="btn pri" id="asave">Save advertiser</button></div>`);
  if (id) $('#adel', m.el).onclick = () => {
    const i = A.findIndex((x) => x.id === id), was = A[i], linked = T().slides.filter((s) => s.advertiser_id === id);
    A.splice(i, 1); linked.forEach((s) => delete s.advertiser_id); m.close(); save(); rerender();
    toast(`Deleted ${was.name}. Their slides stay, unlinked.`, () => { A.splice(i, 0, was); linked.forEach((s) => (s.advertiser_id = id)); save(); rerender(); });
  };
  $('#asave', m.el).onclick = () => {
    $$('[data-k]', m.el).forEach((inp) => (a[inp.dataset.k] = inp.value.trim()));
    if (!a.name) return $('[data-k="name"]', m.el).focus();
    const i = A.findIndex((x) => x.id === a.id); if (i < 0) A.push(a); else A[i] = a;
    T().slides.forEach((s) => { if (s.advertiser_id === a.id) s.sponsor_name = a.name; });
    m.close(); save('Advertiser saved'); rerender();
  };
}
function proof(id) {
  const a = T().advertisers.find((x) => x.id === id), st = { from: addDays(today(), -29), to: today() };
  const rowsOf = () => T().slides.filter((s) => s.advertiser_id === a.id).map((s) => {
    const r = shown(s.id, st.from, st.to).filter(([, c]) => c > 0).sort(), n = total(r), secs = Number(s.seconds) || T().default_seconds;
    return { s, n, days: r.length, first: r[0]?.[0], last: r.at(-1)?.[0], secs, screen: n * secs };
  }).filter((x) => x.n > 0);
  const m = modal(`<div class="mh">Proof of advertising: ${esc(a.name)}<div class="grow"></div><button class="ib" data-close aria-label="Close">${ico('x')}</button></div><div class="mb" id="pf"></div>
    <div class="mfoot2"><span class="hint" id="pfs" role="status"></span><div class="grow"></div><a class="btn" id="pfmail">${ico('mail')}Email draft</a><button class="btn pri" id="pfpdf">${ico('pdf')}Download PDF</button></div>`, { wide: true });
  const draw = () => {
    const rows = rowsOf(), n = rows.reduce((t, r) => t + r.n, 0);
    $('#pf', m.el).innerHTML = `<div class="fpair">${field('From', `<input type="date" id="pff" value="${st.from}">`)}${field('To', `<input type="date" id="pft" value="${st.to}">`)}</div>
      ${rows.length ? `<table class="dt"><thead><tr><th>Ad</th><th>First shown</th><th>Last shown</th><th class="r">Days</th><th class="r">Times shown</th><th class="r">Screen time</th></tr></thead><tbody>${rows.map((r) => `<tr><td><b>${esc(r.s.title || r.s.sponsor_name)}</b></td><td>${fmtY(r.first)}</td><td>${fmtY(r.last)}</td><td class="r">${r.days}</td><td class="r">${r.n.toLocaleString()}</td><td class="r">${hrs(r.screen)}</td></tr>`).join('')}</tbody></table>` : `<p class="muted">No showings recorded for ${esc(a.name)} in these dates. Pick other dates, or link their slides to them.</p>`}
      <p class="hint">Goes to ${a.coop_email ? `${esc(a.coop_name || '')} &lt;${esc(a.coop_email)}&gt;` : '<b>no co-op rep email yet</b>. Add it with Edit.'}${a.contact_email ? `, copy to ${esc(a.contact_email)}` : ''}. Total ${n.toLocaleString()} showings.</p>`;
    $('#pff', m.el).onchange = (e) => { st.from = e.target.value; draw(); };
    $('#pft', m.el).onchange = (e) => { st.to = e.target.value; draw(); };
    const sub = `Proof of advertising: ${a.name} at ${S.store.name}, ${fmtY(st.from)} to ${fmtY(st.to)}`;
    const body = `Hi ${a.coop_name || 'there'},\n\nAttached is proof of advertising for ${a.name} on the in-store TV at ${S.store.name}, ${S.store.address}, from ${fmtY(st.from)} to ${fmtY(st.to)}.\n\n${rows.map((r) => `- ${r.s.title || r.s.sponsor_name}: shown ${r.n.toLocaleString()} times over ${r.days} days`).join('\n')}\n\nTotal: ${n.toLocaleString()} showings.\n\nThank you,\n${S.store.name}`;
    $('#pfmail', m.el).href = mailHref(a.coop_email, `?cc=${encodeURIComponent(a.contact_email || '')}&subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`);
    const sample = [a.coop_email, a.contact_email].some((e) => /@example\.com$/i.test(e || ''));
    $('#pfpdf', m.el).disabled = !rows.length || sample;
    if (sample) $('#pfs', m.el).textContent = 'Sample contacts: add the real advertiser and co-op rep with Edit first.';
  };
  draw();
  $('#pfpdf', m.el).onclick = async () => {
    const say = (t) => ($('#pfs', m.el).textContent = t);
    try { const p = await proofPdf(a, st, rowsOf(), say); const l = document.createElement('a'); l.href = URL.createObjectURL(p.blob); l.download = p.name; l.click(); say('PDF downloaded. Attach it to the email draft.');
      (a.proofs ||= []).push({ at: new Date().toISOString(), how: 'downloaded', from: st.from, to: st.to }); save(); }
    catch (e) { say('The PDF could not be built. Check the internet connection and try again.'); }
  };
}
const loadScript = (src) => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
const toDataUrl = async (url) => { const b = await (await fetch(url)).blob(); return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); };
async function snap(s) { // render the ad exactly as the TV shows it, off screen, then photograph it
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-3000px;top:0;width:1920px;height:1080px;overflow:hidden';
  host.innerHTML = `<div class="stage">${GNN.render(s)}</div>`; document.body.appendChild(host);
  await Promise.all([...host.querySelectorAll('img')].map((i) => (i.complete ? 0 : new Promise((r) => (i.onload = i.onerror = r)))));
  await document.fonts.ready;
  const c = await html2canvas(host.firstChild, { scale: 0.5, useCORS: true, logging: false, width: 1920, height: 1080 });
  host.remove(); return c.toDataURL('image/jpeg', 0.88);
}
async function proofPdf(a, st, rows, say) { // same layout as the display app's proof (store brand)
  say('Building the PDF…');
  await Promise.all([loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'), loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js')]);
  const doc = new jspdf.jsPDF({ unit: 'pt', format: 'letter' }), W = 612, M = 48, F = [39, 49, 22], MOSS = [62, 72, 39];
  const logo = await toDataUrl('img/logo-white.png');
  const header = () => { doc.setFillColor(...F); doc.rect(0, 0, W, 72, 'F'); doc.addImage(logo, 'PNG', M, 20, 90, 32); doc.setTextColor(245, 245, 232); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text('PROOF OF ADVERTISING', W - M, 40, { align: 'right' }); };
  const footer = (pg) => { doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...MOSS); doc.text(`Times shown come from the display's play log, recorded each time the ad appeared on the in-store TV. Generated ${fmtY(today())}.`, M, 770); doc.text(`Page ${pg}`, W - M, 770, { align: 'right' }); };
  header(); let y = 110, pg = 1;
  if (S.samplePlays) { doc.setFillColor(246, 220, 211); doc.rect(0, 72, W, 22, 'F'); doc.setTextColor(138, 46, 18); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text('SAMPLE: these showings are sample numbers, not the store\'s play log.', M, 87); y = 126; }
  doc.setTextColor(...F); doc.setFont('times', 'normal'); doc.setFontSize(24); doc.text(`${a.name} on the in-store TV`, M, y);
  y += 22; doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.text(`${fmtY(st.from)} to ${fmtY(st.to)}  ·  ${S.store.name}, ${S.store.address}`, M, y); y += 30;
  const block = (x, title, lines) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.text(title.toUpperCase(), x, y); doc.setFont('helvetica', 'normal'); doc.setFontSize(10); lines.filter(Boolean).forEach((l, k) => doc.text(l, x, y + 15 + k * 13)); };
  block(M, 'Advertiser', [a.name, a.contact_name, a.contact_email, a.contact_phone]); block(W / 2, 'Co-op representative', [a.coop_name, a.coop_email, a.coop_program]); y += 76;
  const n = rows.reduce((t, r) => t + r.n, 0);
  doc.setFillColor(245, 245, 232); doc.roundedRect(M, y - 14, W - 2 * M, 30, 6, 6, 'F'); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
  doc.text(`${rows.length} ad${rows.length === 1 ? '' : 's'}  ·  shown ${n.toLocaleString()} times  ·  ${hrs(rows.reduce((t, r) => t + r.screen, 0))} on screen`, M + 12, y + 5); y += 36;
  for (const [k, r] of rows.entries()) {
    say(`Building the PDF… ad ${k + 1} of ${rows.length}`);
    const img = await snap(r.s), iw = W - 2 * M, ih = iw * 9 / 16;
    if (y + ih + 110 > 750) { footer(pg); doc.addPage(); pg++; header(); y = 100; }
    doc.addImage(img, 'JPEG', M, y, iw, ih); doc.setDrawColor(217, 217, 196); doc.rect(M, y, iw, ih); y += ih + 18;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...F); doc.text(r.s.title || r.s.sponsor_name, M, y);
    [['First shown', fmtY(r.first)], ['Last shown', fmtY(r.last)], ['Days on screen', String(r.days)], ['Times shown', r.n.toLocaleString()], ['Seconds each', String(r.secs)], ['Screen time', hrs(r.screen)]].forEach(([L, val], j) => {
      const x = M + (j % 3) * (iw / 3), yy = y + 18 + Math.floor(j / 3) * 26; doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MOSS); doc.text(L, x, yy); doc.setFont('helvetica', 'bold'); doc.setTextColor(...F); doc.text(val, x, yy + 12); });
    y += 80;
  }
  if (y + 60 > 750) { footer(pg); doc.addPage(); pg++; header(); y = 110; }
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...F); doc.text('Confirmed by: ______________________________      Date: ______________', M, y + 30); footer(pg);
  say('PDF ready.');
  return { blob: doc.output('blob'), name: `Proof of advertising - ${a.name} - ${st.from} to ${st.to}.pdf` };
}
