import { L, euros } from './locale.js';
export const $ = (q, n = document) => n.querySelector(q), clamp = (x) => Math.min(1, Math.max(0, x));
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const spring = 'cubic-bezier(.16,1,.3,1)', closers = [], refreshers = [];
const track = () => `<span class="track" aria-hidden="true">${L('Glisse', 'Slide')}<svg width="44" height="18" viewBox="0 0 44 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l6 6-6 6"/><path d="M18 3l6 6-6 6"/><path d="M33 3l6 6-6 6"/></svg></span>`;

/** The same page drawn twice: now, and next in a circle that opens under the finger. */
export function presage(root, { initial, actions, render, backdrops, onOpen, onConfirm, onReset, onNames }) {
  root.innerHTML = '<div class="world present"><div class="content"></div></div><div class="world future" aria-hidden="true"><div class="content"></div></div><div class="ring"></div><canvas aria-hidden="true"></canvas><p class="sr-only" role="status"></p>';
  const present = $('.present', root), future = $('.future', root), cp = $('.content', present), cf = $('.content', future), ring = $('.ring', root), sheet = root.querySelector(':scope > canvas'), announce = $('[role=status]', root), ctx = sheet.getContext('2d');
  if (backdrops) { present.prepend(backdrops[0]); future.prepend(backdrops[1]); }
  const isApp = root.classList.contains('app');
  let state = initial, view = null, gesture = null, r = 0, loop = 0, before = 0, sparks = [], tried = false;
  const buttons = (e) => `<div class="gestures">${Object.entries(actions).map(([k, a], i) => { const ok = a.enabled(e); return `<div class="gesture">${track()}<button type="button" data-act="${k}" ${ok ? '' : 'disabled'} class="${!i && !isApp && !tried ? 'beckon' : ''}">${L(...(ok ? a.label : a.done))}</button>${isApp && ok ? `<span class="hint" aria-hidden="true"><i>${L('reste appuyé', 'press and hold')}</i></span>` : ''}</div>`; }).join('')}${isApp && e !== initial ? `<button type="button" class="again">${L('Recommencer', 'Start over')}</button>` : ''}</div>`;
  const show = () => { cp.innerHTML = render(state, null, buttons(state)); root.dispatchEvent(new CustomEvent('change', { detail: state !== initial })); };
  const spark = (x, y, vx, vy, life, size, tint, fall, square) => sparks.push({ x, y, vx, vy, life, age: 0, size, tint, fall, square, spin: Math.random() * 6 });
  const paint = (dt) => {
    const w = root.clientWidth, h = root.clientHeight;
    if (view) {
      const R = r * view.max; future.style.clipPath = `circle(${R}px at ${view.x}px ${view.y}px)`;
      Object.assign(ring.style, { width: 2 * R + 'px', height: 2 * R + 'px', transform: `translate(${view.x - R}px, ${view.y - R}px)`, opacity: r > 0 && r < 1 ? 1 : 0 });
      if (!reduced && !view.peek && r > .02 && r < 1) for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283, x = view.x + Math.cos(a) * R, y = view.y + Math.sin(a) * R, v = (view.goal ? 190 : -90) * Math.random(); if (x > 0 && y > 0 && x < w && y < h) spark(x, y, Math.cos(a) * v, Math.sin(a) * v, .35 + Math.random() * .45, 2 + Math.random() * 4, ['#fff', '#ffd84d', '#5a3df0'][i % 3], 60); }
    }
    const e = Math.min(2, devicePixelRatio || 1); if (sheet.width !== Math.round(w * e) || sheet.height !== Math.round(h * e)) { sheet.width = Math.round(w * e); sheet.height = Math.round(h * e); }
    ctx.setTransform(e, 0, 0, e, 0, 0); ctx.clearRect(0, 0, w, h); sparks = sparks.filter((g) => (g.age += dt) < g.life);
    for (const g of sparks) {
      g.vy += g.fall * dt; if (g.square) { g.vx *= 1 - dt * 1.6; g.vy *= 1 - dt * .9; } g.x += g.vx * dt; g.y += g.vy * dt; const p = g.age / g.life; ctx.globalAlpha = 1 - p ** 4; ctx.fillStyle = g.tint; ctx.save(); ctx.translate(g.x, g.y);
      if (g.square) { ctx.rotate(g.spin + g.age * 4); ctx.scale(1, Math.cos(g.age * 7 + g.spin)); ctx.beginPath(); g.square === 1 ? ctx.roundRect(-g.size, -g.size * .55, g.size * 2, g.size * 1.1, 2) : ctx.arc(0, 0, g.size * .7, 0, 7); } else { ctx.beginPath(); ctx.arc(0, 0, g.size * (1 - p), 0, 7); }
      ctx.fill(); ctx.restore();
    }
    ctx.globalAlpha = 1;
  };
  const frame = (t) => {
    const dt = Math.min(.05, (t - before) / 1000); before = t; loop = 0;
    if (view && !view.finishedNow) {
      const direction = Math.sign(view.goal - r), n = r + direction * dt * (direction > 0 ? .35 + r * 2 : .7 + r * 2.6); r = reduced ? view.goal : direction > 0 ? Math.min(view.goal, n) : Math.max(view.goal, n); view.elapsed += dt; const p = reduced ? 1 : 1 - (1 - clamp((view.elapsed - .1) / .9)) ** 3;
      cf.querySelectorAll('.counter').forEach((n) => { const x = +n.dataset.from + (n.dataset.a - n.dataset.from) * p; n.textContent = n.dataset.u ? Math.round(x) + '\u00a0' + n.dataset.u : euros(x); });
    }
    paint(dt); if (view && r === 0 && !view.goal) clear();
    if ((view && !view.finishedNow && (r !== view.goal || view.elapsed < 1.2)) || sparks.length) loop = requestAnimationFrame(frame);
  };
  const start = () => { if (!loop) { before = performance.now(); loop = requestAnimationFrame(frame); } };
  const clear = () => { future.getAnimations().forEach((a) => a.cancel()); cf.innerHTML = ''; future.style.clipPath = ''; ring.style.opacity = 0; view = null; r = 0; };
  const release = (v, anim) => { v.z.classList.remove('held'); v.b.classList.remove('nudging'); v.b.style.removeProperty('--dx'); if (anim && v.c && !reduced) v.b.animate([{ transform: `translateX(${v.c * v.travel}px)` }, { transform: 'none' }], { duration: 320, easing: spring }); v.c = 0; };
  const draw = () => { cf.innerHTML = render(state, view.after, buttons(state), view.k); onOpen?.(state, view.after, view.k, cf); };
  const peekOpen = (peek = .46) => { const b = $('[data-act]:not(:disabled)', present); if (!b || (view && !view.peek)) return; const q = b.getBoundingClientRect(); openAt(b, q.x + q.width / 2, q.y + q.height / 2, true, peek); }, peekClose = () => { if (view?.peek) shut(); };
  const phase = (p) => root.dispatchEvent(new CustomEvent('phase', { detail: p }));
  const openAt = (b, x, y, silent, peek) => {
    if (!peek) closers.forEach((f) => f !== shut && f()); if (view && view.b !== b) { release(view, 0); clear(); }
    if (!view) {
      const p = root.getBoundingClientRect(), z = b.parentElement, k = b.dataset.act, after = actions[k].perform(state); x -= p.x; y -= p.y; if (!silent) { tried = true; b.classList.remove('beckon'); }
      view = { b, z, k, x, y, c: 0, after, elapsed: 0, travel: z.clientWidth - b.offsetWidth, max: Math.hypot(Math.max(x, p.width - x), Math.max(y, p.height - y)) + 8 };
      draw();
    } else if (view.peek && !peek) { view.elapsed = 0; draw(); } // the peeked preview starts over
    if (!silent) announce.textContent = `${L('Si tu le fais :', 'If you do this:')} ${L(...actions[view.k].says)} ${L('Flèche droite pour le faire, Échap pour revenir.', 'Right arrow to do it, Escape to go back.')}`;
    view.peek = peek; if (peek) { view.goal = peek; b.classList.add('nudging'); start(); return; }
    if (view.goal !== 1) phase('open'); view.goal = 1; view.z.classList.add('held'); start();
  };
  const shut = () => { if (!view || view.finishedNow) return; release(view, 1); if (view.goal) phase('rest'); view.goal = 0; gesture = null; announce.textContent = ''; start(); };
  const slide = (c) => { view.c = clamp(c); view.b.style.setProperty('--dx', view.c * view.travel + 'px'); if (view.c >= .97) perform(); };
  const perform = () => {
    const v = view; gesture = null; v.finishedNow = true; phase('done'); state = v.after; r = 1; paint(0); const w = root.clientWidth, h = root.clientHeight; if (isApp) root.style.minHeight = root.offsetHeight + 'px';
    if (!reduced) for (let i = 0; i < 90; i++) { const a = -Math.PI * (.12 + Math.random() * .76), s = Math.min(1100, h * 1.5) * (.35 + Math.random() * .75); spark(v.x + v.travel, v.y, Math.cos(a) * s, Math.sin(a) * s, 1.6 + Math.random() * 1.4, 5 + Math.random() * 6, ['#5a3df0', '#ffd84d', '#ff5a7f', '#2fc98a', '#fff'][i % 5], 900, 1 + i % 2); }
    onConfirm?.(); show(); announce.textContent = L('C’est fait.', 'Done.'); ($('[data-act]:not(:disabled)', present) || $('.again', present) || $('#restart')).focus({ preventScroll: true });
    future.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 0 : 700, easing: 'ease-out', fill: 'forwards' }).finished.then(() => { if (view === v) clear(); }, () => {}); start();
  };
  closers.push(shut);
  root.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-act]:not(:disabled)'); if (!b || e.button || view?.finishedNow) return; const already = view?.b === b && view.goal === 1; openAt(b, e.clientX, e.clientY); b.setPointerCapture(e.pointerId); gesture = { x: e.clientX, t: performance.now(), already, max: 0 }; });
  root.addEventListener('pointermove', (e) => { if (gesture && view) { const dx = e.clientX - gesture.x; gesture.max = Math.max(gesture.max, Math.abs(dx)); slide(dx / view.travel); } });
  root.addEventListener('pointerup', () => { if (!gesture) return; const stayOpen = performance.now() - gesture.t < 260 && gesture.max < 6 && !gesture.already; gesture = null; if (!stayOpen) shut(); });
  root.addEventListener('pointercancel', () => { if (gesture) shut(); }); addEventListener('blur', () => { if (gesture) shut(); }); addEventListener('resize', () => { root.style.minHeight = ''; shut(); });
  root.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-act]')) e.preventDefault(); });
  root.addEventListener('keydown', (e) => {
    const b = e.target.closest?.('[data-act]'); if (!b || view?.finishedNow) return;
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); if (view?.goal) shut(); else { const q = b.getBoundingClientRect(); openAt(b, q.x + q.width / 2, q.y + q.height / 2); } }
    else if (view?.goal && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); slide(view.c + (e.key === 'ArrowRight' ? .34 : -.34)); } else if (e.key === 'Tab') shut();
  });
  const reset = () => { if (view) clear(); root.style.minHeight = ''; state = initial; onReset?.(); show(); };
  root.addEventListener('click', (e) => { if (e.target.closest('.again')) { reset(); $('[data-act]', present).focus({ preventScroll: true }); } });
  refreshers.push(() => { if (view) { release(view, 0); clear(); } announce.textContent = ''; onNames?.(root); show(); });
  onNames?.(root); show();
  if (isApp) { // the mouse is over the button: peek at what comes next
    let timer = 0; root.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse' || e.buttons || !e.target.closest('.present [data-act]:not(:disabled)')) return; clearTimeout(timer); timer = setTimeout(() => peekOpen(.56), 90); });
    root.addEventListener('pointerout', (e) => { if (e.target.closest('[data-act]')) { clearTimeout(timer); peekClose(); } });
  }
  return { reset, peekOpen, peekClose, showHand: (b, x, y) => openAt(b, x, y, true), nudge: (c) => { if (view && !view.finishedNow) { view.c = c; view.b.style.setProperty('--dx', c * view.travel + 'px'); } }, shut, get state() { return state; }, get view() { return view; }, get r() { return r; } };
}
export const refresh = () => refreshers.forEach((f) => f());
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-act]')) closers.forEach((f) => f()); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closers.forEach((f) => f()); });
