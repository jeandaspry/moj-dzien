// Telefon: robi to samo co program na komputerze, ale dane trzyma w telefonie, a giełdę i pogodę pobiera wprost z internetu.
import { iso, dodaj } from './czas.js'; import * as BD from './bilans/dane.js';
const KL = 'dzien-dane', PUSTE = () => ({ wersja: 1, rev: 0, wpisy: [], notatka: '', ustawienia: { adres: '', monety: ['BTC', 'ETH', 'SOL'], miasto: null, zegarek: true, wyprzedzenie: 15 }, zegarek: { dni: {}, import: null }, kal: [], usuniete: {}, zm: {}, bilans: BD.PUSTY() });
let d = PUSTE(); try { const x = JSON.parse(localStorage.getItem(KL)); if (x) d = { ...d, ...x, ustawienia: { ...d.ustawienia, ...x.ustawienia } }; } catch { }
function zapisz(n) { n.rev++; try { localStorage.setItem(KL, JSON.stringify(n)); } catch { throw new Error('W telefonie brakuje miejsca na zapis.'); } d = n; }
const zmien = f => { const n = structuredClone(d), w = f(n); zapisz(n); return w; }, czas = (st = 0) => Math.max(Date.now(), st + 1), czysty = (t, n) => String(t ?? '').split(/\s+/).filter(Boolean).join(' ').slice(0, n);
const TYPY = ['przypomnienie', 'wydarzenie'], POWT = ['', 'dzien', 'robocze', 'tydzien', 'miesiac', 'rok'];
export function sprawdz(w) {
  const data = x => { if (!x) return null; if (!/^\d{4}-\d\d-\d\d$/.test(x) || dodaj(x, 0) !== x) throw new Error('Niepoprawna data'); return x; }, godz = x => { if (!x) return null; if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(x)) throw new Error('Niepoprawna godzina'); return x; };
  const tytul = czysty(w?.tytul, 300), powt = w?.powt || '', dt = data(w?.data), g = godz(w?.godz); if (!tytul) throw new Error('Wpis musi mieć nazwę'); if (!TYPY.includes(w.typ) || !POWT.includes(powt)) throw new Error('Nieznany rodzaj wpisu');
  if (!dt && (w.typ === 'wydarzenie' || g || powt)) throw new Error('Podaj datę'); const id = String(w.id || crypto.randomUUID().replace(/-/g, '').slice(0, 12)); if (!/^[\w-]{4,40}$/.test(id)) throw new Error('Niepoprawny identyfikator');
  return { id, typ: w.typ, tytul, data: dt, godz: g, koniec: g ? godz(w.koniec) : null, powt, kotwica: powt ? data(w.kotwica) || dt : null, wazne: !!w.wazne, opis: String(w.opis || '').slice(0, 4000), zrobione: w.zrobione ? String(w.zrobione).slice(0, 30) : null, utworzono: String(w.utworzono || new Date().toISOString().slice(0, 19)).slice(0, 30), zm: w.zm || 1 };
}
const wstawWpis = (n, w) => { const i = n.wpisy.findIndex(x => x.id === w.id); i < 0 ? n.wpisy.push(w) : n.wpisy[i] = w; delete n.usuniete[w.id]; return w; };
function ustaw(n, u) {
  const s = n.ustawienia;
  if ('adres' in u) { const a = String(u.adres || '').trim(); if (a && !/^0x[0-9a-fA-F]{40}$/.test(a)) throw new Error('Adres portfela to 0x i 40 znaków. Nie wklejaj tu klucza prywatnego.'); s.adres = a.toLowerCase(); }
  if ('monety' in u) { const m = [...new Set(u.monety.map(x => String(x).trim().toUpperCase()))]; if (!m.length || m.length > 6 || !m.every(x => /^[A-Z0-9]{1,12}$/.test(x))) throw new Error('Podaj od 1 do 6 symboli, np. BTC, ETH'); s.monety = m; }
  if ('miasto' in u) s.miasto = u.miasto; if ('zegarek' in u) s.zegarek = !!u.zegarek; if ('wyprzedzenie' in u) s.wyprzedzenie = Math.max(0, Math.min(120, Math.trunc(+u.wyprzedzenie) || 0));
}
// ---------- synchronizacja
export const mag = {
  zrzut: async () => { const w = {}; for (const x of d.wpisy) w['w-' + x.id] = { zm: x.zm || 1, dane: x }; for (const [id, zm] of Object.entries(d.usuniete)) w['w-' + id] = { zm, usuniete: true }; for (const x of d.bilans.wpisy) w['b-' + x.id] = { zm: x.zm || 1, dane: x }; for (const [id, zm] of Object.entries(d.bilans.usuniete)) w['b-' + id] = { zm, usuniete: true }; for (const n of ['posilki', 'cele']) if (d.zm['bilans-' + n]) w['bilans-' + n] = { zm: d.zm['bilans-' + n], dane: d.bilans[n] }; if (d.zm.notatka) w.notatka = { zm: d.zm.notatka, dane: d.notatka }; if (d.zm.ustawienia) w.ustawienia = { zm: d.zm.ustawienia, dane: d.ustawienia }; if (d.zm.zegarek) w.zegarek = { zm: d.zm.zegarek, dane: d.zegarek }; if (d.zm.kalendarze) w.kalendarze = { zm: d.zm.kalendarze, dane: d.kal }; return w; },
  przyjmij: async dok => zmien(n => { for (const [k, x] of Object.entries(dok)) try {
    if (k.startsWith('w-')) { const id = k.slice(2); if (x.usuniete) { n.wpisy = n.wpisy.filter(w => w.id !== id); n.usuniete[id] = x.zm; } else wstawWpis(n, sprawdz({ ...x.dane, id, zm: x.zm })); continue; }
    if (k.startsWith('b-')) { const id = k.slice(2), w = x.usuniete ? null : BD.sprawdzWpis({ ...x.dane, id, zm: x.zm }), b = n.bilans; b.wpisy = b.wpisy.filter(q => q.id !== id); delete b.usuniete[id]; w ? b.wpisy.push(w) : b.usuniete[id] = x.zm; continue; }
    if (k === 'bilans-posilki') n.bilans.posilki = BD.sprawdzPosilki(x.dane); else if (k === 'bilans-cele') n.bilans.cele = x.dane.map(BD.sprawdzCel); else if (k === 'notatka') n.notatka = String(x.dane); else if (k === 'ustawienia') ustaw(n, x.dane); else if (k === 'zegarek') n.zegarek = x.dane; else if (k === 'kalendarze') n.kal = x.dane; else continue; n.zm[k] = x.zm;
  } catch (e) { console.warn('Pominięty dokument', k, e.message); } })
};
export function wyczysc() { localStorage.removeItem(KL); d = PUSTE(); }

// ---------- dane z internetu
const pam = new Map();
async function pamietaj(kl, s, f) { const w = pam.get(kl); if (w && Date.now() - w.t < s * 1000) return w.p; const p = f(); pam.set(kl, { t: Date.now(), p }); try { return await p; } catch (e) { pam.delete(kl); throw e; } }
async function json(url, dane) {
  let r; try { r = await fetch(url, { ...(dane ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dane) } : {}), signal: AbortSignal.timeout(20000) }); } catch { throw new Error('Brak połączenia z serwisem'); }
  if (!r.ok) throw new Error(r.status === 429 ? 'Za dużo zapytań, spróbuję za chwilę' : `Serwis odpowiedział błędem ${r.status}`); return r.json();
}
const hl = q => json('https://api.hyperliquid.xyz/info', q), N = x => +(x || 0), perp = c => !c.startsWith('@') && !c.includes('/');
async function komplet(type, user, od, limit, klucz) { const w = new Map(); let start = od; for (let i = 0; i < 40; i++) { const x = await hl({ type, user, startTime: start }); for (const e of x) w.set(klucz(e), e); if (x.length < limit) return [...w.values()]; const n = Math.max(...x.map(e => e.time)); if (n === start) break; start = n; } throw new Error('Nie udało się pobrać kompletu transakcji'); }
export function wynikOkresu(fills, fund, od) { let zam = 0, opl = 0, ile = 0; for (const f of fills) if (f.time >= od && perp(f.coin)) { ile++; zam += N(f.closedPnl); opl += N(f.fee); } const funding = fund.filter(x => x.time >= od).reduce((s, x) => s + N(x.delta.usdc), 0); return { zamkniety: zam, oplaty: opl, funding, netto: zam - opl + funding, transakcji: ile }; }
export function wynikDzienny(fills, fund, dni) { const dz = iso(new Date()), w = new Map(Array.from({ length: dni }, (_, i) => [dodaj(dz, i - dni + 1), 0])), plus = (t, v) => { const q = iso(new Date(t)); if (w.has(q)) w.set(q, w.get(q) + v); }; for (const f of fills) if (perp(f.coin)) plus(f.time, N(f.closedPnl) - N(f.fee)); for (const x of fund) plus(x.time, N(x.delta.usdc)); return [...w].map(([q, netto]) => ({ d: q, netto })); }
async function konto(user) {
  const dexy = await pamietaj('dexy', 21600, async () => ['', ...(await hl({ type: 'perpDexs' })).filter(Boolean).map(x => x.name)]), tryb = String(await pamietaj('tryb' + user, 3600, () => hl({ type: 'userAbstraction', user }))).toLowerCase();
  const ms = n => { const t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - n); return t.getTime(); }, [spotS, fills, fund, ...stany] = await Promise.all([hl({ type: 'spotClearinghouseState', user }), komplet('userFillsByTime', user, ms(29), 2000, f => f.tid), komplet('userFunding', user, ms(29), 500, f => f.time + f.delta.coin), ...dexy.map(dex => hl({ type: 'clearinghouseState', user, dex }))]);
  const pozycje = []; let wPerp = 0;
  for (const [i, st] of stany.entries()) {
    wPerp += N(st.marginSummary.accountValue); const akt = st.assetPositions.map(a => a.position).filter(p => N(p.szi)), zl = akt.length ? await hl({ type: 'frontendOpenOrders', user, dex: dexy[i] }) : [];
    for (const p of akt) { const ile = N(p.szi), cena = N(p.positionValue) / Math.abs(ile), lik = N(p.liquidationPx) || null, stop = zl.find(o => o.coin === p.coin && o.isTrigger && (o.orderType || '').includes('Stop')); pozycje.push({ moneta: p.coin, kierunek: ile > 0 ? 'long' : 'short', ile: Math.abs(ile), wartosc: N(p.positionValue), wejscie: N(p.entryPx), cena, wynik: N(p.unrealizedPnl), dzwignia: p.leverage.value, likwidacja: lik, doLikwidacji: lik ? Math.abs(cena - lik) / cena : null, stop: stop ? N(stop.triggerPx) : null }); }
  }
  const spot = spotS.balances.filter(b => b.coin === 'USDC').reduce((s, b) => s + N(b.total), 0), otwarty = pozycje.reduce((s, p) => s + p.wynik, 0);
  return { wartosc: /unified|portfolio/.test(tryb) ? spot + otwarty : wPerp + spot, otwarty, pozycje, dzis: wynikOkresu(fills, fund, ms(0)), tydzien: wynikOkresu(fills, fund, ms(6)), miesiac: wynikOkresu(fills, fund, ms(29)), dni: wynikDzienny(fills, fund, 30) };
}
async function rynek(monety) {
  const [meta, ctx] = await hl({ type: 'metaAndAssetCtxs' }), poz = new Map(meta.universe.map((u, i) => [u.name, ctx[i]])), t = Date.now();
  return Promise.all(monety.map(async m => { const c = poz.get(m); if (!c) return { moneta: m, brak: true }; const s = await hl({ type: 'candleSnapshot', req: { coin: m, interval: '1h', startTime: t - 864e5, endTime: t } }), cena = N(c.markPx), wcz = N(c.prevDayPx); return { moneta: m, cena, zmiana: wcz ? cena / wcz - 1 : null, funding: N(c.funding), wykres: s.map(x => N(x.c)) }; }));
}
const KODY = { 0: 'bezchmurnie', 1: 'prawie bezchmurnie', 2: 'częściowe zachmurzenie', 3: 'pochmurno', 45: 'mgła', 48: 'mgła ze szronem', 51: 'lekka mżawka', 53: 'mżawka', 55: 'gęsta mżawka', 56: 'marznąca mżawka', 57: 'marznąca mżawka', 61: 'lekki deszcz', 63: 'deszcz', 65: 'ulewa', 66: 'marznący deszcz', 67: 'marznący deszcz', 71: 'lekki śnieg', 73: 'śnieg', 75: 'intensywny śnieg', 77: 'ziarnisty śnieg', 80: 'przelotny deszcz', 81: 'przelotny deszcz', 82: 'gwałtowna ulewa', 85: 'przelotny śnieg', 86: 'przelotny śnieg', 95: 'burza', 96: 'burza z gradem', 99: 'burza z gradem' };
async function miasto(n) { n = czysty(n, 80); if (!n) return null; const r = (await json('https://geocoding-api.open-meteo.com/v1/search?' + new URLSearchParams({ name: n, count: 1, language: 'pl' }))).results?.[0]; if (!r) throw new Error(`Nie znalazłem miasta „${n}”`); return { nazwa: r.name, kraj: r.country || '', lat: r.latitude, lon: r.longitude }; }
async function pogoda(m) {
  const x = await json('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: m.lat, longitude: m.lon, current: 'temperature_2m,weather_code', daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code', timezone: 'auto', forecast_days: 2, hourly: 'temperature_2m,precipitation_probability' })), q = x.daily, h = x.hourly, od = Math.max(0, h.time.findIndex(t => t.slice(0, 13) >= x.current.time.slice(0, 13)));
  return { miasto: m.nazwa, teraz: x.current.temperature_2m, opis: KODY[x.current.weather_code] || '', dzien: KODY[q.weather_code[0]] || '', max: q.temperature_2m_max[0], min: q.temperature_2m_min[0], opady: q.precipitation_probability_max[0], godziny: h.time.slice(od, od + 24).map((t, i) => ({ g: t.slice(11, 16), t: h.temperature_2m[od + i], o: h.precipitation_probability[od + i] })) };
}
export async function api(sc, x) {
  const u = d.ustawienia;
  switch (sc) {
    case 'stan': return structuredClone({ ...d, ustawienia: { ...u, kalendarze: [] } });
    case 'gielda': return pamietaj('gielda' + u.adres + u.monety, 45, async () => { const [r, k] = await Promise.all([rynek(u.monety), u.adres ? konto(u.adres) : null]); return { czas: Date.now() / 1000, rynek: r, konto: k }; });
    case 'kalendarze': return d.kal;
    case 'pogoda': return u.miasto ? pamietaj(`pogoda${u.miasto.lat},${u.miasto.lon}`, 1200, () => pogoda(u.miasto)) : null;
    case 'wpis': return zmien(n => { const w = sprawdz(x); w.zm = czas(n.wpisy.find(q => q.id === w.id)?.zm || n.usuniete[w.id]); return wstawWpis(n, w); });
    case 'usun': return zmien(n => { const w = n.wpisy.find(q => q.id === x.id); if (!w) throw new Error('Tego wpisu już nie ma'); n.wpisy = n.wpisy.filter(q => q !== w); n.usuniete[w.id] = czas(w.zm); });
    case 'notatka': return zmien(n => { n.notatka = String(x.tekst).slice(0, 50000); n.zm.notatka = czas(n.zm.notatka); });
    case 'ustawienia': { if ('miasto' in x) x = { ...x, miasto: await miasto(x.miasto) }; return zmien(n => { ustaw(n, x); n.zm.ustawienia = czas(n.zm.ustawienia); }); }
    case 'bilans/plany': return [];
    case 'bilans/wpis': return zmien(n => { const b = n.bilans, w = BD.sprawdzWpis(x), i = b.wpisy.findIndex(q => q.id === w.id); w.zm = czas(b.wpisy[i]?.zm || b.usuniete[w.id]); i < 0 ? b.wpisy.push(w) : b.wpisy[i] = w; delete b.usuniete[w.id]; return w; });
    case 'bilans/usun': return zmien(n => { const b = n.bilans, w = b.wpisy.find(q => q.id === x.id); if (!w) throw new Error('Tego wpisu już nie ma'); b.wpisy = b.wpisy.filter(q => q !== w); b.usuniete[w.id] = czas(w.zm); });
    case 'bilans/posilki': return zmien(n => { n.bilans.posilki = BD.sprawdzPosilki(x.posilki); n.zm['bilans-posilki'] = czas(n.zm['bilans-posilki']); });
    case 'bilans/cel': return zmien(n => { n.bilans.cele = BD.dopiszCel(n.bilans.cele, BD.sprawdzCel({ ...x, od: iso(new Date()) })); n.zm['bilans-cele'] = czas(n.zm['bilans-cele']); });
    case 'odswiez': pam.clear(); return { ok: true };
    default: throw new Error('To zrobisz na komputerze.');
  }
}
