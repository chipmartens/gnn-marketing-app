// Vendors: the partner list, the 2027 Master (the store's "promotion availability" sheet) and each vendor's monthly statement PDF.
const GROUPS_L = [[0, 1], [2], [3, 4], [5], [6, 7], [8], [9, 10], [11]]; // one Featured Sponsor per campaign
const QTR = ['Jan to Mar', 'Apr to Jun', 'Jul to Sep', 'Oct to Dec'];
const initials = (n) => n.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const tierTag = (v) => v.signed ? `<span class="st s-ok">Signed${v.tier ? ' · Tier ' + esc(v.tier) : ''}</span>` : '<span class="st s-draft">Placeholder</span>';
const spotCells = (code) => code === 'L' ? GROUPS_L.map((g) => g[0]) : code === 'T' ? [0, 3, 6, 9] : [...Array(12).keys()];
function booked(code) { return spotCells(code).reduce((n, m) => n + (S.master[code + m] || []).filter(Boolean).length, 0); }
function spotsFor(name) {
  const out = [];
  for (const sp of window.SEED.spots) for (const m of spotCells(sp.code)) if ((S.master[sp.code + m] || []).includes(name)) out.push({ sp, m });
  return out;
}

// program years: each vendor lists the years it is in; a new year's vendors and Master are added by the team (README)
const vYears = () => [...new Set(S.vendors.flatMap((x) => x.years))].sort();
const curYear = (y) => (vYears().includes(y) ? y : vYears().at(-1) || '2027'); // default: the newest program year
VIEWS.vendors = (v, tab = 'list', sub) => {
  if (tab === 'master') return sub === 'year' ? master(v) : masterPromos(v);
  const yr = curYear(sub);
  const rows = S.vendors.filter((x) => x.years.includes(yr)).sort((a, b) => b.signed - a.signed || a.name.localeCompare(b.name));
  const signed = rows.filter((x) => x.signed), value = signed.reduce((n, x) => n + (x.price || 0), 0);
  v.innerHTML = vh(`Vendors <select class="sel yrsel" id="yr" aria-label="Program year">${vYears().map((y) => `<option ${y === yr ? 'selected' : ''}>${y}</option>`).join('')}</select>`, '<button class="btn" id="addV">' + ico('plus') + 'Add vendor</button>', tabsHtml([[`#/vendors/list/${yr}`, 'Partners', 'vend'], ['#/vendors/master', `${yr} Master`, 'grid']], `#/vendors/list/${yr}`))
    + `<div class="kpis"><div><b>${signed.length}</b><span>signed for ${yr}</span></div><div><b>${money(value)}</b><span>signed partner plans${S.vendors.some((x) => x.signed && !x.price) ? ', plus amounts to confirm' : ''}</span></div>
       <div><b>${rows.length - signed.length}</b><span>in the plan, not signed yet</span></div></div>
    <div class="scroll"><div class="vtab" role="table" aria-label="Vendors">
      <div class="vth" role="row"><span role="columnheader">Vendor</span><span role="columnheader">Status</span><span role="columnheader" class="r">${yr} plan</span><span role="columnheader" class="r">Q1 pieces</span><span role="columnheader" class="r">Master spots</span><span role="columnheader">Statement goes to</span><span role="columnheader">Drive</span></div>
      <div class="gh"><b>Signed</b><span class="c">${signed.length}</span></div>${signed.map(vrow).join('')}
      <div class="gh"><b>Placeholders</b><span class="c">${rows.length - signed.length}</span><span class="muted ghn">In the plan, not signed yet</span></div>${rows.filter((x) => !x.signed).map(vrow).join('')}</div></div>`;
  $('#yr', v).onchange = (e) => go(`#/vendors/list/${e.target.value}`);
  $('#addV', v).onclick = () => {
    const m = modal(`<div class="mh">Add a vendor<div class="grow"></div><button class="ib" data-close aria-label="Close">${ico('x')}</button></div>
      <div class="mb">${field('Company name', '<input id="vn" autocomplete="organization">')}</div>
      <div class="mfoot2"><button class="btn" data-close>Cancel</button><button class="btn pri" id="vgo">Add vendor</button></div>`);
    $('#vgo', m.el).onclick = () => {
      const n = $('#vn', m.el).value.trim(); if (!n) return $('#vn', m.el).focus();
      if (S.vendors.find((x) => slug(x.name) === slug(n))) return toast(`${n} is already on the list.`);
      S.vendors.push({ name: n, signed: false, contacts: [], notes: '', years: [yr] }); save(`${n} added`); m.close(); go('#/vendor/' + slug(n));
    };
  };
};
function vrow(x) {
  const q1 = itemsFor(x.name).length, sp = spotsFor(x.name).length, to = billTo(x), f = driveFolder(x.name);
  return `<a class="vtr${x.signed ? '' : ' ph'}" role="row" href="#/vendor/${slug(x.name)}">
    <span class="vn" role="cell"><span class="vav">${initials(x.name)}</span><b>${esc(x.name)}</b></span>
    <span role="cell">${x.signed ? `<span class="st s-ok">Tier ${esc(x.tier)}</span>` : '<span class="st s-draft">Placeholder</span>'}</span>
    <span role="cell" class="r">${x.price ? money(x.price) : `<span class="muted">${x.signed ? 'To confirm' : 'Not signed'}</span>`}</span>
    <span role="cell" class="r${q1 ? '' : ' muted'}">${q1}</span>
    <span role="cell" class="r${sp ? '' : ' muted'}">${sp}</span>
    <span role="cell">${to ? esc(to.name || to.email) : x.signed ? '<span class="warnt">Add a contact</span>' : '<span class="muted">None yet</span>'}</span>
    <span role="cell">${f ? `${ico('folder')}<span class="sr">Has a folder</span>` : '<span class="muted">None</span>'}</span></a>`;
}

// ---------- 2027 Master
function master(v) {
  const sp = window.SEED.spots, camp = window.SEED.campaigns, hol = window.SEED.holidays;
  const head = `<thead><tr class="q"><th rowspan="3" class="sl">Promotion</th><th rowspan="3" class="cap">How many</th>${QTR.map((_, q) => `<th colspan="3" class="qh q${q}">Q${q + 1}</th>`).join('')}<th rowspan="3" class="bk">Booked</th></tr>
    <tr>${MONTHS.map((m, i) => `<th class="q${Math.floor(i / 3)}">${m.slice(0, 3)}</th>`).join('')}</tr>
    <tr class="camp">${MONTHS.map((_, i) => `<th class="q${Math.floor(i / 3)}">${esc(camp[i])}</th>`).join('')}</tr></thead>`;
  const cell = (code, m, r, span = 1, cls = '') => {
    const n = (S.master[code + m] || [])[r] || '';
    const signedName = S.vendors.find((x) => x.name === n)?.signed || n === 'Good + Natural';
    return `<td colspan="${span}" class="mc q${Math.floor(m / 3)} ${cls}"><button class="mcell${n ? ' has' : ''}${signedName ? ' sg' : ''}" data-k="${code}${m}" data-r="${r}" aria-label="${esc(sp.find((s) => s.code === code).name)}, ${MONTHS[m]}${n ? ': ' + n : ': open'}">${n ? esc(n) : '<span class="open">Open</span>'}</button></td>`;
  };
  let body = '';
  for (const s of sp) {
    for (let r = 0; r < s.rows; r++) {
      let tds = '';
      if (s.code === 'L') tds = GROUPS_L.map((g) => cell('L', g[0], r, g.length)).join('');
      else if (s.code === 'T') tds = [0, 3, 6, 9].map((m) => cell('T', m, r, 3)).join('');
      else if (s.code === 'F' && r === 0) tds = hol.map((h, m) => `<td class="mc hol q${Math.floor(m / 3)}${h ? '' : ' nohol'}">${h ? esc(h) : 'No holiday'}</td>`).join('');
      else if (s.code === 'F') tds = hol.map((h, m) => h ? cell('F', m, 0) : `<td class="mc nohol q${Math.floor(m / 3)}"></td>`).join('');
      else tds = [...Array(12).keys()].map((m) => cell(s.code, m, r)).join('');
      body += `<tr class="${r === 0 ? 'first' : ''}${r === s.rows - 1 ? ' last' : ''}">${r === 0 ? `<th rowspan="${s.rows}" class="sl"><b>${esc(s.name)}</b><span class="pr">${esc(s.price)}</span><span class="wh">${esc(s.what)}</span></th><td rowspan="${s.rows}" class="cap">${esc(s.cap)}</td>` : ''}${tds}${r === 0 ? `<td rowspan="${s.rows}" class="bk"><b>${booked(s.code)}</b><span>of ${s.capacity}</span></td>` : ''}</tr>`;
    }
  }
  v.innerHTML = vh('Vendors', masterRight('year'), tabsHtml([['#/vendors', 'Partners', 'vend'], ['#/vendors/master', '2027 Master', 'grid']], '#/vendors/master'))
    + `<div class="scroll"><div class="mwrap"><p class="lead2">The whole year on one sheet, as in the spreadsheet. Signed brands only: open cells are for sale. Click a cell to book a brand or clear it.</p>
      <table class="master">${head}<tbody>${body}</tbody></table>
      <p class="hint">Tiers 1 to 3 are one yearly price, so this sheet counts spots, not dollars. Good + Natural leads Close to Home, Back to School Basics and Made Here. Wrapped Here.</p></div></div>`;
  v.querySelector('.master').onclick = (e) => { const b = e.target.closest('.mcell'); if (b) bookCell(b); };
  $('#mcsv', v).onclick = exportMaster;
}
// book or clear one spot (shared by the month view and the year sheet)
function bookCell(b) {
    const k = b.dataset.k, r = +b.dataset.r, cur = (S.master[k] || [])[r] || '';
    const names = ['Good + Natural', ...S.vendors.filter((x) => x.signed).map((x) => x.name)];
    const opts = [{ sep: 'Signed' }, ...names.map((n) => ({ label: n, on: n === cur }))];
    if (cur) opts.push({ sep: ' ' }, { label: 'Clear this spot', clear: true, danger: true });
    menu(b, opts, (o) => {
      const arr = S.master[k] = S.master[k] || [], was = arr[r];
      arr[r] = o.clear ? '' : o.label;
      save(); rerender();
      toast(o.clear ? 'Spot cleared' : `${o.label} booked`, () => { arr[r] = was; save(); rerender(); });
    });
}
function exportMaster() {
    const sp = window.SEED.spots;
    const lines = [['Promotion', 'Price', ...MONTHS, 'Booked', 'Of']];
    for (const s of sp) lines.push([s.name, s.price, ...MONTHS.map((_, m) => (S.master[s.code + m] || []).filter(Boolean).join(' / ')), booked(s.code), s.capacity]);
    const csv = lines.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'Good + Natural 2027 promotion availability.csv'; a.click();
}
VIEWS.master = (v, sub) => VIEWS.vendors(v, 'master', sub);
const masterRight = (on) => tabsHtml([['#/vendors/master', 'By promotion', 'list'], ['#/vendors/master/year', 'Whole year', 'grid']], on === 'year' ? '#/vendors/master/year' : '#/vendors/master') + `<button class="btn" id="mcsv">${ico('dl')}Export CSV</button>`;

// ---------- the Master, by promotion: each promotion opens to its months and spots
// every spot that month m can sell, as [key, row]; a Featured Sponsor spans its campaign, Till Screens run a quarter, a Flash Sale needs a holiday
function monthSlots(s, m) {
  const rows = (k) => [...Array(s.rows).keys()].map((r) => [k, r]);
  if (s.code === 'L') return [['L' + GROUPS_L.find((g) => g.includes(m))[0], 0]];
  if (s.code === 'T') return rows('T' + (m - (m % 3)));
  if (s.code === 'F') return window.SEED.holidays[m] ? [['F' + m, 0]] : [];
  return rows(s.code + m);
}
const slotName = ([k, r]) => (S.master[k] || [])[r] || '';
// one promotion's selling units: a month, a campaign (Featured Sponsor), a quarter (Till Screen) or a holiday (Flash Sale)
function promoUnits(s) {
  const C = window.SEED.campaigns, H = window.SEED.holidays, mon = (m) => MONTHS[m].slice(0, 3);
  if (s.code === 'L') return GROUPS_L.map((g) => ({ label: g.map(mon).join(' and '), sub: C[g[0]], slots: monthSlots(s, g[0]) }));
  if (s.code === 'T') return [0, 3, 6, 9].map((m) => ({ label: QTR[m / 3], sub: '', slots: monthSlots(s, m) }));
  if (s.code === 'F') return [...Array(12).keys()].filter((m) => H[m]).map((m) => ({ label: mon(m), sub: H[m], slots: monthSlots(s, m) }));
  return [...Array(12).keys()].map((m) => ({ label: mon(m), sub: C[m], slots: monthSlots(s, m) }));
}
const openPromos = new Set(['L']); // which promotions are open; kept while booking re-draws the page
function masterPromos(v) {
  v.innerHTML = vh('Vendors', masterRight('promo'), tabsHtml([['#/vendors', 'Partners', 'vend'], ['#/vendors/master', '2027 Master', 'grid']], '#/vendors/master'))
    + `<div class="scroll"><div class="mmonth"><div class="mmh"><div><h1>2027 Master</h1><p class="muted">Every promotion for sale in 2027. Open one to see its spots month by month, then click Open to book a signed brand.</p></div></div>
    ${window.SEED.spots.map((s) => { const us = promoUnits(s), all = us.flatMap((u) => u.slots), n = all.filter(slotName).length; return `<details class="mpx" data-code="${s.code}" ${openPromos.has(s.code) ? 'open' : ''}>
      <summary><span class="mpxn"><b>${esc(s.name)}</b><span class="pr">${esc(s.price)}</span></span><span class="mpxc">${n} of ${all.length} booked</span><span class="minibar"><i style="width:${all.length ? (n / all.length) * 100 : 0}%"></i></span>${ico('right')}</summary>
      <p class="wh">${esc(s.what)}</p>
      <div class="mrows">${us.map((u) => `<div class="mrow"><span class="mlab2"><b>${esc(u.label)}</b>${u.sub ? `<span>${esc(u.sub)}</span>` : ''}</span><div class="mps">${u.slots.map(([k, r]) => { const nm = slotName([k, r]); return `<button class="mslot mcell${nm ? ' has' : ''}" data-k="${k}" data-r="${r}" aria-label="${esc(s.name)}, ${esc(u.label)}: ${nm ? esc(nm) + '. Change' : 'open. Book a brand'}">${nm ? esc(nm) : `${ico('plus')}Open`}</button>`; }).join('')}</div></div>`).join('')}</div></details>`; }).join('')}
    <p class="hint">Only signed brands can be booked. Click a booked spot to change or clear it.</p></div></div>`;
  const box = v.querySelector('.mmonth');
  box.onclick = (e) => { const b = e.target.closest('.mcell'); if (b) bookCell(b); };
  box.addEventListener('toggle', (e) => { const d = e.target; if (d.dataset?.code) d.open ? openPromos.add(d.dataset.code) : openPromos.delete(d.dataset.code); }, true);
  $('#mcsv', v).onclick = exportMaster;
}

// ---------- one vendor: the store's CRM record. Contacts, the plan, every piece of creative tied to it, statements, its Drive folder.
const ROLES = ['Co-op rep', 'Billing', 'Marketing', 'Sales rep', 'Other'];
const billTo = (x) => x.contacts.find((c) => c.email && c.role === 'Billing') || x.contacts.find((c) => c.email) || null;
const tvAds = (name) => { const a = S.tv.advertisers.find((x) => x.name === name); return a ? S.tv.slides.filter((s) => s.advertiser_id === a.id) : []; };
function creativeTile(it) {
  const k = ctype(it), c = CH[TYPES[k][1]].c;
  return `<a class="ctile" href="#/item/${it.id}"><span class="cth" style="--c:${c}">${it.creative ? `<img src="${esc(it.creative)}" alt="">` : `<b>${TYPES[k][0]}</b><small>Creative to come</small>`}</span>
    <span class="ctm"><span class="ctd">${fmt(it.date, { weekday: 'short', month: 'short', day: 'numeric' })}</span>${stTag(it.status)}</span><span class="ctt">${esc(cleanWhat(it))}</span></a>`;
}
VIEWS.vendor = (v, s) => {
  const x = vendorBySlug(s);
  if (!x) { v.innerHTML = vh('Vendors') + empty('vend', 'No vendor by that name', 'It may have been renamed.', '<a class="btn" href="#/vendors">All vendors</a>'); return; }
  const its = itemsFor(x.name).sort((a, b) => a.date.localeCompare(b.date)), sp = spotsFor(x.name), ads = tvAds(x.name);
  const months = [...new Set([...its.map((i) => ym(i.date)), ...[...Array(12).keys()].map((m) => `2027-${pad(m + 1)}`)])].sort();
  const sent = S.statements.filter((t) => t.vendor === x.name);
  const nextM = months.find((m) => m >= today().slice(0, 7)) || months[0];
  const folder = driveFolder(x.name), counts = Object.keys(TYPES).map((k) => [k, its.filter((i) => ctype(i) === k).length]).filter(([, n]) => n);
  v.innerHTML = `${vh(`<a class="crumb" href="#/vendors">Vendors</a><span class="sep">›</span>${esc(x.name)}`)}
    <div class="split itemsplit open"><div class="detail"><div class="doc">
      <h1>${esc(x.name)}</h1><div class="sub">${tierTag(x)}${x.price ? `<span>${money(x.price)} for 2027</span>` : ''}${folder ? `<a class="btn sm" href="${esc(folder)}" target="_blank" rel="noopener">${ico('folder')}Drive folder</a>` : ''}</div>
      <h2 class="h2">Creative for ${esc(x.name)}<span class="c2">${its.length + ads.length}</span></h2>
      ${counts.length || ads.length ? `<div class="tcount">${counts.map(([k, n]) => `<span>${n} × ${esc(TYPES[k][0])}</span>`).join('')}${ads.length ? `<span>${ads.length} × TV slide</span>` : ''}</div>` : ''}
      ${its.length ? `<div class="ctiles">${its.map(creativeTile).join('')}</div>` : '<p class="muted">Nothing in the calendar for this brand yet.</p>'}
      ${ads.length ? `<h3 class="h3">On the in-store TV</h3><div class="ctiles">${ads.map((sl) => `<a class="ctile" href="#/tv"><span class="cth tvth2" data-slide="${esc(sl.id)}"></span><span class="ctm"><span class="ctd">${esc(runs(sl))}</span><span class="st ${tvStatus(sl)[1]}">${tvStatus(sl)[0]}</span></span><span class="ctt">${esc(sl.title || sl.sponsor_name || 'Slide')}</span></a>`).join('')}</div><p class="hint">TV slides are samples until the TV goes live.</p>` : ''}
      <h2 class="h2">2027 spots on the Master</h2>
      ${sp.length ? sp.map(({ sp: p, m }) => `<div class="lg"><span><b>${esc(p.name)}</b> · ${p.code === 'T' ? QTR[m / 3] : p.code === 'L' ? GROUPS_L.find((g) => g[0] === m).map((k) => MONTHS[k]).join(' and ') : MONTHS[m]}</span><span class="muted">${esc(p.price)}</span></div>`).join('') : `<p class="muted">No spots booked yet. ${x.signed ? 'Book them on the <a href="#/vendors/master">2027 Master</a> once the planning session sets the months.' : 'Spots are booked once the brand signs.'}</p>`}
      <section class="bill rcard"><h3>Monthly statement</h3>
        <p class="rs">One PDF with everything that ran for ${esc(x.name)} that month: every post, email, blog, sign and TV showing, plus what is billed.</p>
        <div class="billrow"><select class="sel" id="bm" aria-label="Month">${months.map((m) => `<option value="${m}" ${m === nextM ? 'selected' : ''}>${monthLabel(m)}</option>`).join('')}</select>
          <button class="btn pri" id="bgo">${ico('pdf')}Build the statement</button></div>
        ${x.signed ? '' : '<p class="hint">Not signed yet, so the statement is marked as a draft and carries no amounts.</p>'}
        ${sent.length ? `<div class="sent">${sent.slice().reverse().map((t) => `<div class="lg"><span>${monthLabel(t.month)} statement ${esc(t.how)}</span><span class="muted">${t.by ? esc(t.by) + ' · ' : ''}${fmtY(iso(new Date(t.at)))}</span></div>`).join('')}</div>` : ''}
      </section>
    </div></div>
    <aside class="props"><h4>Plan</h4>
      <div class="prop"><span class="k">Status</span>${tierTag(x)}</div>
      <div class="prop"><span class="k">2027 plan</span><span>${x.price ? money(x.price) : x.signed ? 'Amount to confirm' : 'None yet'}</span></div>
      <label class="prop"><span class="k">Billing</span><input data-f="billing" value="${esc(x.billing || '')}" placeholder="e.g. once a quarter"></label>
      <div class="prop"><span class="k">Drive</span>${folder ? `<a href="${esc(folder)}" target="_blank" rel="noopener">Open folder</a>` : '<span class="muted">No folder yet</span>'}</div>
      <h4 class="h4b">Contacts</h4>
      <div id="ctcs">${x.contacts.map((c, i) => `<div class="ctc2" data-i="${i}">
        <label>Name<input data-k="name" value="${esc(c.name)}"></label>
        <label>Role<select data-k="role">${ROLES.map((r) => `<option ${r === c.role ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
        <label>Email<input type="email" data-k="email" value="${esc(c.email)}"></label>
        <label>Phone<input type="tel" data-k="phone" value="${esc(c.phone)}"></label>
        <button class="ib" data-rm="${i}" aria-label="Remove ${esc(c.name || 'this contact')}">${ico('x')}</button></div>`).join('') || '<p class="muted">No contacts yet.</p>'}</div>
      <button class="btn sm" id="addC">${ico('plus')}Add contact</button>
      <p class="hint">Statements go to the Billing contact, or the first contact with an email.</p>
      <h4 class="h4b">Notes</h4>
      <textarea class="vnotes" data-f="notes" rows="4" aria-label="Notes" placeholder="Anything the store should remember about this brand">${esc(x.notes || '')}</textarea>
    </aside></div>`;
  $$('[data-f]', v).forEach((inp) => (inp.onchange = () => { x[inp.dataset.f] = inp.value.trim(); save('Saved'); }));
  $('#ctcs', v).onchange = (e) => {
    const f = e.target.closest('[data-k]'), row = e.target.closest('[data-i]'); if (!f || !row) return;
    if (f.type === 'email' && f.value && !f.checkValidity()) return toast('That email does not look right. Nothing saved.');
    x.contacts[+row.dataset.i][f.dataset.k] = f.value.trim(); save('Saved');
  };
  $('#ctcs', v).onclick = (e) => {
    const b = e.target.closest('[data-rm]'); if (!b) return;
    const i = +b.dataset.rm, was = x.contacts[i]; x.contacts.splice(i, 1); save(); rerender();
    toast(`Removed ${was.name || 'contact'}`, () => { x.contacts.splice(i, 0, was); save(); rerender(); });
  };
  $('#addC', v).onclick = () => { x.contacts.push({ name: '', role: x.contacts.length ? 'Marketing' : 'Co-op rep', email: '', phone: '' }); save(); rerender(); setTimeout(() => $$('#ctcs [data-k="name"]').at(-1)?.focus(), 0); };
  $('#bgo', v).onclick = () => statement(x, $('#bm', v).value);
  $$('[data-slide]', v).forEach((el) => { const sl = S.tv.slides.find((q) => q.id === el.dataset.slide); if (sl) thumb(el, sl); });
};

// ---------- the statement (store brand: forest, cream, lime; Source Serif 4 + Karla), printed to PDF by the browser
const QSTART = { '01': 'Q1', '04': 'Q2', '07': 'Q3', '10': 'Q4' };
function billLines(x, m) {
  if (!x.signed) return null;
  const mm = m.slice(5), q = QSTART[mm];
  if (x.billing === '$6,000 a quarter') return q
    ? [[`Tier ${x.tier} partner plan, ${q} instalment (${QTR[+mm / 3 | 0]} ${m.slice(0, 4)})`, 6000]]
    : [[`Tier ${x.tier} partner plan: billed once a quarter. Nothing billed this month.`, 0]];
  return [[`Tier ${x.tier} partner plan${x.price ? ', ' + money(x.price) + ' for 2027' : ''}. Amount and billing schedule to confirm.`, null]];
}
const ROUGH = /\[|\(to confirm|time to confirm|\(held this month/i; // planning notes never reach a vendor
function excerpt(C, it) {
  const src = it.copy ?? C[it.doc]; if (!src || it.ch !== 'social' || itemVendors(it).length > 1) return ''; // one post per social section; whole-month docs and shared pieces get none
  const at = src.search(new RegExp(`^## ${dow(it.date)} ${fmt(it.date, { month: 'short' })} ${parse(it.date).getDate()}\\b`, 'm'));
  if (at < 0) return '';
  const q = src.slice(at).match(/(?:^> ?.*\n?)+/m); // the first caption (Instagram), minus the partner disclosure line
  let t = q ? q[0].split('\n').map((l) => l.replace(/^> ?/, '').trim()).filter((l) => l && !/^Partner post/i.test(l)).join(' ') : '';
  t = t.replace(/^["“]+|["”]+$/g, '');
  if (!t || ROUGH.test(t)) return '';
  return t.length > 220 ? t.slice(0, 218).replace(/\s\S*$/, '') + '…' : t;
}
// what the vendor sees: the format in plain words, never the production note
function vendorType(it) {
  const t = it.type;
  if (it.ch === 'social') return /Reel/.test(t) ? 'Instagram + Facebook Reel' : /Phone clip/.test(t) ? 'Instagram + Facebook video' : /Carousel/.test(t) ? 'Instagram + Facebook carousel' : 'Instagram + Facebook post';
  return t.replace(/ \(.*\)$/, '');
}
function vendorWhat(it, name) {
  if (itemVendors(it).length > 1) return `${vendorType(it)}: ${name}`; // a shared piece: only this vendor's part
  const w = it.what.replace(/\s*\([^)]*confirm[^)]*\)/gi, '').replace(/\[[^\]]*\]/g, '').replace(/\s{2,}/g, ' ').trim();
  return ROUGH.test(w) ? vendorType(it) : w;
}
const forVendor = (it) => it.ch !== 'shoot' && !/Banner \+ homepage copy/.test(it.type); // hand-offs and shot lists are our work, not the vendor's
async function stmtHtml(x, m) {
  const C = await copyDocs();
  const its = itemsFor(x.name).filter((i) => ym(i.date) === m && forVendor(i)).sort((a, b) => a.date.localeCompare(b.date));
  const past = m < today().slice(0, 7), list = past ? its.filter((i) => i.status === 'Live') : its;
  const adv = S.tv.advertisers.find((a) => a.name === x.name);
  const ads = adv ? S.tv.slides.filter((s) => s.advertiser_id === adv.id) : [];
  const shows = ads.map((s) => ({ s, n: Object.entries(PLAYS[s.id] || {}).filter(([d]) => d.startsWith(m)).reduce((t, [, c]) => t + c, 0) })).filter((r) => r.n);
  const lines = billLines(x, m), total = lines ? lines.reduce((t, [, a]) => t + (a || 0), 0) : 0, tbc = lines && lines.some(([, a]) => a === null);
  const byCh = Object.keys(CH).map((k) => [k, list.filter((i) => i.ch === k).length]).filter(([, n]) => n);
  const tvThumb = (s) => `<div class="tvt2"><div class="stage" style="transform:scale(${120 / 1920})">${GNN.render(s)}</div></div>`;
  const html = `<article class="stmt">
    <header class="sh"><img src="img/logo-white.png" alt="Good + Natural"><span>Partner statement</span></header>
    ${x.signed ? '' : '<div class="draftband">Draft: ' + esc(x.name) + ' has not signed for 2027.</div>'}
    ${S.samplePlays && shows.length ? '<div class="draftband">Sample: the TV showings on this statement are sample numbers, not the store\'s play log.</div>' : ''}
    <h1>${esc(x.name)} at Good + Natural</h1>
    <p class="sub">${monthLabel(m)}${themeOf(m) ? ' · ' + esc(themeOf(m)) : ''} · Prepared ${fmtY(today())}</p>
    <div class="facts">${byCh.map(([k, n]) => `<div><b>${n}</b><span>${CH[k].label}</span></div>`).join('')}${shows.length ? `<div><b>${shows.reduce((t, r) => t + r.n, 0).toLocaleString()}</b><span>TV showings</span></div>` : ''}${!byCh.length && !shows.length ? '<div><b>0</b><span>pieces this month</span></div>' : ''}</div>
    ${lines ? `<h2>This month's bill</h2><table class="bt"><tbody>${lines.map(([d, a]) => `<tr><td>${esc(d)}</td><td class="amt">${a === null ? 'To confirm' : money(a)}</td></tr>`).join('')}
      <tr class="tot"><td>Total this month</td><td class="amt">${tbc ? 'To confirm' : money(total)}</td></tr></tbody></table><p class="fine">Amounts in Canadian dollars, before tax.</p>` : ''}
    <h2>${past ? 'What ran for' : 'What is planned for'} ${esc(x.name)}</h2>
    ${past ? '' : '<p class="fine">Planned pieces for the month. Dates can still move, and the creative is added as each piece is made.</p>'}
    ${list.length ? `<table class="pt"><thead><tr><th>Date</th><th>Where</th><th>The piece</th><th>Creative</th></tr></thead><tbody>${list.map((it) => {
      const ex = excerpt(C, it);
      return `<tr><td class="d">${fmt(it.date, { weekday: 'short', month: 'short', day: 'numeric' })}</td><td><i style="background:${CH[it.ch].c}"></i>${CH[it.ch].label}</td>
        <td><b>${esc(vendorType(it))}</b><span>${esc(vendorWhat(it, x.name))}</span>${ex ? `<q>${esc(ex)}</q>` : ''}</td><td><div class="ctc">${it.creative ? `<img src="${esc(it.creative)}" alt="">` : 'Creative to come'}</div></td></tr>`;
    }).join('')}</tbody></table>` : `<p class="none">${past ? 'Nothing for ' + esc(x.name) + ' went live this month.' : 'No pieces in the calendar for this month.'}</p>`}
    ${shows.length ? `<h2>On the in-store TV</h2><table class="pt"><tbody>${shows.map((r) => `<tr><td>${tvThumb(r.s)}</td><td><b>${esc(r.s.title || r.s.sponsor_name)}</b></td><td class="amt">${r.n.toLocaleString()} showings</td></tr>`).join('')}</tbody></table><p class="fine">Counted by the TV player each time the ad appeared.</p>` : ''}
    <footer class="sf"><span>Good + Natural · ${esc(S.store.address)}${S.store.phone ? ' · ' + esc(S.store.phone) : ''}</span><span>A healthier you starts here.</span></footer>
  </article>`;
  return { html, lines };
}
async function statement(x, m) {
  const { html, lines } = await stmtHtml(x, m);
  const name = `${x.name} - ${monthLabel(m)} statement - Good + Natural`;
  const md2 = modal(`<div class="mh">${esc(x.name)}: ${monthLabel(m)} statement<div class="grow"></div><button class="ib" data-close aria-label="Close">${ico('x')}</button></div>
    <div class="mb paperbox"><div class="paper">${html}</div></div>
    <div class="mfoot2"><span class="hint">Save as PDF from the print window, then attach it to the email.</span><div class="grow"></div>
      <a class="btn" id="smail">${ico('mail')}Email it</a><button class="btn pri" id="spdf">${ico('pdf')}Save as PDF</button></div>`, { wide: true });
  const sub = `Good + Natural: ${monthLabel(m)} partner statement`;
  const to = billTo(x);
  const body = `Hi ${to?.name ? to.name.split(' ')[0] : 'there'},\n\nAttached is ${x.name}'s statement for ${monthLabel(m)} at Good + Natural: everything that ran for you this month${lines ? ' and what is billed' : ''}.\n\nThank you,\n${meName() ? meName().split(' ')[0] + '\n' : ''}Good + Natural`;
  const mail = $('#smail', md2.el);
  mail.href = mailHref(to?.email, `?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`);
  mail.onclick = () => { if (!to) toast(`Add a contact with an email for ${x.name} to fill in the To line.`); S.statements.push({ vendor: x.name, month: m, at: new Date().toISOString(), how: 'email draft opened', by: meName() }); save(); };
  $('#spdf', md2.el).onclick = () => {
    $('#printdoc').innerHTML = html;
    const t = document.title; document.title = name;
    S.statements.push({ vendor: x.name, month: m, at: new Date().toISOString(), how: 'PDF opened', by: meName() }); save();
    setTimeout(() => { print(); document.title = t; }, 50);
  };
}

// #/print/<vendor>/<yyyy-mm>: the statement on its own page (also what a headless print check opens)
VIEWS.print = async (v, s, m) => {
  const x = vendorBySlug(s); if (!x || !/^\d{4}-\d{2}$/.test(m || '')) { v.innerHTML = vh('Vendors') + empty('pdf', 'No statement here', 'Open a vendor and build one.'); return; }
  v.innerHTML = vh(`<a class="crumb" href="#/vendor/${s}">${esc(x.name)}</a><span class="sep">›</span>${monthLabel(m)} statement`, '<button class="btn pri" id="pp">Save as PDF</button>') + '<div class="scroll paperbox"><div class="paper" id="pv"></div></div>';
  const { html } = await stmtHtml(x, m);
  $('#pv', v).innerHTML = html; $('#printdoc').innerHTML = html; // this page is the statement; route() clears the sheet on every other page
  $('#pp', v).onclick = () => print();
};
