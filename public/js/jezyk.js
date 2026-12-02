// Język strony. Wybór idzie w tej kolejności: dopisek ?lang=pl albo ?lang=en w adresie
// (do prób i zrzutów ekranu), ustawienie z panelu, a bez nich język przeglądarki: polski,
// gdy przeglądarka jest ustawiona na polski, w każdym innym wypadku angielski.

import { JEZYKI, napis, maNapis, ileSlow, ileZnakow, czasCzytania } from './slownik.js';

// Dopisek z adresu jest czytany raz, bo uruchomienie z folderem czyści potem adres strony.
// dawna nazwa dopisku, ?jezyk=, działa nadal
const ADRES = new URLSearchParams(location.search);
const Z_ADRESU = ADRES.get('lang') || ADRES.get('jezyk');
let jezyk = 'pl';

export { maNapis };
export const jakiJezyk = () => jezyk;

// ustawienie: 'auto', 'pl' albo 'en'. Po wyraźnym wyborze w panelu dopisek z adresu przestaje się liczyć.
export function ustalJezyk(ustawienie, { bezAdresu = false } = {}) {
  const pierwszy = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  const zPrzegladarki = pierwszy.toLowerCase().startsWith('pl') ? 'pl' : 'en';
  if (!bezAdresu && JEZYKI.includes(Z_ADRESU)) jezyk = Z_ADRESU;
  else jezyk = JEZYKI.includes(ustawienie) ? ustawienie : zPrzegladarki;
  document.documentElement.lang = jezyk;
  return jezyk;
}

// napis w bieżącym języku
export const tl = (klucz, dane) => napis(jezyk, klucz, dane);
export const slowa = (n) => ileSlow(jezyk, n);
export const znaki = (n) => ileZnakow(jezyk, n);
export const czytanie = (slow, tempo) => czasCzytania(jezyk, slow, tempo);

// Zapis dat i godzin: po polsku polski, po angielsku taki, jaki zna przeglądarka.
export function lokalizacja() {
  if (jezyk === 'pl') return 'pl-PL';
  return /^en\b/i.test(navigator.language || '') ? navigator.language : 'en-GB';
}

// Napisy wpisane w stronę na stałe. Element podaje klucz w atrybucie: data-t (treść),
// data-t-title (podpowiedź), data-t-placeholder (tekst w pustym polu), data-t-aria (opis dla czytnika).
const ATRYBUTY = { 't-title': 'title', 't-placeholder': 'placeholder', 't-aria': 'aria-label' };
export function tlumaczStrone(korzen = document) {
  for (const e of korzen.querySelectorAll('[data-t]')) e.textContent = tl(e.dataset.t);
  for (const [dane, atrybut] of Object.entries(ATRYBUTY)) {
    for (const e of korzen.querySelectorAll(`[data-${dane}]`)) e.setAttribute(atrybut, tl(e.getAttribute(`data-${dane}`)));
  }
}
