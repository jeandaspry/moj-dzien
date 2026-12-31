// Pierścienie z Apple Watcha. Same pomiary: bez ocen i bez wymyślonych punktów.
import * as C from './czas.js';
const CEL_SNU = 480, liczba = n => n.toLocaleString('pl-PL', { useGrouping: 'always' }), gm = m => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`, gmin = m => m >= 60 ? `${Math.floor(m / 60)} godz. ${Math.round(m % 60)} min` : `${Math.round(m)} min`;
export const POLA = { sen: 'sen', reg: 'hrv', ruch: 'kcal' };
export function dane(dni, id) {                                                   // ostatni dzień z tym pomiarem, wypełnienie pierścienia i 7 dni do wykresu
  const pole = POLA[id], daty = Object.keys(dni).filter(d => dni[d][pole] != null).sort(), d = daty.at(-1); if (!d) return null; const x = dni[d], w = x[pole], tydz = Array.from({ length: 7 }, (_, i) => { const q = C.dodaj(d, i - 6); return { d: q, w: dni[q]?.[pole] ?? null }; });
  if (id === 'sen') { const cel = x.senCel || CEL_SNU; return { d, x, w, cel, p: Math.min(100, w / cel * 100), tydz }; }
  if (id === 'ruch') return { d, x, w, cel: x.kcalCel || null, p: x.kcalCel ? Math.min(100, w / x.kcalCel * 100) : null, tydz };
  const l = daty.filter(q => q > C.dodaj(d, -30)).map(q => dni[q][pole]), lo = Math.min(...l), hi = Math.max(...l); return { d, x, w, lo, hi, p: l.length >= 5 && hi > lo ? 6 + (w - lo) / (hi - lo) * 94 : null, tydz };
}
const N = { sen: ['Sen', 'godz.'], reg: ['Regeneracja', 'ms HRV'], ruch: ['Ruch', 'kcal'] };
function kolo(id, z, on) {
  const t = !z ? '' : id === 'sen' ? gm(z.w) : liczba(z.w), pod = !z ? 'brak danych' : id === 'sen' ? `cel ${gm(z.cel)}` : id === 'ruch' ? (z.cel ? `cel ${liczba(z.cel)}` : 'bez celu') : z.p == null ? 'za mało dni' : `30 dni: ${z.lo}–${z.hi}`;
  return `<button class="pier p-${id}" data-k="${id}" data-a="ring" data-m="${id}" aria-pressed="${on}"><span class="kolo"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="tor" cx="60" cy="60" r="51"/>${z?.p != null ? `<circle class="wyp" cx="60" cy="60" r="51" pathLength="100" stroke-dasharray="${Math.max(.1, z.p).toFixed(1)} 200"/>` : ''}</svg><span class="war"><b class="licz">${t || '–'}</b>${t ? `<small>${N[id][1]}</small>` : ''}</span></span><b>${N[id][0]}</b><small>${pod}</small></button>`;
}
export function pierscienie(dni, wyb, dzis) {
  const z = Object.fromEntries(Object.keys(N).map(k => [k, dane(dni, k)])), id = z[wyb] ? wyb : Object.keys(N).find(k => z[k]) || 'sen', y = z[id], x = y?.x;
  let dol = ''; if (y) {
    const mx = Math.max(1, id === 'reg' ? 0 : y.cel || 0, ...y.tydz.map(q => q.w || 0)), fazy = id === 'sen' ? [['glab', 'Głęboki', x.senGl], ['rem', 'REM', x.senRem], ['lek', 'Lekki', x.senLek]].filter(f => f[2]) : [];
    const st = (id === 'sen' ? [['Zaśnięcie i pobudka', x.senOd ? `${x.senOd}–${x.senDo}` : null], ...fazy.map(f => [f[1], gmin(f[2]), f[0]]), ['Wybudzenia w nocy', x.senCz ? gmin(x.senCz) : null]] : id === 'reg' ? [['HRV z tej nocy', `${x.hrv} ms`], ['Tętno spoczynkowe', x.tetno ? `${x.tetno}/min` : null], ['Oddech w nocy', x.oddech ? `${String(x.oddech).replace('.', ',')}/min` : null]] : [['Kroki', x.kroki != null ? liczba(x.kroki) : null], ['Ćwiczenia', x.ruch != null ? `${x.ruch} min` : null], ['Godziny ze wstawaniem', x.stanie || null]]).filter(q => q[1] != null);
    dol = `<div class="pdol p-${id}" data-k="d-${id}"><p class="cichy">${id === 'ruch' ? '' : y.d === dzis ? 'ostatnia noc' : 'noc, pobudka: '}${id !== 'ruch' && y.d === dzis ? '' : C.dataSlownie(y.d, dzis)}</p>${fazy.length ? `<div class="fazy" role="img" aria-label="Fazy snu">${fazy.map(f => `<i class="f-${f[0]}" style="flex:${f[2]}"></i>`).join('')}</div>` : ''}<div class="pdwa"><div class="slupki">${y.tydz.map(q => `<div class="${q.d === y.d ? 'on' : ''}" data-k="${q.d}" title="${q.w == null ? 'brak danych' : id === 'sen' ? gmin(q.w) : `${liczba(q.w)} ${N[id][1]}`}"><i style="height:${((q.w || 0) / mx * 100).toFixed(0)}%"></i>${C.DNI_KR[C.dzienTyg(q.d)]}</div>`).join('')}</div><div class="staty">${st.map(q => `<span>${q[2] ? `<i class="f-${q[2]}"></i>` : ''}${q[0]} <b>${q[1]}</b></span>`).join('')}</div></div></div>`;
  }
  return `<div class="pier-r">${Object.keys(N).map(k => kolo(k, z[k], !!y && k === id)).join('')}</div>${dol}`;
}
