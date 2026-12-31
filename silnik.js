// Łączenie danych komputera i telefonu. Każdy wpis to osobny dokument z czasem zmiany (zm); wygrywa nowszy.
// Usunięty wpis zostaje jako znacznik, więc nie wraca z drugiego urządzenia. Ten plik nie wie nic o Firebase, dlatego da się go sprawdzić testami.
export function silnik({ mag, wyslij, poZmianie = () => {} }) {
  const chmura = new Map(); let pewne = false, kolejka = Promise.resolve();
  const poKolei = f => (kolejka = kolejka.then(f, f));
  async function wyslijNowsze() {
    if (!pewne) return 0; let ile = 0;                                             // dopóki serwer nie potwierdzi, co ma, niczego nie wysyłamy
    for (const [n, d] of Object.entries(await mag.zrzut())) if (d.zm > (chmura.get(n)?.zm || 0)) { chmura.set(n, d); wyslij(n, d); ile++; }
    return ile;
  }
  return {
    zChmury: (dok, potwierdzone) => poKolei(async () => {
      for (const [n, d] of dok) if (d.zm >= (chmura.get(n)?.zm || 0)) chmura.set(n, d); if (potwierdzone) pewne = true;
      const tu = await mag.zrzut(), nowe = {}; for (const [n, d] of dok) if (d.zm > (tu[n]?.zm || 0) && !mag.pomin?.(n)) nowe[n] = d;
      if (Object.keys(nowe).length) { await mag.przyjmij(nowe); poZmianie(); } return wyslijNowsze();
    }),
    zmiana: () => poKolei(wyslijNowsze),
    dodatkowy: (n, dane) => poKolei(async () => { if (!pewne || JSON.stringify(chmura.get(n)?.dane) === JSON.stringify(dane)) return; const d = { zm: Math.max(Date.now(), (chmura.get(n)?.zm || 0) + 1), dane }; chmura.set(n, d); wyslij(n, d); })
  };
}
