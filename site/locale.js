let locale = 'en';
try { locale = localStorage.getItem('locale') || (/^fr/i.test(navigator.language) ? 'fr' : 'en'); } catch { /* storage blocked */ }
const q = new URLSearchParams(location.search).get('lang'); if (q === 'fr' || q === 'en') locale = q;
export const L = (fr, en) => (locale === 'fr' ? fr : en);
export const getLocale = () => locale;
export const setLocale = (l) => { locale = l; try { localStorage.setItem('locale', l); } catch { /* storage blocked */ } };
const n = (x) => Math.round(x).toLocaleString(L('fr-FR', 'en-GB'));
export const euros = (x) => L(n(x) + '\u00a0€', '€' + n(x));
export const time = (m) => L(`${Math.floor(m / 60)}\u00a0h${m % 60 ? '\u00a0' + String(m % 60).padStart(2, '0') : ''}`, `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`);
export const counter = (from, a, u = '') => `<b class="counter" data-from="${from}" data-a="${a}" data-u="${u}">${u ? a + '\u00a0' + u : euros(a)}</b>`;
