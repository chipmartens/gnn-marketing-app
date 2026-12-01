// Campaigns, Email + blog, Drive, Wiki.

// ---------- Campaigns: the 2027 campaign set from the Master, each tied to its months, sponsors and every piece
const campOf = (it) => it.theme.replace(/ \(.*\)$/, '');
const listAnd = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
function CAMPS() {
  const C = window.SEED.campaigns, out = [];
  C.forEach((name, m) => { let c = out.find((x) => x.name === name); if (!c) out.push(c = { name, months: [] }); c.months.push(m); });
  for (const c of out) {
    c.when = listAnd(c.months.map((m) => MONTHS[m])) + ' 2027';
    c.sponsor = (S.master['L' + c.months[0]] || []).filter(Boolean)[0] || '';
    c.partners = [...new Set(c.months.flatMap((m) => (S.master['P' + m] || []).filter(Boolean)))];
    c.spots = window.SEED.spots.filter((s) => !'LP'.includes(s.code)).flatMap((s) => c.months.flatMap((m) => (S.master[s.code + m] || []).filter(Boolean).map((n) => ({ s, m, n }))));
    c.items = S.items.filter((i) => campOf(i) === c.name).sort((a, b) => a.date.localeCompare(b.date));
  }
  return out;
}
const doneSt = (i) => ['Approved', 'Scheduled', 'Live'].includes(i.status);
const vlink = (n) => { const x = S.vendors.find((v) => v.name === n); return x ? `<a href="#/vendor/${slug(n)}">${esc(n)}</a>` : esc(n); };
VIEWS.campaigns = (v) => {
  const cs = CAMPS();
  v.innerHTML = vh('Campaigns') + `<div class="scroll"><p class="lead2 pad">Eight campaigns in 2027. Each one ties its months, its sponsors and every piece together.</p>
    ${cs.map((c) => { const d = c.items.filter(doneSt).length; return `<a class="row camprow" href="#/campaign/${slug(c.name)}"><span class="vav ghost">${ico('flag')}</span>
      <span class="tn"><b>${esc(c.name)}</b><span>${esc(c.when)}</span></span>
      <span class="meta"><span>${c.sponsor ? 'Featured: ' + esc(c.sponsor) : '<span class="muted">No Featured Sponsor yet</span>'}</span>
        <span>${c.items.length ? `${c.items.length} pieces` : '<span class="muted">Pieces not planned yet</span>'}</span>${c.items.length ? `<span class="minibar" title="${d} of ${c.items.length} approved or later"><i style="width:${(d / c.items.length) * 100}%"></i></span>` : ''}</span></a>`; }).join('')}</div>`;
};
VIEWS.campaign = (v, s) => {
  const c = CAMPS().find((x) => slug(x.name) === s);
  if (!c) { v.innerHTML = vh('Campaigns') + empty('flag', 'No campaign by that name', 'Go back to the list.', '<a class="btn" href="#/campaigns">All campaigns</a>'); return; }
  const I2 = c.items, n = (f) => I2.filter(f).length;
  const byCh = Object.keys(CH).map((k) => [k, n((i) => i.ch === k)]).filter(([, x]) => x), mx = Math.max(1, ...byCh.map(([, x]) => x));
  const groups = Object.keys(TYPES).map((k) => [k, I2.filter((i) => ctype(i) === k)]).filter(([, a]) => a.length);
  v.innerHTML = vh(`<a class="crumb" href="#/campaigns">Campaigns</a><span class="sep">›</span>${esc(c.name)}`) + `<div class="scroll"><div class="dash">
    <div class="camph"><h1>${esc(c.name)}</h1><div class="sub"><span class="mchips">${c.months.map((m) => `<span class="mchip">${MONTHS[m]}</span>`).join('')}</span></div></div>
    <div class="kpis rk dk"><div><b>${I2.length}</b><span>pieces</span></div><div><b>${n(doneSt)}</b><span>approved, scheduled or live</span></div>
      <div><b>${n((i) => i.status === 'With Leane')}</b><span>waiting on the store</span></div><div><b>${n((i) => i.status === 'Changes asked')}</b><span>changes asked</span></div></div>
    <div class="rgrid">
      <section class="rcard"><h3>Sponsors</h3><p class="rs">From the 2027 Master. Only signed brands are booked.</p>
        <div class="lg"><span><b>Featured Sponsor</b></span><span>${c.sponsor ? vlink(c.sponsor) : '<span class="muted">Open</span>'}</span></div>
        <div class="lg"><span><b>Campaign Partners</b></span><span>${c.partners.length ? c.partners.map(vlink).join(', ') : '<span class="muted">Open</span>'}</span></div>
        ${c.spots.length ? c.spots.map(({ s: p, m, n: nm }) => `<div class="lg"><span>${esc(p.name)}, ${MONTHS[m]}</span><span>${vlink(nm)}</span></div>`).join('') : '<p class="muted">No other spots booked in these months yet.</p>'}
        <p class="hint"><a href="#/vendors/master">Open the 2027 Master</a> to book a spot.</p></section>
      <section class="rcard"><h3>Campaign performance</h3><p class="rs">What the campaign is putting out, by channel.</p>
        ${byCh.length ? byCh.map(([k, x]) => `<div class="rbar"><span>${CH[k].label}</span><i style="width:${(x / mx) * 100}%;background:${CH[k].c}"></i><b>${x}</b></div>`).join('') : '<p class="muted">Nothing planned yet.</p>'}
        <div class="conn"><span class="st s-draft">Not connected</span><div><b>Reach, opens and sales</b><span>Show here once Instagram + Facebook, Marsello and Google are connected. No numbers until then.</span></div></div></section>
    </div>
    <div class="cpieces"><h2 class="h2">Every piece<span class="c2">${I2.length}</span></h2>
      ${I2.length ? groups.map(([k, a]) => `<h3 class="h3">${TYPES[k][0]}<span class="c2">${a.length}</span></h3><div class="ctiles">${a.map(creativeTile).join('')}</div>`).join('')
        : `<p class="muted">The pieces for ${esc(c.name)} are planned with that quarter's calendar. They show here, and in the Calendar, as soon as they are.</p>`}</div>
  </div></div>`;
};

// ---------- Email + blog: both run in Marsello (through Lightspeed and the store's site). The app holds the plan and the copy.
VIEWS.mail = (v, tab = 'plan') => {
  if (!['plan', 'results'].includes(tab)) tab = 'plan';
  const its = S.items.filter((i) => i.ch === 'email' || i.ch === 'blog').sort((a, b) => a.date.localeCompare(b.date));
  const head = vh('Email + blog', '', tabsHtml([['#/mail', 'Plan', 'list'], ['#/mail/results', 'Results', 'chart']], tab === 'plan' ? '#/mail' : '#/mail/results'));
  const marsello = `<div class="conn mconn"><span class="st s-draft">Not connected</span><div><b>Marsello</b><span>Emails are built and sent in Marsello, and blog posts are published there to the store's site. This app holds the plan and the copy.</span></div></div>`;
  if (tab === 'results') {
    v.innerHTML = head + `<div class="scroll"><div class="dash"><div class="rgrid">
      <section class="rcard"><h3>Email results</h3><p class="rs">${its.filter((i) => i.ch === 'email').length} emails in the Q1 plan.</p>${marsello}
        <p class="rs">Once Marsello is connected, each email shows:</p><ul class="will"><li>Opens</li><li>Clicks</li><li>Sales from the email, through Lightspeed</li></ul></section>
      <section class="rcard"><h3>Blog results</h3><p class="rs">${its.filter((i) => i.ch === 'blog').length} blog posts in the Q1 plan.</p>
        <p class="rs">Once Marsello is connected, each post shows:</p><ul class="will"><li>Views</li></ul><p class="muted">No numbers are shown until then.</p></section>
    </div></div></div>`;
    return;
  }
  const months = [...new Set(its.map((i) => ym(i.date)))];
  v.innerHTML = head + `<div class="scroll">${marsello.replace('mconn', 'mconn pad2')}
    ${months.map((m) => { const mi = its.filter((i) => ym(i.date) === m); return `<div class="gh"><b>${monthLabel(m)}</b><span class="c">${mi.length}</span>${themeOf(m) ? `<span class="muted ghn">${esc(themeOf(m))}</span>` : ''}</div>` +
      mi.map((it) => `<div class="row crow">${tyLbl(it)}<a class="ttl" href="#/item/${it.id}" title="${esc(it.what)}">${esc(cleanWhat(it))}</a>
        <span class="meta"><span class="ty">${esc(it.ch === 'email' ? it.type : 'Blog post')}</span><span>${fmt(it.date, { weekday: 'short', month: 'short', day: 'numeric' })}</span><button class="stbtn" data-st="${it.id}" aria-label="Status: ${esc(it.status)}. Change">${stTag(it.status)}</button></span></div>`).join(''); }).join('')}
    <p class="hint pad">Open a piece to read the copy, approve it or ask for changes.</p></div>`;
  $('.scroll', v).onclick = (e) => { const b = e.target.closest('[data-st]'); if (b) statusMenu(b, S.items.find((i) => i.id === b.dataset.st)); };
};

// ---------- Drive: the folder shared with the store in SharePoint, by vendor, plus the store's own folders.
// ponytail: static links; folder names from a SharePoint folder search on 2026-12-01 (the Q1 folder is "2027 Q1 Content"); with hosting, list files live through Graph instead
const SHARE = ['Sales', '5. Customer Files', 'Good + Natural', 'Shared with Good + Natural'];
const spUrl = (...p) => 'https://mode40.sharepoint.com/sites/mode40-SalesandMarketing/Shared%20Documents/' + [...SHARE, ...p].map(encodeURIComponent).join('/');
const VENDOR_FOLDERS = ['CanPrev', 'Innotech', 'Living Alchemy', 'Natural Factors', 'PureSource', 'Purity Life'];
const driveFolder = (name) => VENDOR_FOLDERS.includes(name) ? spUrl('03 Vendors', '2027', name) : '';
const GN_FOLDERS = [
  ['01 Proposal', 'The proposal', ['01 Proposal']], ['02 Strategy', 'The marketing strategy', ['02 Strategy']],
  ['Q1 2027 content', 'Every Q1 post, email and blog post, grouped by type', ['04 Content', '2027 Q1 Content']],
  ['Partner program', 'The 2027 program for all vendors', ['03 Vendors', '2027', '_General']],
];
VIEWS.drive = (v) => {
  const frow = (name, sub, url) => `<a class="row drow" href="${esc(url)}" target="_blank" rel="noopener"><span class="vav ghost">${ico('folder')}</span><span class="tn"><b>${esc(name)}</b><span>${esc(sub)}</span></span><span class="meta"><span>Open ${ico('ext')}</span></span></a>`;
  const vs = [...S.vendors].sort((a, b) => b.signed - a.signed || a.name.localeCompare(b.name));
  v.innerHTML = vh('Drive') + `<div class="scroll">
    <div class="note tnote">${ico('info')}<span>Folders open in SharePoint. Sign in with the email the folder was shared with. Files are view only.</span></div>
    <div class="gh"><b>Good + Natural</b><span class="c">${GN_FOLDERS.length + 1}</span></div>
    ${GN_FOLDERS.map(([n, s, p]) => frow(n, s, spUrl(...p))).join('')}
    <div class="row drow off"><span class="vav ghost">${ico('folder')}</span><span class="tn"><b>Good + Natural brand</b><span>Logos, photos and templates not tied to a vendor</span></span><span class="meta"><span class="st s-draft">Not set up yet</span></span></div>
    <div class="gh"><b>By vendor</b><span class="c">${VENDOR_FOLDERS.length}</span><span class="muted ghn">A brand without a folder has nothing shared yet</span></div>
    ${vs.map((x) => driveFolder(x.name) ? frow(x.name, x.signed ? 'Signed for 2027' : 'Placeholder · proposal files', driveFolder(x.name))
      : `<div class="row drow off"><span class="vav">${initials(x.name)}</span><span class="tn"><b>${esc(x.name)}</b><span>${x.signed ? 'Signed for 2027' : 'Placeholder'}</span></span><span class="meta"><span class="muted">No folder yet</span></span></div>`).join('')}
  </div>`;
};

// ---------- Wiki: the store's playbook, seeded from the marketing system
VIEWS.wiki = (v, id) => {
  v.innerHTML = vh('Wiki') + '<div class="scroll"><div class="skel"></div></div>';
  wikiDocs().then((W) => {
    if (!$('#view').contains(v) || !location.hash.startsWith('#/wiki')) return;
    const page = W.find((w) => w.id === id) || W.find((w) => /^readme/.test(w.id)) || W[0];
    if (!page) { v.innerHTML = vh('Wiki') + empty('book', 'The wiki did not load', 'Reload the page to try again.'); return; }
    const folders = [...new Set(W.map((w) => w.folder))];
    v.innerHTML = vh(id ? `<a class="crumb" href="#/wiki">Wiki</a><span class="sep">›</span>${esc(page.title)}` : 'Wiki') + `<div class="wkl">
      <nav class="wkn" aria-label="Wiki pages"><input class="sin" id="wq" type="search" placeholder="Search the wiki" aria-label="Search the wiki">
        <details class="wkd" ${innerWidth >= 760 ? 'open' : ''}><summary>All pages (${W.length})</summary><div id="wlist">${folders.map((f) => `<div class="wkf" data-f><span class="sec">${esc(f)}</span>${W.filter((w) => w.folder === f).map((w) => `<a class="nv${w === page ? ' on' : ''}" href="#/wiki/${w.id}" data-t="${esc((w.title + ' ' + w.body).toLowerCase())}">${esc(w.title)}</a>`).join('')}</div>`).join('')}</div></details></nav>
      <article class="wkp"><div class="wiki">${md(page.body)}</div><p class="hint">From the store's marketing system. To change a page, ask the team.</p></article></div>`;
    $('#wq', v).oninput = (e) => { const q = e.target.value.trim().toLowerCase(); $$('#wlist .nv', v).forEach((a) => (a.hidden = !!q && !a.dataset.t.includes(q))); $$('#wlist .wkf', v).forEach((f) => (f.hidden = $$('.nv', f).every((a) => a.hidden))); if (q) $('.wkd', v).open = true; };
  });
};
