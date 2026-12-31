// Pasek u góry: szukanie bez polskich znaków i końcówek oraz rozpoznawanie posiłków i treningów w zwykłym zdaniu.
import { bezOgonkow, liczba } from './bilans/tekst.js'; import { dodaj } from './czas.js';
const slowa = s => bezOgonkow(s).split(/[^a-z0-9]+/).filter(Boolean), rdzen = s => s.length > 6 ? s.slice(0, -2) : s.length > 4 ? s.slice(0, -1) : s;
// 0 = nie pasuje, 1 = inna końcówka („dentysta” → „dentysty”), 2 = początek słowa, 3 = całe wyrażenie
export function pasuje(tekst, q) {
  const sz = slowa(q); if (!sz.length) return 0; const l = slowa(tekst); let naj = 2;
  for (const s of sz) { const w = l.some(x => x.startsWith(s)) ? 2 : s.length > 4 && l.some(x => x.startsWith(rdzen(s))) ? 1 : 0; if (!w) return 0; naj = Math.min(naj, w); }
  return naj === 2 && l.join(' ').includes(sz.join(' ')) ? 3 : naj;
}
export function zaznacz(tekst, q, esc) {                                          // pogrubia trafione początki słów
  const b = bezOgonkow(tekst); if (b.length !== tekst.length) return esc(tekst); const sz = slowa(q); let w = '', i = 0;
  for (const m of b.matchAll(/[a-z0-9]+/g)) { let n = 0; for (const s of sz) { if (m[0].startsWith(s)) n = Math.max(n, s.length); else if (s.length > 4 && m[0].startsWith(rdzen(s))) n = Math.max(n, rdzen(s).length); } if (n) { w += esc(tekst.slice(i, m.index)) + `<mark>${esc(tekst.slice(m.index, m.index + n))}</mark>`; i = m.index + n; } }
  return w + esc(tekst.slice(i));
}
const P = '(?<![\\p{L}\\d])', K = '(?![\\p{L}\\d])', re = s => new RegExp(P + '(?:' + s + ')' + K, 'iu');
const PORA = [['śniadani[ea]|sniadani[ea]', 'Posiłek 1'], ['obiad', 'Posiłek 2'], ['kolacj[ęea]', 'Posiłek 3'], ['przekąsk[ęai]|przekask[eai]|podwieczorek|deser', 'Przekąska']];
export function jedzenie(tekst, dzis) {
  let t = ` ${tekst.replace(/\s+/g, ' ').trim()} `; const bierz = (w, f = () => { }) => { const m = t.match(w); if (!m) return false; f(m); t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); return true; };
  let kcal = null, data = dzis, pora = null, ulamek = 1, minuty = null; const zjad = bierz(re('zjad[łl]\\p{L}*|zjedzon\\p{L}*|wypi[łl]\\p{L}*|jem|posi[łl]ek:?')), tr = re('trening|si[łl]owni[aęe]|bieg\\p{L}*|rower|basen|p[łl]ywanie|tenis|joga|spacer').test(t);
  bierz(/(?<!\d)(\d{2,5})\s*(?:kcal|kalorii|kalorie|cal)(?![\p{L}])/iu, m => { kcal = +m[1]; });
  if (tr && !zjad) { bierz(/(?<!\d)(\d{1,3})\s*(?:min|minut\p{L}*)\.?(?![\p{L}])/iu, m => { minuty = +m[1]; }) || bierz(/(?<!\d)(\d(?:[.,]\d+)?)\s*(?:godz\p{L}*|h)\.?(?![\p{L}])/iu, m => { minuty = Math.round(liczba(m[1]) * 60); }); if (kcal === null) return null; }
  else if (!zjad && kcal === null) return null;
  bierz(re('przedwczoraj'), () => { data = dodaj(dzis, -2); }) || bierz(re('wczoraj'), () => { data = dodaj(dzis, -1); }) || bierz(re('dziś|dzisiaj|dzis'));
  if (tr && !zjad) return { rodzaj: 'trening', nazwa: ladnie(t) || 'Trening', kcal, minuty, data };
  PORA.some(([w, k]) => bierz(re(`(?:na|do) (?:${w})`), () => { pora = k; })) || PORA.some(([w, k]) => re(w).test(t) && (pora = k));
  if (kcal === null) bierz(re('trzy czwarte|3/4|¾'), () => { ulamek = .75; }) || bierz(re('ćwierć|cwierc|1/4|¼'), () => { ulamek = .25; }) || bierz(re('pół|pol|połow[ęea]|polow[ea]|1/2|½'), () => { ulamek = .5; }) || bierz(/(?<!\d)(\d{1,3})\s*%/u, m => { ulamek = Math.min(200, Math.max(1, +m[1])) / 100; });
  return { rodzaj: 'posilek', nazwa: ladnie(t), kcal, pora, ulamek, data };
}
const ladnie = t => { const s = t.replace(/\s+/g, ' ').trim().replace(/^(?:[,;:–-]|\s)+|(?:[,;:–-]|\s)+$/gu, '').replace(/^(porcj[ęi]|porcji) /iu, ''); return s ? s[0].toUpperCase() + s.slice(1) : ''; };
