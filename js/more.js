// Reports, Team, Settings.

function greeting() {
  const h = new Date().getHours(), n = S.team.find((t) => t.id === ME())?.name.split(' ')[0];
  return `${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}${n ? ', ' + esc(n) : ''}`;
}

// ---------- Reports: what is real today (the plan, approvals, the partner program, the TV), and what each connection will add
VIEWS.reports = (v) => {
  const I2 = S.items, months = monthsSpan();
  const byStatus = STATUS.map((s) => [s, I2.filter((i) => i.status === s).length]);
  const done = I2.filter((i) => ['Approved', 'Scheduled', 'Live'].includes(i.status)).length;
  const turn = []; // days from "With Leane" to her answer
  for (const it of I2) { let sent = null; for (const l of it.log) { if (l.what === 'Moved to With Leane') sent = l.at; else if (sent && /^(Moved to Approved|Changes asked)/.test(l.what)) { turn.push((new Date(l.at) - new Date(sent)) / 864e5); sent = null; } } }
  const avg = turn.length ? (turn.reduce((a, b) => a + b, 0) / turn.length) : null;
  const maxCh = Math.max(...months.map((m) => I2.filter((i) => ym(i.date) === m).length));
  const sp = window.SEED.spots, value = S.vendors.filter((x) => x.signed).reduce((n, x) => n + (x.price || 0), 0);
  const from30 = addDays(today(), -29), tvRows = S.tv.slides.map((s) => [s, total(shown(s.id, from30))]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const tvMax = Math.max(1, ...tvRows.map(([, n]) => n));
  const bar = (label, n, max, color, tail) => `<div class="rbar"><span title="${esc(label)}">${esc(label)}</span><i style="width:${max && n ? Math.max(2, (n / max) * 100) : 0}%${color ? ';background:' + color : ''}"></i><b>${tail ?? n}</b></div>`;
  const CONN = [['Instagram + Facebook', 'Reach, saves, shares and follows per post, and which posts brought people in.'],
    ['Email + blog (Marsello)', 'Opens, clicks and sales per email through Lightspeed, and views per blog post.'],
    ['Website (Google Analytics)', 'Visits to the blog and promo pages, and where they came from.'],
    ['Google Business Profile', 'Searches, calls, direction requests and post views.']];
  v.innerHTML = vh('Reports') + `<div class="scroll"><div class="dash">
    <div class="kpis rk dk"><div><b>${I2.length}</b><span>pieces in the Q1 plan</span></div><div><b>${done}</b><span>approved, scheduled or live</span></div>
      <div><b>${I2.filter((i) => i.status === 'With Leane').length}</b><span>waiting on the store</span></div><div><b>${avg == null ? 'None yet' : avg.toFixed(1) + ' days'}</b><span>average time to approve</span></div></div>
    <div class="rgrid">
      <section class="rcard"><h3>Where the plan stands</h3><p class="rs">Every Q1 piece by status.</p>${byStatus.map(([s, n]) => bar(s, n, I2.length)).join('')}</section>
      <section class="rcard"><h3>What goes out, by channel</h3><p class="rs">All Q1 pieces, including the December website hand-off.</p>${Object.entries(CH).map(([k, c]) => bar(c.label, I2.filter((i) => i.ch === k).length, Math.max(...Object.keys(CH).map((x) => I2.filter((i) => i.ch === x).length)), c.c)).join('')}</section>
      <section class="rcard"><h3>Pieces per month</h3><p class="rs">Planned, by the month they go out.</p>${months.map((m) => bar(monthLabel(m), I2.filter((i) => ym(i.date) === m).length, maxCh)).join('')}</section>
      <section class="rcard"><h3>2027 partner program</h3><p class="rs">${money(value)} signed${S.vendors.some((x) => x.signed && !x.price) ? ', plus amounts to confirm' : ''}. Spots booked on the Master, of what the year can hold.</p>${sp.map((s) => bar(s.name, booked(s.code), s.capacity, null, `${booked(s.code)} of ${s.capacity}`)).join('')}</section>
      <section class="rcard"><h3>In-store TV, last 30 days</h3><p class="rs">Times each ad was shown${S.samplePlays ? '. <b>Sample numbers</b>, switched on in Settings.' : ', from the TV player.'}</p>${tvRows.length ? tvRows.map(([s, n]) => bar(s.title || s.sponsor_name, n, tvMax, null, n.toLocaleString())).join('') : '<p class="muted">No showings in the last 30 days.</p>'}</section>
      <section class="rcard"><h3>By campaign</h3><p class="rs">Pieces approved, scheduled or live, of each campaign's planned pieces.</p>${CAMPS().filter((c) => c.items.length).map((c) => bar(c.name, c.items.filter(doneSt).length, c.items.length, null, `${c.items.filter(doneSt).length} of ${c.items.length}`)).join('')}
        <p class="hint">Campaigns later in 2027 show here once their pieces are planned. <a href="#/campaigns">All campaigns</a></p></section>
      <section class="rcard"><h3>By vendor</h3><p class="rs">Q1 pieces and 2027 spots per brand. Unsigned names are placeholders.</p>${(() => { const vs = S.vendors.map((x) => [x, itemsFor(x.name).length, spotsFor(x.name).length]).filter(([, a, b]) => a || b).sort((p, q) => q[0].signed - p[0].signed || q[1] - p[1]); const mx = Math.max(1, ...vs.map(([, a]) => a)); return vs.map(([x, a, b]) => bar(x.name + (x.signed ? '' : ' (placeholder)'), a, mx, null, `${a} pieces · ${b} spots`)).join(''); })()}</section>
      <section class="rcard"><h3>Channel results</h3><p class="rs">Not connected yet, so no numbers are shown. Each connection adds:</p>
        ${CONN.map(([n, d]) => `<div class="conn"><span class="st s-draft">Not connected</span><div><b>${n}</b><span>${d}</span></div></div>`).join('')}</section>
    </div></div></div>`;
};

// ---------- Team: who does what, on both sides
VIEWS.team = (v) => {
  const grp = (side, title, note) => `<div class="gh"><b>${title}</b><span class="c">${S.team.filter((t) => t.side === side).length}</span>${note ? `<span class="muted ghn">${note}</span>` : ''}</div>` +
    S.team.filter((t) => t.side === side).map((t) => `<button class="row trow" data-id="${t.id}"><span class="tav">${initials(t.name)}</span><span class="tn"><b>${esc(t.name)}</b><span>${esc(t.role)}</span></span>
      <span class="td">${esc(t.does || '')}</span><span class="meta">${t.email ? `<span>${esc(t.email)}</span>` : ''}${t.id === ME() ? '<span class="st s-ok">You</span>' : ''}</span></button>`).join('');
  v.innerHTML = vh('Team', `<button class="btn" id="addT">${ico('plus')}Add person</button>`) + `<div class="scroll">
    <div class="note tnote">${ico('info')}<span>Every request goes to the design desk (assignmentdesk@chezkoop.ca), so nothing gets lost between people.</span></div>
    ${grp('store', 'Good + Natural')}${grp('team', 'Your marketing team', 'Chez Koop + mode40')}</div>`;
  $('#addT', v).onclick = () => editPerson(null);
  v.querySelector('.scroll').onclick = (e) => { const r = e.target.closest('[data-id]'); if (r) editPerson(r.dataset.id); };
};
function editPerson(id) {
  const t = clone(S.team.find((x) => x.id === id) || { id: uid(), name: '', side: 'store', role: '', does: '' });
  const m = modal(`<div class="mh">${id ? esc(t.name) : 'Add a person'}<div class="grow"></div><button class="ib" data-close aria-label="Close">${ico('x')}</button></div>
    <div class="mb">${field('Name', `<input data-k="name" value="${esc(t.name)}" autocomplete="name">`)}
      ${field('Team', `<select data-k="side"><option value="store" ${t.side === 'store' ? 'selected' : ''}>Good + Natural</option><option value="team" ${t.side === 'team' ? 'selected' : ''}>Marketing team</option></select>`)}
      ${field('Role', `<input data-k="role" value="${esc(t.role)}">`)}${field('What they do', `<textarea data-k="does" rows="2">${esc(t.does)}</textarea>`)}
      ${field('Email', `<input type="email" data-k="email" value="${esc(t.email || '')}">`)}${field('Phone', `<input type="tel" data-k="phone" value="${esc(t.phone || '')}">`)}</div>
    <div class="mfoot2">${id ? '<button class="btn danger" id="tdel">Remove</button>' : ''}<div class="grow"></div><button class="btn" data-close>Cancel</button><button class="btn pri" id="tsave">Save</button></div>`);
  if (id) $('#tdel', m.el).onclick = () => { const i = S.team.findIndex((x) => x.id === id), was = S.team[i]; S.team.splice(i, 1); m.close(); save(); rerender(); toast(`Removed ${was.name}`, () => { S.team.splice(i, 0, was); save(); rerender(); }); };
  $('#tsave', m.el).onclick = () => {
    $$('[data-k]', m.el).forEach((i) => (t[i.dataset.k] = i.value.trim()));
    if (!t.name) return $('[data-k="name"]', m.el).focus();
    delete t.confirm;
    const i = S.team.findIndex((x) => x.id === t.id); if (i < 0) S.team.push(t); else S.team[i] = t;
    m.close(); save('Saved'); rerender();
  };
}

// ---------- Settings (Company OS settings layout): store, you, TV, connections, data
const SETPARTS = [['store', 'Store', 'home'], ['you', 'You', 'team'], ['tv', 'In-store TV', 'tv'], ['connections', 'Connections', 'link'], ['data', 'Data', 'dl']];
VIEWS.settings = (v, part) => {
  if (!SETPARTS.some(([k]) => k === part)) part = 'store';
  const me = ME();
  v.innerHTML = vh(`Settings<span class="sep">›</span>${SETPARTS.find(([k]) => k === part)[1]}`) + `<div class="scroll"><div class="setp">
    <section data-part="store"><h2>Store</h2><div class="setcard">
      <div class="setrow"><div class="sl"><b>Store name</b><span>On statements, proofs and emails.</span></div><div class="sc2"><input class="sin" data-s="name" value="${esc(S.store.name)}"></div></div>
      <div class="setrow"><div class="sl"><b>Address</b></div><div class="sc2"><input class="sin" data-s="address" value="${esc(S.store.address)}"></div></div>
      <div class="setrow"><div class="sl"><b>Phone</b></div><div class="sc2"><input class="sin" data-s="phone" type="tel" value="${esc(S.store.phone)}" placeholder="Add the store phone"></div></div></div>
    </section><section data-part="you"><h2>You</h2><div class="setcard">
      <div class="setrow"><div class="sl"><b>Who uses this browser?</b><span>Approvals, moves and comments are signed with this name.</span></div>
        <div class="sc2"><select class="sel" id="me"><option value="">Not set</option>${S.team.map((t) => `<option value="${t.id}" ${t.id === me ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div></div>
      <div class="setrow"><div class="sl"><b>Theme</b></div><div class="sc2"><div class="seg" id="theme">${['Light', 'Dark', 'System'].map((x) => `<button class="${(document.documentElement.dataset.theme || 'system') === x.toLowerCase() ? 'on' : ''}" data-th="${x.toLowerCase()}">${x}</button>`).join('')}</div></div></div></div>
    </section><section data-part="tv"><h2>In-store TV</h2><div class="setcard">
      <div class="setrow"><div class="sl"><b>Seconds per slide</b><span>Any slide can set its own.</span></div><div class="sc2"><input class="sin num" id="secs" type="number" min="3" max="120" value="${S.tv.default_seconds}"></div></div>
      <div class="setrow"><div class="sl"><b>TV player</b><span>Open it on the computer plugged into the TV, then press Start full screen. It plays the slides saved in that browser.</span></div><div class="sc2"><a class="btn" href="play.html" target="_blank" rel="noopener">${ico('play')}Open the player</a></div></div>
      <div class="setrow"><div class="sl"><b>Sample play counts</b><span>Fills the TV reports with sample numbers to show how proofs and statements look. Anything built while this is on is marked Sample.</span></div>
        <div class="sc2"><button class="sw${S.samplePlays ? ' on' : ''}" id="samp" role="switch" aria-checked="${!!S.samplePlays}" aria-label="Sample play counts"><i></i></button></div></div></div>
    </section><section data-part="connections"><h2>Connections</h2><div class="setcard">
      ${[['Instagram + Facebook', 'Publish posts and bring back results'], ['Marsello (email + blog)', 'Emails and blog posts are built, sent and published in Marsello, through Lightspeed and the store site. Brings back opens, clicks, sales and blog views'], ['Google Business Profile', 'Publish weekly posts'], ['Store email', 'Send statements and proofs from the store address']]
        .map(([n, d]) => `<div class="setrow"><div class="sl"><b>${n}</b><span>${d}</span></div><div class="sc2"><span class="st s-draft">Not connected</span></div></div>`).join('')}</div>
    <p class="hint">Until these connect, Scheduled means the team posts it by hand, and emails open as drafts in your own mail app.</p>
    </section><section data-part="data"><h2>Data</h2><div class="setcard">
      <div class="setrow"><div class="sl"><b>Saved in this browser only</b><span>Another computer, or another person, does not see these changes yet. Export a copy to send to the team or open on another computer.</span></div>
        <div class="sc2"><button class="btn" id="exp">${ico('dl')}Export</button><label class="btn">${ico('up')}Import<input type="file" accept="application/json" id="imp" hidden></label></div></div>
      ${(() => { try { return localStorage.getItem('gnn-app-unreadable'); } catch (_) { return null; } })() ? `<div class="setrow"><div class="sl"><b>Unreadable copy</b><span>Saved changes this browser could not read. Download them and send the file to the team.</span></div><div class="sc2"><button class="btn" id="unr">${ico('dl')}Download the unreadable copy</button></div></div>` : ''}
      <div class="setrow"><div class="sl"><b>Start over from the plan</b><span>Puts back the Q1 plan, the Master and the sample TV slides. Export first if you want to keep your changes.</span></div><div class="sc2"><button class="btn danger" id="rst">Start over</button></div></div></div>
    </section>
  </div></div>`;
  $$('.setp section', v).forEach((x) => (x.hidden = x.dataset.part !== part)); // one part at a time, like Company OS settings
  $$('[data-s]', v).forEach((i) => (i.onchange = () => { S.store[i.dataset.s] = i.value.trim(); save('Saved'); }));
  $('#me', v).onchange = (e) => { try { localStorage.setItem('gnn-me', e.target.value); } catch (_) {} toast('Saved'); };
  $('#theme', v).onclick = (e) => { const b = e.target.closest('[data-th]'); if (!b) return; const th = b.dataset.th; if (th === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = th; try { th === 'system' ? localStorage.removeItem('gnn-theme') : localStorage.setItem('gnn-theme', th); } catch (_) {} rerender(); };
  $('#samp', v).onclick = () => { S.samplePlays = !S.samplePlays; PLAYS = S.samplePlays ? clone(window.SEED.tv.plays) : {}; try { localStorage.setItem(PKEY, JSON.stringify(PLAYS)); } catch (_) {} save(S.samplePlays ? 'Sample play counts on' : 'Sample play counts off'); rerender(); };
  $('#secs', v).onchange = (e) => { const n = Number(e.target.value); if (!(n >= 3 && n <= 120)) { e.target.value = S.tv.default_seconds; return toast('Pick a number from 3 to 120.'); } S.tv.default_seconds = n; save('Saved'); };
  $('#exp', v).onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'gnn', at: new Date().toISOString(), state: S, plays: PLAYS })], { type: 'application/json' })); a.download = `Good + Natural app ${today()}.json`; a.click(); };
  $('#imp', v).onchange = async (e) => {
    let d; try { d = JSON.parse(await e.target.files[0].text()); } catch (_) { d = null; }
    e.target.value = '';
    if (d?.app !== 'gnn' || !validState(refresh(migrate(d.state))) || (d.plays && typeof d.plays !== 'object')) return toast('That file is not an export from this app. Nothing changed.');
    const was = S; S = d.state;
    if (!save()) { S = was; return; }
    if (d.plays) { PLAYS = d.plays; try { localStorage.setItem(PKEY, JSON.stringify(PLAYS)); } catch (_) {} }
    toast('Imported'); rerender();
  };
  if ($('#unr', v)) $('#unr', v).onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([localStorage.getItem('gnn-app-unreadable') || ''], { type: 'application/json' })); a.download = `Good + Natural app unreadable ${today()}.json`; a.click(); };
  $('#rst', v).onclick = () => {
    const m = modal(`<div class="mh">Start over from the plan?<div class="grow"></div></div><div class="mb"><p>Every move, approval, comment, slide and vendor change in this browser is replaced with the original plan. This cannot be undone unless you exported a copy.</p></div>
      <div class="mfoot2"><div class="grow"></div><button class="btn" data-close>Keep my changes</button><button class="btn danger" id="rgo">Replace with the plan</button></div>`);
    $('#rgo', m.el).onclick = () => { S = fresh(); PLAYS = {}; try { localStorage.setItem(PKEY, JSON.stringify(PLAYS)); } catch (_) {} m.close(); save('Back to the original plan'); rerender(); };
  };
};
