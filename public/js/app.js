// Maszynopis: pisanie po kartce, zapis do plików .md, tryb maszyny i tryb korekty.

import { rozbierz, zawin, skresl, liczSlowa, liczZnaki, czystopis, podzialka, wytnijWiersze } from './model.js';
import { Dzwiek } from './dzwiek.js';
import { tl, maNapis, slowa, znaki, czytanie, lokalizacja, ustalJezyk, tlumaczStrone, jakiJezyk } from './jezyk.js';

// ---------- ustawienia stałe

const KOLUMNY = 62;             // szerokość wiersza na kartce, w znakach
const DZWONEK = 55;             // kolumna, przy której dzwoni dzwonek
const WIERSZY_NA_STRONIE = 30;  // ile wierszy mieści jedna kartka; tyle samo mieści strona wydruku A4
// Układ ekranu: kartka zajmuje prawie całe okno, a wielkość pisma wynika z jej szerokości,
// tak żeby wiersz KOLUMNY znaków wypełniał kartkę od marginesu do marginesu.
const UKLAD = {
  kartka: 0.92,        // szerokość kartki jako część szerokości okna
  kartkaMaks: 1900,    // największa szerokość kartki w px (bardzo szerokie monitory)
  margines: 0.085,     // margines boczny jako część szerokości kartki
  interlinia: 1.7,     // wysokość wiersza względem wielkości pisma (krój może podać własną)
  goraWierszy: 2.2,    // górny margines kartki, w wierszach
  dolWierszy: 2.2,     // dolny margines kartki, w wierszach
  odstepKartek: 0.7,   // przerwa między kartkami, w wierszach
  walek: 260 / 3000,   // wysokość pasa z wałkiem względem szerokości okna: proporcje pliku look/walek.png
  rozmiarMin: 14, rozmiarMaks: 44, // granice wielkości pisma w px
};
// Wydruk: blok tekstu szeroki na 160 mm (A4 z marginesami 25 mm), w którym wiersz KOLUMNY znaków
// zajmuje całą szerokość. Marginesy strony i miejsce na numer ustawia arkusz stylów.
// Przy 62 znakach daje to 2,58 mm na znak, czyli prawie dokładnie 10 znaków na cal, jak w maszynie.
const DRUK = { szerokoscTekstu: 160, interlinia: 1.5 }; // szerokość w mm
// Wymiary w px wyliczane przez wymiaruj() przy starcie, zmianie okna i zmianie czcionki.
const WYMIARY = { rozmiar: 28, lh: 48, margines: 110, gora: 106, dol: 106, odstep: 26, strona: 1652, linia: 700, szerKartki: 1300 };
const BLOKADA_POWROTU = 480; // ms, przez które przy ręcznym powrocie karetki nie da się pisać
const ZAPIS_PO = 1200;          // ms ciszy, po których tekst zapisuje się sam

// Pole „fala” mówi, jak nierówno znaki stoją w wierszu: 1 to pełna nierówność maszyny, 0 to równy wiersz.
// Krój bez tego pola dostaje 1.
const CZCIONKI = {
  // krój odwzorowujący czcionki Olivetti Lettera 22; jest węższy od Couriera, więc pismo wychodzi większe.
  // Jego pliku nie ma w repozytorium (licencja tylko do użytku osobistego), więc pole „dodawany” sprawia,
  // że pozycja pojawia się w ustawieniach dopiero u tego, kto sam włożył plik do public/look/.
  olivetti: {
    rodzina: '"Olivetti Lettera 22", Courier, monospace', grubosc: 400, interlinia: 1.45, pliki: ['"Olivetti Lettera 22"'],
    dodawany: { nazwa: 'Olivetti Lettera 22', plik: 'look/olivetti-lettera-22.ttf' },
  },
  // krój z odbitek maszynopisu z 1952 roku; trzy pliki to trzy odbicia każdego znaku, a wybiera je odmiana znaku
  // w styl.css. Krój ma wszystkie znaki z klawiatury i polskie litery, więc nie korzysta ze znaków innej czcionki.
  coslinum: {
    // odbicia znaków są nierówne same z siebie, więc linia pisma faluje słabiej niż w krojach z jednym rysunkiem znaku
    rodzina: '"Coslinum 52", Courier, monospace', grubosc: 400, interlinia: 1.45, fala: 0.6,
    pliki: ['"Coslinum 52"', '"Coslinum 52 B"', '"Coslinum 52 C"'],
  },
  // krój Special Elite (Astigmatic, licencja Apache 2.0), wzorowany na czcionkach maszyn Smith Corona i Remington.
  // Jego znaki mają różną szerokość; na kartce każdy stoi na środku swojego pola, a pole ma szerokość litery M.
  // Pismo wychodzi przez to mniejsze, więc wiersz dostaje większą interlinię, żeby miał tę samą wysokość co przy innych krojach.
  'special-elite': { rodzina: '"Special Elite", Courier, monospace', grubosc: 400, interlinia: 2.08, pliki: ['"Special Elite"'] },
  // czcionki systemu są współczesne i nie naśladują odbitki, więc piszą w równym wierszu
  courier: { rodzina: 'Courier, "Courier New", monospace', grubosc: 400, fala: 0 },
  'courier-new': { rodzina: '"Courier New", Courier, monospace', grubosc: 700, fala: 0 },
  'pt-mono': { rodzina: '"PT Mono", Courier, monospace', grubosc: 400, fala: 0 },
};
// Pismo świeżo postawionej aplikacji: własny krój, którego pliki należą do repozytorium.
const DOMYSLNA_CZCIONKA = 'coslinum';

const $ = (id) => document.getElementById(id);
const el = {
  pasek: $('pasek'), nazwa: $('nazwa'), status: $('status'), licznik: $('licznik'), tryb: $('tryb'),
  dzwiek: $('dzwiek'), glosnosc: $('glosnosc'), czcionka: $('czcionka'), powrot: $('powrot'), pelnyEkran: $('pelny-ekran'),
  ustawienia: $('ustawienia'), btnUstawienia: $('btn-ustawienia'), btnCzystopis: $('btn-czystopis'),
  teksty: $('teksty'), lista: $('lista-tekstow'), folder: $('folder'),
  btnFolder: $('btn-folder'), foldery: $('foldery'), szukaj: $('szukaj-folderu'), listaFolderow: $('lista-folderow'),
  podpowiedzFolderu: $('podpowiedz-folderu'), jezyk: $('jezyk'), tempo: $('tempo'), btnDrukuj: $('btn-drukuj'),
  korzen: $('korzen'), korzenSciezka: $('korzen-sciezka'), korzenSzuflada: $('korzen-szuflada'), korzenBlokada: $('korzen-blokada'),
  btnKorzen: $('btn-korzen'), korzenWpis: $('korzen-wpis'), korzenPole: $('korzen-pole'), btnKorzenUstaw: $('btn-korzen-ustaw'),
  btnWyrzuc: $('btn-wyrzuc'),
  btnTyp: $('btn-typ'), typy: $('typy'), listaTypow: $('lista-typow'), typPola: $('typ-pola'),
  typDlugosc: $('typ-dlugosc'), typJednostka: $('typ-jednostka'), typCzesci: $('typ-czesci'),
  // dopisek z folderem i nazwą pliku: jeden element, przekładany na pierwszą kartkę przy każdym rysowaniu
  miejsce: Object.assign(document.createElement('div'), { id: 'miejsce' }),
  biurko: $('biurko'), stos: $('stos'), strony: $('strony'), korekta: $('korekta'),
  prowadnica: $('prowadnica'), wejscie: $('wejscie'), komunikat: $('komunikat'),
};

const dzwiek = new Dzwiek();

// błędy strony zbierane do próby samosprawdzającej (adres z dopiskiem ?diagnoza)
const bledyStrony = [];
window.addEventListener('error', (e) => bledyStrony.push(String(e.message || e.error)));
window.addEventListener('unhandledrejection', (e) => bledyStrony.push(String(e.reason)));
const DIAGNOZA = new URLSearchParams(location.search).has('diagnoza');
// Dopisek ?dzwiek w adresie włącza raport o dźwięku: aplikacja działa zwyczajnie, a po pięciu
// napisanych znakach wysyła do okna serwera stan silnika dźwięku i sygnał zmierzony na wyjściu.
const RAPORT_DZWIEKU = new URLSearchParams(location.search).has('dzwiek');
const opisKlawisza = (e) => `keydown ${e.key.length === 1 ? 'znak' : e.key}`;
// Adres z dopiskiem #zrzut pokazuje kartkę tak jak w czasie pisania, bez paska sterowania i bez
// animacji, a z dopiskiem #zrzut-pasek tak samo, tylko z widocznym paskiem. Oba służą do robienia
// zrzutów ekranu do dokumentacji (tools/zrzut-ekranu.sh).
if (location.hash === '#zrzut') document.body.classList.add('zrzut', 'pisze');
if (location.hash === '#zrzut-pasek') document.body.classList.add('zrzut');

// ---------- stan

const API = 2;        // wersja rozmowy z serwerem; ze starszym serwerem strona nie zapisuje

const stan = {
  folder: '.',        // folder projektu, w którym powstają teksty (ścieżka względem korzenia serwera)
  szuflada: null,     // folder na teksty bez projektu
  dzis: undefined,    // ile słów przybyło dziś we wszystkich tekstach; liczy serwer, starszy go nie przysyła
  kosz: undefined,    // folder na wyrzucone kartki; null, gdy serwer go nie ma, undefined przy starszym serwerze
  korzen: '',         // pełna ścieżka korzenia, tylko do pokazania
  nazwa: null,        // nazwa pliku albo null, dopóki tekst nie ma pliku
  wersja: null,       // wersja pliku znana z dysku
  typ: null,          // typ tekstu (nazwa z tabeli TYPY) albo null, gdy tekst nie ma planu długości
  zapisany: '',       // treść, która leży na dysku
  tryb: 'maszyna',
  konflikt: null,     // 'zmieniony' | 'brak' (plik rozjechał się z tekstem) albo 'serwer' (za stary serwer)
};

let akapity = [];     // wiersze surowego tekstu: { surowy, wiersze: [[znak]], ile }
let kartki = [];      // kartki na ekranie: { el, pismo }; każda mieści WIERSZY_NA_STRONIE wierszy
let lacznie = 0;      // ile wierszy zajmuje cały tekst na wszystkich kartkach
let blokadaDo = 0;    // do tej chwili karetka wraca i nie da się pisać (tylko ręczny powrót)
let pelnyEkranOdrzucony = false; // po wyjściu z pełnego ekranu klawiszem Esc aplikacja nie wraca do niego sama
let brudny = false;   // są zmiany, których nie ma na dysku
let nrZmiany = 0;
let zapisWToku = false;
let bladZapisu = null;   // błąd ostatniego zapisu; opis powstaje dopiero przy pokazywaniu, w bieżącym języku
let godzinaZapisu = null; // chwila ostatniego udanego zapisu
let przewin = 0;      // o ile kartka jest cofnięta do czytania wcześniejszego tekstu
let ch = 12;          // szerokość znaku w px
let poprzedni = { wiersz: 0, kol: 0 };
let korektaZmieniona = false;
// Numer rośnie, gdy zmienia się wartość domyślna, która ma objąć także ustawienia już zapamiętane.
// Wersja 2 przestawiła czcionkę, a wersja 3 powrót karetki: tryb Classic zaczyna od ręcznego.
const WERSJA_USTAWIEN = 3;
// Widok: co widać na kartce i w pasku. Każdy dodatek ma włącznik w ustawieniach, a „czysta”
// chowa wszystko, co leży na kartce poza pismem, nie zmieniając pozostałych wyborów.
const WIDOK = { czysta: false, dopisek: true, numer: true, podzialka: true, slowa: true, znaki: false, czas: false, strona: true, dzis: false, drukuj: true, typ: false, wyrzuc: false };
// Typy tekstu: zamierzona długość, jej jednostka (znaki, slowa albo minuty czytania na głos)
// i liczba części, na które dzieli tekst podziałka. To wartości na start; zmienione w panelu
// typu tekstu zostają w ustawieniach przeglądarki (ustawienia.typy). Długości krótkich wpisów
// i notek to typowe długości wpisów autora, a wpisu na bloga średnia z badania Orbit Media (2026).
const TYPY = {
  x: { dlugosc: 280, jednostka: 'znaki', czesci: 2 },
  bluesky: { dlugosc: 300, jednostka: 'znaki', czesci: 2 },
  threads: { dlugosc: 500, jednostka: 'znaki', czesci: 2 },
  notka: { dlugosc: 1400, jednostka: 'znaki', czesci: 3 },
  'dluga-notka': { dlugosc: 1900, jednostka: 'znaki', czesci: 3 },
  blog: { dlugosc: 1300, jednostka: 'slowa', czesci: 3 },
  'na-glos': { dlugosc: 2, jednostka: 'minuty', czesci: 3 },
  wlasny: { dlugosc: 1000, jednostka: 'znaki', czesci: 3 },
};
// Typy, od których na liście zaczyna się nowa grupa: krótkie wpisy, notki, dłuższe teksty, własny.
const POCZATKI_GRUP_TYPOW = new Set(['x', 'notka', 'blog', 'wlasny']);
const ZNAKOW_NA_SLOWO = 7; // ze spacją; używane, dopóki tekst jest za krótki, żeby to zmierzyć
const TEMPO = 150; // słów na minutę przy czytaniu na głos; wartość zwyczajowa, do zmiany w ustawieniach
let ustawienia = { dzwiek: 'wszystko', glosnosc: 0.8, czcionka: DOMYSLNA_CZCIONKA, powrot: 'reczny', pelnyEkran: true, jezyk: 'auto', tempo: TEMPO, widok: { ...WIDOK }, typy: {}, wersja: WERSJA_USTAWIEN };

// ---------- rysowanie pisma

const odmiana = (t) => (t.z === ' ' ? 0 : (t.i * 7 + t.z.codePointAt(0) * 13) % 6);

function elWiersza(znaki, swiezy) {
  const d = document.createElement('div');
  d.className = 'wiersz';
  for (let k = 0; k < znaki.length; k++) {
    const t = znaki[k];
    const s = document.createElement('span');
    s.className = `z v${odmiana(t)}${t.s ? ' s' : ''}${swiezy && k === znaki.length - 1 ? ' swiezy' : ''}`;
    s.textContent = t.z;
    d.append(s);
  }
  return d;
}

// ---------- kartki: wiersze tekstu układają się na kartkach po WIERSZY_NA_STRONIE.
// Podział na kartki jest tylko widokiem. W pliku .md nie ma po nim żadnego śladu.

function dolozKartke() {
  const k = { el: document.createElement('div'), pismo: document.createElement('div') };
  k.el.className = 'kartka';
  k.pismo.className = 'pismo';
  if (!kartki.length) k.el.append(el.miejsce);
  else {
    const nr = document.createElement('div');
    nr.className = 'numer'; nr.textContent = String(kartki.length + 1);
    k.el.append(nr);
  }
  k.el.append(k.pismo);
  el.strony.append(k.el);
  kartki.push(k);
}

// Dokłada wiersze na końcu tekstu. Gdy kartka jest pełna, zaczyna następną.
function dolozWiersze(wiersze, swiezy) {
  wiersze.forEach((w, i) => {
    if (kartki[kartki.length - 1].pismo.childElementCount >= WIERSZY_NA_STRONIE) dolozKartke();
    kartki[kartki.length - 1].pismo.append(elWiersza(w, swiezy && i === wiersze.length - 1));
    lacznie++;
  });
}

// Zdejmuje wiersze z końca tekstu. Pusta kartka zostaje na miejscu, bo zwykle zaraz wraca na nią
// ten sam wiersz po przerysowaniu; zbędne kartki zabiera potem przytnijKartki().
function zdejmijWiersze(ile) {
  let k = kartki.length - 1;
  for (let i = 0; i < ile; i++) {
    while (k > 0 && !kartki[k].pismo.childElementCount) k--;
    kartki[k].pismo.lastElementChild.remove();
    lacznie--;
  }
  // wiersze dokłada się zawsze na ostatnią kartkę, więc puste kartki za tą, z której zdjęto, znikają od razu
  while (kartki.length - 1 > k) kartki.pop().el.remove();
}

// Po przerysowaniu: kartka, na której nie został żaden wiersz, znika (poza pierwszą).
function przytnijKartki() {
  while (kartki.length > 1 && !kartki[kartki.length - 1].pismo.childElementCount) kartki.pop().el.remove();
}

// Rysuje od nowa ostatni wiersz surowego tekstu (ostatni akapit): po skreśleniu albo przy dopisaniu ~.
function rysujAkapit(a, swiezy = false) {
  zdejmijWiersze(a.wiersze ? a.wiersze.length : 0);
  const znaki = rozbierz(a.surowy);
  a.ile = znaki.length;
  a.wiersze = zawin(znaki, KOLUMNY);
  dolozWiersze(a.wiersze, swiezy);
  przytnijKartki();
}

// Dopisanie na końcu wiersza: zawija się na nowo tylko ostatni wiersz kartki.
function dopiszDoAkapitu(a, tekst) {
  a.surowy += tekst;
  if (tekst.includes('~')) return rysujAkapit(a, true); // ręcznie wpisane ~~ może zmienić skreślenia
  const ostatni = a.wiersze.pop();
  zdejmijWiersze(1);
  const nowe = [...tekst].map((z) => ({ z, s: false, i: a.ile++ }));
  const zawiniete = zawin(ostatni.concat(nowe), KOLUMNY);
  dolozWiersze(zawiniete, true);
  a.wiersze.push(...zawiniete);
}

function nowyAkapit(surowy) {
  const a = { surowy, wiersze: null, ile: 0 };
  akapity.push(a);
  rysujAkapit(a);
  return a;
}

function ustawTekst(tekst) {
  akapity = [];
  kartki = [];
  lacznie = 0;
  el.strony.replaceChildren();
  dolozKartke();
  for (const w of tekst.split('\n')) nowyAkapit(w);
  przewin = 0;
  poprzedni = miejsce();
  ustawWidok({ odRazu: true });
  odswiezLicznik();
}

// ostatni wiersz tekstu na ekranie
const ostatniWiersz = () => kartki[kartki.length - 1].pismo.lastElementChild;
// numer kartki, na której leży wiersz o danym numerze
const kartkaWiersza = (wiersz) => Math.floor(wiersz / WIERSZY_NA_STRONIE);
// odległość dolnej krawędzi wiersza od góry pierwszej kartki
const dolWiersza = (wiersz) => kartkaWiersza(wiersz) * (WYMIARY.strona + WYMIARY.odstep) + WYMIARY.gora + ((wiersz % WIERSZY_NA_STRONIE) + 1) * WYMIARY.lh;

const tekstCaly = () => (stan.tryb === 'korekta' ? el.korekta.value : akapity.map((a) => a.surowy).join('\n'));

// miejsce, w które trafi następny znak
function miejsce() {
  const a = akapity[akapity.length - 1];
  return { wiersz: lacznie - 1, kol: a.wiersze[a.wiersze.length - 1].length };
}

// ---------- widok: kartka stoi w poziomie i wysuwa się w górę zza wałka, wiersz po wierszu;
// w poziomie przesuwa się tylko prowadnica, czyli miejsce uderzenia następnej czcionki

let czasPowrotu = 0;

function ustawWidok({ powrot = false, odRazu = false, zmianaKartki = false } = {}) {
  if (stan.tryb !== 'maszyna') return;
  // po trybie korekty biurko może zostać przewinięte; w trybie maszyny kartkę przesuwa tylko #stos
  if (el.biurko.scrollTop) el.biurko.scrollTop = 0;
  const m = miejsce();
  const y = WYMIARY.linia - dolWiersza(m.wiersz) + przewin;
  const x = Math.round((window.innerWidth - WYMIARY.szerKartki) / 2);
  const punkt = x + WYMIARY.margines + m.kol * ch;
  for (const e of [el.stos, el.prowadnica]) {
    e.classList.toggle('bez-ruchu', odRazu);
    e.classList.toggle('powrot', powrot && !odRazu);
  }
  el.stos.classList.toggle('zmiana-kartki', zmianaKartki && !odRazu);
  el.stos.style.transform = `translate(${x}px, ${y}px)`;
  el.prowadnica.style.transform = `translateX(${punkt}px)`;
  el.prowadnica.style.opacity = przewin ? '0.25' : '1';
  if (powrot) {
    clearTimeout(czasPowrotu);
    czasPowrotu = setTimeout(() => { el.stos.classList.remove('powrot', 'zmiana-kartki'); el.prowadnica.classList.remove('powrot'); }, zmianaKartki ? 660 : 540);
  }
  if (odRazu) requestAnimationFrame(() => { el.stos.classList.remove('bez-ruchu'); el.prowadnica.classList.remove('bez-ruchu'); });
}

// Wylicza wielkość pisma i wymiary kartki z szerokości okna i ustawia je w arkuszu stylów.
// Pasek: brzegi równo z brzegami kartki i jedna szerokość dla wszystkich przycisków, najwyżej
// 120 px. Gdy przyciski widoczne w pasku (przełącznik liczy się za dwa) nie mieszczą się
// w szerokości kartki, pasek sięga do 16 px od brzegu okna, a przyciski zwężają się równo.
// Odstępy: 8 px między przyciskami w grupie i 24 px między grupą a przełącznikiem.
// Szerokość napisu na klawiszu paska, liczona tym samym krojem, którym rysuje go arkusz stylów.
const miaraNapisu = (() => {
  const pioro = document.createElement('canvas').getContext('2d');
  return (tekst) => {
    pioro.font = '500 12.5px Futura, "Avenir Next", "Century Gothic", -apple-system, sans-serif';
    return pioro.measureText(tekst).width + tekst.length * 12.5 * 0.03;
  };
})();

// Pasek ma trzy układy i wybiera pierwszy, w którym mieszczą się napisy wszystkich klawiszy.
// 1: jeden wiersz, grupy przy brzegach kartki i przełącznik trybu na jej osi.
// 2: dwa wiersze, w górnym obie grupy przy brzegach, w dolnym przełącznik na osi.
// 3: trzy wiersze wyśrodkowane na osi: lewa grupa, prawa grupa, przełącznik.
// We wszystkich układach klawisze mają jedną szerokość. Nazwa folderu może się skrócić
// wielokropkiem, więc nie wchodzi do rachunku najdłuższego napisu.
function wymiarujPasek() {
  const widoczne = (grupa) => document.querySelectorAll(`#przyciski ${grupa} button:not([hidden])`).length;
  const lewa = widoczne('.grupa.lewa'); const prawa = widoczne('.grupa.prawa');
  let najdluzszy = 0;
  for (const b of document.querySelectorAll('#przyciski button:not([hidden])')) {
    if (b.id === 'btn-folder') continue;
    najdluzszy = Math.max(najdluzszy, miaraNapisu(b.textContent) + (b.id === 'btn-typ' ? 14 : 0));
  }
  const minimum = Math.min(120, Math.ceil(najdluzszy) + 20);
  const wGrupach = Math.max(0, lewa - 1) * 8 + Math.max(0, prawa - 1) * 8;
  const uklady = [
    { nr: 1, ile: lewa + prawa + 2, odstepy: wGrupach + 48 },
    { nr: 2, ile: lewa + prawa, odstepy: wGrupach + 24 },
    { nr: 3, ile: Math.max(lewa, prawa, 2), odstepy: (Math.max(lewa, prawa, 2) - 1) * 8 },
  ];
  const brzegKartki = Math.max(0, (window.innerWidth - WYMIARY.szerKartki) / 2);
  let wybrany = null;
  for (const u of uklady) {
    // gdy kartka zajmuje prawie całe okno, klawisze zostają osiem pikseli od jego brzegu
    u.brzeg = Math.max(8, WYMIARY.szerKartki >= u.ile * 120 + u.odstepy ? brzegKartki : Math.min(brzegKartki, 16));
    u.przycisk = Math.floor((window.innerWidth - 2 * u.brzeg - u.odstepy) / u.ile);
    if (u.przycisk >= minimum || u.nr === 3) { wybrany = u; break; }
  }
  const pasek = $('pasek');
  pasek.dataset.uklad = String(wybrany.nr);
  const r = document.documentElement.style;
  r.setProperty('--brzeg-paska', `${Math.round(wybrany.brzeg)}px`);
  r.setProperty('--przycisk', `${Math.max(64, Math.min(120, wybrany.przycisk))}px`);
  // panele otwierają się tuż pod paskiem, a pasek w wąskim oknie jest wyższy
  r.setProperty('--pasek-wys', `${pasek.offsetHeight}px`);
}

// Kroje z plików muszą być wczytane przed pomiarem szerokości znaku, bo od niej zależą wymiary kartki.
async function wczytajKroj(nazwa) {
  const pliki = (CZCIONKI[nazwa] || CZCIONKI[DOMYSLNA_CZCIONKA]).pliki || [];
  await Promise.all(pliki.map((k) => document.fonts.load(`30px ${k}`).catch(() => { /* zostaje krój zastępczy */ })));
}

// Krój dodawany samodzielnie trafia na listę w ustawieniach tylko wtedy, gdy jego plik leży w public/look/.
// Bez pliku pozycja znika z listy krojów, więc zapamiętany wybór wraca przy starcie do kroju domyślnego.
async function dodajKrojeDodawane() {
  for (const [nazwa, c] of Object.entries(CZCIONKI)) {
    if (!c.dodawany) continue;
    // o plik pyta się serwer, więc odpowiedź nie zależy od tego, jak przeglądarka zgłasza stan czcionek
    const jest = await fetch(c.dodawany.plik, { method: 'HEAD' }).then((o) => o.ok).catch(() => false);
    if (!jest) { delete CZCIONKI[nazwa]; continue; }
    if (el.czcionka.querySelector(`option[value="${nazwa}"]`)) continue;
    const pozycja = document.createElement('option');
    pozycja.value = nazwa;
    pozycja.textContent = c.dodawany.nazwa;
    // tuż pod krojem domyślnym, który stoi na liście pierwszy
    el.czcionka.insertBefore(pozycja, el.czcionka.options[1] || null);
  }
}

function wymiaruj() {
  const c = CZCIONKI[ustawienia.czcionka] || CZCIONKI[DOMYSLNA_CZCIONKA];
  // styl.css dobiera po tej nazwie odbicia znaków dla krojów, które mają ich kilka
  document.body.dataset.kroj = CZCIONKI[ustawienia.czcionka] ? ustawienia.czcionka : DOMYSLNA_CZCIONKA;
  // proporcja czcionki: szerokość znaku przy piśmie 100 px
  const p = document.createElement('span');
  p.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font-family:${c.rodzina};font-size:100px;font-weight:${c.grubosc}`;
  p.textContent = 'M'.repeat(20);
  document.body.append(p);
  const proporcja = p.getBoundingClientRect().width / 20 / 100;
  p.remove();

  const kartka = Math.min(window.innerWidth * UKLAD.kartka, UKLAD.kartkaMaks);
  let rozmiar = (kartka * (1 - 2 * UKLAD.margines)) / KOLUMNY / proporcja;
  rozmiar = Math.max(UKLAD.rozmiarMin, Math.min(UKLAD.rozmiarMaks, rozmiar));
  ch = rozmiar * proporcja;
  WYMIARY.rozmiar = rozmiar;
  WYMIARY.lh = Math.round(rozmiar * (c.interlinia || UKLAD.interlinia));
  WYMIARY.margines = Math.round(kartka * UKLAD.margines);
  WYMIARY.szerKartki = KOLUMNY * ch + 2 * WYMIARY.margines;
  WYMIARY.gora = Math.round(WYMIARY.lh * UKLAD.goraWierszy);
  WYMIARY.dol = Math.round(WYMIARY.lh * UKLAD.dolWierszy);
  WYMIARY.odstep = Math.round(WYMIARY.lh * UKLAD.odstepKartek);
  WYMIARY.strona = WYMIARY.gora + WIERSZY_NA_STRONIE * WYMIARY.lh + WYMIARY.dol;
  // pas z wałkiem zajmuje całą szerokość okna, a linia pisania leży tuż nad nim
  const walek = Math.round(window.innerWidth * UKLAD.walek);
  WYMIARY.linia = window.innerHeight - walek - Math.round(WYMIARY.lh * 0.1);

  const r = document.documentElement.style;
  r.setProperty('--pismo', c.rodzina);
  r.setProperty('--rozmiar', `${rozmiar}px`);
  r.setProperty('--lh', `${WYMIARY.lh}px`);
  r.setProperty('--ch', `${ch}px`);
  r.setProperty('--margines', `${WYMIARY.margines}px`);
  r.setProperty('--gora', `${WYMIARY.gora}px`);
  r.setProperty('--dol', `${WYMIARY.dol}px`);
  r.setProperty('--odstep', `${WYMIARY.odstep}px`);
  r.setProperty('--wierszy', WIERSZY_NA_STRONIE);
  r.setProperty('--grubosc', c.grubosc);
  r.setProperty('--fala', c.fala ?? 1);
  r.setProperty('--linia', `${WYMIARY.linia}px`);
  r.setProperty('--walek', `${walek}px`);
  r.setProperty('--kolumny', KOLUMNY);
  wymiarujPasek();
  // wymiary pisma na wydruku, w milimetrach
  const znakDruk = DRUK.szerokoscTekstu / KOLUMNY;
  r.setProperty('--druk-ch', `${znakDruk}mm`);
  r.setProperty('--druk-rozmiar', `${znakDruk / proporcja}mm`);
  r.setProperty('--druk-lh', `${(znakDruk / proporcja) * DRUK.interlinia}mm`);
  r.setProperty('--druk-szer', `${DRUK.szerokoscTekstu}mm`);
}

// ---------- pisanie w trybie maszyny

// Przyjmuje to, co przyszło z klawiatury. Przy ręcznym powrocie karetki maszyna stawia opór:
// na końcu wiersza klawisze się blokują do naciśnięcia Enter, a w czasie powrotu karetki
// nie da się pisać. Odrzucony klawisz słychać jako głuchy stuk.
let podpowiedzKoncaWiersza = false;
function wpisz(dane) {
  dane = dane.replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
  if (!dane) return;
  if (ustawienia.powrot !== 'reczny' || DIAGNOZA) { wstaw(dane); return; }
  for (const z of dane) {
    if (performance.now() < blokadaDo) { dzwiek.graj('pusty', { moc: 0.7 }); continue; }
    if (z !== '\n' && miejsce().kol >= KOLUMNY) {
      dzwiek.graj('pusty');
      if (!podpowiedzKoncaWiersza) { podpowiedzKoncaWiersza = true; komunikat(tl('pisanie.koniec-wiersza')); }
      break;
    }
    wstaw(z);
    if (z === '\n') blokadaDo = performance.now() + BLOKADA_POWROTU;
  }
}

function wstaw(dane) {
  document.body.classList.add('pisze');
  przewin = 0;
  const czesci = dane.split('\n');
  czesci.forEach((cz, i) => {
    if (i > 0) nowyAkapit('');
    if (cz) dopiszDoAkapitu(akapity[akapity.length - 1], cz);
  });
  const m = miejsce();
  const nowyWiersz = m.wiersz > poprzedni.wiersz;
  const zmianaKartki = kartkaWiersza(m.wiersz) > kartkaWiersza(poprzedni.wiersz);
  const ostatni = dane[dane.length - 1];
  if (ostatni !== '\n') dzwiek.graj(ostatni === ' ' ? 'spacja' : 'uderzenie');
  if (nowyWiersz) dzwiek.graj('karetka', { opoznienie: ostatni === '\n' ? 0 : 0.03 });
  else if (m.kol >= DZWONEK && poprzedni.kol < DZWONEK) dzwiek.graj('dzwonek', { opoznienie: 0.02 });
  // kartka się skończyła: stara wyjeżdża w górę, a następna wkręca się sama
  if (zmianaKartki) dzwiek.graj('kartka', { opoznienie: 0.12 });
  poprzedni = m;
  ustawWidok({ powrot: nowyWiersz, zmianaKartki });
  zmiana();
}

function skreslenie() {
  document.body.classList.add('pisze');
  przewin = 0;
  const a = akapity[akapity.length - 1];
  const nowy = skresl(a.surowy);
  if (nowy === null) { dzwiek.graj('pusty'); ustawWidok(); return; }
  a.surowy = nowy;
  rysujAkapit(a);
  dzwiek.graj('cofniecie');
  dzwiek.graj('uderzenie', { opoznienie: 0.07 });
  poprzedni = miejsce();
  ustawWidok();
  zmiana();
}

function zmiana() {
  if (!brudny && !stan.nazwa) pierwszyZnak = Date.now();
  brudny = true;
  nrZmiany++;
  if (!alarmZapisu) bladZapisu = null; // przy trwającej awarii status zostaje, aż zapis się uda
  planujZapis();
  planujLicznik();
  pokazStatus();
}

// ---------- licznik i status

let czasLicznika = 0;
const planujLicznik = () => { clearTimeout(czasLicznika); czasLicznika = setTimeout(odswiezLicznik, 350); };

// Tekst bez skreśleń, taki sam dla przycisku „Czystopis” i dla liczników. Wiersze przerwane końcem
// wiersza maszyny sklejają się w akapit; o tym, które to wiersze, decyduje sam tekst (opis w model.js).
const czystyTekst = () => czystopis(tekstCaly(), { kolumny: KOLUMNY });

// Liczniki w wierszu danych. Liczą tekst czystopisu, czyli bez skreślonych fragmentów,
// i pokazują się tylko te, które są włączone w ustawieniach.
function odswiezLicznik() {
  const w = ustawienia.widok;
  const czysty = czystyTekst();
  const n = liczSlowa(czysty);
  const ileZnakow = liczZnaki(czysty);
  // Gdy tekst ma typ, licznik w jego jednostce pokazuje też zamierzoną długość („1387 z 1400
  // znaków”) i jest widoczny bez względu na swój włącznik.
  const t = typBiezacy();
  const zCelem = (jest, cel) => tl('licznik.z-celem', { jest, cel });
  const czesci = [];
  if (t && t.jednostka === 'slowa') czesci.push(zCelem(n, slowa(t.dlugosc)));
  else if (w.slowa) czesci.push(slowa(n));
  if (t && t.jednostka === 'znaki') czesci.push(zCelem(ileZnakow, znaki(t.dlugosc)));
  else if (w.znaki) czesci.push(znaki(ileZnakow));
  if (t && t.jednostka === 'minuty') czesci.push(zCelem(czytanie(n, ustawienia.tempo), tl('czas.min', { min: t.dlugosc })));
  else if (w.czas) czesci.push(czytanie(n, ustawienia.tempo));
  if (w.strona && stan.tryb === 'maszyna') czesci.push(tl('licznik.strona', { strona: Math.max(1, Math.ceil(lacznie / WIERSZY_NA_STRONIE)) }));
  // słowa napisane dziś we wszystkich tekstach; liczba przychodzi z serwera po każdym zapisie
  if (w.dzis && Number.isFinite(stan.dzis)) czesci.push(tl('licznik.dzis', { ile: stan.dzis }));
  el.licznik.textContent = czesci.join(' · ');
  rysujPodzialke(t, n, ileZnakow);
}

// ---------- typ tekstu i podziałka długości

// Typ bieżącego tekstu z wartościami zmienionymi w panelu albo null, gdy tekst nie ma typu.
// Przy wyłączonym przycisku „Typ tekstu” typ nie ma żadnego skutku na ekranie: licznik jest
// zwykły i nie ma podziałki. Sam wybór zostaje zapamiętany i wraca po włączeniu przycisku.
function typBiezacy() {
  if (!ustawienia.widok.typ || !stan.typ || !TYPY[stan.typ]) return null;
  return { nazwa: stan.typ, ...TYPY[stan.typ], ...(ustawienia.typy[stan.typ] || {}) };
}
const typ = (nazwa) => ({ ...TYPY[nazwa], ...(ustawienia.typy[nazwa] || {}) });

// Zamierzona długość w znakach. Słowa i minuty przelicza się według tego, ile znaków ma
// średnio słowo w tym tekście, a w krótkim tekście według stałej ZNAKOW_NA_SLOWO.
function celWZnakach(t, slow, ileZnakow) {
  if (t.jednostka === 'znaki') return t.dlugosc;
  const naSlowo = slow >= 30 ? ileZnakow / slow : ZNAKOW_NA_SLOWO;
  return (t.jednostka === 'minuty' ? t.dlugosc * ustawienia.tempo : t.dlugosc) * naSlowo;
}

// Rysuje kreski podziałki na lewym marginesie kartek. Granice części wypadają pod wierszem,
// na którym kończy się dana część tekstu. Kreska, która trafiłaby na kartkę jeszcze
// niezaczętą, pojawi się razem z tą kartką.
function rysujPodzialke(t, slow, ileZnakow) {
  for (const stara of el.strony.querySelectorAll('.kreska')) stara.remove();
  if (!t || stan.tryb !== 'maszyna') return;
  // liczba znaków w każdym wierszu na kartce, bez skreślonych; koniec akapitu to jeden znak
  const wiersze = [];
  akapity.forEach((a, i) => {
    a.wiersze.forEach((w) => wiersze.push(w.reduce((ile, znak) => ile + (znak.s ? 0 : 1), 0)));
    if (i < akapity.length - 1) wiersze[wiersze.length - 1] += 1;
  });
  const cel = celWZnakach(t, slow, ileZnakow);
  for (const k of podzialka(wiersze, cel, t.czesci, KOLUMNY * 0.9)) {
    const kartka = kartki[Math.floor((k.poWierszu - 1) / WIERSZY_NA_STRONIE)];
    if (!kartka) continue;
    const ostatnia = k.czesc === t.czesci;
    const kreska = document.createElement('div');
    kreska.className = `kreska${k.pewna ? '' : ' szacunek'}${ostatnia && ileZnakow > cel ? ' przekroczona' : ''}`;
    kreska.style.setProperty('--rzad', ((k.poWierszu - 1) % WIERSZY_NA_STRONIE) + 1);
    const opis = document.createElement('span');
    // ułamek skrócony: druga z czterech części to połowa
    const dzielnik = [4, 3, 2].find((d) => k.czesc % d === 0 && t.czesci % d === 0) || 1;
    opis.textContent = ostatnia ? tl('podzialka.koniec') : `${k.czesc / dzielnik}/${t.czesci / dzielnik}`;
    kreska.append(opis);
    kartka.el.append(kreska);
  }
}

// Długość typu słowami, do listy typów: „1400 znaków”, „1300 słów”, „2 min”.
function dlugoscSlownie(t) {
  if (t.jednostka === 'slowa') return slowa(t.dlugosc);
  if (t.jednostka === 'minuty') return tl('czas.min', { min: t.dlugosc });
  return znaki(t.dlugosc);
}

function rysujTypy() {
  el.btnTyp.textContent = tl(`typ-krotko.${stan.typ && TYPY[stan.typ] ? stan.typ : 'brak'}`);
  el.listaTypow.replaceChildren();
  const pozycja = (nazwa, tytul, opis) => {
    const li = document.createElement('li');
    if (POCZATKI_GRUP_TYPOW.has(nazwa)) li.className = 'grupa';
    const b = document.createElement('button'); b.type = 'button';
    b.classList.toggle('wybrany', (stan.typ || null) === nazwa);
    b.setAttribute('aria-pressed', String((stan.typ || null) === nazwa));
    const n = document.createElement('span'); n.className = 'plik'; n.textContent = tytul;
    const o = document.createElement('span'); o.className = 'opis'; o.textContent = opis;
    b.append(n, o);
    b.addEventListener('click', () => ustawTyp(nazwa));
    li.append(b); el.listaTypow.append(li);
  };
  pozycja(null, tl('typ.brak'), tl('typ.opis-brak'));
  for (const nazwa of Object.keys(TYPY)) {
    const t = typ(nazwa);
    pozycja(nazwa, tl(`typ.${nazwa}`), tl('typ.opis', { dlugosc: dlugoscSlownie(t), czesci: t.czesci }));
  }
  // pola wybranego typu: długość, jednostka i liczba części
  const t = typBiezacy();
  el.typPola.hidden = !t;
  if (t) { el.typDlugosc.value = t.dlugosc; el.typJednostka.value = t.jednostka; el.typCzesci.value = String(t.czesci); }
}

// Wybór typu dla bieżącego tekstu. Tekst, który ma już plik, zapamiętuje typ na serwerze,
// a kartka bez pliku przekaże go razem z pierwszym zapisem.
async function ustawTyp(nazwa) {
  stan.typ = nazwa;
  rysujTypy();
  odswiezLicznik();
  if (!stan.nazwa) return;
  try {
    const r = await fetch('/api/typ', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ folder: stan.folder, nazwa: stan.nazwa, typ: nazwa }) });
    const d = await r.json().catch(() => ({}));
    if (r.status === 404 && (d.klucz === 'nieznane' || (!d.klucz && !d.powod))) throw bladZKluczem('blad.stary-serwer');
    if (!r.ok) throw bladSerwera(r, d);
  } catch (e) {
    komunikat(tl('typ.nie-zapamietano', { blad: opisBledu(e) }), [], 9000);
  }
}

// Zmiana długości, jednostki albo liczby części wybranego typu zostaje w ustawieniach przeglądarki.
function zmienTyp() {
  if (!stan.typ || !TYPY[stan.typ]) return;
  const dlugosc = Math.max(1, Math.round(Number(el.typDlugosc.value)) || TYPY[stan.typ].dlugosc);
  const jednostka = ['znaki', 'slowa', 'minuty'].includes(el.typJednostka.value) ? el.typJednostka.value : 'znaki';
  const czesci = Math.max(2, Math.min(4, Number(el.typCzesci.value) || 3));
  zmienUstawienie('typy', { ...ustawienia.typy, [stan.typ]: { dlugosc, jednostka, czesci } });
  rysujTypy();
}

function pokazTypy() {
  const pokaz = el.typy.hidden;
  schowajPanele();
  if (pokaz) { rysujTypy(); el.typy.hidden = false; } else skupienie();
}

// krótka nazwa folderu do paska: dwa ostatnie człony ścieżki
const krotko = (f) => (f === '.' ? tl('folder.caly') : f.split('/').slice(-2).join(' / '));

// Błąd z odpowiedzi serwera. Niesie klucz napisu, więc da się go pokazać w bieżącym języku.
function bladSerwera(r, d) {
  const e = new Error(d.blad || '');
  e.klucz = d.klucz ? `blad.${d.klucz}` : null; e.dane = d; e.status = r.status;
  return e;
}
const bladZKluczem = (klucz, dane = {}) => Object.assign(new Error(klucz), { klucz, dane });

// Opis błędu w bieżącym języku. Serwer sprzed wprowadzenia kluczy przysyła sam tekst po polsku.
function opisBledu(e) {
  if (!e) return '';
  if (e instanceof TypeError) return tl('blad.serwer-milczy');
  if (e.klucz && maNapis(e.klucz)) return tl(e.klucz, e.dane);
  return e.message || tl('blad.kod', { kod: e.status ?? '?' });
}

function pokazStatus() {
  el.nazwa.textContent = stan.nazwa || tl('kartka.nowa');
  el.nazwa.title = stan.nazwa || '';
  el.btnFolder.textContent = krotko(stan.folder);
  el.btnFolder.title = stan.nazwa
    ? tl('folder.opis-tekst', { folder: stan.folder })
    : tl('folder.opis-kartka', { folder: stan.folder });
  // dopisek na marginesie kartki: zawsze widać, dokąd trafia tekst, także gdy pasek jest schowany
  el.miejsce.textContent = `${stan.folder} / ${stan.nazwa || tl('kartka.nowa')}`;
  let opis; let uwaga = false;
  if (stan.konflikt === 'serwer') { opis = tl('status.serwer'); uwaga = true; }
  else if (stan.konflikt === 'zmieniony') { opis = tl('status.zmieniony'); uwaga = true; }
  else if (stan.konflikt === 'brak') { opis = tl('status.brak'); uwaga = true; }
  else if (bladZapisu) { opis = tl('status.nie-zapisano', { blad: opisBledu(bladZapisu) }); uwaga = true; }
  else if (zapisWToku) opis = tl('status.zapisuje');
  else if (brudny) opis = tl(stan.nazwa ? 'status.niezapisane' : 'status.bez-pliku');
  else if (stan.nazwa) {
    opis = godzinaZapisu
      ? tl('status.zapisane-o', { godzina: godzinaZapisu.toLocaleTimeString(lokalizacja(), { hour: '2-digit', minute: '2-digit' }) })
      : tl('status.zapisane');
  } else opis = tl('status.bez-pliku');
  el.status.textContent = opis;
  el.status.classList.toggle('uwaga', uwaga);
  document.title = `${brudny ? '• ' : ''}${stan.nazwa ? stan.nazwa.replace(/\.md$/, '') : 'Typewriting Simulator'}`;
}

let czasKomunikatu = 0;
// Tekst, którego dotyczy widoczna propozycja cofnięcia przenosin. Każdy inny komunikat ją zastępuje.
let cofniecieDla = null;
function komunikat(tekst, przyciski = [], czas = 3200) {
  clearTimeout(czasKomunikatu);
  cofniecieDla = null;
  el.komunikat.replaceChildren(document.createTextNode(tekst));
  for (const p of przyciski) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = p.etykieta;
    b.addEventListener('click', () => { el.komunikat.hidden = true; p.akcja(); skupienie(); });
    el.komunikat.append(b);
  }
  el.komunikat.hidden = false;
  el.komunikat.classList.remove('alarm');
  alarmZapisu = false;
  // czas 0 oznacza komunikat, który zostaje na ekranie, dopóki sprawa się nie rozwiąże
  if (!przyciski.length && czas) czasKomunikatu = setTimeout(() => { el.komunikat.hidden = true; }, czas);
}

// Nieudany zapis ma być widać przy samej kartce, nie tylko w pasku u góry.
let alarmZapisu = false;
function pokazAlarmZapisu() {
  const brakSerwera = bladZapisu instanceof TypeError;
  komunikat(brakSerwera ? tl('zapis.alarm-serwer') : tl('zapis.alarm', { blad: opisBledu(bladZapisu) }), [], 0);
  el.komunikat.classList.add('alarm');
  alarmZapisu = true;
}
function schowajAlarmZapisu() {
  if (!alarmZapisu) return;
  alarmZapisu = false;
  el.komunikat.hidden = true;
  el.komunikat.classList.remove('alarm');
}

// ---------- zapis i odczyt plików

let czasZapisu = 0;
const planujZapis = () => { clearTimeout(czasZapisu); czasZapisu = setTimeout(() => zapisz(), ZAPIS_PO); };

const NAZWA_NAJPOZNIEJ_PO = 15000; // ms od pierwszego znaku, po których plik powstaje mimo krótkiego tekstu
let pierwszyZnak = 0;              // kiedy na kartce bez pliku pojawił się pierwszy znak
// sześć słów oznacza, że pięć pierwszych jest już dokończonych
const starczyNaNazwe = (tresc) => tresc.trim().includes('\n') || (tresc.match(/\S+/g) || []).length >= 6;

// pilne: okno się zamyka, zapis ma przeżyć zamknięcie. teraz: zapis na wyraźne żądanie
// (Cmd+S, przejście do innego tekstu), który nie czeka na kilka pierwszych słów.
async function zapisz({ pilne = false, teraz = false } = {}) {
  clearTimeout(czasZapisu);
  if (!brudny || zapisWToku || stan.konflikt) return;
  const tresc = tekstCaly();
  if (tresc === stan.zapisany) { brudny = false; pokazStatus(); return; }
  if (!stan.nazwa && !tresc.trim()) return; // pusta kartka nie tworzy pliku
  // Nazwa nowego pliku bierze się z pierwszych słów, więc plik powstaje dopiero wtedy, gdy
  // jest ich kilka (albo po kwadransie sekund pisania, albo przy zamykaniu okna).
  if (!stan.nazwa && !pilne && !teraz && !starczyNaNazwe(tresc) && Date.now() - pierwszyZnak < NAZWA_NAJPOZNIEJ_PO) { planujZapis(); return; }
  const nr = nrZmiany;
  const cialo = JSON.stringify({ folder: stan.folder, nazwa: stan.nazwa, tresc, wersja: stan.wersja, typ: stan.typ });
  zapisWToku = true; pokazStatus();
  try {
    const r = await fetch(stan.nazwa ? '/api/zapisz' : '/api/nowy', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: cialo,
      keepalive: pilne && cialo.length < 60000,
    });
    const d = await r.json();
    if (!r.ok) {
      if (r.status === 409 && (d.powod === 'zmieniony' || d.powod === 'brak')) {
        stan.konflikt = d.powod;
        pokazKonflikt();
        return;
      }
      throw bladSerwera(r, d);
    }
    stan.folder = d.folder; stan.nazwa = d.nazwa; stan.wersja = d.wersja; stan.zapisany = tresc;
    if (Number.isFinite(d.dzis) && d.dzis !== stan.dzis) { stan.dzis = d.dzis; odswiezLicznik(); }
    brudny = nrZmiany !== nr;
    bladZapisu = null;
    godzinaZapisu = new Date();
    schowajAlarmZapisu();
  } catch (e) {
    bladZapisu = e;
    pokazAlarmZapisu();
  } finally {
    zapisWToku = false;
    pokazStatus();
    // po błędzie (na przykład serwer chwilowo nie odpowiada) zapis ponawia się co kilka sekund
    if (brudny && !stan.konflikt) { clearTimeout(czasZapisu); czasZapisu = setTimeout(() => zapisz(), bladZapisu ? 5000 : ZAPIS_PO); }
  }
}

// Plik na dysku rozjechał się z tekstem na kartce: komunikat z wyborem, co dalej.
function pokazKonflikt() {
  komunikat(tl(stan.konflikt === 'brak' ? 'konflikt.brak' : 'konflikt.zmieniony'), [
    { etykieta: tl('konflikt.jako-nowy'), akcja: zapiszJakoNowy },
    ...(stan.konflikt === 'zmieniony' ? [{ etykieta: tl('konflikt.wczytaj'), akcja: () => wczytaj(stan.folder, stan.nazwa) }] : []),
  ]);
}

function zapiszJakoNowy() {
  stan.nazwa = null; stan.wersja = null; stan.zapisany = ''; stan.konflikt = null;
  brudny = true;
  return zapisz({ teraz: true });
}

// Zanim zniknie bieżący tekst (inny plik, nowa kartka), musi być zapisany.
async function bezpiecznieOdloz() {
  if (stan.tryb === 'korekta') ustawTryb('maszyna');
  await zapisz({ teraz: true });
  if (brudny && tekstCaly().trim()) {
    komunikat(tl('zapis.zostaje'));
    return false;
  }
  return true;
}

// Propozycja cofnięcia przenosin znika, gdy na kartkę wchodzi inny tekst.
function schowajCofniecie() {
  if (!cofniecieDla) return;
  cofniecieDla = null; clearTimeout(czasKomunikatu); el.komunikat.hidden = true;
}

// folder, w którym pisało się przed otwarciem tekstu z kosza; wraca do niego nowa kartka
let folderPrzedKoszem = null;

async function wczytaj(folder, nazwa) {
  schowajCofniecie();
  try {
    const r = await fetch(`/api/tekst?folder=${encodeURIComponent(folder)}&nazwa=${encodeURIComponent(nazwa)}`);
    const d = await r.json();
    if (!r.ok) throw bladSerwera(r, d);
    if (stan.kosz && d.folder === stan.kosz && stan.folder !== stan.kosz) folderPrzedKoszem = stan.folder;
    stan.folder = d.folder; stan.nazwa = d.nazwa; stan.wersja = d.wersja; stan.zapisany = d.tresc;
    stan.typ = d.typ && TYPY[d.typ] ? d.typ : null;
    rysujTypy();
    if (stan.konflikt !== 'serwer') stan.konflikt = null;
    brudny = false; bladZapisu = null; godzinaZapisu = null;
    if (stan.tryb === 'korekta') ustawTryb('maszyna', { bezPrzepisania: true });
    ustawTekst(d.tresc);
    pokazStatus();
    return true;
  } catch (e) {
    komunikat(tl('plik.nie-otwarto', { blad: opisBledu(e) }));
    return false;
  }
}

async function otworz(folder, nazwa) {
  if (!(await bezpiecznieOdloz())) return;
  if (await wczytaj(folder, nazwa)) dzwiek.graj('kartka');
}

function czystaKartka() {
  schowajCofniecie();
  stan.nazwa = null; stan.wersja = null; stan.zapisany = '';
  // nowa kartka zaczyna bez planu: typ wybiera się dla każdego tekstu osobno
  stan.typ = null; rysujTypy();
  // po tekście otwartym z kosza nowa kartka wraca do folderu, w którym pisało się wcześniej
  if (stan.kosz && stan.folder === stan.kosz) stan.folder = folderPrzedKoszem || stan.szuflada || '.';
  if (stan.konflikt !== 'serwer') stan.konflikt = null;
  brudny = false; bladZapisu = null; godzinaZapisu = null;
  ustawTekst('');
}

// Nowa kartka powstaje w tym samym folderze co poprzednia: folder zmienia się tylko na życzenie.
async function nowaKartka() {
  if (!(await bezpiecznieOdloz())) return;
  czystaKartka();
  dzwiek.graj('kartka');
  pokazStatus();
}

// ---------- folder projektu

// Otwarcie folderu, czyli praca od czystej kartki w innym miejscu. Tak działa uruchomienie
// z folderem (folder upuszczony na ikonę, polecenie z --folder) i wybór folderu dla kartki bez
// pliku. Kartka, która nie ma jeszcze pliku, zostaje ze swoimi słowami i tylko zmienia miejsce,
// w którym powstanie plik. Gdy bieżący tekst ma już plik, zostaje on tam, gdzie jest, a w nowym
// folderze zaczyna się czysta kartka. Ta funkcja nigdy nie przenosi pliku.
async function zmienFolder(folder) {
  if (folder === stan.folder) return true;
  if (stan.nazwa && !(await bezpiecznieOdloz())) return false;
  try {
    const r = await fetch('/api/folder', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ folder }) });
    const d = await r.json();
    if (!r.ok) throw bladSerwera(r, d);
    const mialPlik = !!stan.nazwa;
    stan.folder = d.folder;
    if (mialPlik) { czystaKartka(); dzwiek.graj('kartka'); }
    else if (brudny) planujZapis();
    pokazStatus();
    return true;
  } catch (e) {
    komunikat(tl('folder.nie-zmieniono', { blad: opisBledu(e) }));
    return false;
  }
}

// Przeniesienie tekstu, który ma już plik, do innego folderu. Tekst zostaje na kartce, a plik
// zmienia miejsce na dysku. Najpierw idzie zapis, bo serwer przenosi tylko tę wersję pliku,
// którą strona zna, a na czas przenosin samoczynny zapis czeka.
const CZAS_COFNIECIA = 12000; // ms, przez które komunikat po przeniesieniu proponuje powrót
async function przeniesTekst(folder, { powrot = false, jako } = {}) {
  if (!stan.nazwa || folder === stan.folder) return true;
  for (let i = 0; zapisWToku && i < 50; i++) await new Promise((r) => { setTimeout(r, 100); });
  await zapisz({ teraz: true });
  if (brudny || zapisWToku || stan.konflikt || !stan.nazwa) {
    komunikat(tl('przenies.niezapisany'));
    return false;
  }
  const skad = { folder: stan.folder, nazwa: stan.nazwa };
  zapisWToku = true; pokazStatus();
  try {
    const r = await fetch('/api/przenies', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: skad.folder, nazwa: skad.nazwa, doFolderu: folder, wersja: stan.wersja, jako }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      // serwer uruchomiony przed tą zmianą nie zna przenoszenia i odpowiada, że nie ma takiego polecenia
      if (r.status === 404 && (d.klucz === 'nieznane' || (!d.klucz && !d.powod))) throw bladZKluczem('blad.stary-serwer');
      if (r.status === 409 && (d.powod === 'zmieniony' || d.powod === 'brak')) {
        stan.konflikt = d.powod;
        pokazKonflikt();
        return false;
      }
      throw bladSerwera(r, d);
    }
    stan.folder = d.folder; stan.nazwa = d.nazwa; stan.wersja = d.wersja;
    if (Number.isFinite(d.dzis)) stan.dzis = d.dzis;
    if (d.folder === skad.folder) return true; // ten sam folder pod inną nazwą: nic się nie zmieniło
    // gdy nazwa była zajęta, komunikat mówi też, jak plik nazywa się teraz
    const zNazwa = d.nazwa !== (jako ?? skad.nazwa) ? '-nazwa' : '';
    const gdzie = { folder: krotko(d.folder), nazwa: d.nazwa };
    if (powrot) {
      komunikat(tl(`przenies.wrocil${zNazwa}`, gdzie), [], 5000);
    } else {
      // cofnięcie dotyczy tylko tego tekstu: gdy na kartce leży już inny, przycisk nic nie przenosi
      const dokad = { folder: d.folder, nazwa: d.nazwa };
      komunikat(tl(`przenies.gotowe${zNazwa}`, gdzie), [
        { etykieta: tl('przenies.cofnij'), akcja: () => { if (stan.folder === dokad.folder && stan.nazwa === dokad.nazwa) przeniesTekst(skad.folder, { powrot: true, jako: skad.nazwa }); } },
      ]);
      cofniecieDla = dokad;
      // komunikat z przyciskiem nie znika sam, a ten nie wymaga decyzji, więc dostaje własny czas
      czasKomunikatu = setTimeout(() => { el.komunikat.hidden = true; }, CZAS_COFNIECIA);
    }
    return true;
  } catch (e) {
    komunikat(tl('przenies.blad', { blad: opisBledu(e) }), [], 9000);
    return false;
  } finally {
    zapisWToku = false;
    pokazStatus();
    if (brudny && !stan.konflikt) planujZapis();
  }
}

// ---------- wyrzucanie kartki

// Kartka, którą widać. Przy pisaniu jest to kartka z prowadnicą, czyli ostatnia. Po cofnięciu
// się kółkiem myszy jest to ta, która zajmuje największą część okna nad wałkiem.
function kartkaNaWidoku() {
  if (!przewin) return kartki.length - 1;
  let wybrana = kartki.length - 1; let najwiecej = -1;
  kartki.forEach((k, i) => {
    const r = k.el.getBoundingClientRect();
    const widac = Math.min(r.bottom, WYMIARY.linia) - Math.max(r.top, 0);
    if (widac > najwiecej) { najwiecej = widac; wybrana = i; }
  });
  return wybrana;
}

// kartka unosi się i znika; przy zrzucie ekranu i przy wyłączonych animacjach od razu
function uniesKartke(nr) {
  const k = kartki[nr];
  if (!k || document.body.classList.contains('zrzut') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  k.el.classList.add('wyrzucana');
  return new Promise((ok) => { setTimeout(ok, 340); });
}

// Wyrzuca do kosza kartkę, którą widać. Jedyna kartka idzie do kosza razem z plikiem i zaczyna
// się czysta. Z kilku kartek znika 30 wierszy tej jednej: serwer zapisuje je w koszu jako nowy
// plik, a potem skraca tekst. Przed wyrzuceniem tekst jest zapisywany, więc w koszu ląduje
// także kartka, która nie miała jeszcze pliku. Na czas operacji samoczynny zapis czeka.
async function wyrzucKartke() {
  schowajPanele();
  if (stan.tryb === 'korekta') { komunikat(tl('wyrzuc.w-korekcie')); return; }
  if (!tekstCaly().trim()) { komunikat(tl('wyrzuc.pusta')); return; }
  if (!stan.kosz) {
    komunikat(tl('wyrzuc.blad', { blad: tl(stan.kosz === null ? 'blad.brak-kosza' : 'blad.stary-serwer') }), [], 9000);
    return;
  }
  if (stan.folder === stan.kosz) { komunikat(tl('wyrzuc.blad', { blad: tl('blad.juz-w-koszu') }), [], 6000); return; }
  const nr = kartkaNaWidoku();
  for (let i = 0; zapisWToku && i < 50; i++) await new Promise((r) => { setTimeout(r, 100); });
  await zapisz({ teraz: true });
  if (brudny || zapisWToku || stan.konflikt || !stan.nazwa) { komunikat(tl('wyrzuc.niezapisany')); return; }
  const skad = { folder: stan.folder, nazwa: stan.nazwa };
  const przedtem = tekstCaly();
  let ciecie = kartki.length === 1 ? null : wytnijWiersze(akapity, nr * WIERSZY_NA_STRONIE, WIERSZY_NA_STRONIE);
  if (ciecie && !ciecie.wyciete.trim()) { komunikat(tl('wyrzuc.pusta')); return; }
  if (ciecie && !ciecie.reszta.trim()) ciecie = null; // poza tą kartką nie ma już tekstu, więc idzie cały plik
  zapisWToku = true; pokazStatus();
  try {
    const r = await fetch('/api/wyrzuc', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: skad.folder, nazwa: skad.nazwa, wersja: stan.wersja, ...(ciecie ? { reszta: ciecie.reszta, wyciete: ciecie.wyciete, kartka: nr + 1 } : {}) }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      if (r.status === 404 && (d.klucz === 'nieznane' || (!d.klucz && !d.powod))) throw bladZKluczem('blad.stary-serwer');
      if (r.status === 409 && (d.powod === 'zmieniony' || d.powod === 'brak')) { stan.konflikt = d.powod; pokazKonflikt(); return; }
      throw bladSerwera(r, d);
    }
    if (Number.isFinite(d.dzis)) stan.dzis = d.dzis;
    await uniesKartke(ciecie ? nr : kartki.length - 1);
    dzwiek.graj('kartka');
    if (!ciecie) {
      czystaKartka();
      komunikat(tl('wyrzuc.gotowe-tekst'), [{ etykieta: tl('przenies.cofnij'), akcja: () => przywrocZKosza(d.kosz, skad) }]);
      cofniecieDla = { zKosza: true }; // propozycja znika, gdy na kartkę wejdzie inny tekst
    } else {
      stan.wersja = d.wersja; stan.zapisany = ciecie.reszta; brudny = false;
      ustawTekst(ciecie.reszta);
      const reszta = ciecie.reszta;
      komunikat(tl('wyrzuc.gotowe-kartka', { numer: nr + 1 }), [{
        etykieta: tl('przenies.cofnij'),
        // cofnięcie działa tylko na tym samym tekście i tylko, dopóki nic do niego nie doszło
        akcja: () => {
          if (stan.folder !== skad.folder || stan.nazwa !== skad.nazwa || tekstCaly() !== reszta) return;
          ustawTekst(przedtem); zmiana(); dzwiek.graj('kartka'); komunikat(tl('wyrzuc.wrocila'));
        },
      }]);
      cofniecieDla = { folder: skad.folder, nazwa: skad.nazwa };
    }
    czasKomunikatu = setTimeout(() => { el.komunikat.hidden = true; cofniecieDla = null; }, CZAS_COFNIECIA);
  } catch (e) {
    komunikat(tl('wyrzuc.blad', { blad: opisBledu(e) }), [], 9000);
  } finally {
    zapisWToku = false;
    pokazStatus();
    if (brudny && !stan.konflikt) planujZapis();
  }
}

// Cofnięcie wyrzucenia całego tekstu: plik wraca z kosza na dawne miejsce pod dawną nazwą.
// To, co w międzyczasie napisano na nowej kartce, jest najpierw zapisywane.
async function przywrocZKosza(kosz, skad) {
  try {
    const r = await fetch('/api/przenies', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: kosz.folder, nazwa: kosz.nazwa, doFolderu: skad.folder, wersja: kosz.wersja, jako: skad.nazwa }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw bladSerwera(r, d);
    if (Number.isFinite(d.dzis)) stan.dzis = d.dzis;
    await otworz(d.folder, d.nazwa);
    if (stan.folder === d.folder && stan.nazwa === d.nazwa) komunikat(tl('wyrzuc.wrocila'));
  } catch (e) {
    komunikat(tl('wyrzuc.nie-wrocila', { blad: opisBledu(e) }), [], 9000);
  }
}

let wybrany = 0;       // podświetlona pozycja na liście folderów
let listaWynikow = [];
let czasSzukania = 0;

function rysujFoldery() {
  el.listaFolderow.replaceChildren();
  if (!listaWynikow.length) {
    const li = document.createElement('li'); li.className = 'pusto';
    li.textContent = tl(el.szukaj.value.trim() ? 'foldery.brak' : 'foldery.wpisz');
    el.listaFolderow.append(li);
    return;
  }
  listaWynikow.forEach((f, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button'); b.type = 'button';
    b.classList.toggle('wybrany', i === wybrany);
    b.classList.toggle('biezacy', f.folder === stan.folder);
    const n = document.createElement('span'); n.className = 'plik'; n.textContent = f.folder === stan.szuflada ? tl('foldery.szuflada', { nazwa: f.nazwa }) : f.nazwa;
    const o = document.createElement('span'); o.className = 'opis'; o.textContent = f.rodzic || tl('foldery.glowny');
    b.append(n, o);
    b.addEventListener('click', () => wybierzFolder(f.folder));
    li.append(b); el.listaFolderow.append(li);
  });
  const w = el.listaFolderow.querySelector('.wybrany');
  if (w) w.scrollIntoView({ block: 'nearest' });
}

async function szukajFolderow() {
  const q = el.szukaj.value;
  try {
    const d = await (await fetch(`/api/foldery?q=${encodeURIComponent(q)}`)).json();
    if (q !== el.szukaj.value) return; // przyszła odpowiedź na stare pytanie
    listaWynikow = d.foldery || []; wybrany = 0;
  } catch { listaWynikow = []; }
  rysujFoldery();
}

// Podpowiedź pod listą folderów mówi, co wybór zrobi z tym, co leży teraz na kartce.
function opiszFoldery() {
  el.podpowiedzFolderu.textContent = stan.nazwa
    ? tl('foldery.podpowiedz-przenies', { przycisk: tl('pasek.nowa') })
    : tl('foldery.podpowiedz-kartka');
}

function pokazFoldery() {
  if (!el.foldery.hidden) { schowajPanele(); return; }
  schowajPanele();
  el.foldery.hidden = false;
  el.szukaj.value = '';
  opiszFoldery();
  listaWynikow = []; rysujFoldery();
  szukajFolderow();
  el.szukaj.focus();
}

async function wybierzFolder(folder) {
  schowajPanele();
  // tekst z plikiem przenosi się do wybranego folderu, a kartka bez pliku tylko zmienia miejsce
  if (stan.nazwa) await przeniesTekst(folder); else await zmienFolder(folder);
  skupienie();
}

function schowajPanele() { el.teksty.hidden = true; el.foldery.hidden = true; el.ustawienia.hidden = true; el.typy.hidden = true; el.korzenWpis.hidden = true; }

function pozycjaTekstu(t, zFolderem) {
  const li = document.createElement('li');
  const b = document.createElement('button'); b.type = 'button';
  const n = document.createElement('span'); n.className = 'plik'; n.textContent = t.poczatek || t.nazwa;
  const o = document.createElement('span'); o.className = 'opis';
  const kiedy = new Date(t.zmieniony).toLocaleString(lokalizacja(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  o.textContent = zFolderem ? `${kiedy} · ${t.folder}` : `${kiedy} · ${t.nazwa}`;
  b.append(n, o);
  b.addEventListener('click', async () => { schowajPanele(); await otworz(t.folder, t.nazwa); skupienie(); });
  li.append(b);
  return li;
}

function naglowekListy(tekst) {
  const li = document.createElement('li'); li.className = 'naglowek'; li.textContent = tekst;
  return li;
}

// Lista tekstów: najpierw ostatnio pisane ze wszystkich folderów, potem teksty z bieżącego folderu.
let spisTekstow = null; // ostatnia odpowiedź serwera albo null, gdy serwer nie odpowiedział

function rysujTeksty() {
  el.lista.replaceChildren();
  const d = spisTekstow;
  const dzis = $('dzis');
  dzis.hidden = !(ustawienia.widok.dzis && d && Number.isFinite(d.dzis));
  if (!dzis.hidden) { stan.dzis = d.dzis; dzis.textContent = tl('teksty.dzis', { slowa: slowa(d.dzis) }); }
  if (!d) { el.folder.textContent = tl('teksty.serwer-milczy'); return; }
  if (d.ostatnie.length) {
    el.lista.append(naglowekListy(tl('teksty.ostatnie')));
    for (const tekst of d.ostatnie) el.lista.append(pozycjaTekstu(tekst, true));
  }
  el.lista.append(naglowekListy(tl('teksty.w-folderze', { folder: krotko(d.folder) })));
  if (!d.teksty.length) {
    const li = document.createElement('li'); li.className = 'pusto';
    li.textContent = tl('teksty.pusto'); el.lista.append(li);
  }
  for (const tekst of d.teksty) el.lista.append(pozycjaTekstu(tekst, false));
  // wyrzucone kartki i teksty; starszy serwer nie przysyła tej listy
  if (d.kosz && d.kosz.length) {
    el.lista.append(naglowekListy(tl('teksty.kosz')));
    for (const tekst of d.kosz) el.lista.append(pozycjaTekstu(tekst, false));
  }
  el.folder.textContent = d.sciezka;
}

async function pokazTeksty() {
  if (!el.teksty.hidden) { schowajPanele(); return; }
  schowajPanele();
  try {
    spisTekstow = await (await fetch(`/api/teksty?folder=${encodeURIComponent(stan.folder)}`)).json();
  } catch {
    spisTekstow = null;
  }
  rysujTeksty();
  // w czasie czekania na serwer mógł się otworzyć inny panel, a otwarty ma być najwyżej jeden
  schowajPanele();
  el.teksty.hidden = false;
}

// ---------- tryby: maszyna i korekta

function dopasujKorekte() {
  el.korekta.style.height = 'auto';
  el.korekta.style.height = `${el.korekta.scrollHeight + WYMIARY.lh}px`;
}

function wyjdzZKorekty() {
  const tekst = el.korekta.value;
  stan.tryb = 'maszyna';
  document.body.classList.replace('korekta', 'maszyna');
  if (korektaZmieniona) ustawTekst(tekst); else ustawWidok({ odRazu: true });
  korektaZmieniona = false;
}

function ustawTryb(tryb, { bezPrzepisania = false } = {}) {
  if (tryb !== stan.tryb) {
    if (tryb === 'korekta') {
      el.korekta.value = tekstCaly();
      korektaZmieniona = false;
      stan.tryb = 'korekta';
      document.body.classList.replace('maszyna', 'korekta');
      dopasujKorekte();
      el.korekta.setSelectionRange(el.korekta.value.length, el.korekta.value.length);
      el.biurko.scrollTop = el.biurko.scrollHeight;
    } else if (bezPrzepisania) {
      stan.tryb = 'maszyna'; korektaZmieniona = false;
      document.body.classList.replace('korekta', 'maszyna');
    } else {
      wyjdzZKorekty();
    }
  }
  for (const b of el.tryb.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.tryb === stan.tryb));
  odswiezLicznik();
  skupienie();
}

function skupienie() {
  if (!el.foldery.hidden) { el.szukaj.focus(); return; } // otwarty wybór folderu zatrzymuje pisanie u siebie
  // tak samo odsłonięte pole na ścieżkę folderu głównego: po powrocie z innego okna wklejona ścieżka trafia do niego
  if (!el.ustawienia.hidden && !el.korzenWpis.hidden) { el.korzenPole.focus(); return; }
  (stan.tryb === 'maszyna' ? el.wejscie : el.korekta).focus({ preventScroll: true });
}

// ---------- ustawienia zapamiętywane w przeglądarce

function pamietaj(klucz, wartosc) { try { localStorage.setItem(klucz, wartosc); } catch { /* bez pamięci */ } }
function przypomnij(klucz) { try { return localStorage.getItem(klucz); } catch { return null; } }

function zastosujUstawienia() {
  el.dzwiek.value = ustawienia.dzwiek; el.glosnosc.value = ustawienia.glosnosc;
  el.czcionka.value = ustawienia.czcionka;
  if (ustawienia.powrot !== 'sam') ustawienia.powrot = 'reczny';
  el.powrot.value = ustawienia.powrot;
  el.pelnyEkran.checked = !!ustawienia.pelnyEkran;
  if (!['auto', 'pl', 'en'].includes(ustawienia.jezyk)) ustawienia.jezyk = 'auto';
  el.jezyk.value = ustawienia.jezyk;
  // widok: włączniki, dodatki na kartce i przyciski paska
  ustawienia.tempo = Math.max(60, Math.min(300, Math.round(Number(ustawienia.tempo)) || TEMPO));
  el.tempo.value = ustawienia.tempo;
  const w = ustawienia.widok;
  for (const pole of el.ustawienia.querySelectorAll('[data-widok]')) {
    pole.checked = !!w[pole.dataset.widok];
    // przy czystej kartce włączniki dodatków na kartce czekają, aż wróci zwykły widok
    pole.disabled = w.czysta && ['dopisek', 'podzialka'].includes(pole.dataset.widok);
  }
  document.body.classList.toggle('czysta-kartka', !!w.czysta);
  document.body.classList.toggle('bez-dopisku', !w.dopisek);
  document.body.classList.toggle('bez-numerow', !w.numer);
  el.btnDrukuj.hidden = !w.drukuj;
  el.btnTyp.hidden = !w.typ;
  el.btnWyrzuc.hidden = !w.wyrzuc;
  if (!w.typ) el.typy.hidden = true;
  document.body.classList.toggle('bez-podzialki', !w.podzialka);
  if (!ustawienia.typy || typeof ustawienia.typy !== 'object') ustawienia.typy = {};
  wymiarujPasek();
  odswiezLicznik();
  dzwiek.tryb = ustawienia.dzwiek;
  dzwiek.ustawGlosnosc(Number(ustawienia.glosnosc));
  wymiaruj();
  ustawWidok({ odRazu: true });
}

function zmienUstawienie(klucz, wartosc) {
  ustawienia[klucz] = wartosc;
  pamietaj('maszynopis-ustawienia', JSON.stringify(ustawienia));
  zastosujUstawienia();
  if (stan.tryb === 'korekta') dopasujKorekte();
}

// ---------- język

// Ustala język i przepisuje w nim wszystko, co jest teraz na ekranie: napisy stałe, pasek,
// dopisek na kartce, otwarty panel i komunikat, który czeka na decyzję.
function zastosujJezyk({ zPanelu = false } = {}) {
  ustalJezyk(ustawienia.jezyk, { bezAdresu: zPanelu });
  tlumaczStrone();
  // dopisek przy bieżącym folderze na liście folderów wstawia arkusz stylów
  document.documentElement.style.setProperty('--napis-tu-piszesz', JSON.stringify(`  ·  ${tl('foldery.tu-piszesz')}`));
  pokazStatus();
  odswiezLicznik();
  if (!el.foldery.hidden) { opiszFoldery(); rysujFoldery(); }
  if (!el.teksty.hidden) rysujTeksty();
  rysujTypy();
  pokazKorzen();
  if (alarmZapisu) pokazAlarmZapisu();
  else if (stan.konflikt === 'serwer') pokazAlarmSerwera();
  else if (stan.konflikt) pokazKonflikt();
  else if (!el.komunikat.hidden) { clearTimeout(czasKomunikatu); cofniecieDla = null; el.komunikat.hidden = true; }
}

// ---------- zdarzenia

// Pełny ekran przy pierwszym uderzeniu w klawisz. Odmowa przeglądarki niczego nie psuje,
// a po wyjściu klawiszem Esc aplikacja nie wraca do pełnego ekranu sama.
let byloPelnyEkran = false;
let probyPelnegoEkranu = 0; // przeglądarka, która odmawia, dostaje trzy prośby i spokój
// Na Macu przejście strony w pełny ekran to animacja całego ekranu. Gdy okno już wypełnia ekran
// (zmaksymalizowane albo w pełnym ekranie systemu), zysk jest mały, a skok duży, więc takie okno
// zostaje bez zmian. Zapas kilkunastu pikseli obejmuje okna ułożone przez system z marginesem.
const MAC = /Mac/.test(navigator.platform || '') || /Macintosh/.test(navigator.userAgent || '');
const oknoWypelniaEkran = () => window.outerWidth >= window.screen.availWidth - 20 && window.outerHeight >= window.screen.availHeight - 20;
function wejdzWPelnyEkran() {
  const doc = document.documentElement;
  const prosba = doc.requestFullscreen || doc.webkitRequestFullscreen;
  if (!prosba || document.fullscreenElement || document.webkitFullscreenElement) return;
  if (MAC && oknoWypelniaEkran()) return;
  if (!byloPelnyEkran && ++probyPelnegoEkranu > 3) return;
  try { const w = prosba.call(doc); if (w && w.catch) w.catch(() => {}); } catch { /* przeglądarka odmówiła */ }
}
for (const zdarzenie of ['fullscreenchange', 'webkitfullscreenchange']) {
  document.addEventListener(zdarzenie, () => {
    const jest = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (jest) byloPelnyEkran = true;
    else if (byloPelnyEkran) pelnyEkranOdrzucony = true;
  });
}

el.wejscie.addEventListener('keydown', (e) => {
  dzwiek.obudz(opisKlawisza(e));
  if (ustawienia.pelnyEkran && !pelnyEkranOdrzucony && !DIAGNOZA && !e.metaKey && !e.ctrlKey && e.key.length === 1) wejdzWPelnyEkran();
  if (e.metaKey || e.ctrlKey) {
    if (e.key.toLowerCase() === 's') { e.preventDefault(); zapisz({ teraz: true }); }
    return;
  }
  if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); skreslenie(); return; }
  if (e.key === 'Tab') { e.preventDefault(); wpisz('    '); return; }
  if (e.key === 'Escape') { schowajPanele(); return; }
  if (e.key.startsWith('Arrow') || ['Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) e.preventDefault();
});

el.wejscie.addEventListener('beforeinput', (e) => {
  const typ = e.inputType || '';
  if (typ === 'insertFromPaste' || typ === 'insertFromDrop' || typ === 'insertFromYank') {
    e.preventDefault();
    dzwiek.graj('pusty');
    komunikat(tl('pisanie.bez-wklejania'));
  } else if (typ.startsWith('delete') || typ.startsWith('history')) {
    e.preventDefault();
  }
});

function odbierzWejscie() {
  const v = el.wejscie.value;
  el.wejscie.value = '';
  if (v) wpisz(v);
}
el.wejscie.addEventListener('input', (e) => { if (!e.isComposing) odbierzWejscie(); });
el.wejscie.addEventListener('compositionend', odbierzWejscie);

el.korekta.addEventListener('keydown', (e) => {
  dzwiek.obudz(opisKlawisza(e));
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); zapisz({ teraz: true }); }
});
el.korekta.addEventListener('input', (e) => {
  korektaZmieniona = true;
  const typ = e.inputType || '';
  if (typ.startsWith('delete')) dzwiek.graj('cofniecie');
  else if (typ === 'insertLineBreak' || typ === 'insertParagraph') dzwiek.graj('karetka');
  else if (typ === 'insertText') dzwiek.graj(e.data === ' ' ? 'spacja' : 'uderzenie');
  dopasujKorekte();
  zmiana();
});

// każde kliknięcie w biurko oddaje pisanie maszynie
el.biurko.addEventListener('mousedown', (e) => {
  schowajPanele();
  if (stan.tryb === 'maszyna') { e.preventDefault(); skupienie(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { schowajPanele(); skupienie(); return; }
  const cel = e.target;
  if (cel === el.wejscie || cel === el.korekta || e.metaKey || e.ctrlKey) return;
  if (cel instanceof HTMLSelectElement || cel instanceof HTMLInputElement) return;
  if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace') skupienie();
});
window.addEventListener('focus', skupienie);

// kółko myszy cofa kartkę do czytania; pisanie wraca do linii
el.biurko.addEventListener('wheel', (e) => {
  if (stan.tryb !== 'maszyna') return;
  e.preventDefault();
  const maks = Math.max(0, dolWiersza(lacznie - 1) - WYMIARY.gora - WYMIARY.lh);
  przewin = Math.min(maks, Math.max(0, przewin - e.deltaY));
  ustawWidok({ odRazu: true });
}, { passive: false });

window.addEventListener('resize', () => {
  wymiaruj();
  ustawWidok({ odRazu: true });
  if (stan.tryb === 'korekta') dopasujKorekte();
});

// W czasie pisania na ekranie zostaje sama kartka. Pasek wraca po wyraźnym ruchu myszy.
let myszStart = null;
document.addEventListener('mousemove', (e) => {
  if (!document.body.classList.contains('pisze')) { myszStart = null; return; }
  if (!myszStart) { myszStart = [e.clientX, e.clientY]; return; }
  if (Math.hypot(e.clientX - myszStart[0], e.clientY - myszStart[1]) > 12) { document.body.classList.remove('pisze'); myszStart = null; }
});

$('btn-teksty').addEventListener('click', pokazTeksty);
$('btn-nowa').addEventListener('click', async () => { schowajPanele(); await nowaKartka(); skupienie(); });
el.btnFolder.addEventListener('click', pokazFoldery);
el.szukaj.addEventListener('input', () => { clearTimeout(czasSzukania); czasSzukania = setTimeout(szukajFolderow, 110); });
el.szukaj.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (listaWynikow.length) { wybrany = (wybrany + (e.key === 'ArrowDown' ? 1 : listaWynikow.length - 1)) % listaWynikow.length; rysujFoldery(); }
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (listaWynikow[wybrany]) { if (!e.repeat) stukKlawisza(); wybierzFolder(listaWynikow[wybrany].folder); }
  } else if (e.key === 'Escape') {
    e.preventDefault(); e.stopPropagation(); schowajPanele(); skupienie();
  }
});
el.tryb.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ustawTryb(b.dataset.tryb); });
el.dzwiek.addEventListener('change', () => { zmienUstawienie('dzwiek', el.dzwiek.value); });
el.czcionka.addEventListener('change', async () => { await wczytajKroj(el.czcionka.value); zmienUstawienie('czcionka', el.czcionka.value); });
el.glosnosc.addEventListener('input', () => zmienUstawienie('glosnosc', Number(el.glosnosc.value)));
el.glosnosc.addEventListener('change', () => { dzwiek.graj('uderzenie'); });
el.powrot.addEventListener('change', () => { zmienUstawienie('powrot', el.powrot.value); });
el.jezyk.addEventListener('change', () => { zmienUstawienie('jezyk', el.jezyk.value); zastosujJezyk({ zPanelu: true }); });
el.tempo.addEventListener('change', () => zmienUstawienie('tempo', Number(el.tempo.value)));
// Lista rozwijana po wyborze oddaje klawiaturę. Inaczej następne litery pisane z myślą o kartce
// trafiałyby do listy i zmieniały ustawienie po cichu: litera „c” przestawiała dźwięk na „cisza”.
for (const lista of document.querySelectorAll('#ustawienia select, #typy select')) {
  lista.addEventListener('change', () => lista.blur());
}

// Klawisz paska stuka przy naciśnięciu: cichy pojedynczy stuk z nagrania maszyny. Gra tylko
// wtedy, gdy dźwięk jest ustawiony na „wszystko”, tak jak uderzenia liter.
const stukKlawisza = () => dzwiek.graj('pusty', { moc: 0.55 });
$('przyciski').addEventListener('pointerdown', (e) => { if (e.target.closest('button')) stukKlawisza(); });
$('przyciski').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && e.target.closest('button')) stukKlawisza(); });
// Tak samo stuka wiersz na liście tekstów, folderów i typów tekstu oraz mały klawisz w ustawieniach.
for (const miejsce of [el.lista, el.listaFolderow, $('lista-typow'), el.korzen]) {
  miejsce.addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) stukKlawisza(); });
  miejsce.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && e.target.closest('button')) stukKlawisza(); });
}
el.btnTyp.addEventListener('click', pokazTypy);
el.btnWyrzuc.addEventListener('click', async () => { await wyrzucKartke(); skupienie(); });
for (const pole of [el.typDlugosc, el.typJednostka, el.typCzesci]) pole.addEventListener('change', zmienTyp);
// włączniki widoku: każdy zmienia jedną pozycję w ustawienia.widok
el.ustawienia.addEventListener('change', (e) => {
  const nazwa = e.target.dataset ? e.target.dataset.widok : null;
  if (nazwa) zmienUstawienie('widok', { ...ustawienia.widok, [nazwa]: e.target.checked });
});
el.pelnyEkran.addEventListener('change', () => { pelnyEkranOdrzucony = false; probyPelnegoEkranu = 0; byloPelnyEkran = false; zmienUstawienie('pelnyEkran', el.pelnyEkran.checked); });
el.btnUstawienia.addEventListener('click', () => {
  const pokaz = el.ustawienia.hidden;
  schowajPanele();
  el.ustawienia.hidden = !pokaz;
  if (!pokaz) skupienie();
});

// Czystopis: tekst bez skreśleń trafia do schowka. Plik z pełnym zapisem zostaje bez zmian.
el.btnCzystopis.addEventListener('click', () => {
  schowajPanele();
  const czysty = czystyTekst();
  if (!liczSlowa(czysty)) { komunikat(tl('czystopis.pusto')); skupienie(); return; }
  const gotowe = () => komunikat(tl('czystopis.gotowe', { slowa: slowa(liczSlowa(czysty)) }));
  // Kopiowanie rusza od razu w kliknięciu, bo Safari odrzuca zapis do schowka spóźniony o choćby
  // jedną obietnicę. Nowszy sposób jest w odwodzie.
  const pole = document.createElement('textarea');
  pole.value = czysty; pole.setAttribute('readonly', ''); pole.style.cssText = 'position:fixed;left:-9999px;top:0';
  document.body.append(pole); pole.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* niżej drugi sposób */ }
  pole.remove();
  const nieUdaloSie = () => { komunikat(tl('czystopis.blad')); skupienie(); };
  if (ok) { gotowe(); skupienie(); }
  else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(czysty).then(() => { gotowe(); skupienie(); }, nieUdaloSie);
  else nieUdaloSie();
});

// Druk: zawsze idzie cały tekst w widoku maszyny. W trybie korekty pismo jest najpierw
// odświeżane z pola edycji, żeby wydruk nie pokazał wersji sprzed poprawek.
window.addEventListener('beforeprint', () => { if (stan.tryb === 'korekta') ustawTekst(el.korekta.value); });
// Przy pierwszym druku z przycisku aplikacja podpowiada, żeby w oknie drukowania wyłączyć
// nagłówki i stopki przeglądarki. Strona nie umie ich wyłączyć sama.
$('btn-drukuj').addEventListener('click', () => {
  schowajPanele();
  if (ustawienia.podpowiedzDruku) { window.print(); skupienie(); return; }
  komunikat(tl('druk.podpowiedz'), [{
    etykieta: tl('pasek.drukuj'),
    akcja: () => { zmienUstawienie('podpowiedzDruku', true); window.print(); },
  }]);
});

// zapis przy odejściu od okna i przy zamykaniu
window.addEventListener('blur', () => zapisz());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') zapisz({ pilne: true }); });
// zasłonięta albo schowana strona usypia silnik dźwięku od razu (powód: komentarz w dzwiek.js)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') dzwiek.uspij(); });
window.addEventListener('pagehide', () => zapisz({ pilne: true }));
window.addEventListener('beforeunload', (e) => {
  if (!brudny || !tekstCaly().trim()) return;
  zapisz({ pilne: true });
  // pytanie przeglądarki pojawia się tylko wtedy, gdy zapis w tle nie ma szans się udać
  if (stan.konflikt || bladZapisu || tekstCaly().length > 50000) { e.preventDefault(); e.returnValue = ''; }
});

// ---------- start

async function start() {
  try {
    const zapamietane = JSON.parse(przypomnij('maszynopis-ustawienia') || '{}');
    const wersja = Number(zapamietane.wersja) || 0;
    if (wersja < 2) delete zapamietane.czcionka;
    if (wersja < 3) delete zapamietane.powrot;
    // nowe włączniki widoku dostają wartość domyślną, a zapamiętane wybory zostają
    ustawienia = { ...ustawienia, ...zapamietane, widok: { ...WIDOK, ...(zapamietane.widok || {}) }, wersja: WERSJA_USTAWIEN };
  } catch { /* domyślne */ }
  if (!CZCIONKI[ustawienia.czcionka]) ustawienia.czcionka = DOMYSLNA_CZCIONKA;
  // język jest znany od razu, więc napisy trafiają na stronę przed pierwszym czekaniem
  ustalJezyk(ustawienia.jezyk);
  tlumaczStrone();
  // lista krojów jest pełna dopiero po sprawdzeniu, czy krój dodawany samodzielnie ma swój plik
  await dodajKrojeDodawane();
  if (!CZCIONKI[ustawienia.czcionka]) ustawienia.czcionka = DOMYSLNA_CZCIONKA;
  // wymiary kartki liczą się z szerokości znaku, więc krój musi być wczytany przed pomiarem
  await wczytajKroj(ustawienia.czcionka);
  wymiaruj();
  ustawTekst('');
  zastosujUstawienia();
  ustawTryb('maszyna');
  zastosujJezyk();
  dzwiek.gotowe.then(() => {
    const b = dzwiek.blad;
    if (b) komunikat(tl('dzwiek.nie-wczytano', { blad: b.klucz ? tl(b.klucz, b.dane) : (b.message || tl('dzwiek.blad')) }), [], 8000);
  });
  const serwer = await poznajSerwer();
  if (DIAGNOZA) return diagnoza();
  // dopisek ?dzwiek: zwykła praca, a po pięciu klawiszach raport o dźwięku w oknie serwera
  if (RAPORT_DZWIEKU) {
    raportDzwieku((navigator.userAgent.match(/(Version\/[\d.]+ Safari|Chrome\/[\d.]+|Firefox\/[\d.]+)/) || ['nieznana'])[0]);
  }
  if (serwer) {
    // Uruchomienie z folderem (adres z dopiskiem ?folder=...) zaczyna czystą kartkę w tym folderze.
    const zadany = new URLSearchParams(location.search).get('folder');
    if (zadany) {
      history.replaceState(null, '', location.pathname);
      await zmienFolder(zadany);
    } else if (serwer.ostatni) {
      // Bez tego wraca ostatnio pisany tekst, razem ze swoim folderem.
      const ok = await wczytaj(serwer.ostatni.folder, serwer.ostatni.nazwa);
      if (!ok) { el.komunikat.hidden = true; stan.folder = serwer.folder; pokazStatus(); }
    }
  }
  powiedzONowymKorzeniu(serwer);
  skupienie();
}

function pokazAlarmSerwera() {
  komunikat(tl('serwer.stary'), [], 0);
  el.komunikat.classList.add('alarm');
}

// Pyta serwer o bieżący folder. Serwer w starszej wersji nie zna folderów projektów, więc strona
// wstrzymuje wtedy zapis: inaczej tekst mógłby trafić w inne miejsce, niż pokazuje ekran.
async function poznajSerwer() {
  try {
    const r = await fetch('/api/stan');
    const d = r.ok ? await r.json() : {};
    if (d.api !== API) throw new Error('stary');
    stan.folder = d.folder; stan.szuflada = d.szuflada; stan.korzen = d.korzen; stan.kosz = d.kosz; stan.dzis = d.dzis;
    pokazStatus();
    pokazKorzen(d);
    return d;
  } catch {
    stan.konflikt = 'serwer';
    pokazStatus();
    pokazAlarmSerwera();
    return null;
  }
}

// ---------- folder główny w panelu ustawień
// Serwer mówi, gdzie jest folder główny, czy da się go tu zmienić i czy system ma okno wyboru
// folderu. Starszy serwer o folderze głównym nie mówi nic i wtedy tej części panelu nie ma.
let opisKorzenia = null;
function pokazKorzen(d = opisKorzenia) {
  opisKorzenia = d && typeof d.korzenZmienny === 'boolean' ? d : null;
  el.korzen.hidden = !opisKorzenia;
  if (!opisKorzenia) return;
  el.korzenSciezka.textContent = d.korzenOpis;
  el.korzenSzuflada.textContent = tl('korzen.szuflada', { sciezka: d.szufladaOpis });
  el.btnKorzen.hidden = !d.korzenZmienny;
  el.korzenBlokada.hidden = d.korzenZmienny;
  if (!d.korzenZmienny) { el.korzenBlokada.textContent = tl(`korzen.blokada-${d.korzenBlokada}`); el.korzenWpis.hidden = true; }
}
function pokazWpisKorzenia() {
  el.korzenWpis.hidden = false;
  if (!el.korzenPole.value) el.korzenPole.value = opisKorzenia.korzenOpis;
  el.korzenPole.focus(); el.korzenPole.select();
}
// Zmiana folderu głównego zmienia miejsce wszystkich ścieżek, więc otwarty tekst jest najpierw
// zapisywany, a po zmianie strona wczytuje się od nowa i mówi, gdzie co teraz leży.
async function ustawKorzen(sciezka) {
  if (!(await bezpiecznieOdloz())) return;
  try {
    const r = await fetch('/api/korzen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sciezka }) });
    const d = await r.json();
    if (!r.ok) throw bladSerwera(r, d);
    if (d.korzen === stan.korzen) { el.korzenWpis.hidden = true; pokazKorzen(d); return; }
    try { sessionStorage.setItem('maszynopis-nowy-korzen', JSON.stringify({ dawnaSzuflada: d.dawnaSzuflada || '' })); } catch { /* strona wczyta się bez komunikatu */ }
    location.reload();
  } catch (e) {
    komunikat(tl('korzen.blad', { blad: opisBledu(e) }), [], 9000);
  }
}
el.btnKorzen.addEventListener('click', async () => {
  if (!opisKorzenia.oknoWyboru) { pokazWpisKorzenia(); return; }
  el.btnKorzen.disabled = true;
  try {
    const r = await fetch('/api/wybierz-folder', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jezyk: jakiJezyk() }) });
    const d = await r.json();
    if (!r.ok) throw bladSerwera(r, d);
    if (d.sciezka) await ustawKorzen(d.sciezka);
  } catch (e) {
    // okno systemu się nie otworzyło: zostaje wpisanie ścieżki
    if (e.klucz !== 'blad.wybor-trwa') pokazWpisKorzenia();
    komunikat(tl('korzen.blad', { blad: opisBledu(e) }), [], 9000);
  } finally {
    el.btnKorzen.disabled = false;
  }
});
el.btnKorzenUstaw.addEventListener('click', () => { if (el.korzenPole.value.trim()) ustawKorzen(el.korzenPole.value); });
el.korzenPole.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); if (el.korzenPole.value.trim()) ustawKorzen(el.korzenPole.value); }
});
// Po zmianie folderu głównego strona wczytała się od nowa: jeden komunikat mówi, gdzie co leży.
function powiedzONowymKorzeniu(serwer) {
  let zapis = null;
  try { zapis = sessionStorage.getItem('maszynopis-nowy-korzen'); sessionStorage.removeItem('maszynopis-nowy-korzen'); } catch { /* bez komunikatu */ }
  if (!zapis || !serwer) return;
  let dawna = '';
  try { dawna = JSON.parse(zapis).dawnaSzuflada || ''; } catch { /* sam komunikat o folderze */ }
  const zdania = [tl('korzen.zmieniony', { korzen: serwer.korzenOpis, szuflada: serwer.szufladaOpis })];
  if (dawna) zdania.push(tl('korzen.dawna-szuflada', { sciezka: dawna }));
  komunikat(zdania.join(' '), [{ etykieta: tl('korzen.dobrze'), akcja: () => {} }]);
}

// ---------- raport o dźwięku
// Przeglądarka pozwala grać dopiero po prawdziwym geście, więc dźwięku nie da się sprawdzić
// samoczynnie. Po pięciu napisanych znakach strona wysyła do okna serwera, w jakim stanie jest
// silnik dźwięku, przy jakim zdarzeniu powstał, ile dźwięków uruchomił i jak mocny sygnał zmierzył
// miernik tuż przed wyjściem na głośnik. Raport włącza próba samosprawdzająca oraz dopisek ?dzwiek
// w adresie, który niczego sam nie wpisuje. Jeśli miernik pokazuje sygnał, a w głośniku jest cisza,
// to dźwięk gubi przeglądarka, nie aplikacja: Safari wraca wtedy do siebie po pełnym zamknięciu
// (Cmd+Q) i ponownym otwarciu.
function raportDzwieku(przegladarka) {
  const czekaj = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
  let nacisniec = 0; let uruchomionych = 0; let szczyt = 0;
  const stany = [];
  dzwiek.zMiernikiem = true;
  const pomiar = setInterval(() => { szczyt = Math.max(szczyt, dzwiek.szczyt()); }, 20);
  const prawdziwyStart = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function start(...a) { uruchomionych++; return prawdziwyStart.apply(this, a); };
  const poKlawiszu = async (e) => {
    // liczą się tylko klawisze ze znakiem: skróty systemowe i same klawisze Shift czy Option nie
    if (e.key.length !== 1 || e.metaKey || e.ctrlKey) return;
    stany.push(dzwiek.ctx ? dzwiek.ctx.state : 'brak');
    if (++nacisniec !== 5) return;
    document.removeEventListener('keydown', poKlawiszu, true);
    const c = dzwiek.ctx;
    const czasPrzed = c ? c.currentTime : null;
    await czekaj(500);
    clearInterval(pomiar);
    const d = {
      raportDzwieku: true, przegladarka, tryb: dzwiek.tryb, glosnosc: dzwiek.glosnosc,
      sesja: navigator.audioSession ? navigator.audioSession.type : 'brak',
      utworzony: dzwiek.utworzony, wznowienia: dzwiek.wznowienia, szczytSygnalu: Number(szczyt.toFixed(5)),
      probki: dzwiek.bufory ? Object.values(dzwiek.bufory).reduce((ile, l) => ile + l.length, 0) : 0,
      bladProbek: dzwiek.blad ? (dzwiek.blad.klucz || dzwiek.blad.message || 'jest') : '',
      stanyPrzyKlawiszach: stany, kontekst: c ? c.state : 'brak', czasPrzed, czasPo: c ? c.currentTime : null,
      probkowanie: c ? c.sampleRate : null, uruchomionych,
      pelnyEkran: !!(document.fullscreenElement || document.webkitFullscreenElement), widocznosc: document.visibilityState,
      bledy: bledyStrony,
    };
    try {
      await fetch('/api/diagnoza', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      komunikat(tl('diagnoza.dzwiek'), [], 0);
    } catch { komunikat(tl('diagnoza.koniec-bez-raportu'), [], 0); }
  };
  document.addEventListener('keydown', poKlawiszu, true);
}

// ---------- próba samosprawdzająca
// Strona otwarta z dopiskiem ?diagnoza sama wpisuje próbny tekst (bez dźwięku), sprawdza
// próbki, czcionkę, układ kartki i zapis, a raport wysyła do okna serwera. Służy do prób
// w przeglądarce, której nie da się obsłużyć z zewnątrz. Uruchamiać tylko na folderze próbnym.
async function diagnoza() {
  const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
  // Karta próbna ma być nie do pomylenia z właściwą aplikacją. Napis leży poza paskiem
  // sterowania, bo pasek znika przy pisaniu.
  const znak = document.createElement('span');
  znak.id = 'proba'; znak.textContent = tl('diagnoza.karta');
  document.body.append(znak);
  const r = { przegladarka: (navigator.userAgent.match(/(Version\/[\d.]+ Safari|Chrome\/[\d.]+|Firefox\/[\d.]+)/) || ['nieznana'])[0] };
  try {
    await dzwiek.gotowe;
    r.probki = dzwiek.bufory ? Object.fromEntries(Object.entries(dzwiek.bufory).map(([n, l]) => [n, l.length])) : null;
    r.bladDzwieku = dzwiek.blad ? (dzwiek.blad.klucz || dzwiek.blad.message || 'blad') : '';
    dzwiek.tryb = 'cisza';
    try { dzwiek.obudz(); r.audio = dzwiek.ctx.state; r.probkowanie = dzwiek.ctx.sampleRate; } catch (e) { r.audio = `blad: ${e.message}`; }
    const styl = getComputedStyle(kartki[0].pismo);
    const szer = (t) => {
      const p = document.createElement('span');
      p.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font-family:${styl.fontFamily};font-size:${styl.fontSize};font-weight:${styl.fontWeight}`;
      p.textContent = t; document.body.append(p);
      const w = p.getBoundingClientRect().width; p.remove(); return Math.round(w * 100) / 100;
    };
    r.znak = Math.round(ch * 1000) / 1000;
    r.polskie = [szer('ąęłńóśźżĄĘŁŃÓŚŹŻ'), szer('aelnoszzAELNOSZZ')];
    r.czcionka = styl.fontFamily.split(',')[0];
    r.krojOlivetti = document.fonts.check('30px "Olivetti Lettera 22"');
    const obraz = (adres) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(`${i.naturalWidth}x${i.naturalHeight}`); i.onerror = () => ok('nie wczytano'); i.src = adres; });
    r.walekObraz = await obraz('look/walek.png'); r.papierObraz = await obraz('look/papier.jpg');
    r.stozek = CSS.supports('background-image', 'repeating-conic-gradient(#000 0deg 1deg, #fff 1deg 2deg)');
    r.polePisania = document.activeElement === el.wejscie;
    wpisz('Zażółć gęślą jaźń, a to jest próba pisania w tej przeglądarce i zawijania wiersza na kartce. ');
    wpisz('blad');
    skreslenie(); skreslenie();
    wpisz('\nDrugi akapit.');
    await czekaj(2500);
    r.znakow = tekstCaly().length; r.folder = stan.folder; r.plik = stan.nazwa; r.zapisane = !brudny; r.status = el.status.textContent;
    r.miejsce = miejsce();
    r.wierszy = el.strony.querySelectorAll('.wiersz').length; r.kartek = kartki.length;
    r.skreslonych = el.strony.querySelectorAll('.z.s').length;
    const ostatni = ostatniWiersz().getBoundingClientRect();
    const prow = el.prowadnica.getBoundingClientRect();
    const kartka = kartki[0].el.getBoundingClientRect();
    r.okno = [window.innerWidth, window.innerHeight];
    r.dolWiersza = Math.round(ostatni.bottom); r.liniaPisania = WYMIARY.linia; r.pismo = Math.round(WYMIARY.rozmiar * 10) / 10; r.pasekSchowany = document.body.classList.contains('pisze');
    r.prowadnica = Math.round(prow.left + prow.width / 2); r.srodekOkna = Math.round(window.innerWidth / 2);
    r.kartka = [Math.round(kartka.left), Math.round(kartka.width)];
    r.wysWiersza = Math.round(ostatni.height * 10) / 10;
  } catch (e) {
    bledyStrony.push(`diagnoza: ${e.message}`);
  }
  dzwiek.tryb = ustawienia.dzwiek; // próba była cicha, dalsze pisanie w tej karcie ma już dźwięk
  r.bledy = bledyStrony;
  try {
    await fetch('/api/diagnoza', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) });
    komunikat(tl('diagnoza.koniec'), [], 0);
  } catch { komunikat(tl('diagnoza.koniec-bez-raportu'), [], 0); }
  raportDzwieku(r.przegladarka);
}

start();

// do prób z konsoli przeglądarki
window.maszynopis = { stan, wpisz, skreslenie, tekstCaly, miejsce, dzwiek, ustawienia: () => ustawienia, kartek: () => kartki.length, get brudny() { return brudny; }, get ch() { return ch; } };
