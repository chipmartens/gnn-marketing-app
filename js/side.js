// The secondary sidebar (Company OS #s2): each section's own list beside the page. Shown on wide screens only;
// narrower screens keep the in-page controls (Calendar's type key, the Wiki's page list).
const s2i = (it) => it.sep ? `<div class="s2g">${esc(it.sep)}</div>`
  : `<${it.href ? `a href="${esc(it.href)}"${/^https:/.test(it.href) ? ' target="_blank" rel="noopener"' : ''}` : 'button'} class="s2i${it.on ? ' on' : ''}${it.off ? ' off' : ''}"${it.key != null ? ` data-s2="${esc(it.key)}"` : ''}${it.title ? ` title="${esc(it.title)}"` : ''}${it.pressed != null ? ` aria-pressed="${it.pressed}"` : ''}>${it.dot ? `<i class="dot" style="background:${it.dot}"></i>` : it.icon ? ico(it.icon) : ''}<span class="s2t">${esc(it.label)}</span>${it.n != null && it.n !== '' ? `<span class="cnt">${esc(it.n)}</span>` : ''}</${it.href ? 'a' : 'button'}>`;
function side2(title, items, { search = '', foot = '' } = {}) {
  $('#s2').innerHTML = `<aside class="sub2" aria-label="${esc(title)}"><div class="s2h"><b>${esc(title)}</b></div>${search ? `<div class="s2s"><input class="sin" data-s2q placeholder="${esc(search)}" aria-label="${esc(search)}"></div>` : ''}<div class="s2b">${items.map(s2i).join('')}</div>${foot ? `<div class="s2f">${foot}</div>` : ''}</aside>`;
  const q = $('#s2 [data-s2q]');
  if (q) q.oninput = () => { // filter the list; a group heading hides when nothing under it matches
    const t = q.value.trim().toLowerCase(); let head = null, any = false;
    const fin = () => { if (head) head.hidden = !any; };
    for (const el of $$('#s2 .s2b > *')) { if (el.classList.contains('s2g')) { fin(); head = el; any = false; continue; } el.hidden = !!t && !el.textContent.toLowerCase().includes(t); any = any || !el.hidden; }
    fin();
  };
}
const jumpTo = (sel) => $(sel)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
const s2on = (fn) => ($('#s2').onclick = (e) => { const b = e.target.closest('[data-s2]'); if (b) fn(b.dataset.s2, b, e); });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

const SIDE = {
  helper() {
    side2('Helper', [{ sep: 'Ask about' },
      ...[['sun', 'What needs us today?'], ['week', 'What goes out this week?'], ['flag', 'Spring Reset'], ['folder', 'Where are the vendor files?']].map(([icon, q]) => ({ icon, label: q, key: q })),
      ...(HLOG.some((m) => m.me) ? [{ sep: 'Asked this visit' }, ...HLOG.filter((m) => m.me).map((m) => ({ icon: 'spark', label: m.me, key: m.me }))] : []),
      { sep: 'Signed vendors' }, ...S.vendors.filter((x) => x.signed).map((x) => ({ icon: 'vend', label: `What does ${x.name} have?`, key: `What does ${x.name} have?` }))],
    { foot: '<p class="hint s2note">Answers come from what is in this app. It never sends or publishes.</p>' });
    s2on((q) => { const t = $('#hq'); if (t) { t.value = q; $('#hgo').click(); } });
  },
  today() {
    const cs = todayCards(), groups = [...new Set(cs.map((c) => c.eyebrow))];
    side2('Today', cs.length ? groups.flatMap((g) => [{ sep: g }, ...cs.filter((c) => c.eyebrow === g).map((c, i) => ({ label: c.title, key: c.key, on: c === cs[0], dot: c.it ? CH[TYPES[ctype(c.it)][1]].c : '', icon: c.it ? '' : 'vend' }))])
      : [{ sep: 'Nothing waiting' }, { icon: 'week', label: 'See this week', href: '#/week' }]);
    s2on((k) => { laterKeys = laterKeys.filter((x) => x !== k); todayFront = k; rerender(); });
  },
  week(start) {
    start = /^\d{4}-\d{2}-\d{2}$/.test(start || '') ? monday(start) : monday(today());
    const last = S.items.map((i) => i.date).sort().at(-1), out = []; let m = '';
    for (let w = monday(today()); w <= last; w = addDays(w, 7)) {
      if (ym(w) !== m) { m = ym(w); out.push({ sep: monthLabel(m) }); }
      const n = S.items.filter((i) => i.date >= w && i.date <= addDays(w, 6)).length;
      out.push({ label: w === monday(today()) ? 'This week' : `Week of ${fmt(w)}`, n: n || '', href: `#/week/${w}`, on: w === start, icon: 'week' });
    }
    side2('Weeks', out);
  },
  calendar(mode, m) { calSide(m); },
  item(id) { const it = S.items.find((i) => i.id === id); calSide(it && ym(it.date)); },
  campaigns(s) {
    side2('Campaigns', CAMPS().map((c) => ({ icon: 'flag', label: c.name, n: c.items.length ? plural(c.items.length, 'piece') : c.when.replace(' 2027', ''), href: `#/campaign/${slug(c.name)}`, on: slug(c.name) === s })));
  },
  vendors(arg, sub) {
    if (arg === 'master') {
      const cur = /^\d{1,2}$/.test(sub || '') ? +sub - 1 : defaultMasterMonth();
      return side2('2027 Master', [{ icon: 'grid', label: 'Whole year sheet', href: '#/vendors/master/year', on: sub === 'year' }, { sep: 'Months' },
        ...MONTHS.map((mn, i) => { const [b, a] = monthBooked(i); return { icon: 'cal', label: mn, n: `${b} of ${a}`, href: `#/vendors/master/${i + 1}`, on: sub !== 'year' && i === cur, title: window.SEED.campaigns[i] }; }),
        { sep: 'Vendors' }, { icon: 'vend', label: 'All vendors', href: '#/vendors' }]);
    }
    const on = location.hash.startsWith('#/vendor/') ? arg : '', rows = [...S.vendors].sort((a, b) => a.name.localeCompare(b.name));
    const row = (x) => ({ label: x.name, n: itemsFor(x.name).length || '', href: `#/vendor/${slug(x.name)}`, on: slug(x.name) === on, icon: x.signed ? 'check' : 'vend', title: x.signed ? 'Signed for 2027' : 'Placeholder until the brand signs' });
    side2('Vendors', [{ icon: 'grid', label: '2027 Master', href: '#/vendors/master', on: arg === 'master' }, { icon: 'vend', label: 'All vendors', href: '#/vendors', on: !arg },
      { sep: 'Signed' }, ...rows.filter((x) => x.signed).map(row), { sep: 'Placeholders' }, ...rows.filter((x) => !x.signed).map(row)], { search: 'Find a vendor' });
  },
  mail(tab) {
    const its = S.items.filter((i) => i.ch === 'email' || i.ch === 'blog').sort((a, b) => a.date.localeCompare(b.date));
    const months = [...new Set(its.map((i) => ym(i.date)))];
    side2('Email + blog', [{ icon: 'list', label: 'Plan', href: '#/mail', on: tab !== 'results' }, { icon: 'chart', label: 'Results', href: '#/mail/results', on: tab === 'results', n: 'Not connected' },
      ...months.flatMap((m) => [{ sep: monthLabel(m) }, ...its.filter((i) => ym(i.date) === m).map((i) => ({ dot: CH[i.ch].c, label: cleanWhat(i), n: fmt(i.date), href: `#/item/${i.id}`, title: `${i.ch === 'email' ? i.type : 'Blog post'} · ${i.status}` }))])],
    { search: 'Find an email or post' });
  },
  tv(tab = 'slides') {
    const sl = S.tv.slides;
    side2('In-store TV', [{ icon: 'tv', label: 'Slides', href: '#/tv', on: tab === 'slides', n: sl.length }, { icon: 'cal', label: 'Schedule', href: '#/tv/schedule', on: tab === 'schedule' },
      { icon: 'vend', label: 'Advertisers', href: '#/tv/advertisers', on: tab === 'advertisers', n: S.tv.advertisers.length },
      { sep: 'Playing now' }, ...sl.filter((s) => GNN.isLive(s)).map((s) => ({ icon: 'play', label: s.title || s.sponsor_name || 'Slide', n: (s.seconds || S.tv.default_seconds) + 's', href: '#/tv' }))],
    { foot: '<a class="s2fr" href="play.html" target="_blank" rel="noopener">' + ico('play') + '<span class="s2t">Play on TV</span></a>' });
  },
  reports() { jumpSide('Reports', '.rcard h3'); },
  drive() {
    side2('Drive', [{ sep: 'Good + Natural' }, ...GN_FOLDERS.map(([n, , p]) => ({ icon: 'folder', label: n, href: spUrl(...p) })),
      { sep: 'By vendor' }, ...S.vendors.filter((x) => driveFolder(x.name)).map((x) => ({ icon: 'folder', label: x.name, href: driveFolder(x.name), n: x.signed ? 'Signed' : '' }))],
    { foot: `<a class="s2fr" href="${esc(spUrl())}" target="_blank" rel="noopener">${ico('ext')}<span class="s2t">Open the whole shared folder</span></a>` });
  },
  async wiki(id) {
    const W = await wikiDocs(); if (!location.hash.startsWith('#/wiki')) return;
    const page = W.find((w) => w.id === id) || W.find((w) => /^readme/.test(w.id)) || W[0];
    side2('Wiki', [...new Set(W.map((w) => w.folder))].flatMap((f) => [{ sep: f }, ...W.filter((w) => w.folder === f).map((w) => ({ icon: 'book', label: w.title, href: `#/wiki/${w.id}`, on: w === page }))]), { search: 'Search page names' });
  },
  team() {
    const grp = (side, t) => [{ sep: t }, ...S.team.filter((p) => p.side === side).map((p) => ({ icon: 'team', label: p.name, n: p.role, key: p.id, on: p.id === ME() }))];
    side2('Team', [...grp('store', 'Good + Natural'), ...grp('team', 'Your marketing team')]);
    s2on((id) => editPerson(id));
  },
};
SIDE.campaign = SIDE.campaigns; SIDE.vendor = (s) => SIDE.vendors(s); SIDE.master = () => SIDE.vendors('master'); SIDE.home = SIDE.today; SIDE.content = SIDE.calendar;

// Calendar: months to jump between, and the content-type key as the filter
function calSide(m) {
  const on = layersOn(), used = new Set(S.items.map(ctype)), cur = m || defaultMonth();
  const mode = (location.hash.match(/^#\/calendar\/(month|list|board)/) || [])[1] || (innerWidth < 760 ? 'list' : 'month');
  side2('Calendar', [{ sep: 'Months' }, ...monthsSpan().map((x) => ({ icon: 'cal', label: monthLabel(x), n: S.items.filter((i) => ym(i.date) === x && on.includes(ctype(i))).length, href: `#/calendar/${mode}/${x}`, on: x === cur, title: themeOf(x) })),
    ...Object.entries(CH).flatMap(([ck, c]) => { const ks = Object.keys(TYPES).filter((k) => TYPES[k][1] === ck && used.has(k)); return ks.length ? [{ sep: c.label }, ...ks.map((k) => ({ dot: on.includes(k) ? c.c : 'transparent', label: TYPES[k][0], n: S.items.filter((i) => ctype(i) === k).length, key: 'layer:' + k, off: !on.includes(k), pressed: on.includes(k) }))] : []; })],
  { foot: on.length < Object.keys(TYPES).length ? '<button class="s2fr lnk" data-s2="all"><span class="s2t">Show every type</span></button>' : '<p class="hint s2note">Click a type to hide or show it.</p>' });
  s2on((k) => { let o = layersOn(); if (k === 'all') o = Object.keys(TYPES); else { const t = k.slice(6); o = o.includes(t) ? o.filter((x) => x !== t) : [...o, t]; } setLayers(o); rerender(); });
}
// Reports and Settings: the page's own headings, to jump to
function jumpSide(title, sel) {
  const hs = $$('#view ' + sel); hs.forEach((h, i) => (h.dataset.j = i));
  side2(title, [{ sep: 'On this page' }, ...hs.map((h, i) => ({ icon: 'right', label: h.textContent.trim(), key: i }))]);
  s2on((i) => $(`#view [data-j="${i}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
}
