// Zamienia zwykłe zdanie na wpis: „jutro o 15 dentysta”, „przypomnij za 2 godziny wyjąć pranie”, „codziennie 21:00 leki”.
import { iso, dodaj, dzienTyg, dodajMies, dniMies, zMinut, minuty, hm } from './czas.js';
const P = '(?<![\\p{L}\\d])', K = '(?![\\p{L}\\d])', re = s => new RegExp(P + '(?:' + s + ')' + K, 'iu');
const DZIEN = [['poniedziałek|poniedzialek|pon\\.?'], ['wtorek|wt\\.?'], ['środę|środa|srode|sroda|śr\\.?'], ['czwartek|czw\\.?'], ['piątek|piatek|pt\\.?'], ['sobotę|sobota|sobote|sob\\.?'], ['niedzielę|niedziela|niedziele|niedz\\.?']].map(x => x[0]);
const MIES = ['stycznia|sty', 'lutego|lut', 'marca|mar', 'kwietnia|kwi', 'maja|maj', 'czerwca|cze', 'lipca|lip', 'sierpnia|sie', 'września|wrzesnia|wrz', 'października|pazdziernika|paź', 'listopada|lis', 'grudnia|gru'];
const G = '([01]?\\d|2[0-3])(?:[:.]([0-5]\\d))?', godz = (h, m) => `${String(h).padStart(2, '0')}:${m || '00'}`;
const WYD = /(?<!\p{L})(spotkanie|wizyta|dentysta|lekarz|fryzjer|urodziny|imieniny|lot|samolot|pociąg|koncert|kino|kolacja|obiad|randka|wyjazd|wesele|mecz|egzamin|rozmowa|konferencja|webinar|impreza|sylwester)(?!\p{L})/iu;

export function zrozum(tekst, teraz = new Date()) {
  let t = ' ' + tekst.replace(/\s+/g, ' ').trim() + ' ', data = null, g = null, koniec = null, powt = '', typ = null; const dzis = iso(teraz);
  const bierz = (wz, f) => { const m = t.match(wz); if (!m) return false; if (f(m) === false) return false; t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); return true; };
  if (bierz(re('przypomnij(?: mi)?|przypomnienie:?'), () => { })) typ = 'przypomnienie';
  else if (bierz(re('wydarzenie:?'), () => { })) typ = 'wydarzenie';
  let wazne = bierz(/(?<=\s)!+(?=\s)|!+(?=\s*$)/u, () => { }) || bierz(re('ważne:?|pilne:?'), () => { });

  // powtarzanie
  bierz(re('codziennie|co dzień|każdego dnia'), () => { powt = 'dzien'; }) || bierz(re('(?:w )?dni robocze'), () => { powt = 'robocze'; }) || bierz(re('co tydzień|co tydzien'), () => { powt = 'tydzien'; }) ||
    bierz(re('co miesiąc|co miesiac'), () => { powt = 'miesiac'; }) || bierz(re('co rok|co roku'), () => { powt = 'rok'; }) ||
    DZIEN.some((d, i) => bierz(re(`(?:co|w każd[ąy]|w każdy|każd[ąy]) (?:${d})`), () => { powt = 'tydzien'; data = dodaj(dzis, (i - dzienTyg(dzis) + 7) % 7); }));

  // za ile
  bierz(re('za (?:(\\d+) ?)?(minut[ęy]?|min\\.?|godzin[ęy]?|godz\\.?|h)'), m => { const k = new Date(teraz.getTime() + (+(m[1] || 1)) * (/^m/i.test(m[2]) ? 60000 : 3600000)); data = iso(k); g = hm(k); });
  if (!data) bierz(re('za pół godziny'), () => { const k = new Date(teraz.getTime() + 1800000); data = iso(k); g = hm(k); });
  if (!data) bierz(re('za (?:(\\d+) )?(dni|dzień|tydzień|tygodnie|tygodni|miesiąc|miesiące|miesięcy)'), m => { const n = +(m[1] || 1); data = /^d/i.test(m[2]) ? dodaj(dzis, n) : /^t/i.test(m[2]) ? dodaj(dzis, 7 * n) : dodajMies(dzis, n); });

  // konkretny dzień
  const zDaty = (d, m, r) => {
    d = +d; m = +m; let rok = r ? +(r.length === 2 ? '20' + r : r) : +dzis.slice(0, 4);
    if (m < 1 || m > 12 || d < 1 || d > (m === 2 && !r ? 29 : dniMies(rok, m))) return false;
    const zrob = x => `${x}-${String(m).padStart(2, '0')}-${String(Math.min(d, dniMies(x, m))).padStart(2, '0')}`;
    data = zrob(rok); if (!r && data < dzis) data = zrob(rok + 1);
  };
  if (!data) bierz(re('(?:dnia )?(\\d{4})-(\\d\\d)-(\\d\\d)'), m => zDaty(m[3], m[2], m[1])) || MIES.some((x, i) => bierz(re(`(?:dnia )?(\\d{1,2})\\.? (?:${x})(?: (\\d{4}))?`), m => zDaty(m[1], i + 1, m[2]))) ||
    bierz(re('(?<!o |od |do )(?:dnia )?(\\d{1,2})\\.(\\d{2})(?:\\.(\\d{4}|\\d{2}))?'), m => zDaty(m[1], m[2], m[3])) ||
    bierz(re('dziś|dzisiaj|dzis'), () => { data = dzis; }) || bierz(re('jutro'), () => { data = dodaj(dzis, 1); }) || bierz(re('pojutrze'), () => { data = dodaj(dzis, 2); }) ||
    DZIEN.some((d, i) => bierz(re(`(?:we?|na) (przyszł[ąy]|następn[ąy])? ?(?:${d})|(?:${d})(?= (?:o |od |\\d))`), m => { const p = dzienTyg(dzis); data = m[1] ? dodaj(dzis, 7 - p + i) : dodaj(dzis, (i - p + 6) % 7 + 1); }));

  // godzina
  if (!g) bierz(re(`(?:od |w godz\\.? |godz\\.? )?${G} ?(?:do|-|–) ?${G}`), m => {
    if (!/od|godz/i.test(m[0]) && !m[2] && !m[4] && +m[1] >= +m[3]) return false;
    g = godz(m[1], m[2]); koniec = godz(m[3], m[4]);
  }) || bierz(re(`(?:o godzinie|o godz\\.?|godz\\.?|o|na|od) ${G}`), m => { g = godz(m[1], m[2]); }) || bierz(re('([01]?\\d|2[0-3]):([0-5]\\d)'), m => { g = godz(m[1], m[2]); }) ||
    bierz(re('w południe'), () => { g = '12:00'; }) || bierz(re('rano'), () => { g = '09:00'; }) || bierz(re('wieczorem'), () => { g = '19:00'; });
  if (g && !data) data = powt || minuty(g) > minuty(hm(teraz)) ? dzis : dodaj(dzis, 1);
  if (powt && !data) data = dzis;
  if (powt === 'robocze') while (dzienTyg(data) > 4) data = dodaj(data, 1);
  if (powt && g && data === dzis && minuty(g) <= minuty(hm(teraz))) { const n = { dzien: 1, robocze: 1, tydzien: 7 }[powt]; if (n) data = dodaj(dzis, n); if (powt === 'robocze') while (dzienTyg(data) > 4) data = dodaj(data, 1); }

  let tytul = t.replace(/\s+/g, ' ').trim().replace(/^(?:[,;:–-]|\s)+|(?:[,;:–-]|\s)+$/gu, '').replace(/^(żeby|zeby|że|o tym,? żeby) /iu, '');
  if (!typ) typ = data && (koniec || WYD.test(tytul)) ? 'wydarzenie' : 'przypomnienie';
  if (typ === 'wydarzenie' && !data) data = dzis;
  return { typ, tytul: tytul ? tytul[0].toUpperCase() + tytul.slice(1) : '', data, godz: g, koniec, powt, wazne };
}
