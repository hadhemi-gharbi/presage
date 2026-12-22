import { presage, refresh, reduced, $ } from './engine.js';
import { L, getLocale, setLocale } from './locale.js';
import { mountApps, askDemo, bringAlive } from './apps.js';
import { Island } from './island.js';

/* ---- The island ---- */
const sheets = [0, 1].map(() => { const c = document.createElement('canvas'); c.className = 'island3d'; return c; });
let islands = null; try { islands = sheets.map((c, i) => new Island(c, i)); } catch { sheets.forEach((c) => c.remove()); }
const SAYS = {
  wind: ['Sans vent, plus de courant. La maison, les réverbères et la grande roue s’arrêtent.', 'No wind, no power. The house, the street lights and the big wheel all stop.'],
  bridge: ['Le camion reste bloqué, et l’épicerie baisse son rideau.', 'The truck gets stuck, and the shop pulls its shutter down.'],
  tree: ['Les oiseaux s’en vont, et la balançoire tombe avec lui.', 'The birds leave, and the swing falls with it.'],
};
const BUBBLES = {
  wind: [[-3.7, 3.4, 0.9, ['Plus de lumière', 'No more light'], 0.55], [4.35, 4.5, -2.4, ['La roue s’arrête', 'The wheel stops'], 0.95]],
  bridge: [[0, 0, 0, ['Camion bloqué', 'Truck stuck'], 0.6, 'truck'], [4.6, 2.1, 0.9, ['Épicerie fermée', 'Shop closed'], 1]],
  tree: [[-1.6, 4.4, -2.3, ['Les oiseaux partent', 'The birds leave'], 0.75], [0.1, 0.9, -1.2, ['Plus de balançoire', 'No more swing'], 1.15]],
};
const DELAYS = { wind: { wind: 0.15, pane: 0.6, lamp: 0.85, wheel: 0.9 }, bridge: { gate: 0.15, truck: 0.3, blind: 0.9 }, tree: { tree: 0.2, swingFall: 0.75, birds: 0.5 } };
let openedAt = 0;
const hero = presage($('#island'), {
  initial: { wind: true, bridge: true, tree: true },
  backdrops: sheets,
  actions: {
    wind: { label: ['Arrêter l’éolienne', 'Stop the turbine'], done: ['L’éolienne est arrêtée.', 'The turbine is stopped.'], perform: (e) => ({ ...e, wind: false }), enabled: (e) => e.wind, says: SAYS.wind },
    bridge: { label: ['Fermer le pont', 'Close the bridge'], done: ['Le pont est fermé.', 'The bridge is closed.'], perform: (e) => ({ ...e, bridge: false }), enabled: (e) => e.bridge, says: SAYS.bridge },
    tree: { label: ['Couper l’arbre', 'Cut down the tree'], done: ['L’arbre est coupé.', 'The tree is gone.'], perform: (e) => ({ ...e, tree: false }), enabled: (e) => e.tree, says: SAYS.tree },
  },
  render: (e, later, b, k) => `<div>${later ? `<p class="h1">${L('Voilà la suite.', 'Here’s what happens.')}</p>` : `<h1>${L('Fini les <span class="nowrap">«\u00a0Êtes-vous</span> <span class="nowrap">sûr\u00a0?\u00a0»</span>', 'No more <span class="nowrap">“Are you</span> sure?”')}</h1>`}<p class="intro">${later ? L(...SAYS[k]) : L('Un skill pour Claude. Tes boutons montrent ce qui va changer, avant de confirmer.', 'A skill for Claude. Your buttons show what will change, before anyone confirms.')}</p></div>${b}${later ? `<div class="bubbles">${BUBBLES[k].map(([, , , t], i) => `<div class="bubble" data-i="${i}"><span>${L(...t)}</span></div>`).join('')}</div>` : ''}`,
  onOpen: (e, later, k) => { if (!islands) return; islands[1].copy(islands[0]); islands[1].aimAt(later, DELAYS[k]); openedAt = performance.now(); },
  onConfirm: () => { if (islands) islands[0].copy(islands[1]); },
  onReset: () => islands?.[0].aimAt({ wind: true, bridge: true, tree: true }),
});
$('#island').addEventListener('change', (e) => { $('#restart').hidden = !e.detail; $('#show-me').hidden = e.detail; });
$('#restart').onclick = () => { hero.reset(); $('#island [data-act]').focus({ preventScroll: true }); };

/* ---- The guide follows the gesture, and a hand shows it once ---- */
{
  const guide = $('#guide'), hand = $('#hand'), zone = $('#island'); let timer = 0, demo = null, touched = false;
  const go = (n) => { guide.classList.toggle('open', n > 1); guide.querySelectorAll('[data-step]').forEach((li) => { li.classList.toggle('on', +li.dataset.step === n); li.classList.toggle('seen', +li.dataset.step < n); }); };
  zone.addEventListener('phase', (e) => { clearTimeout(timer); if (e.detail === 'open') { go(2); timer = setTimeout(() => go(3), 1500); } else go(1); });
  go(1);
  const pause = (ms, d) => new Promise((ok, no) => { d.halt = no; setTimeout(ok, ms); });
  const stopDemo = () => { if (!demo) return; const d = demo; demo = null; d.halt?.(); d.anims.forEach((a) => a.cancel()); hand.classList.remove('on'); hero.shut(); };
  const showHand = async () => {
    stopDemo(); const b = zone.querySelector('.present [data-act]:not(:disabled)'); if (!b) return;
    const d = demo = { anims: [] }, z = zone.getBoundingClientRect(), q = b.getBoundingClientRect(), x = q.x - z.x + q.width * .62, y = q.y - z.y + q.height * .55, travel = b.parentElement.clientWidth - b.offsetWidth;
    const T = (dx, dy, s) => `translate(${x + dx}px, ${y + dy}px) scale(${s})`, animateHand = (frames, duration, easing = 'cubic-bezier(.77,0,.175,1)') => { const a = hand.animate(frames, { duration: reduced ? 1 : duration, easing, fill: 'forwards' }); d.anims.push(a); return a.finished; };
    try {
      hand.classList.add('on');
      await animateHand([{ transform: T(150, 130, 1), opacity: 0 }, { transform: T(0, 0, 1), opacity: 1 }], 900, 'cubic-bezier(.23,1,.32,1)');
      await animateHand([{ transform: T(0, 0, 1) }, { transform: T(0, 0, .82) }], 140); if (demo !== d) return;
      hero.showHand(b, q.x + q.width * .62, q.y + q.height * .55); while (hero.r < 1) await pause(60, d); await pause(1700, d); // slow or fast, let the machine finish opening the preview first
      if (!reduced) { // it shows the track, without going all the way
        const started = performance.now(), ph = (t) => (t < .45 ? t / .45 : t < .6 ? 1 : (1 - t) / .4), smoothstep = (t) => t * t * (3 - 2 * t);
        await new Promise((ok, no) => { d.halt = no; const tick = (t) => { if (demo !== d) return; const p = Math.min(1, Math.max(0, (t - started) / 1700)), c = smoothstep(ph(p)) * .5; hero.nudge(c); hand.style.transform = T(c * travel, 0, .82); p < 1 ? requestAnimationFrame(tick) : ok(); }; d.anims.forEach((a) => a.cancel()); hand.style.opacity = 1; hand.style.transform = T(0, 0, .82); requestAnimationFrame(tick); });
      }
      hero.shut(); await animateHand([{ transform: T(0, 0, .82), opacity: 1 }, { transform: T(0, 0, 1), opacity: 1, offset: .25 }, { transform: T(90, 90, 1), opacity: 0 }], 800);
    } catch { return; } finally { hand.style.opacity = hand.style.transform = ''; if (demo === d) { demo = null; hand.classList.remove('on'); d.anims.forEach((a) => a.cancel()); } }
  };
  $('#show-me').onclick = showHand;
  for (const n of ['pointerdown', 'keydown', 'wheel', 'resize', 'blur']) addEventListener(n, (e) => { if (e.target?.closest?.('#show-me')) { touched = true; return; } if (n !== 'blur') touched = true; stopDemo(); }, { capture: true, passive: true });
  if (!reduced) setTimeout(() => { if (!touched && !document.hidden && scrollY < 200) showHand(); }, 2600);
}

if (islands) {
  const c = sheets[0]; let yaw = -0.55, yawGoal = -0.55, pitch = 0, pitchGoal = 0, grab = null, visible = true, before = performance.now(), entrance = reduced ? 1 : 0, average = 16, dpr = Math.min(1.75, devicePixelRatio || 1);
  c.addEventListener('pointerdown', (e) => { grab = { x: e.clientX, l: yawGoal }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => { if (grab) yawGoal = grab.l + (e.clientX - grab.x) * 0.008; });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { grab = null; });
  $('#island').addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !reduced) pitchGoal = (e.clientY / innerHeight - 0.5) * 0.16; });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { before = performance.now(); requestAnimationFrame(tick); } }).observe($('#island'));
  let lastFrame = 0;
  function tick(t) {
    if (!visible || lastFrame === t) return; lastFrame = t; const raw = t - before, dt = Math.min(0.05, Math.max(0, raw / 1000)); before = t; average += (Math.min(raw, 80) - average) * 0.05;
    if (average > 30 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); average = 20; } // slow machine: slightly coarser picture
    entrance = Math.min(1, entrance + dt * 0.75); const en = 1 - (1 - entrance) ** 4; yaw += (yawGoal - yaw) * Math.min(1, dt * 7); pitch += (pitchGoal - pitch) * Math.min(1, dt * 4);
    const l = c.clientWidth, h = c.clientHeight, y = yaw - (1 - en) * 2.6, fl = reduced ? 0 : Math.sin(t / 1300) * 0.09 - (1 - en) * 7, v = hero.view;
    islands[0].advance(dt, reduced); if (!v || hero.r < 1 || v.finishedNow) { islands[0].resize(l, h, dpr); islands[0].draw(y, pitch, fl); }
    if (v) {
      if (!v.finishedNow) islands[1].advance(dt, reduced); else islands[1].advance(dt, reduced); islands[1].resize(l, h, dpr); islands[1].draw(y, pitch, fl);
      const elapsed = (performance.now() - openedAt) / 1000; const pos = [...document.querySelectorAll('#island .future .bubble')].map((b) => { const [x, yy, z, , when, follows] = BUBBLES[v.k][b.dataset.i], [px, py] = islands[1].toScreen(follows ? [islands[1].truck.position.x, 1.5, 2.1] : [x, yy, z]); return { b, when, l: b.offsetWidth, h: b.offsetHeight, x: Math.max(8, Math.min($('#island').clientWidth - b.offsetWidth - 14, c.offsetLeft + px)), y: c.offsetTop + py - 40 }; });
      const [p, q] = pos; if (p && q && Math.abs(p.y - q.y) < p.h + 8 && p.x < q.x + q.l && q.x < p.x + p.l) { const higher = p.y < q.y ? p : q; higher.y = Math.max(p.y, q.y) - p.h - 8; } // two bubbles never cover each other
      for (const o of pos) { const on = elapsed > o.when || reduced; o.b.style.transform = `translate(${o.x}px, ${o.y}px)`; o.b.style.visibility = on ? 'visible' : 'hidden'; o.b.classList.toggle('on', on); }
    }
    requestAnimationFrame(tick);
  }
}

/* ---- Apps and locale ---- */
mountApps($('#grid'));
const tellPhrase = askDemo($('#choices'), $('#try'), (t) => { $('#sentence').textContent = t; $('#c-ask').textContent = `${COMMAND} ${t}`; });
const tellPause = bringAlive($('#apps'), $('#freeze'));
document.querySelectorAll('[role=tab]').forEach((t, i, all) => {
  const select = (n) => all.forEach((x) => { const yes = x === n; x.setAttribute('aria-selected', yes); x.tabIndex = yes ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !yes; });
  t.onclick = () => select(t); t.onkeydown = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = all[1 - i]; select(n); n.focus(); } };
});
document.querySelectorAll('[data-copy]').forEach((b) => {
  let end = 0; const announce = (fr, en) => { b.textContent = L(fr, en); $('#copied').textContent = L(fr, en); clearTimeout(end); end = setTimeout(() => { b.textContent = L(b.dataset.fr, b.dataset.en); $('#copied').textContent = ''; }, 2200); };
  b.onclick = () => { const n = $(b.dataset.copied); navigator.clipboard.writeText(n.textContent).then(() => announce('Copié', 'Copied'), () => { getSelection().selectAllChildren(n); announce('Sélectionné, copie-le', 'Selected, copy it'); }); };
});
const write = () => {
  document.documentElement.lang = getLocale(); document.title = L('Présage', 'Presage'); document.querySelectorAll('[data-fr]').forEach((n) => { n.textContent = L(n.dataset.fr, n.dataset.en); }); document.querySelectorAll('[data-aria-fr]').forEach((n) => n.setAttribute('aria-label', L(n.dataset.ariaFr, n.dataset.ariaEn))); tellPhrase(); tellPause();
  document.querySelectorAll('[data-locale]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.locale === getLocale()));
};
document.querySelectorAll('[data-locale]').forEach((b) => { b.onclick = () => { setLocale(b.dataset.locale); write(); refresh(); }; });
write();
const toTop = $('#to-top'); new IntersectionObserver(([e]) => toTop.classList.toggle('on', !e.isIntersecting)).observe($('#island'));
toTop.onclick = () => { scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); $('#island .present [data-act]:not(:disabled), #restart').focus({ preventScroll: true }); };
Object.assign(window, { __presage: { hero, islands } });
