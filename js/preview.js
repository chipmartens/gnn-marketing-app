// Preview: what the finished creative will look like, drawn from the piece's own copy (Chip 2026-12-07:
// "I'd like the app to visually SHOW what the creative will look like when previewing").
// Shown on the piece page and in the quick look. Store brand (css/slides.css tokens). No photo exists for a
// piece yet, so every image area is a labelled placeholder, never a stock or generated photo.
// [Blanks] the store fills in stay visible, highlighted.

I.img ??= '<rect x="2.5" y="3" width="11" height="10" rx="1.5"/><circle cx="6" cy="6.5" r="1.25"/><path d="m2.75 11.5 3.25-3 2.5 2.25 2-1.75 2.75 2.5"/>';
I.heart ??= '<path d="M8 13.25S2.5 10 2.5 6.25A2.75 2.75 0 0 1 8 5a2.75 2.75 0 0 1 5.5 1.25C13.5 10 8 13.25 8 13.25Z"/>';
I.copy ??= '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/>';
I.chat ??= '<path d="M13.5 7.75a5.25 5 0 0 1-7.6 4.5L2.5 13.5l1.25-3A5.25 5 0 1 1 13.5 7.75Z"/>';

const pvMark = (h) => h.replace(/\[[^\]<]+\]|\([^)<]*to (?:confirm|check)[^)<]*\)/gi, '<mark class="pv-blank">$&</mark>'); // on escaped text only
const pvB = (t) => pvMark(esc(t || '')); // escape, then mark the blanks
const pvSec = (src, re) => { const a = src.search(re); if (a < 0) return ''; const r = src.slice(a), n = r.slice(3).search(/^## /m); return n >= 0 ? r.slice(0, n + 3) : r; };
const pvField = (sec, label) => (sec.match(new RegExp(`\\*\\*${label}:?\\*\\*:?\\s*(.+)`, 'i')) || [])[1]?.trim() || '';
const pvQuote = (sec, label) => { // the "> " lines right under **Instagram** (or another label)
  const a = sec.search(new RegExp(`^\\*\\*${label}\\*\\*\\s*$`, 'm')); if (a < 0) return '';
  const out = []; for (const l of sec.slice(a).split('\n').slice(1)) { if (l.startsWith('>')) out.push(l.replace(/^>\s?/, '')); else if (out.length) break; }
  return out.join('\n');
};
// the copy docs were written three ways ("- Key: "v"", "> **Key:** v", "**Key:** v"); read any of them
const pvUnq = (v) => v.replace(/\*\*/g, '').trim().replace(/^"(.*)"(\s*\(.*\))?\.?$/, '$1$2').trim();
const pvGet = (block, key) => { const re = new RegExp(`^(?:[-*>]\\s*)*(?:\\*\\*)?${key}[^:*\\n]{0,24}:(?:\\*\\*)?\\s*(.+)$`, 'im'); const m = (block || '').match(re); return m ? pvUnq(m[1]) : ''; };
const pvList = (sec) => [...(sec || '').matchAll(/^\d+\.\s+(.+)$/gm)].map((m) => pvUnq(m[1]));
const pvBlocks = (sec) => (sec || '').split(/\n(?=\*\*[^*\n]+\*\*)/).slice(1).map((b) => { const m = b.match(/^\*\*([^*\n]+)\*\*/); return { title: m ? m[1].trim() : '', body: b }; });
const pvQ = (s) => (s.match(/"([^"]+)"/) || [])[1] || s; // first quoted line
const pvCut = (t, n) => t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t;
const pvPh = (label) => `<div class="pv-ph"><span>${ico('img')}${esc(label)}</span></div>`; // placeholder, never a fake photo
const pvHandle = `<div class="pv-hd"><span class="pv-av"><img src="img/logo-white.png" alt=""></span><div><b>goodandnatural</b><small>Steinbach, Manitoba</small></div></div>`;
const pvPhotoLabel = (fmt) => /packshot|product photo/i.test(fmt) ? 'Product photos from the brand' : /phone clip|store films/i.test(fmt) ? 'Clip the store films on the day' : /review card|by the team|by chez koop|brand colours/i.test(fmt) ? 'Graphic in the store colours' : 'Photo from the shoot day';

function pvCaption(text, tags, partner) {
  const t = (text || '').replace(/\n/g, ' '), cut = t.length > 125 ? t.slice(0, 125).replace(/\s\S*$/, '') : t;
  return `<div class="pv-cap">${partner ? '<div class="pv-pp">Paid partnership</div>' : ''}<b>goodandnatural</b> <span class="pv-short">${pvB(cut)}${cut !== t ? `… <button class="pv-more" type="button">more</button>` : ''}</span><span class="pv-full" hidden>${pvB(t)}${tags ? `<br><span class="pv-tags">${esc(tags)}</span>` : ''}</span></div>`;
}

const PV = {
  post(sec) {
    const fmt = pvField(sec, 'Format'), ig = pvQuote(sec, 'Instagram');
    return `<div class="pv-phone">${pvHandle}<div class="pv-sq">${pvPh(pvPhotoLabel(fmt))}</div><div class="pv-acts">${ico('heart')}${ico('chat')}${ico('send')}</div>${pvCaption(ig, pvField(sec, 'Hashtags'), /^partner post/i.test(ig))}</div>`;
  },
  carousel(sec) {
    const fmt = pvField(sec, 'Format'), ig = pvQuote(sec, 'Instagram');
    const n = Math.min(10, +(fmt.match(/(\d+)\s+(stills|cards|slides|photos)/i) || [])[1] || 0); // no count in the doc = no dots, never a guess
    const c1 = (fmt.match(/Card 1(?: text)?:\s*"([^"]+)"/i) || [])[1] || '';
    return `<div class="pv-phone">${pvHandle}<div class="pv-sq">${pvPh(pvPhotoLabel(fmt))}${c1 ? `<div class="pv-on">${pvB(c1)}</div>` : ''}${n ? `<span class="pv-count">1/${n}</span>` : ''}</div>
      ${n ? `<div class="pv-dots">${Array.from({ length: n }, (_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>` : ''}<div class="pv-acts">${ico('heart')}${ico('chat')}${ico('send')}</div>${pvCaption(ig, pvField(sec, 'Hashtags'), /^partner post/i.test(ig))}</div>`;
  },
  reel(sec) {
    const fmt = pvField(sec, 'Format'), ig = pvQuote(sec, 'Instagram'), on = pvField(sec, 'On-screen text');
    const first = on ? pvQ(on) : (ig.split('\n')[0] || '');
    return `<div class="pv-reel">${pvPh(pvPhotoLabel(fmt))}<div class="pv-on top">${pvB(first)}</div>
      <div class="pv-rfoot">${pvHandle}<div class="pv-rcap">${pvB(pvCut(ig.split('\n').find((l) => !/^partner post/i.test(l)) || '', 90))}</div></div><span class="pv-rl">Reel</span></div>`;
  },
  email(src) {
    const subj = (src.match(/## Subject line options\s+1\.\s*(.+)/) || [])[1] || '';
    const prev = pvField(src, 'Preview text');
    const body = pvSec(src, /^## The email/m).split('\n').slice(1);
    const blocks = []; let n = 0; const btn = ((body.join('\n').match(/\[Button:\s*((?:[^\[\]]|\[[^\]]*\])+)\]/) || [])[1] || '').trim();
    for (let l of body) { // headings and the first few paragraphs: enough to see the email's shape
      if (/^## /.test(l) || n > 9) break;
      if (/^\s*\**\[Button:(?:[^\[\]]|\[[^\]]*\])*\]\**\s*$/.test(l)) continue; // the button is drawn as a button below
      l = l.replace(/\s*\[Button:\s*((?:[^\[\]]|\[[^\]]*\])+)\](\s*\((links?|goes) to[^)]*\))?/g, ' $1').trim();
      if (/^### /.test(l)) { blocks.push(`<h4>${pvB(l.slice(4))}</h4>`); n++; }
      else if (/^[-*] /.test(l)) { blocks.push(`<p class="pv-li">${pvB(l.slice(2).replace(/\*\*/g, ''))}</p>`); n++; }
      else if (l.trim() && !/^\*[^*].*\*$/.test(l.trim())) { blocks.push(`<p>${pvB(l.replace(/\*\*/g, ''))}</p>`); n++; }
    }
    return `<div class="pv-mail"><div class="pv-inbox"><b>Good + Natural</b><span><b>${pvB(subj)}</b> · ${pvB(prev)}</span></div>
      <div class="pv-mbody"><div class="pv-mhead"><img src="img/logo-white.png" alt="Good + Natural"></div><div class="pv-mtext">${blocks.join('')}</div>
      ${btn ? `<div class="pv-btn">${pvB(btn)}</div>` : ''}<p class="pv-more-note">The preview shows the start of the email.</p><div class="pv-mfoot">Good + Natural · 116 Park Road West, Unit A, Steinbach · Unsubscribe</div></div></div>`;
  },
  blog(src) {
    const title = (src.match(/^# (.+)$/m) || [])[1] || '';
    const meta = (src.match(/\|\s*Meta description\s*\|\s*(.+?)\s*\|/) || [])[1] || '';
    const url = (src.match(/\|\s*Web address\s*\|\s*(.+?)\s*\|/) || [])[1] || '/blog';
    return `<div class="pv-blog"><div class="pv-wide">${pvPh('Photo from the shoot day')}</div><div class="pv-bt"><small>goodandnatural.ca${esc(url)}</small><h3>${pvB(title)}</h3><p>${pvB(meta)}</p><span class="pv-read">Read the article</span></div></div>`;
  },
  banner(src) {
    const sec = pvSec(src, /^## \d+\. Website banners/m); if (!sec) return '';
    let slides = [];
    const rows = sec.split('\n').filter((l) => /^\|/.test(l)).map((l) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
    if (rows.length > 2) { // table form: | # | Dates | Headline | Line | Button and link | Alt |
      const h = rows[0].map((c) => c.toLowerCase()), col = (k) => h.findIndex((c) => c.startsWith(k));
      slides = rows.slice(2).map((r) => ({ n: r[0], head: r[col('headline')], line: r[col('line')], btn: r[col('button')] }));
    } else {
      slides = sec.split(/\n(?=\*\*(?:Slide|Banner) \d)/).slice(1).map((b) => ({ n: (b.match(/\d+/) || [])[0], head: pvGet(b, 'Headline'), line: pvGet(b, 'Line'), btn: pvGet(b, 'Button') }));
    }
    slides = slides.filter((x) => x.head); if (!slides.length) return '';
    const bar = pvGet(sec, 'Top announcement bar') || pvGet(sec, 'Standing line');
    return `${bar ? `<div class="pv-bar">${pvB(bar)}</div>` : ''}${slides.map((x) => `<div class="pv-banner"><div class="pv-bimg">${pvPh(`Banner ${x.n} photo`)}</div><div class="pv-btx"><h3>${pvB(x.head)}</h3>${x.line ? `<p>${pvB(x.line.replace(/\s*\((Organic|never)[^)]*\)/i, ''))}</p>` : ''}${x.btn ? `<span class="pv-cta">${pvB(x.btn.replace(/\s*\((goes|links?) to[^)]*\)/i, '').replace(/\s*\(link:[^)]*\)/i, ''))}</span>` : ''}</div></div>`).join('')}<p class="pv-note">Homepage carousel, 1920 × 720 on a computer.</p>`;
  },
  flash(src) {
    const b = pvGet(pvSec(src, /^## \d+\. The online flash sale/m), 'Banner');
    return b ? `<div class="pv-banner pv-flash"><div class="pv-btx"><h3>${pvB(b.replace(/\s*\(Partner:[^)]*\)\.?$/, ''))}</h3></div></div><p class="pv-note">Website banner, 1920 × 720 on a computer.</p>` : '';
  },
  google(src) {
    const weeks = pvBlocks(pvSec(src, /^## \d+\. .*Google Business/m)).filter((b) => /^Week/i.test(b.title)).map((b) => ({ w: b.title.split(':')[0].replace(/[.:]\s*$/, ''), btn: ((b.body.match(/\*\*Button:\*\*\s*([^\n*]+)/i) || b.body.match(/\*\*Button:\s*([^*]+)\*\*/i) || [])[1] || '').trim().replace(/\.$/, ''), q: (b.body.match(/^>.*$/gm) || []).map((l) => l.replace(/^>\s?/, '').replace(/\*\*Button:\*\*.*$/i, '').replace(/\*\*Button:[^*]*\*\*/i, '').trim()).filter(Boolean).join(' ') })).filter((x) => x.q);
    return weeks.length ? `<div class="pv-grid g2">${weeks.map(({ w, q, btn }) => `<div class="pv-gpost"><div class="pv-ghd"><span class="pv-av sm"><img src="img/logo-white.png" alt=""></span><b>Good + Natural</b><small>${esc(w)}</small></div><div class="pv-wide">${pvPh('Photo from the store')}</div><p>${pvB(q)}</p><span class="pv-gbtn">${pvB(btn || 'Learn more')}</span></div>`).join('')}</div>` : '';
  },
  billboard(src) {
    const lines = pvList(pvSec(src, /^## \d+\. .*billboard/im));
    return lines.length ? `<div class="pv-grid g2">${lines.map((l) => `<div class="pv-sign pv-bb"><b>${pvB(l)}</b><span class="pv-ptag">Partner</span><img src="img/logo-white.png" alt=""></div>`).join('')}</div><p class="pv-note">${lines.length} billboard faces.</p>` : '';
  },
  till(src) {
    const lines = pvList(pvSec(src, /^## \d+\. .*till-screen/im));
    return lines.length ? `<div class="pv-grid g3">${lines.map((l) => `<div class="pv-sign pv-till"><b>${pvB(l)}</b><span class="pv-ptag">Partner</span></div>`).join('')}</div><p class="pv-note">${lines.length} till-screen lines.</p>` : '';
  },
  display(src) {
    const blocks = pvBlocks(pvSec(src, /^## \d+\. .*display/im)).map((b) => ({ who: b.title.replace(/\s*\(.*$/, '').replace(/[.:]\s*$/, ''), head: pvGet(b.body, 'Display header'), sub: pvGet(b.body, 'Sub line'), card: pvGet(b.body, 'Shelf card') })).filter((x) => x.head || x.card);
    return blocks.length ? `<div class="pv-grid g3">${blocks.map((x) => `<div class="pv-disp">${x.head ? `<div class="pv-sign pv-hdr"><b>${pvB(x.head)}</b>${x.sub ? `<span>${pvB(x.sub)}</span>` : ''}</div>` : ''}${x.card ? `<div class="pv-shelf">${pvB(x.card)}<span class="pv-ptag">Partner</span></div>` : ''}<small>${esc(x.who)}</small></div>`).join('')}</div>` : '';
  },
  sampling(src, it) { // the sign for this day's sampling or pop-up
    const d = parse(it.date), day = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
    const b = pvBlocks(pvSec(src, /^## \d+\. Friday Favourites/im)).find((x) => new RegExp(`${day}\\b`).test(x.title));
    const sign = b ? (pvGet(b.body, 'Sign') || pvGet(b.body, 'Table sign')).replace(/\s*\(small "?Partner"? tag\)\.?$/i, '').replace(/\s*Small tag: Partner\.?$/i, '') : '';
    return sign ? `<div class="pv-sign pv-board"><b>${pvB(sign)}</b><span class="pv-ptag">Partner</span><img src="img/logo-white.png" alt=""></div><p class="pv-note">Sandwich board and counter sign.</p>` : '';
  },
};
PV.video = PV.reel; PV.popup = PV.sampling;

const SOCIAL = ['post', 'carousel', 'reel', 'video'];
function pvFacebook(k, src) { // the same piece as it reads on Facebook: words above the picture
  if (k === 'reel' || k === 'video') return PV.reel(src.replace(/^\*\*Instagram\*\*/m, '**IG**').replace(/^\*\*Facebook\*\*/m, '**Instagram**')).replace('<b>goodandnatural</b>', '<b>Good + Natural</b>');
  const fmt = pvField(src, 'Format'), fb = pvQuote(src, 'Facebook'), c1 = (fmt.match(/Card 1(?: text)?:\s*"([^"]+)"/i) || [])[1] || '';
  const t = fb.replace(/\n/g, ' '), cut = t.length > 180 ? t.slice(0, 180).replace(/\s\S*$/, '') : t;
  return `<div class="pv-phone pv-fb"><div class="pv-hd"><span class="pv-av"><img src="img/logo-white.png" alt=""></span><div><b>Good + Natural</b>${/^partner post/i.test(fb) ? '<small>Paid partnership</small>' : ''}</div></div>
    <div class="pv-cap"><span class="pv-short">${pvB(cut)}${cut !== t ? `… <button class="pv-more" type="button">See more</button>` : ''}</span><span class="pv-full" hidden>${pvB(t)}</span></div>
    <div class="pv-sq">${pvPh(pvPhotoLabel(fmt))}${c1 ? `<div class="pv-on">${pvB(c1)}</div>` : ''}</div><div class="pv-fbacts"><span>Like</span><span>Comment</span><span>Share</span></div></div>`;
}
function previewHtml(C, it) { // '' when a type has nothing to show (shoot day) or the copy is not in the app
  const k = ctype(it), fn = PV[k], src = it.copy ?? (SOCIAL.includes(k) ? origCopy(C, it) : C[it.doc]);
  if (!fn || !src) return '';
  let body = '';
  try {
    body = fn(src, it);
    if (body && SOCIAL.includes(k)) {
      const ig = pvQuote(src, 'Instagram'), tags = pvField(src, 'Hashtags'), fb = pvQuote(src, 'Facebook');
      const cp = (t, label) => t ? `<button type="button" class="btn sm pv-copy" data-copy="${esc(t)}">${ico('copy')}Copy the ${label} caption</button>` : '';
      body = fb ? `<div class="pv-tabs"><button type="button" aria-pressed="true" data-pvtab="ig">Instagram</button><button type="button" aria-pressed="false" data-pvtab="fb">Facebook</button></div>
        <div data-pvp="ig" class="pv-panel">${body}${cp(ig + (tags ? '\n\n' + tags : ''), 'Instagram')}</div><div data-pvp="fb" class="pv-panel" hidden>${pvFacebook(k, src)}${cp(fb, 'Facebook')}</div>`
        : `<div class="pv-panel">${body}${cp(ig + (tags ? '\n\n' + tags : ''), 'Instagram')}</div>`;
    }
  } catch (_) { body = ''; } // a copy doc in an unexpected shape shows no preview rather than a broken one
  return body ? `<div class="pv pvt-${k}">${body}</div>` : '';
}
// the Copy section of a social piece: the captions live in the preview, the rest as short label rows
const CP_ROWS = ['Format', 'Shots', 'Script', 'On-screen text', 'Disclosure', 'Alt text', 'Claims check', 'Note'];
function copyRows(src) {
  if (!/^\*\*Instagram\*\*\s*$/m.test(src)) return ''; // not the usual shape: leave the plain copy
  const parts = src.replace(/^## .*\n/, '').split(/\n(?=\*\*[^*\n]+\*\*)/), got = {}, rest = [];
  for (const p of parts) {
    const m = p.match(/^\*\*([^*\n]+?):?\*\*:?\s*([\s\S]*)$/); if (!m) { if (p.trim()) rest.push(p); continue; }
    const k = m[1].trim(), v0 = m[2].trim(), v = v0.charAt(0).toUpperCase() + v0.slice(1);
    if (k === 'Instagram' || k === 'Facebook') continue;
    if (k === 'Hashtags') { got.tags = v.split(/\s+/).filter((x) => x.startsWith('#')); continue; }
    if (CP_ROWS.includes(k)) got[k] = v; else rest.push(p);
  }
  const val = (v) => v.includes('\n') ? pvMark(md(v)) : `<span>${pvB(v.replace(/\*\*/g, ''))}</span>`;
  return `<p class="cp-lead">${pvQuote(src, 'Facebook') ? 'The Instagram and Facebook captions are in the preview above. Switch between them there, and copy either one with its button.' : 'The Instagram caption is in the preview above, with a button to copy it.'}</p>
    <dl class="cp-dl">${CP_ROWS.filter((k) => got[k]).map((k) => `<dt>${esc(k)}</dt><dd>${val(got[k])}</dd>`).join('')}
    ${got.tags?.length ? `<dt>Hashtags</dt><dd class="cp-tags">${got.tags.map((t) => `<span class="cp-chip">${esc(t)}</span>`).join('')}</dd>` : ''}</dl>
    ${rest.length ? pvMark(md(rest.join('\n'))) : ''}`;
}
function pvCopy(t) { // the clipboard API first; a hidden textarea where the browser blocks it
  const ok = () => toast('Caption copied. Paste it where it gets posted.');
  const old = () => { const ta = Object.assign(document.createElement('textarea'), { value: t }); ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select(); const done = document.execCommand('copy'); ta.remove(); done ? ok() : toast('This browser would not copy. Open Edit and copy the caption from there.'); };
  navigator.clipboard?.writeText ? navigator.clipboard.writeText(t).then(ok, old) : old();
}
function pvWire(el) {
  $$('[data-pvtab]', el).forEach((b) => (b.onclick = () => { const pv = b.closest('.pv'); $$('[data-pvtab]', pv).forEach((x) => x.setAttribute('aria-pressed', x === b)); $$('[data-pvp]', pv).forEach((p) => (p.hidden = p.dataset.pvp !== b.dataset.pvtab)); }));
  $$('.pv-copy', el).forEach((b) => (b.onclick = () => pvCopy(b.dataset.copy)));
  $$('.pv-more', el).forEach((b) => (b.onclick = () => { const c = b.closest('.pv-cap'); $('.pv-short', c).hidden = true; $('.pv-full', c).hidden = false; }));
}

// ---------- on the piece page (above Copy) and in the quick look
const itemViewPv = VIEWS.item;
VIEWS.item = (v, id) => {
  itemViewPv(v, id);
  const it = S.items.find((i) => i.id === id), at = $('.h2row', v); if (!it || !at) return;
  copyDocs().then((C) => {
    const h = previewHtml(C, it); if (!h || !at.isConnected || $('#pvBox', v)) return;
    at.insertAdjacentHTML('beforebegin', `<h2 class="h2">Preview</h2><div id="pvBox">${h}</div>`); pvWire($('#pvBox', v));
    const el = $('#copy', v); if (!el || $('#edC', el)) return;
    const rows = SOCIAL.includes(ctype(it)) ? copyRows(it.copy ?? origCopy(C, it)) : '';
    const back = $('#cpBack', el)?.closest('.hint'); back?.remove(); // keep "Put back the original" and its click
    el.innerHTML = rows || pvMark(el.innerHTML); if (back) el.append(back);
  });
};
const peekPv = peek;
peek = function (id) {
  peekPv(id);
  const it = S.items.find((i) => i.id === id), at = $('.modal-wrap .pk-h'); if (!it || !at) return;
  copyDocs().then((C) => {
    const h = previewHtml(C, it); if (!h || !at.isConnected) return;
    at.insertAdjacentHTML('beforebegin', `<h3 class="pk-h">Preview</h3><div class="pk-pv">${h}</div>`); pvWire(at.parentElement);
  });
};
