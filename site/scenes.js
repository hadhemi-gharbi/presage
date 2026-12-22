/* The small worlds of the apps. "alive": loops in the present, and pauses off screen. */
import { L, euros } from './locale.js';
const E = '#1b1444', V = '#5a3df0', A = '#c21f3d', R = '#ff5a7f', J = '#ffc93c';
let ids = 0; export const uid = () => 'k' + ++ids;
const eye = (x, y, r, edge, d) => `<g class="blink alive" style="--d:${d}s"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${edge ? `stroke="${E}" stroke-width="4"` : ''}/><circle class="pupil" data-d="${r * .42}" cx="${x}" cy="${y}" r="${r * .55}" fill="${E}"/></g>`;
export const eyes = (x, y, gap, r, edge, d = -((x * 7 + y * 3) % 47) / 10) => eye(x - gap, y, r, edge, d) + eye(x + gap, y, r, edge, d);

/* ---- Mail: a paper plane ---- */
export const plane = `<svg class="sky" viewBox="0 0 330 220" preserveAspectRatio="none" aria-hidden="true"><g class="plane alive"><path d="M-16 -9L18 0L-16 9L-9 0Z" fill="${V}"/><path d="M-9 0H18" stroke="#fff" stroke-width="2"/></g></svg>`;

/* ---- House: a cat in the lounge ---- */
export const smoke = `<path d="M232 4h26v44l-26 -14z" fill="${E}"/>${[0, 1, 2].map((i) => `<circle class="smoke alive" style="--i:${i}" cx="245" cy="-4" r="8" fill="#fff"/>`).join('')}`;
export const cat = (dark) => (dark ? `<g class="blink alive" style="--d:-1s"><circle cx="58" cy="202" r="3.600" fill="${J}"/><circle cx="69" cy="202" r="3.600" fill="${J}"/></g>`
  : `<path class="tail alive" d="M80 214C96 214 98 204 92 196" fill="none" stroke="${E}" stroke-width="5" stroke-linecap="round"/><path d="M51 216V198L53 187L59 193H68L74 187L76 198C84 202 86 210 85 216Z" fill="${E}"/><g class="blink alive" style="--d:-1s"><circle cx="58.500" cy="201" r="3" fill="${J}"/><circle cx="68.500" cy="201" r="3" fill="${J}"/></g>`);
export const cook = `<g class="chef alive"><circle cx="206" cy="194" r="9" fill="#f0a878"/><path d="M194 217C194 204 218 204 218 217Z" fill="${R}"/><path d="M197 190V182H215V190Z" fill="#fff"/></g>`;
export const puddle = (later) => `<g ${later ? 'class="puddle"' : ''}><path d="M236 240C236 234 300 234 304 240C304 245 236 245 236 240Z" fill="#7db8ff"/></g><path class="drip alive" d="M262 232q5 6 0 9q-5 -3 0 -9z" fill="#7db8ff"/>`;

/* ---- Photos ---- */
export const portrait = `<rect width="80" height="60" fill="#ffb59a"/><path d="M12 64C12 44 68 44 68 64Z" fill="${V}"/><circle cx="40" cy="30" r="16" fill="#8a4b2f"/><path d="M23 30C20 8 60 8 57 30C50 20 34 24 23 30Z" fill="${E}"/>${eyes(40, 30, 6, 4)}<path d="M35 38Q40 42 45 38" stroke="#fff" stroke-width="2.200" fill="none" stroke-linecap="round"/>`;

/* ---- Delivery ---- */
export const river = `<path class="wave1 alive" d="M-60 138C60 108 190 172 300 138S480 112 620 150" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="22 38" opacity=".75"/><g class="boat alive"><path d="M-16 0H16L10 9H-10Z" fill="${A}"/><path d="M0 -3V-20L13 -5Z" fill="#fff"/></g>`;
export const truck = (closed, later) => `<g class="${closed ? 'truck far' : 'truck'} alive" ${later ? 'style="animation-delay:1.5s"' : ''}><rect x="-24" y="-18" width="30" height="24" rx="6" fill="#ffd84d" stroke="${E}" stroke-width="3"/><path d="M6 -10H16L23 -1V6H6Z" fill="#fff" stroke="${E}" stroke-width="3" stroke-linejoin="round"/><circle cx="-13" cy="8" r="6" fill="${E}"/><circle cx="12" cy="8" r="6" fill="${E}"/></g>`;

/* ---- Rents: neighbours at their windows ---- */
const PEOPLE = { Hugo: ['#f2b48c', '#8a3f1d', R], Awa: ['#8a4b2f', E, J], Marc: ['#ffd0ae', '#9a9ab5', '#1fa968'] };
export const pane = (label, leaving) => {
  const k = uid(), g = PEOPLE[label]; const shutter = (c) => `<g class="${c}"><rect x="6" y="6" width="88" height="86" rx="14" fill="${V}"/><path d="M14 26H86M14 44H86M14 62H86M14 80H86" stroke="#fff" stroke-opacity=".35" stroke-width="3"/></g>`;
  return `<svg viewBox="0 0 100 104" aria-hidden="true"><clipPath id="${k}"><rect x="6" y="6" width="88" height="86" rx="14"/></clipPath><g clip-path="url(#${k})"><rect width="100" height="100" fill="#a9ccff"/>${g ? `<g class="${leaving ? 'walks-out' : 'waves-hello alive'}" style="--d:${-label.length}s">
    <path d="M18 100C18 72 82 72 82 100Z" fill="${g[2]}"/>${label === 'Awa' ? `<circle cx="50" cy="42" r="26" fill="${g[1]}"/>` : ''}<circle cx="50" cy="50" r="20" fill="${g[0]}"/>${label === 'Awa' ? '' : `<path d="M29 50C26 22 74 22 71 50C64 38 40 38 29 50Z" fill="${g[1]}"/>`}${eyes(50, 50, 8, 5)}<path d="${leaving ? 'M44 63Q50 58 56 63' : 'M43 60Q50 67 57 60'}" stroke="${E}" stroke-width="2.500" fill="none" stroke-linecap="round"/>${leaving ? `<rect x="66" y="76" width="24" height="20" rx="4" fill="${J}" stroke="${E}" stroke-width="3"/><path d="M73 76V70H83V76" fill="none" stroke="${E}" stroke-width="3"/>` : ''}</g>` : ''}${leaving ? shutter('shutter') : g ? '' : shutter('')}</g><rect x="1" y="90" width="98" height="11" rx="5.500" fill="${E}"/></svg>`;
};

/* ---- Savings: two jars and a bike ---- */
export const jar = (i, before, after, later) => {
  const k = uid(), y = (p) => 122 - 96 * p, emblem = i ? `<rect x="59" y="62" width="32" height="20" rx="3" fill="${E}"/><path d="M52 87H98" stroke="${E}" stroke-width="5" stroke-linecap="round"/>` : `<circle cx="75" cy="75" r="12" fill="${A}"/>`;
  return `<svg viewBox="0 0 150 130" aria-hidden="true"><clipPath id="${k}"><rect x="22" y="24" width="106" height="98" rx="24"/></clipPath><rect x="19" y="21" width="112" height="104" rx="27" fill="#fff"/>${later ? '' : `<g class="coin alive" style="--i:${i};--y:${y(after)}px"><circle cx="75" cy="0" r="9" fill="${J}" stroke="${E}" stroke-width="2.500"/></g>`}
    <g clip-path="url(#${k})"><g class="${later ? 'drains' : ''}" style="--from:${y(before)}px;--i:${i};transform:translateY(${y(after)}px)"><path class="ripple alive" d="M-60 6Q-45 -4 -30 6T0 6T30 6T60 6T90 6T120 6T150 6T180 6T210 6V130H-60Z" fill="${J}"/></g></g><rect x="50" y="54" width="50" height="42" rx="9" fill="#fff"/>${emblem}<rect x="30" y="8" width="90" height="17" rx="8" fill="${V}"/></svg>`;
};
const wheel = (x) => `<g class="wheel alive"><circle cx="${x}" cy="54" r="16" fill="none" stroke="${E}" stroke-width="4"/><path d="M${x - 14} 54H${x + 14}M${x} 40V68" stroke="${E}" stroke-width="2"/></g>`;
export const bike = (state) => `<svg class="bike-lane ${state}" viewBox="0 0 330 74" aria-hidden="true"><path d="M4 72H326" stroke="${E}" stroke-opacity=".25" stroke-width="4" stroke-linecap="round" stroke-dasharray="14 13"/><g class="bike ${state === 'riding' ? 'alive' : ''}">${wheel(132)}${wheel(196)}<path d="M132 54L150 28H184L164 54H132M150 28L164 54M184 28L196 54M180 18L184 28M172 16H183M146 20L150 28M139 19H152" fill="none" stroke="${A}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>${state === 'parked' ? `<g class="price alive"><path d="M172 16C190 2 214 4 226 12" fill="none" stroke="${E}" stroke-width="2"/><rect x="218" y="10" width="66" height="28" rx="14" fill="#fff"/><text x="251" y="29">${euros(900)}</text></g>` : ''}</svg>`;

/* ---- Robot: the town scrolls by ---- */
const roof = (x, w, h, c, extra = '') => `<g transform="translate(${x} ${98 - h})"><rect width="${w}" height="${h}" rx="7" fill="${c}"/><rect x="9" y="${h - 24}" width="15" height="24" rx="4" fill="${E}"/>${extra}</g>`;
const street = (dx) => `<g transform="translate(${dx} 0)">${roof(6, 66, 52, '#fff', `<path d="M46 10V26M38 18H54" stroke="#1fa968" stroke-width="7"/>`)}<path d="M100 98V74" stroke="${E}" stroke-width="5"/><circle cx="100" cy="64" r="17" fill="#2fbf7f"/>${roof(130, 60, 42, J, `<path d="M32 12H52M32 22H52" stroke="${E}" stroke-width="4" stroke-linecap="round"/>`)}${roof(222, 72, 60, '#a9ccff', `<path d="M50 0V-22L66 -15L50 -8" fill="${R}" stroke="${E}" stroke-width="3"/><circle cx="50" cy="20" r="8" fill="#fff"/>`)}<path d="M318 98V78" stroke="${E}" stroke-width="5"/><circle cx="318" cy="70" r="13" fill="#2fbf7f"/>${roof(344, 62, 50, '#cfc4ff', `<circle cx="42" cy="17" r="10" fill="#fff" stroke="${E}" stroke-width="3"/><path d="M42 11V17H47" stroke="${E}" stroke-width="2.500" fill="none"/>`)}</g>`;
export const town = (halt, later) => { const k = uid(); return `<svg class="drawing town ${halt ? 'stop' : ''} ${later ? 'brakes' : ''}" viewBox="0 0 420 118" aria-hidden="true"><clipPath id="${k}"><rect width="420" height="118" rx="16"/></clipPath><g clip-path="url(#${k})"><g class="scenery alive">${street(0)}${street(420)}</g><path d="M0 108H420" stroke="${E}" stroke-width="4"/>
  <g transform="translate(164 46)"><g class="chassis alive"><path d="M15 14V-2" stroke="${V}" stroke-width="4"/><circle class="antenna alive" cx="15" cy="-4" r="5" fill="${R}"/><rect y="10" width="84" height="42" rx="15" fill="${V}" stroke="#fff" stroke-width="3"/>${halt ? '<path d="M48 31q5 5 10 0M66 31q5 5 10 0" stroke="#fff" stroke-width="3.500" fill="none" stroke-linecap="round"/>' : eyes(62, 30, 9, 7.5)}</g>${[18, 66].map((x) => `<g class="spins alive"><circle cx="${x}" cy="51" r="11" fill="${E}"/><path d="M${x - 6} 51H${x + 6}" stroke="#fff" stroke-width="3"/></g>`).join('')}${halt ? [0, 1].map((i) => `<text class="snore alive" style="--i:${i}" x="${92 + i * 12}" y="${8 - i * 8}">z</text>`).join('') : ''}</g></g></svg>`; };

/* ---- Shop ---- */
export const snow = `<svg class="snow" viewBox="0 0 560 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<circle class="flake alive" style="--d:${-(i * 37 % 90) / 10}s;--t:${7 + i % 5}s" cx="${(i * 97 + 20) % 560}" cy="-10" r="${3 + i % 4}" fill="#fff"/>`).join('')}</svg>`;

/* ---- Permissions: five small gestures, five padlocks ---- */
const S = `fill="none" stroke="${E}" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"`;
const ICONS = [
  `<path d="M2 14C8 4 20 4 26 14C20 24 8 24 2 14Z" fill="#fff" stroke="${E}" stroke-width="2.800"/><circle class="pupil" data-d="3.500" cx="14" cy="14" r="4.500" fill="${E}"/>`,
  `<g class="write alive"><path d="M7 20L9 14L19 4L24 9L14 19Z" ${S} style="fill:${J}"/></g><path class="stroke alive" pathLength="1" d="M4 25H23" ${S}/>`,
  `<g class="descends alive"><path d="M14 3V16M8 11L14 17L20 11" ${S}/></g><path d="M4 19V25H24V19" ${S}/>`,
  `<circle cx="10" cy="9" r="5" ${S} style="fill:${R}"/><path d="M2 25C2 16 18 16 18 25" ${S}/><g class="extra alive"><path d="M22 6V14M18 10H26" ${S}/></g>`,
  `<path d="M7 10L8 25H20L21 10" ${S} style="fill:#fff"/><g class="lid alive"><path d="M4 9H24M11 5H17" ${S}/></g>`,
];
export const gesture = (i, yes, loses, n) => `<svg class="icon" viewBox="0 0 28 28" aria-hidden="true">${yes ? ICONS[i] : `<g ${loses ? `class="padlock" style="--i:${n}"` : ''}><path d="M9 13V9a5 5 0 0 1 10 0v4" ${S}/><rect x="5" y="12" width="18" height="14" rx="4" fill="${loses ? A : E}"/></g>`}</svg>`;
export const ines = (sad) => `<svg class="ines" viewBox="0 0 100 92" aria-hidden="true"><path d="M8 92C8 66 92 66 92 92Z" fill="${V}"/><path d="M24 78C16 20 84 20 76 78Z" fill="${E}"/><circle cx="50" cy="50" r="21" fill="#e2a07a"/><path d="M29 47C30 24 70 24 71 47C60 40 48 38 42 33C41 40 36 45 29 47Z" fill="${E}"/>${eyes(50, 51, 8.500, 5.500)}<path d="${sad ? 'M44 65Q50 60 56 65' : 'M43 61Q50 68 57 61'}" stroke="${E}" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>`;

/* ---- Menu: the dishes, and their tomatoes ---- */
const steam = [38, 55, 72].map((x, i) => `<path class="steam alive" style="--i:${i}" d="M${x} 32q-6 -7 0 -13t0 -13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`).join('');
const bowl = (c, d) => `<path d="M14 50H96C94 82 76 90 55 90S16 82 14 50Z" fill="${c}"/><ellipse cx="55" cy="50" rx="41" ry="12" fill="${d}"/>`, plate = '<ellipse cx="55" cy="74" rx="52" ry="16" fill="#fff"/>';
const DISHES = [
  bowl(V, J) + '<ellipse cx="46" cy="50" rx="10" ry="3.500" fill="none" stroke="#fff" stroke-width="3"/><ellipse cx="68" cy="52" rx="8" ry="3" fill="none" stroke="#fff" stroke-width="3"/>',
  `<g fill="#2fbf7f"><circle cx="30" cy="44" r="13"/><circle cx="50" cy="36" r="15"/><circle cx="74" cy="42" r="14"/></g>${bowl('#fff', '#1fa968')}`,
  plate + '<ellipse cx="55" cy="68" rx="43" ry="14" fill="#e08a3c"/><ellipse cx="55" cy="65" rx="37" ry="11" fill="#ffd84d"/><g fill="#e8453c"><ellipse cx="40" cy="63" rx="7" ry="3.500"/><ellipse cx="62" cy="69" rx="7" ry="3.500"/></g>',
  plate + '<path d="M22 72C24 38 86 38 88 72Q55 84 22 72Z" fill="#ffe9b0"/><g fill="#9a5b34"><path d="M36 56q8 -12 16 0z"/><path d="M58 64q8 -12 16 0z"/><rect x="42" y="55" width="4" height="8" rx="2"/><rect x="64" y="63" width="4" height="8" rx="2"/></g>',
  plate + '<rect x="24" y="60" width="62" height="13" rx="4" fill="#ffd84d"/><rect x="26" y="51" width="58" height="11" rx="4" fill="#e8453c"/><rect x="24" y="41" width="62" height="12" rx="4" fill="#ffe9b0"/><path d="M28 43Q36 58 44 44T62 44T82 43" fill="none" stroke="#e08a3c" stroke-width="5" stroke-linecap="round"/>',
];
export const dish = (i, tomato) => `<svg viewBox="0 -4 110 100" aria-hidden="true"><g class="plate">${tomato && i === 1 ? '' : steam}${DISHES[i]}</g>${tomato ? `<g class="tomato"><g class="wobbles alive" style="--d:${-i * .7}s"><circle cx="78" cy="${i === 1 ? 38 : 44}" r="14" fill="#e8453c"/><path d="M71 ${i === 1 ? 26 : 32}L78 ${i === 1 ? 30 : 36}L85 ${i === 1 ? 26 : 32}" stroke="#1fa968" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${eyes(78, i === 1 ? 39 : 45, 5, 4)}</g></g>` : ''}</svg>`;
