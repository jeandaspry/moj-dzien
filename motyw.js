// Ustawia wygląd, zanim strona się narysuje. Wybory są zapamiętane w tej przeglądarce.
{
  const h = document.documentElement;
  window.czytajWyglad = () => { try { return JSON.parse(localStorage.getItem('dzien-wyglad')) || {}; } catch { return {}; } };
  window.ustawWyglad = () => {
    const w = czytajWyglad(), m = localStorage.getItem('dzien-motyw'); m ? h.dataset.theme = m : delete h.dataset.theme;
    for (const k of ['czcionka', 'tekst', 'tlo', 'karty', 'pierscien', 'ruch', 'bilans', 'guziki']) w[k] ? h.dataset[k] = w[k] : delete h.dataset[k];
  };
  window.ustawPore = () => {
    const g = new Date().getHours(), k = localStorage.getItem('dzien-kolor') || (g >= 5 && g < 10 ? 'poranek' : g >= 10 && g < 17 ? 'dzien' : g >= 17 && g < 22 ? 'wieczor' : 'noc'); if (h.dataset.pora !== k) h.dataset.pora = k;
    const o = +czytajWyglad().odcien || 0, wl = k === 'wlasny'; for (const [n, v] of [['--o', o], ['--o2', o - 15], ['--o3', o - 45], ['--al', .76], ['--ac', .14]]) wl ? h.style.setProperty(n, v) : h.style.removeProperty(n);
  };
  ustawWyglad(); ustawPore(); h.classList.add('start');                 // animacje wejścia grają tylko raz, przy otwarciu
}
