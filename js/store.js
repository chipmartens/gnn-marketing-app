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
  const cs = CAMPS(), now = today().slice(0, 7);
  const mon = (c) => c.months.map((m) => MONTHS[m].slice(0, 3)).join(' and ');
  const isNow = (c) => c.months.some((m) => `2027-${pad(m + 1)}` === now);
  v.innerHTML = vh('Campaigns') + `<div class="scroll"><div class="vtab ctab" role="table" aria-label="Campaigns">
    <div class="vth" role="row"><span role="columnheader">Campaign</span><span role="columnheader">Months</span><span role="columnheader">Featured Sponsor</span><span role="columnheader">Partners</span><span role="columnheader" class="r">Pieces</span><span role="columnheader">Approved</span></div>
    ${cs.map((c) => { const d = c.items.filter(doneSt).length, n = c.items.length; return `<a class="vtr${n ? '' : ' ph'}" role="row" href="#/campaign/${slug(c.name)}">
      <span class="vn" role="cell"><span class="vav ghost">${ico('flag')}</span><b>${esc(c.name)}</b>${isNow(c) ? '<span class="st s-sched">Now</span>' : ''}</span>
      <span role="cell">${mon(c)}</span>
      <span role="cell">${c.sponsor ? esc(c.sponsor) : '<span class="muted">Open</span>'}</span>
      <span role="cell">${c.partners.length ? esc(c.partners.join(', ')) : '<span class="muted">Open</span>'}</span>
      <span role="cell" class="r${n ? '' : ' muted'}">${n || 'Not planned'}</span>
      <span role="cell">${n ? `<span class="minibar" title="${d} of ${n} approved or later"><i style="width:${(d / n) * 100}%"></i></span><span class="pct">${d} of ${n}</span>` : '<span class="muted">Planned with its quarter</span>'}</span></a>`; }).join('')}
  </div><p class="hint pad">Sponsors come from the 2027 Master. Pieces show once that quarter's calendar is planned.</p></div>`;
};
// a campaign page should feel taken care of (Chip 2026-12-01): status line, the campaign across its weeks, the why,
// what is done, what is next, the small asks, partners, results. Every number comes from the data; nothing is estimated except "about N minutes".
VIEWS.campaign = (v, s) => {
  const c = CAMPS().find((x) => slug(x.name) === s);
  if (!c) { v.innerHTML = vh('Campaigns') + empty('flag', 'No campaign by that name', 'Go back to the list.', '<a class="btn" href="#/campaigns">All campaigns</a>'); return; }
  const I2 = c.items, t = today(), out = I2.filter((i) => i.status === 'Live');
  const next = I2.filter((i) => i.date >= t && i.status !== 'Live' && forVendor(i)); // what customers see next; hand-offs and shoot lists stay out of the headline
  const asks = asksFor(I2).sort((x, y) => x.date.localeCompare(y.date));
  const soon = next.filter((i) => i.date <= addDays(t, 7) && !doneSt(i)); // goes out within a week and is not approved yet: not "on track"
  const late = I2.filter((i) => i.date < t && i.status !== 'Live'), wr = I2.filter((i) => i.status !== 'Changes asked').length; // moved past its date; written (a piece with changes asked is being reworked)
  const br = (window.SEED.briefs || {})[c.name] || {};
  const part = (k, h) => br[k] && br[k] !== 'GAP' ? `<section class="bpart"><h3>${h}</h3>${Array.isArray(br[k]) ? `<ul>${br[k].map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : `<p>${esc(br[k])}</p>`}</section>` : '';
  const brief = part('why', 'Why we run it') + part('unique', 'What makes it different') + part('who', 'Who it is for') + part('say', 'How to talk about it');
  const when = (i) => fmt(i.date, { weekday: 'short', month: 'short', day: 'numeric' });
  const line = !I2.length ? `${esc(c.name)} runs ${esc(c.when)}. The team writes it ahead of that quarter, and nothing needs you yet.`
    : `${late.length ? `${esc(c.name)}: ${late.length === 1 ? 'one piece has moved past its date' : late.length + ' pieces have moved past their dates'}, and the team is on it.` : soon.length ? `${esc(c.name)}: ${soon.length === 1 ? 'one piece goes' : soon.length + ' pieces go'} out in the next week, and the team is finishing ${soon.length === 1 ? 'it' : 'them'}.` : `${esc(c.name)} is on track.`} ${wr === I2.length ? `All ${I2.length} pieces are written.` : `${wr} of ${I2.length} pieces are written, and the team is reworking the rest.`}${next[0] ? ` Next out: ${esc(cleanWhat(next[0]))}, ${when(next[0])}.` : ''} ${askLine(asks.length)}`;
  // the campaign across its weeks: one dot per piece
  const weeks = []; if (I2.length) for (let w = monday(I2[0].date); w <= I2.at(-1).date; w = addDays(w, 7)) weeks.push(w);
  const dcls = (i) => i.status === 'Live' ? 'd-out' : doneSt(i) ? 'd-ok' : 'd-wr', dword = (i) => i.status === 'Live' ? 'out' : doneSt(i) ? 'approved' : 'written';
  const timeline = weeks.length ? `<section class="csec"><h2>The campaign, week by week</h2>
    <div class="tlw" id="tlw">${weeks.map((w) => { const mine = I2.filter((i) => i.date >= w && i.date <= addDays(w, 6)); return `<div class="tlc${monday(t) === w ? ' now' : ''}"><span class="tll">${fmt(w)}</span><div class="tld">${mine.map((i) => `<a class="dt ${dcls(i)}" href="#/item/${i.id}" title="${esc(TSHORT[ctype(i)] + ': ' + cleanWhat(i) + ' · ' + when(i) + ' · ' + dword(i))}" aria-label="${esc(TSHORT[ctype(i)] + ', ' + when(i) + ', ' + dword(i) + ': ' + cleanWhat(i))}"></a>`).join('')}</div><span class="tln">${mine.length}<span class="sr"> piece${mine.length === 1 ? '' : 's'}</span></span></div>`; }).join('')}</div>
    <p class="tlk"><span><i class="dt d-wr"></i>Written</span><span><i class="dt d-ok"></i>Approved</span><span><i class="dt d-out"></i>Out</span><span class="muted">Each dot is one piece. Click one to read it.</span></p></section>` : '';
  const doneTiles = I2.length ? `<section class="csec"><h2>Written for you<span class="c2">${I2.length} pieces</span></h2>
    <div class="ctiles">${I2.slice(0, 8).map(creativeTile).join('')}</div>
    ${I2.length > 8 ? `<details class="cmore"><summary>See all ${I2.length} pieces</summary><div class="ctiles">${I2.slice(8).map(creativeTile).join('')}</div></details>` : ''}
    <p class="hint">Each frame fills in with the finished graphic or photo as it is made.</p></section>` : '';
  const coming = next.length ? `<section class="csec"><h2>Coming up</h2>${next.slice(0, 3).map((i) => `<a class="row crow" href="#/item/${i.id}"><span class="apd">${when(i)}</span>${tyLbl(i)}<span class="ttl">${esc(cleanWhat(i))}</span><span class="meta"><span class="muted">${whoHas(i)}</span></span></a>`).join('')}</section>` : '';
  const needs = I2.length ? `<section class="csec"><h2>Needs you</h2>${asks.length ? asks.slice(0, 3).map((i) => `<a class="row crow" href="#/item/${i.id}"><span class="apd">${when(i)}</span><span class="ttl">${esc(i.status === 'With Leane' ? `Approve: ${cleanWhat(i)}${needsAnswer(i) && !i.answered ? ` (answer needed: ${blanks(i).join('; ')})` : ''}` : `Answer: ${blanks(i).join('; ')}`)}</span><span class="meta"><span class="muted">${mins(1)}</span></span></a>`).join('')
    + (asks.length > 3 ? `<p class="hint">${asks.length - 3} more can wait. <a href="#/approvals">See them in Approvals</a></p>` : '') : `<div class="calm">${ico('check')}<span>Nothing needs you for this campaign right now.</span></div>`}</section>` : '';
  const names = c.partners.filter((n, i, arr) => n && n !== 'Good + Natural' && n !== c.sponsor && arr.indexOf(n) === i);
  const madeFor = (n) => { const k = I2.filter((i) => itemVendors(i).includes(n)).length; return k ? `${k} piece${k === 1 ? '' : 's'} written for them` : ''; };
  const partners = `<section class="csec"><h2>Partners</h2>
    <div class="lg"><span><b>Featured Sponsor</b></span><span>${c.sponsor ? `${vlink(c.sponsor)}${c.sponsor !== 'Good + Natural' && madeFor(c.sponsor) ? ` <span class="muted">· ${madeFor(c.sponsor)}</span>` : ''}` : '<span class="muted">Not booked yet</span>'}</span></div>
    ${names.map((n) => `<div class="lg"><span>${vlink(n)}</span><span class="muted">${madeFor(n) || 'Campaign Partner'}</span></div>`).join('')}
    ${c.partners.length ? '' : '<div class="lg"><span><b>Campaign Partners</b></span><span class="muted">Not booked yet</span></div>'}</section>`;
  const results = I2.length ? `<section class="csec"><h2>Results</h2><div class="lg"><span>${out.length ? `${out.length} piece${out.length === 1 ? '' : 's'} out so far.` : `Nothing has gone out yet.${next[0] ? ` The next piece goes out ${when(next[0])}.` : ''}`}</span></div>
    <p class="hint">Reach, opens and sales show here once Instagram + Facebook, Marsello and Google are connected.</p></section>` : '';
  v.innerHTML = vh(`<a class="crumb" href="#/campaigns">Campaigns</a><span class="sep">›</span>${esc(c.name)}`) + `<div class="scroll"><div class="cbrief">
    <h1>${esc(c.name)}</h1><p class="cfacts">${esc(c.when)}</p>
    ${statusLine(line)}${timeline}${needs}
    ${brief ? `<section class="csec"><h2>The story</h2><div class="bgrid">${brief}</div></section>` : `<div class="note tnote">${ico('info')}<span>The team writes the story for this campaign ahead of that quarter.</span></div>`}
    ${doneTiles}${coming}${partners}${results}
  </div></div>`;
  if ($('#tlw', v)) peekOn($('#tlw', v));
};

// ---------- Content: every piece, by content type (the type list is the secondary sidebar); a row opens the piece's own page
VIEWS.content = (v, k) => {
  if (!TYPES[k]) k = '';
  const its = S.items.filter((i) => !k || ctype(i) === k).sort((a, b) => a.date.localeCompare(b.date));
  const months = [...new Set(its.map((i) => ym(i.date)))];
  const marsello = k === 'email' || k === 'blog' ? `<div class="conn mconn pad2"><span class="st s-draft">Not connected</span><div><b>Marsello</b><span>${k === 'email' ? 'Emails are built and sent' : 'Blog posts are published to the store site'} in Marsello. This app holds the plan and the copy. Results (${k === 'email' ? 'opens, clicks and sales' : 'views'}) show here once Marsello is connected.</span></div></div>` : '';
  v.innerHTML = vh(k ? `<a class="crumb" href="#/content">Content</a><span class="sep">›</span>${TYPES[k][0]}` : 'Content') + `<div class="scroll" id="ctl">${its.length ? `<div class="slw">${statusLine(`${k ? TYPES[k][0] + ': ' : ''}${its.filter((i) => i.status !== 'Changes asked').length} ${k ? '' : 'pieces '}written through ${monthLabel(months.at(-1))}. ${askLine(asksFor(its).length)}${(() => { const nx = its.find((i) => i.date >= today() && i.status !== 'Live' && forVendor(i)); return nx ? ` Next out: ${fmt(nx.date, { weekday: 'short', month: 'short', day: 'numeric' })}.` : ''; })()}`)}</div>` : ''}${marsello}
    ${months.map((m) => { const mi = its.filter((i) => ym(i.date) === m); return `<div class="gh"><b>${monthLabel(m)}</b><span class="c">${mi.length}</span>${themeOf(m) ? `<span class="muted ghn">${esc(themeOf(m))}</span>` : ''}</div>` +
      mi.map((it) => `<div class="row crow aprow"><span class="apd">${fmt(it.date, { weekday: 'short', month: 'short', day: 'numeric' })}</span>${k ? '' : tyLbl(it)}<a class="ttl" href="#/item/${it.id}" title="${esc(it.what)}">${esc(cleanWhat(it))}</a>
        <span class="meta">${it.vendor ? `<span class="vn">${esc(vendLine(it))}</span>` : ''}<button class="stbtn" data-st="${it.id}" aria-label="Status: ${esc(it.status)}. Change">${needsAnswer(it) && !it.answered && it.status !== 'Live' ? '<span class="st s-review">Needs your answer</span>' : stTag(it.status)}</button></span></div>`).join(''); }).join('') || empty('list', 'Nothing of this type yet', 'Pick another type on the left.')}
  </div>`;
  $('#ctl', v).onclick = (e) => { const b = e.target.closest('[data-st]'); if (b) statusMenu(b, S.items.find((i) => i.id === b.dataset.st)); };
};
VIEWS.mail = (v, tab) => VIEWS.content(v, 'email'); // v2 links: Email + blog lives in Content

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
  ['Good + Natural brand', 'Logos, photos and templates not tied to a vendor', ['05 Good + Natural brand']],
];
VIEWS.drive = (v) => {
  const frow = (name, sub, url) => `<a class="row drow" href="${esc(url)}" target="_blank" rel="noopener"><span class="vav ghost">${ico('folder')}</span><span class="tn"><b>${esc(name)}</b><span>${esc(sub)}</span></span><span class="meta"><span>Open ${ico('ext')}</span></span></a>`;
  const vs = [...S.vendors].sort((a, b) => b.signed - a.signed || a.name.localeCompare(b.name));
  v.innerHTML = vh('Drive') + `<div class="scroll">
    <div class="note tnote">${ico('info')}<span>Folders open in SharePoint. Sign in with the email the folder was shared with. Files are view only.</span></div>
    <div class="gh"><b>Good + Natural</b><span class="c">${GN_FOLDERS.length}</span></div>
    ${GN_FOLDERS.map(([n, s, p]) => frow(n, s, spUrl(...p))).join('')}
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
