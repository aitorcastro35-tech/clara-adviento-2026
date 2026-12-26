/* El Calendario de Adviento de Clara 2026 — app */
(() => {
  'use strict';

  const D = window.ADV || { d: {}, tz: 'Europe/Amsterdam', her: 'Clara', me: 'Aitor', sig: '' };
  const YEAR = 2026;
  const TZ = D.tz || 'Europe/Amsterdam';
  const HER = D.her || 'Clara';
  const $ = (s, el = document) => el.querySelector(s);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- decoding (content is base64 + reversed) ----------
  const decode = (s) => {
    const bin = atob(s.split('').reverse().join(''));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  };
  const dayData = (n) => { try { return D.d[n] ? JSON.parse(decode(D.d[n])) : null; } catch { return null; } };
  const WA = (() => { try { return D.wa ? decode(D.wa) : ''; } catch { return ''; } })();

  // ---------- preview mode ----------
  function cyrb53(str, seed = 0) {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  const pvParam = new URLSearchParams(location.search).get('preview');
  const PREVIEW = !!(pvParam && D.pv && cyrb53(pvParam, 2026) === D.pv);
  let unlockAll = PREVIEW;
  let simOffset = 0;
  const now = () => Date.now() + simOffset;

  // ---------- storage (stable keys; preview mode never writes) ----------
  const KEY = { opened: 'clara-advent-2026:opened', scratched: 'clara-advent-2026:scratched', redeemed: 'clara-advent-2026:redeemed' };
  const mem = {};
  const store = {
    get(k) {
      if (PREVIEW && k in mem) return mem[k];
      try { const v = JSON.parse(localStorage.getItem(KEY[k]) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
    },
    has(k, n) { return this.get(k).includes(n); },
    add(k, n) {
      const list = this.get(k);
      if (list.includes(n)) return;
      const next = [...list, n].sort((a, b) => a - b);
      if (PREVIEW) { mem[k] = next; return; }
      try { localStorage.setItem(KEY[k], JSON.stringify(next)); } catch { /* private mode */ }
    },
    reset(k) { mem[k] = []; try { localStorage.removeItem(KEY[k]); } catch { } },
  };

  // ---------- time-zone maths (Intl API) ----------
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  function tzParts(epoch) {
    const p = {};
    for (const { type, value } of fmt.formatToParts(new Date(epoch))) p[type] = +value;
    if (p.hour === 24) p.hour = 0;
    return { y: p.year, m: p.month, d: p.day, h: p.hour, mi: p.minute, s: p.second };
  }
  function zonedEpoch(y, m, d, h = 0, mi = 0) {
    const target = Date.UTC(y, m - 1, d, h, mi);
    let guess = target;
    for (let i = 0; i < 3; i++) {
      const p = tzParts(guess);
      const diff = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - target;
      if (!diff) break;
      guess -= diff;
    }
    return guess;
  }
  const today = () => { const p = tzParts(now()); return { ...p, key: p.y * 10000 + p.m * 100 + p.d }; };
  const dec = (n) => YEAR * 10000 + 1200 + n;
  const isUnlocked = (n) => unlockAll || today().key >= dec(n);
  const daysUntil = (n) => { const t = today(); return Math.round((Date.UTC(YEAR, 11, n) - Date.UTC(t.y, t.m - 1, t.d)) / 864e5); };
  const todayDoor = () => { const t = today(); return t.y === YEAR && t.m === 12 && t.d <= 24 ? t.d : 0; };

  // ---------- layout: fixed shuffled order, sizes and motifs ----------
  const ORDER = [23, 18, 24, 5, 13, 9, 20, 10, 14, 16, 8, 4, 1, 17, 15, 11, 19, 2, 7, 12, 21, 3, 6, 22]; // packs with no gaps at 3, 4 and 6 columns
  const SIZE = { 24: 'big', 3: 'w', 17: 'w', 10: 'w', 21: 'w', 8: 'w', 9: 't', 2: 't', 13: 't', 19: 't' };
  const MOTIFS = [
    { c: 'm-ribbon', art: 'ribbon', pos: 'br' },
    { c: 'm-wreath', art: 'wreath', ink: 'dark' },
    { c: 'm-plaid', plate: 'dark' },
    { c: 'm-snow', art: 'snow' },
    { c: 'm-stripes', plate: '', ink: 'dark' },
    { c: 'm-star', art: 'star' },
    { c: 'm-holly', art: 'holly', ink: 'dark' },
    { c: 'm-ornament', art: 'ornament' },
    { c: 'm-candy', plate: 'dark' },
    { c: 'm-dots' },
    { c: 'm-tree', art: 'tree', ink: 'dark', pos: 'tree' },
    { c: 'm-ribbon-red', art: 'ribbon', pos: 'br' },
    { c: 'm-zigzag', plate: 'red' },
    { c: 'm-gold', ink: 'red', art: 'sparkles' },
  ];
  const motifFor = (n, i) => (n === 24 ? { c: 'm-ribbon-red', art: 'ribbon', pos: 'br' } : MOTIFS[i % MOTIFS.length]);

  const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <symbol id="s-flake" viewBox="-10 -10 20 20"><g stroke="currentColor" stroke-width="1.1" stroke-linecap="round" fill="none">
      ${[0, 60, 120].map((a) => `<g transform="rotate(${a})"><path d="M0-9V9M-2.5-6.5L0-4.5 2.5-6.5M-2.5 6.5L0 4.5 2.5 6.5"/></g>`).join('')}</g></symbol>
    <symbol id="s-bow" viewBox="0 0 60 40"><g fill="url(#gGold)" stroke="#8E6F12" stroke-width=".8">
      <path d="M30 20C22 6 6 2 5 12s12 14 25 8z"/><path d="M30 20C38 6 54 2 55 12s-12 14-25 8z"/>
      <path d="M28 21l-9 18 6-2 4 4 2-19z"/><path d="M32 21l9 18-6-2-4 4-2-19z"/><circle cx="30" cy="20" r="4.5"/></g></symbol>
    <symbol id="s-holly" viewBox="0 0 40 30"><g stroke="#10291F" stroke-width=".6">
      <path fill="#2D6A4F" d="M20 16C14 8 6 10 2 6c1 4-1 6 1 9 3 0 4 2 4 5 4-2 8 0 13-4z"/>
      <path fill="#1B4332" d="M20 16c6-8 14-6 18-10-1 4 1 6-1 9-3 0-4 2-4 5-4-2-8 0-13-4z"/></g>
      <circle cx="17" cy="18" r="3" fill="#A4161A"/><circle cx="22.5" cy="18.5" r="3" fill="#C1272D"/><circle cx="19.8" cy="22.5" r="3" fill="#8E1216"/>
      <circle cx="16.2" cy="17" r=".9" fill="#fff" opacity=".6"/></symbol>
    <symbol id="s-wreath" viewBox="0 0 100 100"><g fill="none" stroke-linecap="round">
      ${Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; const x = 50 + 34 * Math.cos(a), y = 50 + 34 * Math.sin(a);
        return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="9" ry="4.2" transform="rotate(${((a * 180) / Math.PI + 60).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i % 2 ? '#1B4332' : '#2D6A4F'}"/>`; }).join('')}
      ${[20, 70, 120, 160, 200, 250, 300, 340].map((d) => { const a = (d * Math.PI) / 180; return `<circle cx="${(50 + 36 * Math.cos(a)).toFixed(1)}" cy="${(50 + 36 * Math.sin(a)).toFixed(1)}" r="2.6" fill="#A4161A"/>`; }).join('')}
      </g><use href="#s-bow" x="34" y="74" width="32" height="22"/></symbol>
    <symbol id="s-ornament" viewBox="0 0 60 80"><path d="M30 0v10" stroke="#C9A227" stroke-width="1.2"/>
      <rect x="23" y="9" width="14" height="8" rx="2" fill="url(#gGold)" stroke="#8E6F12" stroke-width=".6"/>
      <circle cx="30" cy="46" r="28" fill="#A4161A"/><circle cx="30" cy="46" r="28" fill="url(#orn-shine)"/>
      <path d="M3 40q27 10 54 0M3 54q27 10 54 0" stroke="#C9A227" stroke-width="2" fill="none" opacity=".9"/></symbol>
    <radialGradient id="orn-shine" cx=".32" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient>
    <symbol id="s-tree" viewBox="0 0 60 80"><path d="M30 8L8 40h10L4 60h52L42 40h10z" fill="#2D6A4F" stroke="#1B4332" stroke-width="1.2" stroke-linejoin="round"/>
      <rect x="25" y="60" width="10" height="10" fill="#7A4A21"/><use href="#i-star" x="22" y="0" width="16" height="16"/>
      <circle cx="22" cy="44" r="2.2" fill="#A4161A"/><circle cx="38" cy="52" r="2.2" fill="#C9A227"/><circle cx="30" cy="30" r="2" fill="#C9A227"/><circle cx="17" cy="56" r="2" fill="#C9A227"/><circle cx="44" cy="57" r="2" fill="#A4161A"/></symbol>
    <symbol id="s-bigstar" viewBox="0 0 64 64"><polygon points="32,4 39.6,23.5 60.5,24.7 44.3,38 49.6,58.3 32,47 14.4,58.3 19.7,38 3.5,24.7 24.4,23.5" fill="none" stroke="#C9A227" stroke-width="1.6" stroke-linejoin="round" opacity=".7"/></symbol>
  </defs></svg>`;

  function artHtml(m, n) {
    const flakes = (count, seed) => Array.from({ length: count }, (_, i) => {
      const r = (k) => ((Math.sin(seed * 99 + i * 37 + k * 13) + 1) / 2);
      const s = 12 + r(1) * 18;
      return `<use href="#s-flake" x="${(r(2) * 100 - s / 2).toFixed(1)}" y="${(r(3) * 100 - s / 2).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" style="color:rgba(255,248,238,${(0.35 + r(4) * 0.5).toFixed(2)})"/>`;
    }).join('');
    switch (m.art) {
      case 'ribbon':
        return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="26" y="0" width="11" height="100" fill="url(#gGold)"/><rect x="0" y="27" width="100" height="11" fill="url(#gGold)"/></svg>
          <svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMinYMin meet"><use href="#s-bow" x="10" y="17" width="44" height="30"/></svg>`;
      case 'bigbow':
        return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="44" y="0" width="12" height="100" fill="url(#gGold)"/><rect x="0" y="44" width="100" height="12" fill="url(#gGold)"/></svg>
          <svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"><use href="#s-bow" x="22" y="26" width="56" height="38"/></svg>`;
      case 'wreath':
        return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"><use href="#s-wreath" x="2" y="2" width="96" height="96"/></svg>`;
      case 'snow':
        return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">${flakes(7, n)}</svg>`;
      case 'star':
        return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"><use href="#s-bigstar" x="6" y="4" width="88" height="88"/>
          ${[[14, 16], [84, 20], [18, 82], [86, 80], [50, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#F6E3A1"/>`).join('')}</svg>`;
      case 'holly':
        return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMinYMin meet"><use href="#s-holly" x="-2" y="-2" width="46" height="34"/></svg>
          <svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMaxYMax meet"><use href="#s-holly" x="56" y="68" width="46" height="34" transform="rotate(180 79 85)"/></svg>`;
      case 'ornament':
        return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"><use href="#s-ornament" x="18" y="-2" width="64" height="86"/></svg>`;
      case 'tree':
        return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"><use href="#s-tree" x="14" y="6" width="72" height="92" opacity=".95"/></svg>`;
      case 'sparkles':
        return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">${[[18, 20, 7], [80, 26, 5], [24, 78, 5], [78, 80, 8]].map(([x, y, s]) =>
          `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}z" fill="#FFF8EE" opacity=".8"/>`).join('')}</svg>`;
      default: return '';
    }
  }

  // ---------- board ----------
  const board = $('#board');
  const doors = {};
  function buildBoard() {
    document.body.insertAdjacentHTML('beforeend', SPRITE);
    ORDER.forEach((n, i) => {
      const m = motifFor(n, i);
      const btn = document.createElement('button');
      btn.className = `door ${SIZE[n] || ''}`;
      btn.dataset.n = n;
      btn.setAttribute('role', 'listitem');
      const plate = m.plate !== undefined ? `<span class="plate ${m.plate}"></span>` : '';
      const pos = m.pos === 'br' ? ' style="position:absolute;right:12%;bottom:8%"' : m.pos === 'tree' ? ' style="position:absolute;bottom:4%"' : '';
      btn.innerHTML = `
        <span class="door-inside"><svg viewBox="0 0 64 64"><use href="#i-star"/></svg></span>
        <span class="door-leaf">
          <span class="door-face ${m.c} ${m.ink ? 'ink-' + m.ink : ''}">${artHtml(m, n)}${plate}<span class="num"${pos}>${n}</span><span class="knob"></span></span>
          <span class="door-back"></span>
        </span>`;
      btn.addEventListener('click', () => onDoor(n));
      board.appendChild(btn);
      doors[n] = btn;
    });
  }

  function refreshDoors() {
    const t = todayDoor();
    for (let n = 1; n <= 24; n++) {
      const el = doors[n];
      const open = isUnlocked(n);
      const opened = store.has('opened', n);
      el.classList.toggle('locked', !open);
      el.classList.toggle('today', n === t);
      if (!el.classList.contains('opening')) el.classList.toggle('ajar', opened && open);
      el.setAttribute('aria-label', `Puerta ${n}${n === t ? ', hoy' : ''}${!open ? ', todavía cerrada' : opened ? ', ya abierta' : ''}`);
    }
  }

  // ---------- header countdown + teaser ----------
  const pad = (x) => String(x).padStart(2, '0');
  const XMAS = () => zonedEpoch(YEAR, 12, 25);
  const START = () => zonedEpoch(YEAR, 12, 1);
  let lastDayKey = 0;
  function tick() {
    const t = now();
    const cd = $('#countdown');
    const ms = XMAS() - t;
    const tk = today();
    if (ms > 0) {
      const days = Math.floor(ms / 864e5);
      const rest = ms % 864e5;
      const clock = `${pad(Math.floor(rest / 36e5))}:${pad(Math.floor((rest % 36e5) / 6e4))}:${pad(Math.floor((rest % 6e4) / 1e3))}`;
      if (days === 0) cd.innerHTML = `✨ ¡Nochebuena! Navidad en <span class="clock">${clock}</span>`;
      else cd.innerHTML = `${days === 1 ? 'Falta' : 'Faltan'} <b>${days}</b> ${days === 1 ? 'día' : 'días'} para Navidad <span class="clock">${clock}</span>`;
    } else if (tk.y === YEAR && tk.m === 12 && tk.d === 25) cd.innerHTML = `🎄 ¡Feliz Navidad, ${HER}! ❤️`;
    else cd.innerHTML = `❤️ Feliz Navidad, ${HER} · todas las puertas siguen abiertas`;

    // teaser before 1 December
    const toStart = START() - t;
    const teaser = $('#teaser');
    const showTeaser = toStart > 0 && !unlockAll;
    if (teaser.hidden === showTeaser) {
      teaser.hidden = !showTeaser;
      document.body.classList.toggle('no-scroll', showTeaser || !$('#modal').hidden);
    }
    if (showTeaser) {
      const d = Math.floor(toStart / 864e5), h = Math.floor((toStart % 864e5) / 36e5), mi = Math.floor((toStart % 36e5) / 6e4), s = Math.floor((toStart % 6e4) / 1e3);
      $('#teaserClock').innerHTML = [[d, d === 1 ? 'día' : 'días'], [h, 'horas'], [mi, 'min'], [s, 'seg']].map(([v, l]) => `<div><b>${pad(v)}</b><span>${l}</span></div>`).join('');
    }
    if (tk.key !== lastDayKey) { lastDayKey = tk.key; refreshDoors(); }
  }

  // ---------- door click ----------
  let lastFocus = null;
  function onDoor(n) {
    const el = doors[n];
    if (!isUnlocked(n)) {
      el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
      setTimeout(() => el.classList.remove('shake'), 520);
      const d = daysUntil(n);
      toast(`¡Todavía no, ${HER}! Esta se abre ${d === 1 ? 'mañana (en 1 día)' : `en ${d} días`} 🎄`);
      return;
    }
    lastFocus = el;
    if (reduceMotion.matches) { store.add('opened', n); refreshDoors(); openModal(n); return; }
    el.classList.remove('ajar');
    el.classList.add('opening');
    setTimeout(() => burst(el.getBoundingClientRect(), 'sparkle'), 380);
    setTimeout(() => { store.add('opened', n); openModal(n); }, 820);
  }

  // ---------- modal ----------
  const modal = $('#modal');
  let openDay = 0;
  let cleanup = [];
  const MONTH = 'de diciembre';
  function openModal(n) {
    openDay = n;
    const data = dayData(n);
    $('#cardDay').textContent = `${n} ${MONTH}`;
    const body = $('#cardBody');
    body.innerHTML = '';
    if (!data) {
      body.innerHTML = `<div class="placeholder"><h2 id="cardTitle" style="font-size:1.3rem;color:var(--gold-dark)">Puerta ${n}</h2><p>Aquí llegará algo especial 🎁</p></div>`;
    } else renderDay(body, data, n);
    modal.hidden = false;
    document.body.classList.add('no-scroll');
    const card = $('.card', modal);
    card.scrollTop = 0;
    card.focus({ preventScroll: true });
  }
  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    cleanup.forEach((f) => f()); cleanup = [];
    $('#cardBody').innerHTML = '';
    document.body.classList.toggle('no-scroll', !$('#teaser').hidden);
    const el = doors[openDay];
    if (el) { el.classList.remove('opening'); refreshDoors(); }
    if (lastFocus) lastFocus.focus({ preventScroll: true });
    openDay = 0;
  }
  modal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]"'])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');

  function renderDay(body, d, n) {
    const parts = [];
    parts.push(d.t ? `<h2 id="cardTitle">${esc(d.t)}</h2>` : `<h2 id="cardTitle" style="font-size:1.3rem;color:var(--gold-dark)">Puerta ${n}</h2>`);
    if (d.m) parts.push(`<section class="msg">${d.m.map((p) => `<p>${linkify(p)}</p>`).join('')}</section>`);
    if (d.p) {
      parts.push(`<section class="photos n${Math.min(d.p.length, 4)}">${d.p.map((p, i) =>
        `<button class="photo" data-i="${i}" aria-label="Ver foto ${i + 1}${p.c ? ': ' + esc(p.c) : ''}"><img src="${esc(p.th)}" alt="${esc(p.c || 'Foto ' + (i + 1))}" loading="lazy" width="${p.w}" height="${p.h}">${p.c ? `<figcaption>${esc(p.c)}</figcaption>` : ''}</button>`).join('')}</section>`);
    }
    if (d.v) parts.push(`<section class="v-slot"></section>`);
    if (d.s) {
      if (d.s.e) parts.push(`<section class="embed ${d.s.k}"><iframe src="${esc(d.s.e)}" ${d.s.k === 'spotify' ? `height="${d.s.h}"` : ''} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowfullscreen title="Canción"></iframe></section>`);
      else parts.push(`<section class="center"><a class="btn btn-green" href="${esc(d.s.u)}" target="_blank" rel="noopener">🎵 Escuchar la canción</a></section>`);
    }
    if (d.l) parts.push(`<section class="center"><a class="btn btn-gold" href="${esc(d.l.u)}" target="_blank" rel="noopener">${esc(d.l.t)} →</a></section>`);
    if (d.r) parts.push(`<section class="riddle"><h3>🤔 Adivinanza</h3><p>${esc(d.r.q)}</p>${d.r.a ? `<button class="btn btn-green reveal-answer">Ver la respuesta</button>` : ''}</section>`);
    if (D.sig) parts.push(`<p class="sig">${esc(D.sig)}</p>`);
    body.innerHTML = parts.join('');

    if (d.p) body.querySelectorAll('.photo').forEach((b) => b.addEventListener('click', () => openLightbox(d.p, +b.dataset.i)));
    if (d.r && d.r.a) $('.reveal-answer', body).addEventListener('click', (e) => {
      const p = document.createElement('p'); p.className = 'answer'; p.textContent = d.r.a;
      e.currentTarget.replaceWith(p);
    });
    if (d.v) renderVoucher($('.v-slot', body), d.v, n);
  }

  // ---------- voucher + scratch card ----------
  function renderVoucher(slot, v, n) {
    const scratched = store.has('scratched', n) || reduceMotion.matches;
    slot.innerHTML = `
      <div class="voucher">
        <p class="v-kicker">✦ VALE REGALO ✦</p>
        <p class="v-head">Vale por…</p>
        <p class="v-sub">Este vale da derecho a ${esc(HER)} a…</p>
        <div class="scratch">
          <div class="prize">${v.t ? `<h3>${esc(v.t)}</h3>` : ''}${v.x ? `<p>${esc(v.x)}</p>` : ''}</div>
        </div>
        ${v.u ? `<p class="v-valid">Válido hasta: <strong>${esc(v.u)}</strong></p>` : ''}
        <hr class="v-dash">
        <div class="v-actions"></div>
      </div>`;
    const box = $('.scratch', slot);
    const actions = $('.v-actions', slot);
    const voucher = $('.voucher', slot);

    const showActions = () => {
      actions.innerHTML = '';
      const redeemed = store.has('redeemed', n);
      if (redeemed) voucher.insertAdjacentHTML('beforeend', '<div class="stamp">Canjeado ✓</div>');
      if (!WA) { if (!redeemed) actions.innerHTML = `<p class="v-valid" style="margin:0">Enséñaselo a ${esc(D.me || 'Aitor')} para canjearlo 😉</p>`; return; }
      if (redeemed) { actions.innerHTML = `<button class="btn-ghost">Enviar otra vez por WhatsApp</button>`; }
      else actions.innerHTML = `<button class="btn btn-gold">💬 Canjear por WhatsApp</button>`;
      $('button', actions).addEventListener('click', () => {
        const msg = `¡Hola ${D.me || 'Aitor'}! 🎁 Quiero canjear mi vale del ${n} de diciembre: «${v.t || v.x}» ❤️`;
        window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
        if (!store.has('redeemed', n)) { store.add('redeemed', n); showActions(); }
      });
    };

    if (scratched) { store.add('scratched', n); showActions(); return; }
    actions.innerHTML = `<button class="btn-ghost">Revelar sin rascar</button>`;
    const sc = new ScratchCard(box, () => { store.add('scratched', n); showActions(); });
    $('button', actions).addEventListener('click', () => sc.reveal());
    cleanup.push(() => sc.destroy());
  }

  class ScratchCard {
    constructor(box, onReveal) {
      this.box = box; this.onReveal = onReveal; this.done = false;
      this.canvas = document.createElement('canvas');
      this.canvas.setAttribute('aria-label', 'Capa dorada para rascar');
      this.canvas.setAttribute('role', 'img');
      box.appendChild(this.canvas);
      this.ctx = this.canvas.getContext('2d');
      this.moves = 0; this.last = null; this.t0 = performance.now();
      this.setup();
      const p = (e) => this.pointer(e);
      this.handlers = { p, prevent: (e) => e.preventDefault() };
      ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave'].forEach((t) => this.canvas.addEventListener(t, p));
      this.canvas.addEventListener('touchstart', this.handlers.prevent, { passive: false });
      this.canvas.addEventListener('touchmove', this.handlers.prevent, { passive: false });
      this.ro = new ResizeObserver(() => { if (!this.done && this.needsResize()) this.setup(true); });
      this.ro.observe(box);
      this.loop = this.loop.bind(this);
      this.raf = requestAnimationFrame(this.loop);
    }
    needsResize() { return Math.round(this.box.clientWidth * this.dpr) !== this.canvas.width; }
    setup(keep) {
      const dpr = this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, this.box.clientWidth), h = Math.max(1, this.box.clientHeight);
      const oldMask = keep && this.mask;
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
      this.w = this.canvas.width; this.h = this.canvas.height;
      // foil texture
      const foil = this.foil = document.createElement('canvas');
      foil.width = this.w; foil.height = this.h;
      const f = foil.getContext('2d');
      const g = f.createLinearGradient(0, 0, this.w, this.h);
      g.addColorStop(0, '#B8921F'); g.addColorStop(0.25, '#F3DC8A'); g.addColorStop(0.5, '#C9A227'); g.addColorStop(0.75, '#EBD07A'); g.addColorStop(1, '#9C7B16');
      f.fillStyle = g; f.fillRect(0, 0, this.w, this.h);
      // brushed lines + speckle
      f.globalAlpha = 0.08; f.strokeStyle = '#fff';
      for (let x = -this.h; x < this.w; x += 3 * dpr) { f.beginPath(); f.moveTo(x, 0); f.lineTo(x + this.h, this.h); f.stroke(); }
      f.globalAlpha = 1;
      const n = Math.floor((this.w * this.h) / (60 * dpr * dpr));
      for (let i = 0; i < n; i++) {
        f.fillStyle = Math.random() < 0.5 ? 'rgba(255,250,220,.35)' : 'rgba(110,80,10,.18)';
        f.fillRect(Math.random() * this.w, Math.random() * this.h, dpr, dpr);
      }
      // border + text
      f.strokeStyle = 'rgba(122,94,14,.55)'; f.lineWidth = 2 * dpr; f.setLineDash([6 * dpr, 4 * dpr]);
      f.strokeRect(6 * dpr, 6 * dpr, this.w - 12 * dpr, this.h - 12 * dpr); f.setLineDash([]);
      f.textAlign = 'center'; f.textBaseline = 'middle';
      f.font = `italic 700 ${Math.round(Math.min(26, w / 9) * dpr)}px 'Playfair Display', Georgia, serif`;
      f.fillStyle = 'rgba(90,64,8,.85)'; f.shadowColor = 'rgba(255,248,220,.8)'; f.shadowOffsetY = dpr;
      f.fillText('Rasca aquí ✨', this.w / 2, this.h / 2 - 6 * dpr);
      f.font = `500 ${Math.round(12 * dpr)}px Inter, system-ui, sans-serif`; f.shadowColor = 'transparent';
      f.fillStyle = 'rgba(90,64,8,.7)';
      f.fillText('con el dedo o el ratón', this.w / 2, this.h / 2 + 18 * dpr);
      // mask of scratched area
      const mask = this.mask = document.createElement('canvas');
      mask.width = this.w; mask.height = this.h;
      this.m = mask.getContext('2d');
      if (oldMask) this.m.drawImage(oldMask, 0, 0, this.w, this.h);
      this.brush = Math.max(18, Math.min(34, w / 9)) * dpr;
    }
    loop(ts) {
      if (this.done) return;
      const { ctx, w, h } = this;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(this.foil, 0, 0);
      // shimmer band sweeping across every ~3.2s
      const period = 3200, p = ((ts - this.t0) % period) / period;
      const x = -w * 0.6 + p * w * 2.2;
      const sg = ctx.createLinearGradient(x, 0, x + w * 0.35, h);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,253,235,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(this.mask, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      this.raf = requestAnimationFrame(this.loop);
    }
    pos(e) { const r = this.canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * this.dpr, y: (e.clientY - r.top) * this.dpr }; }
    pointer(e) {
      if (this.done) return;
      if (e.type === 'pointerdown') {
        e.preventDefault();
        try { this.canvas.setPointerCapture(e.pointerId); } catch { }
        this.down = true; this.last = this.pos(e); this.stroke(this.last, this.last);
        this.canvas.style.cursor = 'grabbing';
      } else if (e.type === 'pointermove' && this.down) {
        e.preventDefault();
        const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        for (const ev of (events.length ? events : [e])) { const p = this.pos(ev); this.stroke(this.last, p); this.last = p; }
        if (++this.moves % 6 === 0) this.check();
      } else if (e.type !== 'pointermove') {
        if (this.down) this.check();
        this.down = false; this.canvas.style.cursor = 'grab';
      }
    }
    stroke(a, b) {
      const m = this.m;
      m.globalCompositeOperation = 'source-over';
      m.strokeStyle = '#000'; m.fillStyle = '#000';
      m.lineCap = 'round'; m.lineJoin = 'round'; m.lineWidth = this.brush;
      m.shadowColor = '#000'; m.shadowBlur = this.brush * 0.35;
      m.beginPath(); m.moveTo(a.x, a.y); m.lineTo(b.x + 0.01, b.y); m.stroke();
    }
    check() {
      const sw = 60, sh = Math.max(10, Math.round(60 * this.h / this.w));
      const c = this.sample || (this.sample = document.createElement('canvas'));
      c.width = sw; c.height = sh;
      const sx = c.getContext('2d', { willReadFrequently: true });
      sx.clearRect(0, 0, sw, sh); sx.drawImage(this.mask, 0, 0, sw, sh);
      const px = sx.getImageData(0, 0, sw, sh).data;
      let clear = 0;
      for (let i = 3; i < px.length; i += 4) if (px[i] > 128) clear++;
      if (clear / (sw * sh) >= 0.5) this.reveal();
    }
    reveal() {
      if (this.done) return;
      this.done = true;
      cancelAnimationFrame(this.raf);
      this.canvas.classList.add('gone');
      burst(this.box.getBoundingClientRect(), 'confetti');
      setTimeout(() => this.canvas.remove(), 1000);
      this.onReveal();
    }
    destroy() { this.done = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); }
  }

  // ---------- lightbox ----------
  const lb = $('#lightbox');
  let lbList = [], lbI = 0;
  function openLightbox(list, i) { lbList = list; lbI = i; showLb(); lb.hidden = false; $('.lb-close', lb).focus(); }
  function showLb() {
    const p = lbList[lbI];
    $('#lbImg').src = p.s; $('#lbImg').alt = p.c || '';
    $('#lbCap').textContent = p.c || '';
    lb.querySelectorAll('.lb-nav').forEach((b) => { b.hidden = lbList.length < 2; });
  }
  const lbStep = (d) => { lbI = (lbI + d + lbList.length) % lbList.length; showLb(); };
  const closeLb = () => { lb.hidden = true; $('#lbImg').removeAttribute('src'); };
  $('.lb-close', lb).addEventListener('click', closeLb);
  $('.lb-prev', lb).addEventListener('click', (e) => { e.stopPropagation(); lbStep(-1); });
  $('.lb-next', lb).addEventListener('click', (e) => { e.stopPropagation(); lbStep(1); });
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.tagName === 'FIGURE') closeLb(); });
  let sx0 = null;
  lb.addEventListener('pointerdown', (e) => { sx0 = e.clientX; });
  lb.addEventListener('pointerup', (e) => { if (sx0 !== null && Math.abs(e.clientX - sx0) > 50 && lbList.length > 1) lbStep(e.clientX < sx0 ? 1 : -1); sx0 = null; });

  document.addEventListener('keydown', (e) => {
    if (!lb.hidden) {
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowRight') lbStep(1);
      else if (e.key === 'ArrowLeft') lbStep(-1);
      return;
    }
    if (e.key === 'Escape') closeModal();
  });

  // ---------- toast ----------
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800);
  }

  // ---------- sparkle / confetti burst ----------
  function burst(rect, kind) {
    if (reduceMotion.matches) return;
    const fx = $('#fx');
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const count = kind === 'confetti' ? 46 : 30;
    const colors = kind === 'confetti' ? ['#A4161A', '#C9A227', '#1B4332', '#F3DC8A', '#FFF8EE', '#2D6A4F'] : ['#F6E3A1', '#C9A227', '#FFF8EE', '#E9CF72'];
    for (let i = 0; i < count; i++) {
      const el = document.createElement('i');
      const size = kind === 'confetti' ? 6 + Math.random() * 6 : 4 + Math.random() * 8;
      const c = colors[i % colors.length];
      el.style.cssText = `left:${cx}px;top:${cy}px;width:${size}px;height:${kind === 'confetti' ? size * 0.5 : size}px;background:${c};` +
        (kind === 'confetti' ? 'border-radius:2px;' : `border-radius:50%;box-shadow:0 0 ${size}px ${c};` + (i % 3 === 0 ? 'clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%);border-radius:0;' : ''));
      fx.appendChild(el);
      const a = Math.random() * Math.PI * 2;
      const dist = (kind === 'confetti' ? 90 : 50) + Math.random() * (kind === 'confetti' ? 140 : 90);
      const dx = Math.cos(a) * dist, dy = Math.sin(a) * dist - (kind === 'confetti' ? 60 : 20);
      const anim = el.animate([
        { transform: 'translate(-50%,-50%) scale(.4) rotate(0)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(calc(-50% + ${dx * 1.1}px), calc(-50% + ${dy + (kind === 'confetti' ? 120 : 30)}px)) scale(.6) rotate(${Math.random() * 720}deg)`, opacity: 0 },
      ], { duration: (kind === 'confetti' ? 1400 : 900) + Math.random() * 400, easing: 'cubic-bezier(.15,.7,.3,1)' });
      anim.onfinish = () => el.remove();
    }
  }

  // ---------- falling snow ----------
  function snow() {
    const c = $('#snow');
    const ctx = c.getContext('2d');
    let flakes = [], W = 0, H = 0, raf = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(70, (W * H) / 14000));
      while (flakes.length < target) flakes.push(mk(true));
      flakes.length = target;
    };
    const mk = (anyY) => ({ x: Math.random() * W, y: anyY ? Math.random() * H : -5, r: 0.8 + Math.random() * 2.2, s: 0.25 + Math.random() * 0.6, w: Math.random() * Math.PI * 2, o: 0.35 + Math.random() * 0.5 });
    const frame = () => {
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.y += f.s; f.w += 0.01; f.x += Math.sin(f.w) * 0.3;
        if (f.y > H + 5) Object.assign(f, mk(false));
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,248,238,${f.o})`; ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { cancelAnimationFrame(raf); if (!reduceMotion.matches && !document.hidden) raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H); };
    addEventListener('resize', resize);
    document.addEventListener('visibilitychange', start);
    reduceMotion.addEventListener?.('change', start);
    resize(); start();
  }

  // ---------- preview panel (only with ?preview=secret) ----------
  function previewPanel() {
    const wrap = document.createElement('div');
    wrap.className = 'pv';
    const toLocalInput = (epoch) => { const p = tzParts(epoch); return `${p.y}-${pad(p.m)}-${pad(p.d)}T${pad(p.h)}:${pad(p.mi)}`; };
    wrap.innerHTML = `
      <div class="pv-panel" hidden>
        <h4>🔧 Modo vista previa</h4>
        <label><input type="checkbox" id="pvAll" checked> Desbloquear todas las puertas</label>
        <label style="display:block">Fecha simulada (${esc(TZ)}):<input type="datetime-local" id="pvDate"></label>
        <div class="pv-row">
          <button data-d="2026-11-30T12:00">30 nov</button><button data-d="2026-12-01T09:00">1 dic</button>
          <button data-d="2026-12-13T12:00">13 dic</button><button data-d="2026-12-24T12:00">24 dic</button>
          <button data-d="2026-12-26T12:00">26 dic</button><button data-d="now">Ahora</button>
        </div>
        <div class="pv-row"><button id="pvResetOpen">Reiniciar puertas abiertas</button><button id="pvResetScratch">Reiniciar vales rascados</button></div>
        <p class="pv-note">El progreso no se guarda en este modo. Los botones de reinicio también borran lo guardado en este dispositivo.</p>
      </div>
      <button class="pv-toggle">🔧 Preview</button>`;
    document.body.appendChild(wrap);
    const panel = $('.pv-panel', wrap);
    const inp = $('#pvDate', wrap);
    const all = $('#pvAll', wrap);
    const sync = () => { inp.value = toLocalInput(now()); };
    const setDate = (val) => {
      if (val === 'now') simOffset = 0;
      else { const [d, t] = val.split('T'); const [y, m, dd] = d.split('-').map(Number); const [h, mi] = (t || '12:00').split(':').map(Number); simOffset = zonedEpoch(y, m, dd, h, mi) - Date.now(); }
      sync(); lastDayKey = 0; tick();
    };
    $('.pv-toggle', wrap).addEventListener('click', () => { panel.hidden = !panel.hidden; sync(); });
    inp.addEventListener('change', () => inp.value && setDate(inp.value));
    wrap.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => setDate(b.dataset.d)));
    all.addEventListener('change', () => { unlockAll = all.checked; lastDayKey = 0; tick(); });
    $('#pvResetOpen', wrap).addEventListener('click', () => { store.reset('opened'); refreshDoors(); toast('Puertas reiniciadas'); });
    $('#pvResetScratch', wrap).addEventListener('click', () => { store.reset('scratched'); store.reset('redeemed'); toast('Vales reiniciados'); });
    // handy for automated checks
    window.__advPreview = { setDate, setUnlockAll: (v) => { all.checked = v; unlockAll = v; lastDayKey = 0; tick(); } };
  }

  // ---------- go ----------
  buildBoard();
  if (PREVIEW) previewPanel();
  tick();
  refreshDoors();
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastDayKey = 0; tick(); } });
  snow();
})();
