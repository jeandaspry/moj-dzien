// Czyta kalendarz iCal (Google, iCloud, Outlook) i zwraca wydarzenia z podanego zakresu dni w czasie tego komputera.
import { iso, hm, nr, zNr, dodaj, dniMies, dzienTyg } from './czas.js';
const WIN = { 'Central European Standard Time': 'Europe/Warsaw', 'Central Europe Standard Time': 'Europe/Budapest', 'W. Europe Standard Time': 'Europe/Berlin', 'Romance Standard Time': 'Europe/Paris', 'GMT Standard Time': 'Europe/London', 'Eastern Standard Time': 'America/New_York', 'Pacific Standard Time': 'America/Los_Angeles', UTC: 'UTC' };
const fmt = {};
function przesuniecie(ms, tz) {                                   // o ile strefa wyprzedza UTC w danej chwili
  const f = fmt[tz] ||= new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const c = Object.fromEntries(f.formatToParts(ms).map(x => [x.type, +x.value])); return Date.UTC(c.year, c.month - 1, c.day, c.hour, c.minute, c.second) - Math.floor(ms / 1000) * 1000;
}
function chwila(sc, tz) {                                          // czas ścienny (ms liczone jak UTC) w strefie → prawdziwa chwila
  if (tz === 'UTC') return sc; if (!tz) { const d = new Date(sc); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()).getTime(); }
  let u = sc - przesuniecie(sc, tz); return sc - przesuniecie(u, tz);
}
function strefa(tz) { if (!tz) return null; tz = WIN[tz] || tz.replace(/^\/.*?\/(?=[A-Z][a-z]+\/)/, ''); try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch { return null; } }
function czytajDate(w, par) {
  const m = w.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?/); if (!m) return null;
  return { sc: Date.UTC(m[1], m[2] - 1, m[3], m[4] || 0, m[5] || 0), calodz: !m[4], tz: m[7] ? 'UTC' : strefa(par.TZID) };
}
const tekst = s => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
const trwanie = s => { const m = s.match(/^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/); return m ? ((+m[2] || 0) * 10080 + (+m[3] || 0) * 1440 + (+m[4] || 0) * 60 + (+m[5] || 0)) * 60000 : 0; };
export function czytaj(ics) {
  const w = []; let e = null, gl = 0;
  for (const l of ics.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    if (l === 'BEGIN:VEVENT') { e = { bez: [] }; gl = 0; continue; } if (!e) continue;
    if (l === 'END:VEVENT') { if (e.od && e.stan !== 'CANCELLED' || e.rid) w.push(e); e = null; continue; }
    if (l.startsWith('BEGIN:')) { gl++; continue; } if (l.startsWith('END:')) { gl--; continue; } if (gl) continue;      // pomijamy zagnieżdżone alarmy
    const m = l.match(/^([\w-]+)((?:;[\w-]+=(?:"[^"]*"|[^;:]*))*):(.*)$/); if (!m) continue;
    const par = {}; for (const x of m[2].matchAll(/;([\w-]+)=("[^"]*"|[^;:]*)/g)) par[x[1]] = x[2].replace(/"/g, ''); const v = m[3];
    switch (m[1]) {
      case 'UID': e.uid = v; break; case 'SUMMARY': e.tytul = tekst(v); break; case 'LOCATION': e.miejsce = tekst(v); break; case 'STATUS': e.stan = v; break;
      case 'DTSTART': e.od = czytajDate(v, par); break; case 'DTEND': e.do = czytajDate(v, par); break; case 'DURATION': e.trwa = trwanie(v); break;
      case 'RRULE': e.reg = Object.fromEntries(v.split(';').map(x => x.split('='))); break; case 'RECURRENCE-ID': e.rid = czytajDate(v, par); break;
      case 'EXDATE': for (const x of v.split(',')) { const d = czytajDate(x, par); if (d) e.bez.push(d); } break;
    }
  }
  return w;
}
const TYG = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 }, DOBA = 86400000;
function* dniReguly(e, granica) {                                 // kolejne dni (RRRR-MM-DD) według RRULE
  const r = e.reg, co = Math.max(1, +r.INTERVAL || 1), start = zNr(Math.floor(e.od.sc / DOBA)), by = (r.BYDAY || '').split(',').filter(Boolean).map(x => { const m = x.match(/^([+-]?\d+)?(\w\w)$/); return { n: +(m?.[1] || 0), d: TYG[m?.[2]] }; });
  const mdni = (r.BYMONTHDAY || '').split(',').filter(Boolean).map(Number), mies = (r.BYMONTH || '').split(',').filter(Boolean).map(Number), poz = (r.BYSETPOS || '').split(',').filter(Boolean).map(Number);
  const wMies = (rok, m) => {
    const ile = dniMies(rok, m), p = d => `${rok}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; let s = [];
    if (mdni.length) s = mdni.map(d => d < 0 ? ile + 1 + d : d).filter(d => d >= 1 && d <= ile).map(p).filter(d => !by.length || by.some(b => b.d === dzienTyg(d)));
    else if (by.length) for (const b of by) { const t = []; for (let d = 1; d <= ile; d++) if (dzienTyg(p(d)) === b.d) t.push(p(d)); s.push(...(b.n ? [t.at(b.n > 0 ? b.n - 1 : b.n)].filter(Boolean) : t)); }
    else if (+start.slice(8) <= ile) s = [p(+start.slice(8))];
    s = [...new Set(s)].sort(); return poz.length ? poz.map(n => s.at(n > 0 ? n - 1 : n)).filter(Boolean) : s;
  };
  for (let i = 0; i < 20000; i++) {
    let s = [], pocz;
    if (r.FREQ === 'DAILY') { pocz = dodaj(start, i * co); s = [pocz].filter(d => !by.length || by.some(b => b.d === dzienTyg(d))); }
    else if (r.FREQ === 'WEEKLY') { pocz = dodaj(start, -dzienTyg(start) + 7 * co * i); s = (by.length ? by.map(b => b.d) : [dzienTyg(start)]).sort((a, b) => a - b).map(d => dodaj(pocz, d)); }
    else if (r.FREQ === 'MONTHLY') { const k = +start.slice(0, 4) * 12 + +start.slice(5, 7) - 1 + i * co, rok = Math.floor(k / 12), m = k % 12 + 1; pocz = `${rok}-${String(m).padStart(2, '0')}-01`; s = wMies(rok, m); }
    else if (r.FREQ === 'YEARLY') { const rok = +start.slice(0, 4) + i * co; pocz = `${rok}-01-01`; s = (mies.length ? mies : [+start.slice(5, 7)]).flatMap(m => wMies(rok, m)).sort(); }
    else { yield start; return; }
    if (pocz > granica) return;
    for (const d of s) if (d >= start && (r.FREQ === 'YEARLY' || !mies.length || mies.includes(+d.slice(5, 7)))) yield d;
  }
}
export function wydarzenia(ics, od, doo) {
  const lista = czytaj(ics), zmiany = new Set(lista.filter(e => e.rid).map(e => e.uid + '|' + chwila(e.rid.sc, e.rid.calodz ? 'UTC' : e.rid.tz))), wy = [];
  const wstaw = (e, sc) => {
    const dl = e.do ? (e.od.calodz ? e.do.sc - e.od.sc : chwila(e.do.sc, e.do.tz) - chwila(e.od.sc, e.od.tz)) : e.trwa || (e.od.calodz ? DOBA : 0);
    const baza = { tytul: e.tytul || '(bez nazwy)', miejsce: e.miejsce || '' };
    if (e.od.calodz) { const a = zNr(sc / DOBA), ile = Math.max(1, Math.round(dl / DOBA)); for (let i = 0; i < Math.min(ile, 400); i++) { const d = dodaj(a, i); if (d >= od && d <= doo) wy.push({ ...baza, data: d, godz: null, koniec: null }); } return; }
    const a = new Date(chwila(sc, e.od.tz)), b = new Date(a.getTime() + dl), da = iso(a), db = iso(b);
    if (da === db || (hm(b) === '00:00' && dodaj(da, 1) === db)) { if (da >= od && da <= doo) wy.push({ ...baza, data: da, godz: hm(a), koniec: dl ? hm(b) : null }); return; }
    for (let d = da; d <= db; d = dodaj(d, 1)) if (d >= od && d <= doo && !(d === db && hm(b) === '00:00')) wy.push({ ...baza, data: d, godz: d === da ? hm(a) : '00:00', koniec: d === db ? hm(b) : '00:00' });
  };
  for (const e of lista) {
    if (!e.od || e.stan === 'CANCELLED') continue;
    if (!e.reg || e.rid) { wstaw(e, e.od.sc); continue; }
    const pora = e.od.sc % DOBA, bez = new Set(e.bez.map(d => d.calodz && !e.od.calodz ? 'd' + d.sc / DOBA : chwila(d.sc, d.calodz ? 'UTC' : d.tz))), koniec = e.reg.UNTIL && czytajDate(e.reg.UNTIL, {}); let n = 0;
    const kon = koniec && (koniec.calodz ? koniec.sc + DOBA - 1 : chwila(koniec.sc, koniec.tz || e.od.tz));
    for (const d of dniReguly(e, dodaj(doo, 1))) {
      const sc = nr(d) * DOBA + pora, ch = chwila(sc, e.od.calodz ? 'UTC' : e.od.tz); if (kon && ch > kon) break;
      if (e.reg.COUNT && ++n > +e.reg.COUNT) break;
      if (!bez.has(ch) && !bez.has('d' + nr(d)) && !zmiany.has(e.uid + '|' + ch)) wstaw(e, sc);
    }
  }
  return wy.sort((a, b) => (a.data + (a.godz || '')).localeCompare(b.data + (b.godz || '')));
}
