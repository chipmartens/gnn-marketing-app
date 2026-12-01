// Today (one card at a time, Company OS "Next up"), This week (seven days as a list), Helper (Company OS "Agent", answering from the app's own data).

// ---------- what needs the store today
let laterKeys = []; // "Later" puts a card at the back of the pile for this visit
let todayFront = ''; // a card picked in the secondary sidebar comes to the front
const weekOut = (n) => addDays(today(), n);
// the planning notes a piece still needs answered: [blanks] and "(to confirm)" lines
const blanks = (it) => [...new Set([...it.what.matchAll(/\[([^\]]+)\]|\(([^)]*confirm[^)]*)\)/gi)].map((m) => (m[1] || m[2]).trim()))];
function todayCards() {
  const t = today(), side = meSide(), out = [];
  const byDate = (a, b) => a.date.localeCompare(b.date);
  for (const it of S.items.filter((i) => i.status === 'With Leane').sort(byDate))
    out.push({ key: 'ap-' + it.id, eyebrow: side === 'team' ? 'Waiting on the store' : 'Ready for your yes', it,
      title: cleanWhat(it), sum: `${TYPES[ctype(it)][0]} · goes out ${fmt(it.date, { weekday: 'short', month: 'short', day: 'numeric' })}`, kind: side === 'team' ? 'open' : 'approve' });
  if (side === 'team') for (const it of S.items.filter((i) => i.status === 'Changes asked').sort(byDate))
    out.push({ key: 'ch-' + it.id, eyebrow: 'Changes asked', it, title: cleanWhat(it), sum: ([...it.log].reverse().find((l) => l.what.startsWith('Changes asked'))?.what || '').replace(/^Changes asked: /, ''), kind: 'open' });
  const carded = new Set(out.map((c) => c.it?.id));
  for (const it of S.items.filter((i) => needsAnswer(i) && !i.answered && !carded.has(i.id) && i.status !== 'Live' && i.date >= t && i.date <= weekOut(45)).sort(byDate))
    out.push({ key: 'an-' + it.id, eyebrow: 'Needs your answer', it, title: cleanWhat(it), sum: `Goes out ${fmt(it.date, { weekday: 'short', month: 'short', day: 'numeric' })}. Answer needed: ${blanks(it).join('; ')}`, kind: 'answer' });
  const lm = iso(new Date(parse(t).getFullYear(), parse(t).getMonth() - 1, 1)).slice(0, 7);
  for (const x of S.vendors.filter((v) => v.signed)) {
    const ran = itemsFor(x.name).some((i) => ym(i.date) === lm && forVendor(i)) || spotsFor(x.name).some(({ m }) => `2027-${pad(m + 1)}` === lm);
    if (ran && !S.statements.some((s) => s.vendor === x.name && s.month === lm))
      out.push({ key: `st-${slug(x.name)}-${lm}`, eyebrow: 'Statement due', title: `${x.name}: ${monthLabel(lm)} statement`, sum: 'Build the PDF and email it to the brand.', kind: 'vendor', x });
    if (!billTo(x)) out.push({ key: 'vc-' + slug(x.name), eyebrow: 'Vendor details missing', title: `Add a contact for ${x.name}`, sum: 'Statements need a name and an email to go to.', kind: 'vendor', x });
  }
  const pile = [...out.filter((c) => !laterKeys.includes(c.key)), ...laterKeys.map((k) => out.find((c) => c.key === k)).filter(Boolean)];
  const f = pile.findIndex((c) => c.key === todayFront);
  return f > 0 ? [pile[f], ...pile.slice(0, f), ...pile.slice(f + 1)] : pile;
}
VIEWS.today = (v) => {
  const cards = todayCards(), c = cards[0], behind = cards.length - 1;
  const acts = !c ? '' : c.kind === 'approve' ? `<button class="btn pri" data-do="approve">${ico('check')}Approve</button><button class="btn" data-do="changes">Ask for changes</button><a class="btn" href="#/item/${c.it.id}">Read it first</a>`
    : c.kind === 'answer' ? `<a class="btn pri" href="#/item/${c.it.id}">Answer it</a>`
    : c.kind === 'vendor' ? `<a class="btn pri" href="#/vendor/${slug(c.x.name)}">Open ${esc(c.x.name)}</a>`
    : `<a class="btn pri" href="#/item/${c.it.id}">Open it</a>`;
  const card = c ? `<div class="tdstack${behind ? ' deep' : ''}"><div class="tdc first"><div class="eyebrow">${esc(c.eyebrow)}</div>
      <div class="t1"><h3>${esc(c.title)}</h3>${c.it ? tyLbl(c.it) : ''}</div><p class="sum wrap">${esc(c.sum)}</p>
      <div class="acts">${acts}${behind ? '<div class="grow"></div><button class="q" data-do="later">Later</button>' : ''}</div></div></div>
      <p class="tdbehind">${behind ? `${behind} more ${behind === 1 ? 'card' : 'cards'} behind this one` : 'Last one today'}</p>`
    : `<div class="tdend"><h2>All caught up</h2><p>New cards land here when a post is ready for your yes or something needs an answer.</p><div class="acts"><a class="btn" href="#/week">See this week</a></div></div>`;
  const wk = S.items.filter((i) => i.date >= today() && i.date <= weekOut(6)).length;
  v.innerHTML = vh('Today') + `<div class="tday"><h1 class="hh">${greeting()}</h1>${card}
    <div class="tdfor"><a class="tdn" href="#/week">${ico('week')}<span>${wk ? `${wk} piece${wk === 1 ? '' : 's'} going out in the next seven days` : 'Nothing goes out in the next seven days'}</span>${ico('right')}</a></div></div>`;
  $$('[data-do]', v).forEach((b) => (b.onclick = () => {
    const d = b.dataset.do;
    if (d === 'later') { todayFront = ''; laterKeys = [...laterKeys.filter((k) => k !== c.key), c.key]; rerender(); }
    if (d === 'approve') changeStatus(c.it, 'Approved');
    if (d === 'changes') askChanges(c.it);
  }));
};

// ---------- This week: Monday to Sunday, every piece by day; drag a row to another day to move it
const monday = (s) => { const d = parse(s); return addDays(s, -((d.getDay() + 6) % 7)); };
VIEWS.week = (v, start) => {
  start = /^\d{4}-\d{2}-\d{2}$/.test(start || '') ? monday(start) : monday(today());
  const days = [...Array(7).keys()].map((k) => addDays(start, k)), end = days[6];
  const its = S.items.filter((i) => i.date >= start && i.date <= end).sort((a, b) => a.date.localeCompare(b.date) || a.ch.localeCompare(b.ch));
  const isNow = start === monday(today());
  const nextUp = !its.length && S.items.map((i) => i.date).filter((d) => d > end).sort()[0];
  v.innerHTML = vh(isNow ? 'This week' : `Week of ${fmt(start, { month: 'long', day: 'numeric' })}`, `<div class="mnav">
      <a class="ib" href="#/week/${addDays(start, -7)}" aria-label="Previous week">${ico('left')}</a>
      <span class="mlab">${fmt(start)} to ${fmt(end)}</span>
      <a class="ib" href="#/week/${addDays(start, 7)}" aria-label="Next week">${ico('right')}</a></div>${isNow ? '' : '<a class="btn sm" href="#/week">This week</a>'}`)
    + `<div class="scroll" id="wk">${nextUp ? `<div class="note tnote">${ico('info')}<span>Nothing planned this week. The next piece goes out ${fmt(nextUp, { weekday: 'long', month: 'long', day: 'numeric' })}. <a href="#/week/${monday(nextUp)}">Jump to that week</a></span></div>` : ''}
      ${days.map((d) => { const mine = its.filter((i) => i.date === d); return `<div class="wkday${d === today() ? ' now' : ''}" data-day="${d}">
        <div class="gh"><b>${fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}</b><span class="c">${mine.length}</span>${d === today() ? '<span class="st s-sched">Today</span>' : ''}</div>
        ${mine.map((it) => `<div class="row crow" draggable="true" data-id="${it.id}">${tyLbl(it)}<a class="ttl" href="#/item/${it.id}" title="${esc(it.what)}">${esc(cleanWhat(it))}</a>
          <span class="meta">${it.vendor ? `<span class="vn">${esc(vendLine(it))}</span>` : ''}<button class="stbtn" data-st="${it.id}" aria-label="Status: ${esc(it.status)}. Change">${stTag(it.status)}</button></span></div>`).join('') || '<p class="wkempty">Nothing planned</p>'}</div>`; }).join('')}
      <p class="hint pad">Drag a piece to another day to move it, or change its date on the piece.</p></div>`;
  const el = $('#wk', v);
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-st]'); if (b) statusMenu(b, S.items.find((i) => i.id === b.dataset.st)); });
  dnd(el, '.crow', '.wkday', (id, day) => moveItem(S.items.find((i) => i.id === id), day.dataset.day));
};

// ---------- Helper: answers from what is in the app. With hosting it calls Claude; until then it never guesses.
const HLOG = [];
let wikiP;
const wikiDocs = () => wikiP || (wikiP = new Promise((ok) => { const s = document.createElement('script'); s.src = 'js/wiki.js'; s.onload = () => ok(window.WIKI || []); s.onerror = () => ok([]); document.head.appendChild(s); }));
const li = (href, text, tail = '') => `<li><a href="${href}">${esc(text)}</a>${tail ? ` <span class="muted">${esc(tail)}</span>` : ''}</li>`;
async function helperAnswer(q) {
  const ql = q.toLowerCase(), words = ql.split(/[^a-z0-9+']+/).filter((w) => w.length > 2 && !['the', 'and', 'for', 'what', 'where', 'show', 'with', 'are', 'our', 'any', 'this', 'that', 'how', 'when', 'does', 'have', 'from'].includes(w));
  const has = (n) => new RegExp(`(^|[^a-z0-9])${n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(ql); // whole words only
  const x = S.vendors.find((v) => has(v.name));
  const camp = CAMPS().find((c) => has(c.name));
  if (/\b(file|files|folder|drive|sharepoint)\b/.test(ql)) {
    const f = x && driveFolder(x.name);
    return x ? (f ? `${esc(x.name)}'s files are in the shared Drive. <a href="${esc(f)}" target="_blank" rel="noopener">Open the folder</a>.` : `${esc(x.name)} has no folder in the shared Drive yet. <a href="#/drive">See every folder</a>.`)
      : `Everything shared with the store is in <a href="#/drive">Drive</a>: one folder per vendor, plus the proposal, strategy and the Q1 content.`;
  }
  if (x) {
    const its = itemsFor(x.name).sort((a, b) => a.date.localeCompare(b.date)), up = its.filter((i) => i.date >= today()).slice(0, 4), sp = spotsFor(x.name);
    return `<b>${esc(x.name)}</b>: ${x.signed ? `signed${x.tier ? ', Tier ' + esc(x.tier) : ''}${x.price ? ', ' + money(x.price) + ' for 2027' : ', amount to confirm'}` : 'a placeholder, not signed yet'}. ${its.length} piece${its.length === 1 ? '' : 's'} in the Q1 calendar, ${sp.length} spot${sp.length === 1 ? '' : 's'} on the 2027 Master.`
      + (sp.length ? `<ul>${sp.slice(0, 6).map(({ sp: p, m }) => `<li>${esc(p.name)}, ${MONTHS[m]}</li>`).join('')}</ul>` : '')
      + (up.length ? `Coming up:<ul>${up.map((i) => li(`#/item/${i.id}`, cleanWhat(i), fmt(i.date))).join('')}</ul>` : '') + `<a href="#/vendor/${slug(x.name)}">Open ${esc(x.name)}</a>`;
  }
  if (camp) return `<b>${esc(camp.name)}</b> runs ${esc(camp.when)}. ${camp.items.length ? `${camp.items.length} pieces planned so far.` : 'Its pieces are planned with that quarter\'s calendar.'} <a href="#/campaign/${slug(camp.name)}">Open the campaign</a>`;
  if (/\b(today|due|need|needs|approve|waiting|answer)\b/.test(ql)) {
    const cs = todayCards();
    return cs.length ? `${cs.length} thing${cs.length === 1 ? '' : 's'} on Today:<ul>${cs.slice(0, 6).map((c) => li(c.it ? `#/item/${c.it.id}` : `#/vendor/${slug(c.x.name)}`, c.title, c.eyebrow)).join('')}</ul><a href="#/today">Go through them one at a time</a>` : 'Nothing needs the store today. <a href="#/week">See this week</a>.';
  }
  if (/\bweek\b/.test(ql)) {
    const its = S.items.filter((i) => i.date >= today() && i.date <= weekOut(6)).sort((a, b) => a.date.localeCompare(b.date));
    return its.length ? `Going out in the next seven days:<ul>${its.map((i) => li(`#/item/${i.id}`, cleanWhat(i), `${dow(i.date)} · ${i.status}`)).join('')}</ul>` : 'Nothing goes out in the next seven days. <a href="#/week">Open This week</a> to look ahead.';
  }
  if (!words.length) return 'Ask about a post, a vendor, a campaign or a file. For example: "What does Natural Factors have in March?"';
  const score = (t) => words.reduce((n, w) => n + (t.toLowerCase().includes(w) ? 1 : 0), 0);
  const its = S.items.map((i) => [i, score(`${i.what} ${i.type} ${i.vendor} ${i.theme} ${TYPES[ctype(i)][0]}`)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1] || a[0].date.localeCompare(b[0].date)).slice(0, 5);
  const W = await wikiDocs(), ws = W.map((w) => [w, score(w.title) * 3 + Math.min(3, score(w.body))]).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (!its.length && !ws.length) return 'I could not find that in the app. Try a vendor, a campaign or a word from a post. Once the app is hosted, I can answer more.';
  return (its.length ? `In the calendar:<ul>${its.map(([i]) => li(`#/item/${i.id}`, cleanWhat(i), `${fmt(i.date)} · ${i.status}`)).join('')}</ul>` : '')
    + (ws.length ? `In the wiki:<ul>${ws.map(([w]) => li(`#/wiki/${w.id}`, w.title, w.folder)).join('')}</ul>` : '');
}
VIEWS.helper = (v) => {
  const starters = [['sun', 'What needs us today?', 'Posts to approve and answers needed'], ['week', 'What goes out this week?', 'Every piece, next seven days'], ['vend', 'What does Natural Factors have?', 'Spots, pieces and files for one brand'], ['folder', 'Where are the vendor files?', 'The shared Drive folders']];
  v.innerHTML = vh('Helper') + `<div class="agent${HLOG.length ? '' : ' home'}">
    <div class="hero">${ico('spark')}</div>
    <div class="thread"><div class="msgs" id="msgs" aria-live="polite">${HLOG.map((m) => m.me ? `<div class="m-me">${esc(m.me)}</div>` : `<div class="m-ai"><div class="who">${ico('spark')}Helper</div><div class="ans">${m.ai}</div></div>`).join('')}</div></div>
    <div class="composer"><textarea id="hq" rows="2" placeholder="Ask about a post, a vendor, a campaign or a file" aria-label="Ask Helper"></textarea>
      <div class="bar"><span class="muted hnote2">Answers from what is in this app. It never sends or publishes.</span><div class="grow"></div><button class="send" id="hgo" aria-label="Ask">${ico('send')}</button></div></div>
    <div class="starters"><div class="hd"><span>Try asking</span></div><div class="g">${starters.map(([i, q, d]) => `<button class="card" data-q="${esc(q)}">${ico(i)}<b>${esc(q)}</b><span>${esc(d)}</span></button>`).join('')}</div></div></div>`;
  const ask = async (q) => { q = q.trim(); if (!q) return; HLOG.push({ me: q }); HLOG.push({ ai: await helperAnswer(q) }); rerender(); setTimeout(() => { const t = $('.thread'); if (t) t.scrollTop = t.scrollHeight; $('#hq')?.focus(); }, 0); };
  $('#hgo', v).onclick = () => ask($('#hq', v).value);
  $('#hq', v).onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(e.target.value); } };
  $$('[data-q]', v).forEach((b) => (b.onclick = () => ask(b.dataset.q)));
  const t = $('.thread', v); if (t) t.scrollTop = t.scrollHeight;
};
