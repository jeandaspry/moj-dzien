// Daty jako tekst RRRR-MM-DD. Liczenie idzie po UTC, żeby zmiana czasu nie przesuwała dni.
const DOBA = 86400000, p2 = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const hm = d => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const nr = s => Date.UTC(+s.slice(0, 4), s.slice(5, 7) - 1, +s.slice(8, 10)) / DOBA;
export const zNr = n => new Date(n * DOBA).toISOString().slice(0, 10);
export const dodaj = (s, n) => zNr(nr(s) + n);
export const dzienTyg = s => (new Date(nr(s) * DOBA).getUTCDay() + 6) % 7;      // 0 = poniedziałek
export const minuty = g => +g.slice(0, 2) * 60 + +g.slice(3, 5);
export const zMinut = m => `${p2(Math.floor(m / 60) % 24)}:${p2(m % 60)}`;
export const dniMies = (r, m) => new Date(Date.UTC(r, m, 0)).getUTCDate();      // m = 1–12
export function dodajMies(s, n) {                                                // 31 stycznia + miesiąc = 28 lub 29 lutego
  const i = +s.slice(0, 4) * 12 + (+s.slice(5, 7) - 1) + n, r = Math.floor(i / 12), m = i - r * 12 + 1;
  return `${r}-${p2(m)}-${p2(Math.min(+s.slice(8, 10), dniMies(r, m)))}`;
}
export const DNI = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];
export const DNI_KR = ['pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.', 'niedz.'];
export const MIES = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
export const MIES_D = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
export const POWT = { '': 'nie', dzien: 'codziennie', robocze: 'w dni robocze', tydzien: 'co tydzień', miesiac: 'co miesiąc', rok: 'co rok' };
export function dataSlownie(s, dzis) {
  const r = nr(s) - nr(dzis); if (r === 0) return 'dziś'; if (r === 1) return 'jutro'; if (r === -1) return 'wczoraj';
  return `${DNI_KR[dzienTyg(s)]} ${+s.slice(8)} ${MIES_D[s.slice(5, 7) - 1]}${s.slice(0, 4) !== dzis.slice(0, 4) && Math.abs(r) > 60 ? ' ' + s.slice(0, 4) : ''}`;
}
// k-ty termin powtarzania liczony zawsze od daty początkowej
function termin(kotw, powt, k) {
  if (powt === 'dzien') return dodaj(kotw, k);
  if (powt === 'tydzien') return dodaj(kotw, 7 * k);
  if (powt === 'miesiac') return dodajMies(kotw, k);
  if (powt === 'rok') return dodajMies(kotw, 12 * k);
}
export function nastepny(kotw, powt, po) {                                       // pierwszy termin późniejszy niż `po`
  if (powt === 'robocze') { let d = dodaj(po < kotw ? dodaj(kotw, -1) : po, 1); while (dzienTyg(d) > 4) d = dodaj(d, 1); return d; }
  const krok = { dzien: 1, tydzien: 7, miesiac: 31, rok: 366 }[powt]; let k = Math.max(0, Math.floor((nr(po) - nr(kotw)) / krok) - 1);
  while (termin(kotw, powt, k) <= po) k++;
  return termin(kotw, powt, k);
}
export function terminy(w, od, doo) {                                            // wszystkie dni wpisu w zakresie [od, doo]
  if (!w.data) return []; if (!w.powt) return w.data >= od && w.data <= doo ? [w.data] : [];
  const wy = []; let d = w.data;
  if (d < od) d = nastepny(w.kotwica || w.data, w.powt, dodaj(od, -1));
  while (d <= doo) { wy.push(d); d = nastepny(w.kotwica || w.data, w.powt, d); }
  return wy;
}
export const odm = (n, a, b, c) => { const d = n % 10, s = n % 100; return `${n} ${n === 1 ? a : d >= 2 && d <= 4 && (s < 12 || s > 14) ? b : c}`; };
