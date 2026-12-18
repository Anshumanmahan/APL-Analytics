/* Meet the creator (a mini resume) and Contact. Everything personal lives in PROFILE, so it is one place to edit.
   Sections with nothing filled in are left out, so the page never shows empty boxes. */
import { html, useState, useEffect } from '../../vendor/preact-htm.js';
import { app } from '../lib/ui.js';
import { ME_LINKS } from './home.js';

export const TAGLINE = 'The only stats platform for the Archery Premier League';

export const PROFILE = {
  name: 'Anshuman Dixit',
  title: 'Sports data scientist · Archery',
  place: 'From Lucknow · based in Ahmedabad',
  tags: ['Creator of APL Analytics', 'Vijayi Bharat Foundation', 'M.S. Sports Analytics, Indiana University', 'Dartfish'],
  badge: "India's first archery data scientist at a high-performance centre",
  badgeMain: "India's first archery data scientist", badgeSub: 'at a high-performance centre',  // understated first-of-its-kind line
  bio: 'A sports data scientist building data tools for Indian archery at Vijayi Bharat Foundation, and the person recording every APL arrow behind this site.',
  portrait: '/img/creator-dp-kim.jpg',
  story: [
    'I fell for archery after joining VBF. I could see how much potential the sport has in India, and how much data science could add to it.',
    'India is still waiting for its first Olympic medal in archery. That one fact pushed my motivation through the roof.',
    "I've even shot recurve myself, from 20 to 30 metres. We all start somewhere."
  ],
  facts: [                   // rapid fire: [question, answer]
    ['Best archer of all time', 'Mete Gazoz. I love his shooting style and his personality.'],
    ['Favourite APL team', 'Rajputana Royals'],
    ['Favourite archer this season', 'Elia Canales'],
    ['Recurve or compound?', 'Recurve'],
    ["A moment I'll never forget", 'Last season\'s final: Mathias Grande hit an 8 when he needed a 9 to win, and Rajputana Royals took the league.'],
    ['The stat every archer should track', 'Hold time under pressure, and how hold time relates to score.']
  ],
  roles: [                   // [role, detail]
    ['Sports data scientist, Vijayi Bharat Foundation', 'Since June 2025. I build, and keep improving, apps for VBF\'s archers and coaches, and help the coaches with video analysis using Dartfish.'],
    ['On the road with the team', 'Multiple competitions with the VBF squad, recording data live on an app I built myself.'],
    ['Working with the best', 'National and international coaches, and national and international medal-winning archers.'],
    ['Korea training camp', 'Went with our archers to the Kim Hyung Tak Archery Training Center and learnt a lot from Coach Kim about video analysis and archers in general.']
  ],
  now: {                     // current job, shown first
    role: 'Sports data scientist', org: 'Vijayi Bharat Foundation', since: 'since June 2025',
    goals: ['LA 2028 Olympics', 'Asian Games', 'Commonwealth Games'],
    does: ['Build and improve apps for VBF archers and coaches', 'Record data live at competitions with the squad', 'Video analysis with the coaches using Dartfish']
  },
  timeline: [                // [when, what happened]
    ['B.Tech', 'Computer Science and Engineering'],
    ['M.S.', 'Sports Analytics, Indiana University'],
    ['USA', 'Worked in football in the United States'],
    ['2 years', 'Inspire Institute of Sport (JSW)'],
    ['Jun 2025', 'Joined Vijayi Bharat Foundation as a sports data scientist'],
    ['Korea', 'Training camp at the Kim Hyung Tak Archery Training Center'],
    ['Now', 'Creator of APL Analytics']
  ],
  why: 'I built APL Analytics for coaches, archers and Indian archery as a whole. Archers and coaches love numbers, and until now no platform showed the APL\'s stats. This one does, arrow by arrow.',
  gallery: [                 // [src, caption, wide?]
    ['/img/creator-recording.jpg', 'Recording live data at a competition'],
    ['/img/creator-kim-hyung-tak.jpg', 'With Coach Kim in Korea'],
    ['/img/creator-korea-camp.jpg', 'Korea training camp'],
    ['/img/creator-vbf-range.jpg', 'At the VBF range'],
    ['/img/creator-video-analysis.jpg', 'Video analysis of a VBF archer']
  ],
  videos: [                  // [src, poster, caption]
    ['/img/creator-va-1.mp4', '/img/creator-va-1.jpg', 'Video analysis at VBF Range'],
    ['/img/creator-va-2.mp4', '/img/creator-va-2.jpg', 'Video analysis of a VBF archer'],
    ['/img/creator-va-3.mp4', '/img/creator-va-3.jpg', 'Video analysis of a VBF archer']
  ],
  // only what was given for the site, shown on Contact: [label, value, href]
  contacts: [
    ['Email', 'anshumandixit1996@gmail.com', 'mailto:anshumandixit1996@gmail.com'],
    ['Instagram', '@arrowlyticx', 'https://www.instagram.com/arrowlyticx/'],
    ['LinkedIn', 'in/anshumandixit26', 'https://www.linkedin.com/in/anshumandixit26/']
  ]
};

const initials = n => n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const Photo = ({ size = 150 }) => (PROFILE.portrait
  ? html`<img class="me-photo" src=${PROFILE.portrait} alt=${PROFILE.name} width=${size} height=${size} />`
  : html`<span class="me-photo me-ini" style=${`width:${size}px;height:${size}px`}>${initials(PROFILE.name)}</span>`);

function siteStats(S) {
  const rec = S.matches.filter(m => m.src === 'recorded');
  return { matches: rec.length, arrows: rec.reduce((n, m) => n + m.arrows.length, 0), total: S.matches.length };
}

/* gallery: one frame, photos cross-fade every 3 s; arrows, dots and swipe to move */
function Slides({ items, onOpen }) {
  const [i, setI] = useState(0); const [tick, setTick] = useState(0); const n = items.length;
  const go = k => { setI((k + n) % n); setTick(t => t + 1); };
  useEffect(() => { const t = setInterval(() => setI(x => (x + 1) % n), 3000); return () => clearInterval(t); }, [tick, n]);
  let x0 = null;
  return html`<div class="me2-sl" onTouchStart=${e => { x0 = e.touches[0].clientX; }} onTouchEnd=${e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); x0 = null; }}>
    <div class="me2-sf">${items.map(([src, cap], k) => html`<button type="button" class=${'me2-si' + (k === i ? ' on' : '')} onClick=${() => onOpen(k)} aria-label=${cap} tabindex=${k === i ? 0 : -1}><img src=${src} alt=${cap} loading=${k ? 'lazy' : 'eager'} /></button>`)}
      <button type="button" class="me2-nav p" onClick=${() => go(i - 1)} aria-label="Previous photo"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5" /></svg></button>
      <button type="button" class="me2-nav n" onClick=${() => go(i + 1)} aria-label="Next photo"><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5" /></svg></button>
      <span class="me2-cap" key=${i}>${items[i][1]}</span></div>
    <div class="me2-dots">${items.map((_, k) => html`<button type="button" class=${k === i ? 'on' : ''} onClick=${() => go(k)} aria-label=${'Photo ' + (k + 1)}><i key=${k === i ? 'a' + tick + i : 'b'}></i></button>`)}</div>
  </div>`;
}

/* videos: one clip at a time, muted autoplay, next clip when it ends; arrows, dots; tap for full screen with sound */
function Reels({ items }) {
  const [i, setI] = useState(0); const n = items.length;
  const go = k => setI((k + n) % n);
  const big = e => { const v = e.currentTarget.closest('.me2-vf').querySelector('video'); v.muted = true;
    if (v.requestFullscreen) v.requestFullscreen().catch(() => {}); else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); };
  let x0 = null;
  return html`<div class="me2-sl me2-vl" onTouchStart=${e => { x0 = e.touches[0].clientX; }} onTouchEnd=${e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); x0 = null; }}>
    <div class="me2-sf me2-vf"><img class="me2-vbg" src=${items[i][1]} alt="" aria-hidden="true" />
      <video key=${i} src=${items[i][0]} poster=${items[i][1]} muted autoplay playsinline preload="metadata" onEnded=${() => go(i + 1)} onClick=${big}></video>
      <button type="button" class="me2-fs" onClick=${big} aria-label="Full screen"><svg viewBox="0 0 16 16"><path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" /></svg></button>
      <button type="button" class="me2-nav p" onClick=${() => go(i - 1)} aria-label="Previous video"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5" /></svg></button>
      <button type="button" class="me2-nav n" onClick=${() => go(i + 1)} aria-label="Next video"><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5" /></svg></button>
      <span class="me2-cap" key=${'c' + i}>${items[i][2]}</span></div>
    <div class="me2-dots">${items.map((_, k) => html`<button type="button" class=${k === i ? 'on v' : ''} onClick=${() => go(k)} aria-label=${'Video ' + (k + 1)}><i></i></button>`)}</div>
  </div>`;
}

export function About() {
  const P = PROFILE; const [big, setBig] = useState(null);
  const job = P.now;
  return html`<div class="page about creator me2">
    <section class="me2-hero">
      <div class="cr-ph"><${Photo} size=${148} /><span class="cr-ring"></span></div>
      <h1 class="pt">${P.name}</h1>
      <p class="me-role">${P.title}</p>
      ${P.badgeMain && html`<div class="me2-badge"><span class="me2-bk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" /></svg>A first for India</span>
        <b>${P.badgeMain}</b><small>${P.badgeSub}</small></div>`}
      <div class="h2-me-links me2-links">${ME_LINKS.map(([k, label, href, d]) => html`<a class=${'h2-me-btn ' + k} href=${href} target="_blank" rel="noopener" aria-label=${label + ' · ' + P.name}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d=${d} /></svg>${label}</a>`)}</div>
    </section>

    <section class="panel me2-now"><h2>Current job</h2>
      <div class="me2-job"><img class="me2-jl" src="/img/vbf-logo.png" alt="Vijayi Bharat Foundation" width="52" height="52" /><span><b>${job.role}</b><small>${job.org} · ${job.since}</small></span></div>
      <div class="me2-road"><span class="me2-rl">Preparing our archers for</span>
        <div class="me2-goals">${job.goals.map((g, i) => html`<span class=${'me2-g g' + i}>${i === 0 ? html`<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" /><circle cx="8" cy="8" r="3.8" /><circle cx="8" cy="8" r="1.2" /></svg>` : html`<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="10" r="4.5" /><path d="M5 1.5l3 4.5 3-4.5" /></svg>`}${g}</span>`)}</div></div>
      <ul class="me2-do">${job.does.map(t => html`<li>${t}</li>`)}</ul>
    </section>

    <section class="panel"><h2>My journey</h2>
      <ol class="me2-tl">${P.timeline.map(([y, t], i) => html`<li class=${i === P.timeline.length - 1 ? 'now' : ''} style=${`--d:${i * 80}ms`}><time>${y}</time><span>${t}</span></li>`)}</ol>
    </section>

    <section class="panel"><h2>Photo gallery</h2>
      <${Slides} items=${P.gallery} onOpen=${setBig} />
    </section>
    ${P.videos && P.videos.length ? html`<section class="panel"><h2>Video gallery</h2><${Reels} items=${P.videos} /></section>` : ''}
    ${big != null ? html`<div class="me2-lb" role="dialog" aria-label=${P.gallery[big][1]} onClick=${() => setBig(null)}>
      <img src=${P.gallery[big][0]} alt=${P.gallery[big][1]} /><p>${P.gallery[big][1]}</p></div>` : ''}
    <p class="muted small cr-note">APL Analytics is an independent fan project, not connected to the Archery Premier League or World Archery.</p>
  </div>`;
}

/* Contact form → Google Sheet. Paste the Apps Script web app URL here (ends in /exec); see docs/contact-form-google-sheet.md.
   Until it is set, the form opens the visitor's email app with the message filled in instead. */
export const FORM_URL = 'https://script.google.com/macros/s/AKfycbwXQMrDEspoWBU6NKdVQFU481jw2CX7r2DIKLeZfxPUKT4T4MszWEepb3RnbHaHy4uU_Q/exec';
const TOPICS = ['Question', 'Data error', 'Stat idea', 'Collaboration', 'Other'];

function ContactForm() {
  const [f, setF] = useState({ name: '', email: '', topic: TOPICS[0], match: '', message: '', website: '' });
  const [st, setSt] = useState('idle'); // idle | sending | sent | error
  const set = k => e => setF(Object.assign({}, f, { [k]: e.target.value }));
  const submit = async e => {
    e.preventDefault(); if (f.website) return setSt('sent'); // honeypot: bots fill the hidden field
    const body = { name: f.name.trim(), email: f.email.trim(), topic: f.topic, match: f.match.trim(), message: f.message.trim(), page: location.href, sent: new Date().toISOString() };
    if (!FORM_URL) {
      const mail = PROFILE.contacts.find(c => c[0] === 'Email');
      location.href = (mail ? mail[2] : 'mailto:') + '?subject=' + encodeURIComponent('APL Analytics: ' + body.topic) + '&body=' + encodeURIComponent(`${body.message}\n\n${body.match ? 'Match: ' + body.match + '\n' : ''}From: ${body.name} <${body.email}>`);
      return;
    }
    setSt('sending');
    try { await fetch(FORM_URL, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(body) }); setSt('sent'); }
    catch (err) { setSt('error'); }
  };
  if (st === 'sent') return html`<div class="cf-done"><b>Thanks, ${f.name.split(' ')[0] || 'friend'}!</b><p class="muted">Your message is in. ${PROFILE.name.split(' ')[0]} will get back to you at ${f.email || 'your email'}.</p><button class="btn" onClick=${() => { setF(Object.assign({}, f, { message: '', match: '' })); setSt('idle'); }}>Send another</button></div>`;
  return html`<form class="cf" onSubmit=${submit}>
    <label class="cf-f"><span>Name</span><input required maxlength="80" autocomplete="name" value=${f.name} onInput=${set('name')} placeholder="Your name" /></label>
    <label class="cf-f"><span>Email</span><input required type="email" maxlength="120" autocomplete="email" value=${f.email} onInput=${set('email')} placeholder="you@example.com" /></label>
    <div class="cf-f cf-wide"><span>Topic</span><div class="chips" role="radiogroup" aria-label="Topic">${TOPICS.map(t => html`<button type="button" role="radio" aria-checked=${t === f.topic} class=${'chip' + (t === f.topic ? ' on' : '')} onClick=${() => setF(Object.assign({}, f, { topic: t }))}>${t}</button>`)}</div></div>
    ${f.topic === 'Data error' && html`<label class="cf-f cf-wide"><span>Where is it? <em>(day, match, set, arrow)</em></span><input maxlength="120" value=${f.match} onInput=${set('match')} placeholder="e.g. Day 4, match 2, set 3, arrow 6" /></label>`}
    <label class="cf-f cf-wide"><span>Message</span><textarea required rows="4" maxlength="3000" value=${f.message} onInput=${set('message')} placeholder="What's on your mind?"></textarea></label>
    <label class="cf-hp" aria-hidden="true">Website<input tabindex="-1" autocomplete="off" value=${f.website} onInput=${set('website')} /></label>
    <div class="cf-go cf-wide"><button class="btn pri" disabled=${st === 'sending'}>${st === 'sending' ? 'Sending…' : 'Send message'}</button>
      ${st === 'error' && html`<span class="err">That didn't go through. Check your connection, or use the buttons above.</span>`}</div>
  </form>`;
}

export function Contact() {
  const P = PROFILE, mail = P.contacts.find(c => c[0] === 'Email');
  return html`<div class="page about ct2">
    <section class="ct2-hero"><${Photo} size=${84} />
      <h1 class="pt">Get in touch</h1>
      <p class="ct2-lead">Questions, ideas or a number that looks wrong? I'd love to hear.</p>
      <div class="h2-me-links ct2-links">${ME_LINKS.map(([k, label, href, d]) => html`<a class=${'h2-me-btn ' + k} href=${href} target="_blank" rel="noopener" aria-label=${label + ' · ' + P.name}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d=${d} /></svg>${label}</a>`)}</div>
      ${mail && html`<a class="ct2-mail" href=${mail[2]}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></svg>${mail[1]}</a>`}
    </section>
    <section class="panel ct2-form"><h2>Send a message</h2><${ContactForm} /></section>
  </div>`;
}

/* Press: everything a journalist needs to write a story without asking. Text is copy-ready, files download. */
const PRESS = {
  short: 'APL Analytics is a free stats website for the Archery Premier League. It is built from every arrow shot in APL Season 2 and shows each archer\'s arrows on the target face, points dropped, seconds used per arrow, pressure moments and head-to-head comparisons, with recurve and compound always analysed separately.',
  long: 'APL Analytics turns every arrow of the Archery Premier League into numbers that players, coaches and fans can explore. Each arrow of Season 2 was recorded with its score, set and shot clock, then built into team pages, player pages with arrows on the target face, match-by-match points dropped, time and pressure analysis, a compare tool for any two archers or teams, and a dream team builder. It was created by Anshuman Dixit, a sports data scientist at Vijayi Bharat Foundation, as an independent fan project.',
  angles: [
    'Every arrow of a franchise archery league, recorded and made public by one analyst',
    'India\'s first archery data scientist at a high-performance centre, building open tools for the sport',
    'What the numbers say about who handles pressure, and who finishes sets strongest',
    'Why recurve and compound need separate numbers'
  ],
  coverage: [],             // [outlet, headline, https url]: add stories here as they come out
  files: [                  // [label, file, note]
    ['Logo', '/logo.svg', 'SVG'],
    ['Creator photo', '/img/creator-dp-kim.jpg', 'JPG'],
    ['Recording live data', '/img/creator-recording.jpg', 'JPG'],
    ['At the VBF range', '/img/creator-vbf-range.jpg', 'JPG']
  ]
};

function CopyBox({ text }) {
  const [ok, setOk] = useState(false);
  const copy = () => { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { setOk(true); setTimeout(() => setOk(false), 1600); }).catch(() => {}); };
  return html`<div class="pr-copy"><p>${text}</p><button type="button" class="btn" onClick=${copy}>${ok ? 'Copied' : 'Copy'}</button></div>`;
}

export function Press() {
  const P = PROFILE, S = app.S, mail = P.contacts.find(c => c[0] === 'Email');
  const st = siteStats(S);
  const archers = S.roster && S.roster.teams ? S.roster.teams.reduce((n, t) => n + t.archers.length, 0) : 0;
  const nums = [[st.arrows.toLocaleString('en-IN'), 'arrows recorded'], [st.matches, 'matches'], [archers, 'archers'], [S.roster && S.roster.teams ? S.roster.teams.length : 6, 'teams']].filter(x => x[0]);
  return html`<div class="page about pr">
    <section class="ct2-hero pr-hero">
      <h1 class="pt">Press and media</h1>
      <p class="ct2-lead">Writing about APL Analytics or Indian archery? Everything here is free to use. Need a stat, a quote or an interview? Just ask.</p>
      ${mail && html`<a class="btn pri pr-mail" href=${mail[2]}>${mail[1]}</a>`}
    </section>
    <section class="panel"><h2>In numbers</h2>
      <div class="pr-nums">${nums.map(([v, l]) => html`<div><b>${v}</b><span>${l}</span></div>`)}</div></section>
    <section class="panel"><h2>About APL Analytics</h2><${CopyBox} text=${PRESS.short} /><${CopyBox} text=${PRESS.long} /></section>
    <section class="panel"><h2>About the creator</h2>
      <div class="pr-me"><${Photo} size=${72} /><div><b>${P.name}</b><span class="muted">${P.title}</span></div></div>
      <${CopyBox} text=${P.bio} />
      <p class="pr-more"><a href="#/creator">Full profile</a></p></section>
    <section class="panel"><h2>Story ideas</h2><ul class="pr-ang">${PRESS.angles.map(a => html`<li>${a}</li>`)}</ul></section>
    <section class="panel"><h2>Logo and photos</h2>
      <div class="pr-files">${PRESS.files.map(([l, f, n]) => html`<a class="pr-file" href=${f} download><span class="pr-th">${/\.svg$/.test(f) ? html`<img src=${f} alt="" />` : html`<img src=${f} alt="" loading="lazy" />`}</span><b>${l}</b><small>${n} · Download</small></a>`)}</div></section>
    ${PRESS.coverage.length ? html`<section class="panel"><h2>In the news</h2><ul class="pr-ang">${PRESS.coverage.map(([o, h, u]) => html`<li><a href=${/^https:\/\//.test(u) ? u : '#/press'} target="_blank" rel="noopener">${h}</a> <span class="muted">${o}</span></li>`)}</ul></section>` : ''}
    <p class="muted small cr-note">APL Analytics is an independent fan project, not connected to the Archery Premier League or World Archery.</p>
  </div>`;
}
