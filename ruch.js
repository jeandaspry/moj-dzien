// Ruch interfejsu: podmiana treści w miejscu (nic nie miga), przesuwane kciuki przełączników i krótkie przejścia.
const klucz = n => n.nodeType === 1 ? n.dataset.k || null : null, mniejRuchu = matchMedia('(prefers-reduced-motion:reduce)'), bezRuchu = { get matches() { return mniejRuchu.matches || document.documentElement.dataset.ruch === 'spokojny'; } };
export const animuj = (e, kl, ms, delay = 0) => { if (e && !bezRuchu.matches && !document.hidden) return e.animate(kl, { duration: ms, delay, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards' }); };
// Przejście między stanami strony: przeglądarka sama przeprowadza stary obraz w nowy.
export function przejscie(f, typ, skad) {
  const h = document.documentElement; if (!document.startViewTransition || bezRuchu.matches || document.hidden) return f();
  if (skad) { const r = skad.getBoundingClientRect(); h.style.setProperty('--fx', r.left + r.width / 2 + 'px'); h.style.setProperty('--fy', r.top + r.height / 2 + 'px'); }
  h.dataset.vt = typ; const t = h.vt = document.startViewTransition(f); t.ready.catch(() => {}); t.finished.catch(() => {}).then(() => { if (h.vt === t) delete h.dataset.vt; });
}
// Zmiana wyglądu: działa od razu, a kliknięty przycisk zostaje pod palcem, nawet gdy tekst urósł.
// Fala tylko tam, gdzie zmieniają się kolory całej strony; pozostałe ustawienia podmieniają się po cichu.
export const zmiana = (e, f, fala) => { const g = () => { const y = e.getBoundingClientRect().top; f(); const r = e.isConnected ? e.getBoundingClientRect().top - y : 0; if (Math.abs(r) > .5) scrollBy({ top: r, behavior: 'instant' }); }; fala ? przejscie(g, 'fala', e) : g(); };
// Żadne kliknięcie nie ginie. Przeglądarka nie widzi przycisków pod trwającym przejściem, więc dotknięcie najpierw je kończy, a potem trafia tam, gdzie celowało.
// Ratuje też kliknięcia na samym brzegu przycisku i w szczelinie między opcjami.
const guzik = e => e?.closest?.('button,[data-a],a[href],summary,label,input,textarea,select'), wcisnij = b => /INPUT|TEXTAREA|SELECT/.test(b.tagName) ? b.focus() : b.click(); let dol = null;
function najblizszy(e, x, y) {
  const g = e?.closest?.('.seg,.motywy,#nawi'); let naj = null, ile = 14; if (!g) return null;
  for (const b of g.querySelectorAll('button')) { const r = b.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (d < ile) { ile = d; naj = b; } }
  return naj;
}
function ratuj(d) { const e = document.elementFromPoint(d.x, d.y), b = guzik(e) || najblizszy(e, d.x, d.y); if (b) wcisnij(b); }
addEventListener('pointerdown', e => {
  clearTimeout(dol?.t); dol = null; if (!e.isPrimary || e.button) return; const h = document.documentElement, vt = !!h.dataset.vt; if (vt) h.vt.skipTransition();
  dol = { x: e.clientX, y: e.clientY, vt, b: vt ? null : guzik(e.target) };
}, true);
addEventListener('pointercancel', () => { dol = null; }, true);
addEventListener('pointerup', e => { const d = dol; if (!d) return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) dol = null; else if (d.vt) d.t = setTimeout(() => { if (dol === d) { dol = null; ratuj(d); } }, 50); }, true);
addEventListener('click', e => {
  const d = dol; if (!e.isTrusted || !d) return; if (guzik(e.target)) { clearTimeout(d.t); dol = null; return; }
  if (d.vt) { if (guzik(document.elementFromPoint(d.x, d.y))) { clearTimeout(d.t); dol = null; e.stopPropagation(); ratuj(d); } return; }
  dol = null; const b = d.b?.isConnected ? d.b : najblizszy(e.target, d.x, d.y); if (b && !b.disabled) { e.stopPropagation(); wcisnij(b); }
}, true);
// Cyfry przetaczają się jak w liczniku; zmieniają się tylko te, które są inne.
function potocz(el, st, nw) {
  if (bezRuchu.matches || document.hidden || nw.length > 14) return; el.querySelector('.rolka')?.remove();
  const d = nw.length, s = st.padStart(d).slice(-d), wg = nw >= st ? 1 : -1, w = document.createElement('span'); w.className = 'rolka'; w.setAttribute('aria-hidden', 'true');
  [...nw].forEach((z, i) => { const o = document.createElement('span'), n = document.createElement('span'); n.textContent = z; o.append(n); if (z !== s[i]) { const q = document.createElement('span'); q.className = 'st'; q.textContent = s[i]; o.append(q); const del = (d - 1 - i) * 35; animuj(n, [{ transform: `translateY(${wg * .7}em)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 520, del); q.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${wg * -.7}em)`, opacity: 0 }], { duration: 420, delay: del, fill: 'both', easing: 'cubic-bezier(.32,.72,0,1)' }); } w.append(o); });
  el.append(w); el.classList.add('toczy'); setTimeout(() => { if (w.isConnected) w.remove(); if (!el.querySelector('.rolka')) el.classList.remove('toczy'); }, 560 + d * 35);
}
function popraw(a, b) {
  if (a.nodeType === 3) { if (a.data !== b.data) { const st = a.data; a.data = b.data; if (a.parentElement.classList.contains('licz')) { const el = a.parentElement, nw = b.data, ukryty = !!el.closest('.ekran:not(.wid)'); queueMicrotask(() => { if (el.isConnected && a.data === nw && !ukryty) potocz(el, st, nw); }); } } return; }
  if (a.nodeType !== 1) return;
  for (const { name: n } of [...a.attributes]) if (!b.hasAttribute(n) && !(n === 'open' && a.tagName === 'DETAILS') && !(n === 'style' && a.className === 'kciuk')) a.removeAttribute(n);   // pastylka trzyma swoje miejsce
  for (const { name: n, value: v } of b.attributes) if (a.getAttribute(n) !== v) { a.setAttribute(n, v); if (n === 'value' && a !== document.activeElement) a.value = v; }
  if (a.tagName === 'TEXTAREA') return; dzieci(a, b);
  if (a.tagName === 'SELECT') a.value = b.value;
}
function dzieci(a, b) {
  const mam = new Map(); for (const c of a.childNodes) if (klucz(c)) mam.set(klucz(c), c); let kur = a.firstChild;
  for (const n of [...b.childNodes]) {
    const k = klucz(n); let c = k ? mam.get(k) : kur && !klucz(kur) && kur.nodeType === n.nodeType && kur.nodeName === n.nodeName ? kur : null; if (c && c.nodeName !== n.nodeName) c = null;
    if (!c) { a.insertBefore(n, kur); if (k && mam.size && n.classList.contains('poz')) animuj(n, [{ opacity: 0 }, { opacity: 1 }], 260); continue; }
    if (c !== kur) a.insertBefore(c, kur); popraw(c, n); kur = c.nextSibling;
  }
  while (kur) { const x = kur.nextSibling; kur.remove(); kur = x; }
}
export function wstaw(el, html) { const t = document.createElement('template'); t.innerHTML = html; if (el.firstChild) dzieci(el, t.content); else el.append(t.content); }
// Najpierw same odczyty, potem same zapisy, żeby przeglądarka liczyła układ strony tylko raz.
export function kciuki(o = document, odRazu) {                    // podświetlenie przesuwa się pod wybraną opcję; gdy wybór ten sam, a zmienił się tylko rozmiar, staje na miejscu bez ruchu
  const l = [], n = [];
  for (const s of o.querySelectorAll('.seg,#nawi')) {
    const k = s.querySelector('.kciuk'), b = s.querySelector('[aria-pressed=true],[aria-current=page]'); if (!k || !b || (!odRazu && s.closest('.ekran:not(.wid)'))) continue;
    const ten = k.wyb === b; k.wyb = b; l.push({ k, nowy: odRazu || ten || !k.style.width, w: b.offsetWidth + 'px', h: b.offsetHeight + 'px', cel: `translate(${b.offsetLeft}px,${b.offsetTop}px)` });
  }
  for (const { k, nowy, w, h, cel } of l) {
    const stan = cel + w + h; if (k.stan === stan && k.style.width) continue; k.stan = stan;
    if (nowy) { k.style.transition = 'none'; n.push(k); } k.style.width = w; k.style.height = h; k.style.transform = cel;
  }
  if (n.length) { n[0].offsetWidth; for (const k of n) k.style.transition = ''; }
}
addEventListener('resize', () => kciuki());
// Delikatne światło na karcie idzie za kursorem.
let swiatlo = null; document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (!swiatlo) requestAnimationFrame(() => { const e = swiatlo, k = e.target.closest?.('.ekran:not([data-e=wiecej]) .karta'); swiatlo = null; if (!k) return; const r = k.getBoundingClientRect(); k.style.setProperty('--mx', e.clientX - r.left + 'px'); k.style.setProperty('--my', e.clientY - r.top + 'px'); }); swiatlo = e; }, { passive: true });
document.documentElement.style.setProperty('--sek', `-${(Date.now() / 1000 % 60).toFixed(2)}s`);
