// Kręcenie tarczą: kulka idzie za palcem lub myszą, a po puszczeniu czeka chwilę i sama wraca do teraz.
// Położenie to minuty od dzisiejszej północy, więc po pełnym obrocie wchodzi się w kolejny dzień.
const DOBA = 1440, DNI = 7, CZEKAJ = 7000, zakres = x => Math.min(DNI * DOBA - 1, Math.max(0, x)), zawin = x => ((x + 720) % DOBA + DOBA) % DOBA - 720;
export function miejsce(x, y, r) {                                                // punkt na ekranie → promień (0–1) i minuta doby; południe jest na górze
  const a = (x - r.left) / r.width * 2 - 1, b = (y - r.top) / r.height * 2 - 1; return { r: Math.hypot(a, b), m: (Math.atan2(a, -b) * 180 / Math.PI + 180) % 360 * 4 };
}
export const przesun = (cel, byla, jest) => zakres(cel + zawin(jest - byla));
export function pokretlo({ teraz, rysuj, cicho }) {
  let cel = null, poz = 0, wraca = false, kl = 0, czas = 0, chwyt = null, zeg = 0, koniec = 0;
  const plan = () => { kl ||= requestAnimationFrame(petla); };
  function petla(t) {
    kl = 0; if (cel === null) return; if (wraca) cel = teraz(); const dt = Math.min(50, czas ? t - czas : 16); czas = t;
    poz = cicho() || Math.abs(cel - poz) < .4 ? cel : poz + (cel - poz) * (1 - Math.exp(-dt / (wraca ? 150 : 38))); const stoi = poz === cel;
    if (stoi) czas = 0; if (stoi && wraca) { cel = null; wraca = false; return rysuj(null); } rysuj(poz); if (!stoi) plan();
  }
  const odlicz = () => { clearTimeout(zeg); zeg = setTimeout(wroc, CZEKAJ); };
  function idz(m) { if (cel === null) poz = teraz(); wraca = false; cel = zakres(m); clearTimeout(zeg); plan(); }
  function wroc() { clearTimeout(zeg); if (cel === null) return; wraca = true; plan(); }
  const naObreczy = p => { const t = p.target.closest?.('.tar'); if (!t) return null; const w = miejsce(p.clientX, p.clientY, t.getBoundingClientRect()); return w.r > .67 && w.r < 1.08 ? w : null; }, dzien = () => Math.floor((cel ?? teraz()) / DOBA) * DOBA;
  document.addEventListener('pointerdown', e => { const w = e.button ? null : naObreczy(e); if (!w || chwyt) return; chwyt = { id: e.pointerId, x: e.clientX, y: e.clientY, m: w.m, tar: e.target.closest('.tar'), ruch: false }; });
  document.addEventListener('pointermove', e => {
    if (!chwyt || e.pointerId !== chwyt.id) return; if (!chwyt.ruch && Math.hypot(e.clientX - chwyt.x, e.clientY - chwyt.y) < 5) return;
    const m = miejsce(e.clientX, e.clientY, chwyt.tar.getBoundingClientRect()).m;
    if (!chwyt.ruch) { chwyt.ruch = true; try { chwyt.tar.setPointerCapture(chwyt.id); } catch {} idz(dzien() + chwyt.m); }
    idz(przesun(cel, chwyt.m, m)); chwyt.m = m;
  });
  const pusc = e => {
    if (!chwyt || e.pointerId !== chwyt.id) return; const c = chwyt; chwyt = null;
    if (c.ruch) { koniec = performance.now(); odlicz(); } else if (e.type === 'pointerup') { idz(dzien() + c.m); odlicz(); }                    // stuknięcie w obręcz: kulka jedzie w to miejsce
  };
  document.addEventListener('pointerup', pusc); document.addEventListener('pointercancel', pusc);
  document.addEventListener('click', e => { if (koniec && performance.now() - koniec < 350 && e.target.closest('.tar')) { e.stopPropagation(); e.preventDefault(); } }, true);   // koniec kręcenia to nie kliknięcie w to, co jest pod palcem
  document.addEventListener('keydown', e => {
    if (!e.target.closest?.('.wsk')) return; const k = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 60, PageDown: -60 }[e.key];
    if (k) { e.preventDefault(); idz((cel ?? teraz()) + k); odlicz(); } else if (e.key === 'Escape') wroc();
  });
  return { wroc, idz, zeruj() { clearTimeout(zeg); cel = null; wraca = false; chwyt = null; }, dotyk: el => el.addEventListener('touchstart', e => { if (e.touches.length === 1 && naObreczy({ target: e.target, clientX: e.touches[0].clientX, clientY: e.touches[0].clientY })) e.preventDefault(); }, { passive: false }) };      // palec na obręczy kręci zamiast przewijać stronę
}
