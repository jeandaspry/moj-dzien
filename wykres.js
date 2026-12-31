// Wykres z wypełnieniem: linia wygładzona, na końcu kropka, a pod palcem lub myszką wartość z danej godziny.
export function wykres(l, { opis, format, etykiety, klasa = '', kropka = 'koniec' }) {
  if (!l || l.length < 2) return ''; const a = Math.min(...l), b = Math.max(...l) - a || 1, n = l.length - 1, p = l.map((v, i) => [12 + i / n * 376, 104 - (v - a) / b * 88]);
  let d = `M0,${p[0][1].toFixed(1)}L${p[0].map(x => x.toFixed(1))}`; for (let i = 0; i < n; i++) { const m = (p[i][0] + p[i + 1][0]) / 2; d += `C${m.toFixed(1)},${p[i][1].toFixed(1)} ${m.toFixed(1)},${p[i + 1][1].toFixed(1)} ${p[i + 1].map(x => x.toFixed(1))}`; }
  d += `L400,${p[n][1].toFixed(1)}`; const k = kropka === 'koniec' ? p[n] : p[0];
  return `<div class="wyk ${klasa}" data-l="${l.join(' ')}" data-e="${etykiety.join('|')}" data-f="${format}" role="img" aria-label="${opis}"><svg viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><path class="pod" d="${d}L400,120L0,120Z"/><path class="lin" d="${d}" vector-effect="non-scaling-stroke"/></svg><i class="kon" style="left:${k[0] / 4}%;top:${(k[1] / 1.2).toFixed(1)}%"></i><i class="celownik"></i><span class="dymek"></span></div>`;
}
const F = { cena: v => v.toLocaleString('pl-PL', { maximumFractionDigits: v >= 1000 ? 0 : v >= 10 ? 2 : 4, useGrouping: 'always' }), temp: v => Math.round(v) + '°' };
function ruch(e) {
  const w = e.target.closest?.('.wyk'); document.querySelectorAll('.wyk.akt').forEach(x => x !== w && x.classList.remove('akt')); if (!w) return;
  const r = w.getBoundingClientRect(), l = w.dataset.l.split(' ').map(Number), i = Math.max(0, Math.min(l.length - 1, Math.round(((e.clientX - r.left) / r.width - .03) / .94 * (l.length - 1)))), a = Math.min(...l), b = Math.max(...l) - a || 1, x = 3 + i / (l.length - 1) * 94, y = (104 - (l[i] - a) / b * 88) / 1.2, d = w.querySelector('.dymek');
  w.classList.add('akt'); Object.assign(w.querySelector('.celownik').style, { left: x + '%', top: y + '%' }); d.textContent = `${F[w.dataset.f](l[i])}, ${w.dataset.e.split('|')[i]}`; d.style.left = `clamp(0px, calc(${x}% - ${d.offsetWidth / 2}px), calc(100% - ${d.offsetWidth}px))`;
}
document.addEventListener('pointermove', ruch); document.addEventListener('pointerdown', ruch); document.addEventListener('pointerleave', () => document.querySelectorAll('.wyk.akt').forEach(x => x.classList.remove('akt')));
