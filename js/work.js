// Approvals (where every piece of creative is, month by month) and Requests (anything the store needs from the team, sent to the design desk).

// ---------- Approvals: the store works through the content with the team one month at a time
const AP_ORDER = ['With Leane', 'Changes asked', 'Drafted', 'Approved', 'Scheduled', 'Live'];
const apLabel = (s) => ({ 'With Leane': meSide() === 'team' ? 'Waiting on the store' : 'Waiting on you', 'Changes asked': 'Changes asked: the team is on it', 'Drafted': 'Coming to you next', 'Approved': 'Approved', 'Scheduled': 'Scheduled', 'Live': 'Live' })[s];
const needsYou = (i) => i.status === 'With Leane' || (needsAnswer(i) && !i.answered && i.status !== 'Live');
const waitingCount = (m) => S.items.filter((i) => (!m || ym(i.date) === m) && needsYou(i)).length;
VIEWS.approvals = (v, mode, m) => {
  if (!['list', 'board'].includes(mode)) mode = 'list';
  const ms = monthsSpan(); if (!ms.includes(m)) m = defaultMonth();
  const i = ms.indexOf(m), its = S.items.filter((x) => ym(x.date) === m).sort((a, b) => a.date.localeCompare(b.date) || a.ch.localeCompare(b.ch));
  const done = its.filter(doneSt).length, wait = waitingCount(m);
  v.innerHTML = vh('Approvals', `<div class="mnav">
      <a class="ib" href="#/approvals/${mode}/${ms[i - 1] || m}" aria-label="Previous month" ${i > 0 ? '' : 'aria-disabled="true" tabindex="-1"'}>${ico('left')}</a>
      <span class="mlab">${monthLabel(m)}</span>
      <a class="ib" href="#/approvals/${mode}/${ms[i + 1] || m}" aria-label="Next month" ${i < ms.length - 1 ? '' : 'aria-disabled="true" tabindex="-1"'}>${ico('right')}</a></div>`,
    tabsHtml([[`#/approvals/list/${m}`, 'List', 'list'], [`#/approvals/board/${m}`, 'Board', 'board']], `#/approvals/${mode}/${m}`))
    + `<div class="apsum"><div><b>${monthLabel(m)}</b>${themeOf(m) ? ` · ${esc(themeOf(m))}` : ''}</div>
      <div class="apbar" title="${done} of ${its.length} approved or later"><i style="width:${its.length ? (done / its.length) * 100 : 0}%"></i></div>
      <span>${done} of ${its.length} approved or later</span>${wait ? `<span class="st s-review">${wait} need${wait === 1 ? 's' : ''} you</span>` : ''}</div>
    <div class="scroll" id="apb"></div>`;
  const el = $('#apb', v);
  if (mode === 'board') return boardView(el, m, its);
  const vend = todayCards().filter((c) => c.kind === 'vendor'); // statements due and missing contacts are not month pieces
  el.innerHTML = (vend.length ? `<div class="gh"><b>Vendor to-dos</b><span class="c">${vend.length}</span></div>` + vend.map((c) => `<a class="row crow" href="#/vendor/${slug(c.x.name)}"><span class="st s-review">${esc(c.eyebrow)}</span><span class="ttl">${esc(c.title)}</span><span class="meta"><span class="muted">${esc(c.sum)}</span></span></a>`).join('') : '') + AP_ORDER.map((s) => { const mine = its.filter((x) => x.status === s); return mine.length ? `<div class="gh"><b>${apLabel(s)}</b><span class="c">${mine.length}</span></div>` +
    mine.map((it) => `<div class="row crow aprow"><span class="apd">${fmt(it.date, { weekday: 'short', month: 'short', day: 'numeric' })}</span>${tyLbl(it)}<a class="ttl" href="#/item/${it.id}" title="${esc(it.what)}">${esc(cleanWhat(it))}</a>
      <span class="meta">${needsAnswer(it) && !it.answered ? '<span class="st s-review">Needs your answer</span>' : ''}${it.vendor ? `<span class="vn">${esc(vendLine(it))}</span>` : ''}<button class="stbtn" data-st="${it.id}" aria-label="Status: ${esc(it.status)}. Change">${stTag(it.status)}</button></span></div>`).join('') : ''; }).join('')
    + (its.length ? '' : empty('check', 'Nothing in this month', 'Pick another month.'))
    + '<p class="hint pad">Open a piece to read it, tweak it, approve it or ask for changes.</p>';
  el.onclick = (e) => { const b = e.target.closest('[data-st]'); if (b) statusMenu(b, S.items.find((x) => x.id === b.dataset.st)); };
};

// ---------- Requests: support, a new marketing idea, a document or proposal. Logged here, emailed to the design desk.
const DESK = 'assignmentdesk@chezkoop.ca';
const REQ_TYPES = ['New marketing request', 'Change to a post or piece', 'Document or proposal', 'Help with this app', 'Something else'];
const REQ_ST = { 'Email opened': 's-draft', 'Sent': 's-review', 'In progress': 's-sched', 'Done': 's-ok' };
VIEWS.requests = (v, show) => {
  const all = [...S.requests].reverse(), st = Object.keys(REQ_ST).find((s) => slug(s) === show);
  const rs = st ? all.filter((r) => r.status === st) : all;
  v.innerHTML = vh('Requests', `<button class="btn pri" id="newReq">${ico('plus')}New request</button>`) + `<div class="scroll">
    <div class="note tnote">${ico('info')}<span>Requests go to Cherry at the design desk. Each one opens an email to ${esc(DESK)}, ready for you to send, and stays here so you can see where it is.</span></div>
    ${rs.length ? rs.map((r) => `<div class="row rqrow"><span class="rqt"><b>${esc(r.title)}</b><span>${esc(r.type)}${r.due ? ` · needed by ${fmt(r.due, { month: 'short', day: 'numeric' })}` : ''}${r.by ? ` · ${esc(r.by)}` : ''} · ${fmt(iso(new Date(r.at)))}</span>${r.details ? `<span class="rqd">${esc(r.details)}</span>` : ''}${/^https?:\/\//i.test(r.link || '') ? `<a class="rql" href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.link)}</a>` : ''}</span>
      <span class="meta"><button class="btn sm" data-mail="${esc(r.id)}">${ico('mail')}Email again</button><button class="stbtn" data-rst="${esc(r.id)}" aria-label="Status: ${esc(r.status)}. Change"><span class="st ${REQ_ST[r.status] || ''}">${esc(r.status)}</span></button></span></div>`).join('')
      : empty('send', st ? `Nothing ${st.toLowerCase()}` : 'No requests yet', 'Need a new post, a change, a document or a hand with the app? Start a request and it goes to Cherry.', '<button class="btn pri" data-new>New request</button>')}
  </div>`;
  $('#newReq', v).onclick = newRequest;
  $('.scroll', v).onclick = (e) => {
    if (e.target.closest('[data-new]')) return newRequest();
    const m = e.target.closest('[data-mail]'); if (m) return mailRequest(S.requests.find((r) => r.id === m.dataset.mail));
    const b = e.target.closest('[data-rst]'); if (!b) return;
    const r = S.requests.find((x) => x.id === b.dataset.rst);
    menu(b, Object.keys(REQ_ST).map((s) => ({ label: s, on: s === r.status })), (o) => { const was = r.status; r.status = o.label; save(); rerender(); toast(`Marked ${o.label}`, () => { r.status = was; save(); rerender(); }); });
  };
};
function mailRequest(r) {
  const body = `${r.type}\n\n${r.title}\n\n${r.details || ''}${r.due ? `\n\nNeeded by: ${fmtY(r.due)}` : ''}${r.link ? `\n\nFile or link: ${r.link}` : ''}\n\n${r.by ? r.by.split(' ')[0] + '\n' : ''}Good + Natural`;
  location.href = mailHref(DESK, `?subject=${encodeURIComponent(`Good + Natural request: ${r.title}`)}&body=${encodeURIComponent(body)}`);
}
function newRequest() {
  const m = modal(`<div class="mh">New request<div class="grow"></div><button class="ib" data-close aria-label="Close">${ico('x')}</button></div>
    <div class="mb">${field('What kind of request?', `<select id="rqT">${REQ_TYPES.map((t) => `<option>${t}</option>`).join('')}</select>`)}
      ${field('What do you need?', '<input id="rqN" placeholder="e.g. A post for our Saturday sampling day">')}
      ${field('Details', '<textarea id="rqD" rows="4" placeholder="Anything that helps: dates, products, who it is for"></textarea>')}
      ${field('Needed by', '<input type="date" id="rqW">', 'Optional')}
      ${field('Link to a file or photo', '<input type="url" id="rqL" placeholder="https://">', 'Optional')}</div>
    <div class="mfoot2"><span class="hint">Opens an email to Cherry, ready to send.</span><div class="grow"></div><button class="btn" data-close>Cancel</button><button class="btn pri" id="rqGo">${ico('send')}Send to Cherry</button></div>`);
  $('#rqGo', m.el).onclick = () => {
    const title = $('#rqN', m.el).value.trim(), link = $('#rqL', m.el).value.trim();
    if (!title) { $('#rqN', m.el).focus(); return toast('Say what you need first.'); }
    if (link && !/^https?:\/\//i.test(link)) { $('#rqL', m.el).focus(); return toast('A link starts with https://'); }
    const r = { id: uid(), type: $('#rqT', m.el).value, title, details: $('#rqD', m.el).value.trim(), due: $('#rqW', m.el).value, link, by: meName(), at: new Date().toISOString(), status: 'Email opened' };
    S.requests.push(r); save(); m.close(); rerender();
    toast('Logged. Your email to Cherry is open: press Send, then mark it Sent here.');
    mailRequest(r);
  };
}
