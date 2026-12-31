// Krótkie podsumowanie dnia. Zwykłe reguły, bez AI: każde zdanie wynika wprost z danych widocznych niżej.
import { odm, minuty, hm } from './czas.js';
export const usd = (x, znak) => `${znak && x > 0.004 ? '+' : x < -0.004 ? '−' : ''}${Math.abs(x).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' })} USD`;
export const proc = (x, m = 1, znak = true) => `${znak && x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x * 100).toLocaleString('pl-PL', { minimumFractionDigits: m, maximumFractionDigits: m })}%`;
export function brief({ teraz, wydarzenia, dzisiejsze, zalegle, gielda, pogoda }) {
  const g = teraz.getHours(), m = minuty(hm(teraz)), z = [];
  const zost = wydarzenia.filter(w => !w.godz || minuty(w.koniec && w.koniec > w.godz ? w.koniec : w.godz) >= m), nast = zost.find(w => w.godz && minuty(w.godz) > m), trwa = zost.find(w => w.godz && minuty(w.godz) <= m && w.koniec);
  if (trwa) z.push(`Teraz trwa: ${trwa.tytul}, do ${trwa.koniec}.`);
  if (nast) z.push(`Najbliższe wydarzenie o ${nast.godz}: ${nast.tytul}.`);
  else if (!trwa) z.push(!wydarzenia.length ? 'Kalendarz na dziś jest pusty.' : zost.length ? `W kalendarzu na cały dzień: ${zost.map(w => w.tytul).join(', ')}.` : 'Wszystkie dzisiejsze wydarzenia już za Tobą.');
  if (dzisiejsze.length) z.push(`Do zrobienia dziś: ${odm(dzisiejsze.length, 'przypomnienie', 'przypomnienia', 'przypomnień')}.`);
  if (zalegle.length) z.push(`${odm(zalegle.length, 'zaległe czeka', 'zaległe czekają', 'zaległych czeka')} od wcześniej.`);
  if (gielda?.konto) {
    const p = gielda.konto.pozycje, bez = p.filter(x => !x.stop);
    if (!p.length) z.push('Na Hyperliquid nie masz otwartej pozycji.');
    else { z.push(`Na Hyperliquid ${odm(p.length, 'otwarta pozycja', 'otwarte pozycje', 'otwartych pozycji')}, razem ${usd(gielda.konto.otwarty, true)}.`); if (bez.length) z.push(`Bez stop-lossa: ${bez.map(x => x.moneta).join(', ')}.`); }
  }
  if (pogoda) z.push(`${pogoda.miasto}: ${Math.round(pogoda.teraz)}°, ${pogoda.dzien || pogoda.opis}${pogoda.opady >= 40 ? `, szansa opadów ${pogoda.opady}%` : ''}.`);
  return { powitanie: g >= 18 || g < 4 ? 'Dobry wieczór' : 'Dzień dobry', zdania: z };
}
