// Sprawdzanie danych Bilansu w telefonie. Te same reguły są na komputerze w serwer/magazyn.py.
const ZAKRESY = { sredniaDzienna: [1200, 6000], treningiTydzien: [0, 14], typowyTrening: [0, 3000], typowyCzas: [5, 300], doliczanieTreningu: [0, 100], bialko: [20, 400], udzialT: [10, 60], wiek: [18, 100], wzrost: [120, 230], masa: [35, 350], aktywnosc: [1.2, 2.5] };
export const NAZWY = { sredniaDzienna: 'Średni limit', treningiTydzien: 'Treningi w tygodniu', typowyTrening: 'Kalorie treningu', typowyCzas: 'Czas treningu', doliczanieTreningu: 'Doliczanie', bialko: 'Białko', udzialT: 'Tłuszcze', wiek: 'Wiek', wzrost: 'Wzrost', masa: 'Masa ciała', aktywnosc: 'Aktywność' };
export const PUSTY = () => ({ wpisy: [], posilki: [], cele: [], usuniete: {} });
const L = (x, od, doo, co) => { const n = +x; if (x === '' || x === null || x === undefined || !Number.isFinite(n) || n < od || n > doo) throw new Error(`${co}: podaj liczbę od ${od} do ${doo}`.replaceAll('.', ',')); return Math.round(n * 100) / 100; };
const tekst = (t, n) => String(t ?? '').split(/\s+/).filter(Boolean).join(' ').slice(0, n), id = x => { const i = String(x || crypto.randomUUID().replace(/-/g, '').slice(0, 12)); if (!/^[\w-]{4,40}$/.test(i)) throw new Error('Niepoprawny identyfikator'); return i; };
const makro = x => ({ kcal: L(x.kcal, 0, 20000, 'Kalorie'), b: L(x.b ?? 0, 0, 2000, 'Białko'), t: L(x.t ?? 0, 0, 2000, 'Tłuszcze'), w: L(x.w ?? 0, 0, 3000, 'Węglowodany') });
export function sprawdzWpis(x) {
  const nazwa = tekst(x?.nazwa, 200), w = { id: id(x?.id), rodzaj: x?.rodzaj, data: x?.data, nazwa, zm: x?.zm || 1 }; if (!nazwa) throw new Error('Podaj nazwę'); if (!/^\d{4}-\d\d-\d\d$/.test(w.data || '')) throw new Error('Niepoprawna data');
  if (x.rodzaj === 'trening') return { ...w, kcalLaczne: L(x.kcalLaczne, 1, 5000, 'Kalorie treningu'), minuty: L(x.minuty, 1, 600, 'Czas treningu'), kcalAktywne: L(x.kcalAktywne, 0, 5000, 'Kalorie treningu') };
  if (x.rodzaj !== 'posilek') throw new Error('Nieznany rodzaj wpisu');
  return { ...w, ...makro(x), kategoria: tekst(x.kategoria, 40), ulamek: L(x.ulamek ?? 1, .01, 10, 'Porcja'), pelne: makro(x.pelne || x), posilekId: x.posilekId ? String(x.posilekId).slice(0, 60) : null, godzina: /^\d{1,2}:\d\d$/.test(x.godzina || '') ? x.godzina : null };
}
export function sprawdzPosilki(l) {
  if (!Array.isArray(l) || l.length > 3000) throw new Error('Niepoprawna lista posiłków');
  return l.map(p => { const nazwa = tekst(p.nazwa, 300); if (!nazwa) throw new Error('Posiłek musi mieć nazwę'); return { id: String(p.id).slice(0, 60), nazwa, kategoria: tekst(p.kategoria, 40), ...makro(p), pora: p.pora ? tekst(p.pora, 40) : null, porcje: p.porcje ? +p.porcje : null, plan: p.plan ? String(p.plan).slice(0, 10) : null, sprawdz: !!p.sprawdz, zrodlo: p.zrodlo ? String(p.zrodlo).slice(0, 20) : null, ulubiony: !!p.ulubiony }; });
}
export function sprawdzCel(c) {
  const w = { od: String(c.od || '').slice(0, 10), plec: c.plec === 'K' || c.plec === 'M' ? c.plec : '' };
  for (const [k, [a, b]] of Object.entries(ZAKRESY)) { const x = c[k]; w[k] = x === null || x === undefined || x === '' ? null : L(x, a, b, NAZWY[k]); }
  for (const [k, v] of [['treningiTydzien', 0], ['typowyTrening', 600], ['typowyCzas', 60], ['doliczanieTreningu', 75], ['udzialT', 36], ['aktywnosc', 1.4]]) w[k] ??= v; return w;
}
// Zmiana celu działa od dziś; wcześniejsze dni zostają policzone po staremu.
export const dopiszCel = (cele, c) => [...cele.filter(x => x.od < c.od), c];
