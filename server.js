#!/usr/bin/env node
// Maszynopis: serwer lokalny. Podaje aplikację z folderu public/ i zapisuje teksty jako
// zwykłe pliki .md w folderze projektu, nad którym akurat pracujesz. Foldery wybiera się
// wewnątrz jednego folderu głównego, wskazanego w ustawieniach. Bez zależności poza samym Node.

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';
import { napis } from './public/js/slownik.js';
import { czystopis, liczSlowa } from './public/js/model.js';

const KAT = path.dirname(fileURLToPath(import.meta.url));
// Parametry polecenia mają nazwy angielskie (--window, --texts, --state, --browser, --language).
// Dawne polskie nazwy (--okno, --teksty, --stan, --przegladarka, --jezyk) działają nadal, dlatego
// każde odczytanie podaje obie: pierwsza znaleziona wygrywa.
const arg = (...nazwy) => { for (const n of nazwy) { const i = process.argv.indexOf(n); if (i > -1) return process.argv[i + 1]; } return undefined; };
const flaga = (...nazwy) => nazwy.some((n) => process.argv.includes(n));

// Ustawienia osobiste leżą w config.json (wzór: config.example.json). Bez tego pliku aplikacja
// pisze do folderu texts/ obok kodu i niczego nie zakłada poza własnym folderem. Plik i jego pola
// mają nazwy angielskie; dawna nazwa pliku (konfiguracja.json) i dawne polskie nazwy pól działają
// nadal, dlatego serwer szuka pliku pod obiema nazwami, a każde pole czyta funkcją z().
// Parametr --config wskazuje inny plik ustawień i służy do prób, żeby nie dotykały prawdziwego.
let konf = {};
let KONF_ZEPSUTY = false; // plik jest, ale nie da się go odczytać: serwer go wtedy nie nadpisuje
const PLIKI_USTAWIEN = arg('--config') ? [path.resolve(process.cwd(), arg('--config'))] : ['config.json', 'konfiguracja.json'].map((n) => path.join(KAT, n));
let PLIK_USTAWIEN = PLIKI_USTAWIEN[0]; // tu trafia zapis, gdy pliku jeszcze nie ma
for (const plik of PLIKI_USTAWIEN) {
  if (!fs.existsSync(plik)) continue;
  PLIK_USTAWIEN = plik;
  try {
    konf = JSON.parse(fs.readFileSync(plik, 'utf8'));
    if (!konf || typeof konf !== 'object' || Array.isArray(konf)) throw new Error('nie obiekt');
  } catch { konf = {}; KONF_ZEPSUTY = true; }
  break;
}
// Wartość pola ustawień: pierwsza z podanych nazw, która jest w pliku.
const z = (...pola) => { for (const p of pola) if (konf[p] !== undefined) return konf[p]; return undefined; };
// ścieżka z ustawień: względna liczy się od folderu aplikacji, a "~/" oznacza folder domowy
const sciezka = (p) => path.resolve(KAT, p.startsWith('~/') ? path.join(os.homedir(), p.slice(2)) : p);

const PORT = Number(arg('--port') || process.env.MASZYNOPIS_PORT || z('port') || 4750);
// Szuflada: folder na teksty bez projektu. Tylko ten folder serwer może sam założyć.
let TEKSTY = sciezka(arg('--texts', '--teksty') || process.env.MASZYNOPIS_TEKSTY || z('textsFolder', 'folderTekstow') || 'texts');
// Folder główny (pole "root" w ustawieniach, parametr --root): wszystkie foldery projektów leżą
// w nim i poza niego serwer nie zapisuje. Dawna nazwa pola i parametru, "korzen", działa nadal.
// Bez folderu głównego w ustawieniach (i przy uruchomieniu z samym --texts) jest nim szuflada,
// czyli aplikacja pracuje w jednym folderze.
const ROOT_Z_POLECENIA = arg('--root') || arg('--korzen');
const ROOT_Z_USTAWIEN = z('root', 'korzen');
let KORZEN = ROOT_Z_POLECENIA ? sciezka(ROOT_Z_POLECENIA) : (!arg('--texts', '--teksty') && ROOT_Z_USTAWIEN ? sciezka(ROOT_Z_USTAWIEN) : TEKSTY);
// Folder główny i szufladę da się zmienić w panelu ustawień, w trakcie pracy serwera (niżej:
// zmienKorzen). Gdy wskazuje je polecenie uruchomienia, plik ustawień nie ma na nie wpływu,
// więc zmiana z panelu jest wtedy wyłączona.
const KORZEN_Z_POLECENIA = !!(ROOT_Z_POLECENIA || arg('--texts', '--teksty') || process.env.MASZYNOPIS_TEKSTY);
// Pamięć aplikacji: bieżący folder, ostatnio używane foldery i spis tekstów napisanych w Maszynopisie.
const PLIK_STANU = path.resolve(KAT, arg('--state', '--stan') || 'stan.json');
const API = 2; // rośnie, gdy zmienia się rozmowa strony z serwerem; strona odmawia pracy ze starszym serwerem
// Wersja kodu serwera: czas zmiany tego pliku. Po poprawce w kodzie nowo uruchomiony serwer
// rozpoznaje, że na porcie działa starsza kopia, prosi ją o zakończenie i zajmuje jej miejsce.
const KOD = Math.round(fs.statSync(fileURLToPath(import.meta.url)).mtimeMs);
const OKNO = flaga('--window', '--okno');
// W czym otwiera się okno aplikacji: nazwa programu (na przykład "Safari"), "chrome-window"
// (osobne okno Chrome bez pasków) albo pusty napis (domyślna przeglądarka systemu).
const PRZEGLADARKA = arg('--browser', '--przegladarka') ?? z('browser', 'przegladarka') ?? '';
const ADRES = `http://localhost:${PORT}`;
const PUBLIC = path.join(KAT, 'public');
const LIMIT = 2 * 1024 * 1024; // największy tekst przyjmowany do zapisu

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
};

// Język komunikatów w oknie terminala i w dzienniku. Kolejność: parametr --language, pole "jezyk"
// w config.json, zmienne systemu (LANG), a na macOS bez nich język systemu. Gdy nic
// nie wskazuje na polski, serwer pisze po angielsku. Strona wybiera swój język osobno.
function jezykSerwera() {
  const podany = arg('--language', '--jezyk') || z('language', 'jezyk');
  if (podany === 'pl' || podany === 'en') return podany;
  const zmienna = process.env.LC_ALL || process.env.LC_MESSAGES || process.env.LANG || '';
  if (zmienna && !/^(C|POSIX)\b/.test(zmienna)) return zmienna.toLowerCase().startsWith('pl') ? 'pl' : 'en';
  if (process.platform === 'darwin') {
    try {
      const systemowy = execFileSync('/usr/bin/defaults', ['read', '-g', 'AppleLocale'], { encoding: 'utf8', timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'] });
      if (systemowy.toLowerCase().startsWith('pl')) return 'pl';
    } catch { /* zostaje angielski */ }
  }
  return 'en';
}
const JEZYK = jezykSerwera();
const pisz = (klucz, dane) => napis(JEZYK, klucz, dane);

// Błąd dla strony: kod HTTP i klucz napisu ze słownika (blad.<klucz>). Strona tłumaczy błąd
// po kluczu na swój język, a tekst w języku serwera jest w odpowiedzi na wszelki wypadek.
const blad = (kod, klucz, wiecej) => Object.assign(new Error(pisz(`blad.${klucz}`, wiecej)), { kod, wiecej: { klucz, ...(wiecej || {}) } });

// ---------- foldery

const POLSKIE = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
// do szukania: małe litery bez znaków diakrytycznych, niezależnie od sposobu zapisu w nazwie pliku
const uprosc = (t) => t.normalize('NFC').toLowerCase().replace(/[ąćęłńóśźż]/g, (z) => POLSKIE[z])
  .normalize('NFD').replace(/[̀-ͯ]/g, '');

const POMIJANE = new Set(['node_modules', 'venv', 'env', 'dist', 'build', '__pycache__', 'target', 'vendor', 'Pods',
  'DerivedData', 'site-packages', 'bower_components', 'coverage', 'tmp', 'cache',
  // miejsca, w których nikt nie pisze tekstów, a które zaśmiecałyby wyniki szukania
  'images', 'img', 'assets',
  // własne nazwy folderów do pomijania: pole "skipped" w ustawieniach (dawniej "pomijane")
  ...(Array.isArray(z('skipped', 'pomijane')) ? z('skipped', 'pomijane').filter((n) => typeof n === 'string') : [])]);
const widoczny = (nazwa) => !nazwa.startsWith('.') && !POMIJANE.has(nazwa);

const wKorzeniu = (p) => p === KORZEN || p.startsWith(KORZEN + path.sep);
const wzgledna = (p) => (p === KORZEN ? '.' : path.relative(KORZEN, p).split(path.sep).join('/'));
// Kosz: folder wewnątrz szuflady, do którego trafiają wyrzucone kartki i teksty. Aplikacja niczego
// z kosza nie usuwa. Gdy szuflada leży poza korzeniem, kosza nie ma. Nazwę folderu widzi użytkownik
// we własnych plikach, więc idzie ona za językiem serwera: „wyrzucone” po polsku, „discarded”
// w każdym innym wypadku. Kosz, który już istnieje pod jedną z tych nazw, zostaje koszem bez
// względu na język, żeby wyrzucone wcześniej kartki nie zniknęły z listy.
const NAZWY_KOSZA = JEZYK === 'pl' ? ['wyrzucone', 'discarded'] : ['discarded', 'wyrzucone'];
// Szuflada i kosz jako ścieżki względem folderu głównego zależą od niego, więc liczy je funkcja,
// wywoływana przy starcie i po każdej zmianie folderu głównego.
let SZUFLADA; let KOSZ_NA_DYSKU; let KOSZ;
function osadz(korzen, teksty) {
  KORZEN = korzen; TEKSTY = teksty;
  SZUFLADA = wKorzeniu(TEKSTY) ? wzgledna(TEKSTY) : null;
  KOSZ_NA_DYSKU = path.join(TEKSTY, NAZWY_KOSZA.find((n) => fs.existsSync(path.join(TEKSTY, n))) || NAZWY_KOSZA[0]);
  KOSZ = SZUFLADA === null ? null : wzgledna(KOSZ_NA_DYSKU);
}
osadz(KORZEN, TEKSTY);

// Folder podany przez stronę (ścieżka względem korzenia) -> ścieżka na dysku. Folder musi
// istnieć, leżeć w korzeniu także po rozwinięciu dowiązań i nie być ukryty.
async function folderNaDysku(rel, { zaloz = false } = {}) {
  if (typeof rel !== 'string' || !rel || rel.includes('\0') || path.isAbsolute(rel)) throw blad(400, 'zly-folder');
  const p = path.resolve(KORZEN, rel);
  if (!wKorzeniu(p)) throw blad(400, 'folder-poza');
  if (p !== KORZEN && path.relative(KORZEN, p).split(path.sep).some((cz) => cz.startsWith('.'))) throw blad(400, 'zly-folder');
  // serwer sam zakłada tylko szufladę i kosz w jej wnętrzu
  if (zaloz && (p === TEKSTY || p === KOSZ_NA_DYSKU)) await fsp.mkdir(p, { recursive: true });
  let prawdziwy; let korzenPrawdziwy = KORZEN;
  try { prawdziwy = await fsp.realpath(p); } catch { throw blad(404, 'brak-folderu', { powod: 'brak-folderu' }); }
  try { korzenPrawdziwy = await fsp.realpath(KORZEN); } catch { /* korzeń sprawdzony wyżej */ }
  if (prawdziwy !== korzenPrawdziwy && !prawdziwy.startsWith(korzenPrawdziwy + path.sep)) throw blad(400, 'folder-dowiazanie');
  if (!(await fsp.stat(prawdziwy)).isDirectory()) throw blad(400, 'nie-folder');
  return p;
}

// Spis folderów w korzeniu, do szukania po fragmencie nazwy. Odświeża się najwyżej raz na minutę.
// Spis należy do folderu głównego, przy którym ruszył: po zmianie folderu głównego rośnie numer,
// a spis, który akurat trwał, jest porzucany.
const SPIS = { foldery: [], kiedy: 0, trwa: null, numer: 0 };
function spisFolderow() {
  if (Date.now() - SPIS.kiedy < 60000) return Promise.resolve(SPIS.foldery);
  if (SPIS.trwa) return SPIS.trwa;
  const numer = SPIS.numer; const korzen = KORZEN;
  SPIS.trwa = (async () => {
    const start = Date.now();
    const out = ['.'];
    const kolejka = [[korzen, 0]];
    while (kolejka.length && out.length < 40000) {
      const [dir, glebokosc] = kolejka.shift();
      let wpisy;
      try { wpisy = await fsp.readdir(dir, { withFileTypes: true }); } catch { continue; }
      for (const w of wpisy) {
        // isDirectory() jest fałszem dla dowiązań, więc dowiązane foldery są pomijane
        if (!w.isDirectory() || !widoczny(w.name)) continue;
        const p = path.join(dir, w.name);
        out.push(path.relative(korzen, p).split(path.sep).join('/'));
        if (glebokosc < 5) kolejka.push([p, glebokosc + 1]);
      }
      if (numer !== SPIS.numer) return spisFolderow(); // folder główny zmienił się w trakcie spisu
    }
    if (numer !== SPIS.numer) return spisFolderow();
    SPIS.foldery = out.map((f) => ({ folder: f, szukaj: uprosc(f) }));
    SPIS.kiedy = Date.now(); SPIS.trwa = null; SPIS.czas = SPIS.kiedy - start;
    return SPIS.foldery;
  })();
  return SPIS.trwa;
}

const opisFolderu = (f) => ({
  folder: f,
  nazwa: f === '.' ? path.basename(KORZEN) : f.split('/').pop(),
  rodzic: f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '',
});

async function szukajFolderow(q) {
  const slowa = uprosc(q || '').split(/\s+/).filter(Boolean);
  if (!slowa.length) {
    // bez pytania: ostatnio używane foldery, a na końcu szuflada
    const lista = [...stan.ostatnieFoldery];
    if (SZUFLADA && !lista.includes(SZUFLADA)) lista.push(SZUFLADA);
    const out = [];
    for (const f of lista) {
      try { await folderNaDysku(f, { zaloz: true }); out.push(opisFolderu(f)); } catch { /* folder zniknął */ }
    }
    return out;
  }
  const wyniki = [];
  for (const w of await spisFolderow()) {
    if (!slowa.every((sl) => w.szukaj.includes(sl))) continue;
    const ostatni = w.szukaj.split('/').pop();
    let punkty = 0;
    for (const sl of slowa) punkty += ostatni.startsWith(sl) ? 100 : ostatni.includes(sl) ? 60 : 0;
    const i = stan.ostatnieFoldery.indexOf(w.folder);
    if (i > -1) punkty += 40 - i;
    punkty -= w.folder.split('/').length * 3 + w.folder.length / 40;
    wyniki.push([punkty, w.folder]);
  }
  return wyniki.sort((a, b) => b[0] - a[0]).slice(0, 40).map(([, f]) => opisFolderu(f));
}

// ---------- pliki na dysku

// Wersja pliku: czas zmiany i rozmiar. Aplikacja odsyła ją przy zapisie, a serwer
// odmawia, gdy plik w międzyczasie zmienił ktoś inny (inny edytor, synchronizacja).
const wersja = (st) => `${Math.round(st.mtimeMs)}-${st.size}`;

async function stanPliku(p) {
  try { return await fsp.stat(p); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
}

async function zapiszAtomowo(plik, tresc) {
  const tmp = `${plik}.tmp-${process.pid}`;
  await fsp.writeFile(tmp, tresc);
  await fsp.rename(tmp, plik);
}

// ---------- pamięć aplikacji (stan.json)

// Ścieżki w pamięci są zapisane względem folderu głównego. Po jego zmianie pamięć idzie za
// plikami (niżej: przeniesPamiec): wpisy o tekstach i folderach, które leżą także w nowym folderze
// głównym, dostają nowe ścieżki, a pozostałe czekają w polu "poza" z pełnymi ścieżkami i wracają,
// gdy folder główny znowu je obejmie. Pole "szuflady" pamięta, gdzie była szuflada przy każdym
// folderze głównym, który był już w użyciu.
const pustyStan = () => ({
  korzen: KORZEN, folder: SZUFLADA || '.', ostatnieFoldery: [], teksty: [], ostatni: null, dni: {},
  poza: { teksty: [], foldery: [] }, szuflady: {},
});
const lista = (w) => (Array.isArray(w) ? w : []);
const slownik = (w) => (w && typeof w === 'object' && !Array.isArray(w) ? w : {});
// Zapis z pliku -> pamięć o pewnym kształcie (plik mógł powstać w starszej wersji aplikacji).
const uporzadkujStan = (zapis) => ({
  ...pustyStan(), ...zapis,
  korzen: typeof zapis.korzen === 'string' && zapis.korzen ? zapis.korzen : KORZEN,
  ostatnieFoldery: lista(zapis.ostatnieFoldery).filter((f) => typeof f === 'string'),
  teksty: lista(zapis.teksty).filter((t) => t && typeof t.folder === 'string' && typeof t.nazwa === 'string'),
  dni: slownik(zapis.dni),
  poza: {
    teksty: lista(slownik(zapis.poza).teksty).filter((t) => t && typeof t.folder === 'string' && typeof t.nazwa === 'string'),
    foldery: lista(slownik(zapis.poza).foldery).filter((f) => typeof f === 'string'),
    ...(slownik(zapis.poza).ostatni ? { ostatni: slownik(zapis.poza).ostatni } : {}),
  },
  szuflady: slownik(zapis.szuflady),
});

// Pamięć spisana przy folderze głównym dawna.korzen -> pamięć dla folderu głównego nowy.
// Szuflada to ścieżka szuflady względem nowego folderu głównego albo null, gdy leży poza nim.
function przeniesPamiec(dawna, nowy, szuflada) {
  const wNowym = (p) => p === nowy || p.startsWith(nowy + path.sep);
  const wzgl = (p) => (p === nowy ? '.' : path.relative(nowy, p).split(path.sep).join('/'));
  const pelna = (f) => path.resolve(dawna.korzen, f);
  const bezPowtorek = (wpisy, klucz) => { const byly = new Set(); return wpisy.filter((w) => !byly.has(klucz(w)) && byly.add(klucz(w))); };

  // teksty: te z dawnego folderu głównego i te, które czekały poza nim, najnowsze na początku
  const teksty = bezPowtorek([...dawna.teksty.map((t) => ({ ...t, folder: pelna(t.folder) })), ...dawna.poza.teksty]
    .sort((a, b) => (b.kiedy || 0) - (a.kiedy || 0)), (t) => `${t.folder}\0${t.nazwa}`);
  const foldery = bezPowtorek([...dawna.ostatnieFoldery.map(pelna), ...dawna.poza.foldery], (f) => f);
  const tekstyTu = teksty.filter((t) => wNowym(t.folder)).map((t) => ({ ...t, folder: wzgl(t.folder) })).slice(0, 600);

  // licznik dnia: przyrost tekstów, które zostały poza nowym folderem głównym, zostaje jako liczba
  const dni = {};
  for (const [dzien, d] of Object.entries(dawna.dni)) {
    if (!d || !d.teksty) { dni[dzien] = d; continue; }
    const wpis = { teksty: {} };
    let poza = d.poza || 0;
    for (const [klucz, t] of Object.entries(d.teksty)) {
      const p = pelna(klucz);
      if (wNowym(p)) wpis.teksty[wzgl(p)] = t;
      else if (!t.wKoszu) poza += Math.max(0, t.jest - t.od);
    }
    if (poza) wpis.poza = poza;
    dni[dzien] = wpis;
  }

  const biezacy = pelna(dawna.folder);
  // ostatnio pisany tekst: ten z dawnego folderu głównego albo ten, który czekał poza nim
  const ostatnie = [dawna.ostatni && { folder: pelna(dawna.ostatni.folder), nazwa: dawna.ostatni.nazwa }, dawna.poza.ostatni]
    .filter((o) => o && typeof o.folder === 'string' && typeof o.nazwa === 'string');
  const ostatniTu = ostatnie.find((o) => wNowym(o.folder));
  const ostatniPoza = ostatnie.find((o) => !wNowym(o.folder));
  return {
    ...dawna, korzen: nowy,
    folder: wNowym(biezacy) ? wzgl(biezacy) : (szuflada || '.'),
    ostatnieFoldery: foldery.filter(wNowym).map(wzgl).slice(0, 12),
    teksty: tekstyTu, ostatni: ostatniTu ? { folder: wzgl(ostatniTu.folder), nazwa: ostatniTu.nazwa } : null, dni,
    poza: {
      teksty: teksty.filter((t) => !wNowym(t.folder)).slice(0, 600), foldery: foldery.filter((f) => !wNowym(f)).slice(0, 24),
      ...(ostatniPoza ? { ostatni: ostatniPoza } : {}),
    },
  };
}

let stan = pustyStan();
try {
  const dawna = uporzadkujStan(JSON.parse(fs.readFileSync(PLIK_STANU, 'utf8')));
  if (dawna.korzen === KORZEN) stan = dawna;
  else {
    // folder główny zmieniono w pliku ustawień albo w poleceniu, kiedy serwer nie działał
    stan = przeniesPamiec(dawna, KORZEN, SZUFLADA);
    console.log(pisz('konsola.korzen-zmieniony', { stary: dawna.korzen, nowy: KORZEN }));
  }
} catch { /* pierwsze uruchomienie */ }
// zapamiętany folder mógł zniknąć z dysku: wtedy wracamy do szuflady
if (stan.folder !== SZUFLADA && !fs.existsSync(path.resolve(KORZEN, stan.folder))) stan.folder = SZUFLADA || '.';

let zapisStanu = Promise.resolve();
function zapamietajStan() {
  zapisStanu = zapisStanu
    .then(() => zapiszAtomowo(PLIK_STANU, `${JSON.stringify(stan, null, 1)}\n`))
    .catch((e) => console.error(pisz('konsola.stan-niezapisany', { blad: e.message })));
  return zapisStanu;
}

// ---------- dzienny licznik słów
//
// Licznik mówi, ile słów przybyło od północy czasu lokalnego, bez słów skreślonych. Serwer
// liczy go przy każdym zapisie: dla każdego tekstu pamięta, ile słów miał on przed pierwszym
// dzisiejszym zapisem (od) i ile ma teraz (jest), a wynik dnia to suma przyrostów. Tekst, który
// stracił słowa, niczego nie odejmuje innym. Tekst leżący w koszu nie liczy się wcale, a po
// powrocie z kosza liczy się znowu. Dni minione zostają jako sama liczba, najwyżej 400 dni.

const slowaTekstu = (tresc) => liczSlowa(czystopis(tresc));
// Dzień w czasie lokalnym. Zmienna MASZYNOPIS_DZIEN podstawia inną datę i służy tylko do prób.
function dzisiaj() {
  if (process.env.MASZYNOPIS_DZIEN) return process.env.MASZYNOPIS_DZIEN;
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const sumaDnia = (dzien) => {
  const d = stan.dni[dzien];
  if (!d) return 0;
  if (!d.teksty) return d.slowa || 0;
  // d.poza: przyrost tekstów, które po zmianie folderu głównego zostały poza nim
  return Object.values(d.teksty).reduce((razem, t) => razem + (t.wKoszu ? 0 : Math.max(0, t.jest - t.od)), d.poza || 0);
};
const slowaDzis = () => sumaDnia(dzisiaj());
function dzienBiezacy() {
  const dzien = dzisiaj();
  // minione dni zostają jako sama liczba, a najstarsze ponad 400 wypadają
  for (const k of Object.keys(stan.dni)) if (k !== dzien && stan.dni[k].teksty) stan.dni[k] = { slowa: sumaDnia(k) };
  const klucze = Object.keys(stan.dni).sort();
  for (const k of klucze.slice(0, Math.max(0, klucze.length - 400))) delete stan.dni[k];
  if (!stan.dni[dzien] || !stan.dni[dzien].teksty) stan.dni[dzien] = { teksty: {} };
  return stan.dni[dzien];
}
// Odnotowuje, ile słów ma tekst po zapisie. Nowy tekst zaczyna dzień od zera, a tekst, który
// istniał wcześniej, od liczby słów znanej z poprzedniego zapisu albo z otwarcia.
function policzDzien(folder, nazwa, tresc, { nowy = false } = {}) {
  const wpis = stan.teksty.find((t) => t.folder === folder && t.nazwa === nazwa);
  const jest = slowaTekstu(tresc);
  const d = dzienBiezacy();
  const klucz = `${folder}/${nazwa}`;
  if (!d.teksty[klucz]) d.teksty[klucz] = { od: nowy ? 0 : (wpis && Number.isFinite(wpis.slowa) ? wpis.slowa : jest), jest };
  d.teksty[klucz].jest = jest;
  if (wpis) wpis.slowa = jest;
  zapamietajStanPozniej();
}
// Tekst zmienił miejsce: jego dzisiejszy wpis idzie za nim. W koszu przestaje się liczyć.
function przepiszDzien(skad, dokad, wKoszu) {
  const d = stan.dni[dzisiaj()];
  if (!d || !d.teksty || !d.teksty[skad]) return;
  d.teksty[dokad] = { ...d.teksty[skad] };
  if (wKoszu) d.teksty[dokad].wKoszu = true; else delete d.teksty[dokad].wKoszu;
  if (dokad !== skad) delete d.teksty[skad];
}
// Zapis pamięci po każdej autozapisanej pauzie byłby zbędnym ruchem na dysku, więc licznik dnia
// zapisuje się najwyżej raz na trzy sekundy.
let czasZapisuStanu = null;
function zapamietajStanPozniej() {
  if (czasZapisuStanu) return;
  czasZapisuStanu = setTimeout(() => { czasZapisuStanu = null; zapamietajStan(); }, 3000);
}
// Przy zamykaniu serwera (Ctrl+C, wylogowanie) to, co czekało na odroczony zapis, trafia na dysk
// od razu, żeby jutrzejszy licznik zaczął od właściwej liczby słów.
for (const sygnal of ['SIGINT', 'SIGTERM']) {
  process.on(sygnal, () => {
    if (czasZapisuStanu) {
      try {
        // własna nazwa pliku tymczasowego, żeby nie zderzyć się z zapisem, który akurat trwa
        const tmp = `${PLIK_STANU}.tmp-koniec-${process.pid}`;
        fs.writeFileSync(tmp, `${JSON.stringify(stan, null, 1)}\n`);
        fs.renameSync(tmp, PLIK_STANU);
      } catch { /* pamięć zostaje w poprzednim stanie */ }
    }
    process.exit(0);
  });
}

function ustawFolder(rel) {
  stan.folder = rel;
  stan.ostatnieFoldery = [rel, ...stan.ostatnieFoldery.filter((f) => f !== rel)].slice(0, 12);
}

// Spis tekstów napisanych w Maszynopisie. Tylko te pliki (oraz wszystko w szufladzie) aplikacja
// pokazuje, otwiera i zapisuje, żeby przypadkiem nie przepisać cudzego README w folderze projektu.
// Wpis tekstu pamięta też jego typ (zamierzoną długość wybiera się na stronie). Typ podany
// jako undefined zostaje bez zmian, a pusty kasuje poprzedni wybór.
function odnotujTekst(folder, nazwa, typ) {
  const dawny = stan.teksty.find((t) => t.folder === folder && t.nazwa === nazwa) || {};
  const wpis = { ...dawny, folder, nazwa, kiedy: Date.now() };
  if (typ !== undefined) { if (typ) wpis.typ = typ; else delete wpis.typ; }
  stan.teksty = [wpis, ...stan.teksty.filter((t) => !(t.folder === folder && t.nazwa === nazwa))].slice(0, 600);
  stan.ostatni = { folder, nazwa };
}
const typTekstu = (folder, nazwa) => (stan.teksty.find((t) => t.folder === folder && t.nazwa === nazwa) || {}).typ || null;
// Typ to krótka nazwa nadana przez stronę (na przykład "notka") albo brak typu.
function sprawdzTyp(typ) {
  if (typ === undefined || typ === null || typ === '') return null;
  if (typeof typ !== 'string' || !/^[a-z0-9-]{1,40}$/.test(typ)) throw blad(400, 'zly-typ');
  return typ;
}
// w szufladzie i w koszu aplikacja otwiera każdy plik .md, bo oba foldery należą do niej
const wlasnyFolder = (folder) => folder === SZUFLADA || (KOSZ !== null && folder === KOSZ);
const wSpisie = (folder, nazwa) => wlasnyFolder(folder) || stan.teksty.some((t) => t.folder === folder && t.nazwa === nazwa);

// ---------- teksty

// Nazwa pliku: sam plik .md, bez podfolderów i bez plików ukrytych.
const NAZWA = /^[^\/\\\0.][^\/\\\0]{0,150}\.md$/;

function plikTekstu(folderAbs, nazwa) {
  if (typeof nazwa !== 'string' || !NAZWA.test(nazwa)) throw blad(400, 'zla-nazwa');
  const p = path.join(folderAbs, nazwa);
  if (path.dirname(p) !== folderAbs) throw blad(400, 'zla-nazwa');
  return p;
}

async function opisTekstu(folder, folderAbs, nazwa) {
  const p = path.join(folderAbs, nazwa);
  const st = await stanPliku(p);
  if (!st || !st.isFile()) return null;
  let poczatek = '';
  try {
    const fd = await fsp.open(p, 'r');
    const buf = Buffer.alloc(240);
    const { bytesRead } = await fd.read(buf, 0, 240, 0);
    await fd.close();
    poczatek = buf.subarray(0, bytesRead).toString('utf8').replace(/�+$/, '').split('\n').find((l) => l.trim()) || '';
  } catch { /* bez podglądu */ }
  return { folder, nazwa, zmieniony: st.mtimeMs, rozmiar: st.size, poczatek: poczatek.replace(/~~/g, '').slice(0, 90) };
}

// Teksty w jednym folderze: w szufladzie wszystkie pliki .md, w folderze projektu tylko te ze spisu.
async function listaTekstow(folder) {
  let folderAbs;
  try { folderAbs = await folderNaDysku(folder); } catch { return []; }
  let nazwy = stan.teksty.filter((t) => t.folder === folder).map((t) => t.nazwa);
  if (wlasnyFolder(folder)) {
    try { nazwy = [...new Set([...nazwy, ...(await fsp.readdir(folderAbs)).filter((n) => NAZWA.test(n))])]; } catch { /* pusta */ }
  }
  const out = [];
  for (const n of nazwy) { const o = await opisTekstu(folder, folderAbs, n); if (o) out.push(o); }
  return out.sort((a, b) => b.zmieniony - a.zmieniony);
}

// Ostatnio pisane teksty ze wszystkich folderów.
async function ostatnieTeksty(ile = 8) {
  const out = [];
  for (const t of stan.teksty) {
    if (out.length >= ile) break;
    if (t.folder === KOSZ) continue; // wyrzucone teksty mają na liście własną część
    try {
      const o = await opisTekstu(t.folder, await folderNaDysku(t.folder), t.nazwa);
      if (o) out.push(o);
    } catch { /* folder zniknął */ }
  }
  return out;
}

// Nazwa nowego pliku: data i kilka pierwszych słów tekstu. Tekst bez słów nadających się do nazwy
// dostaje słowo zastępcze w języku serwera: „maszynopis” po polsku, „draft” w każdym innym wypadku.
function nazwaZTresci(tresc) {
  const d = new Date();
  const data = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // skreślone fragmenty (~~…~~) nie wchodzą do nazwy pliku
  const czysta = tresc.replace(/~~.+?~~/g, '');
  const wiersz = czysta.split('\n').find((l) => l.trim()) || '';
  const slowa = uprosc(wiersz).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean).slice(0, 5).join('-').slice(0, 50).replace(/-+$/, '');
  return `${data}-${slowa || (JEZYK === 'pl' ? 'maszynopis' : 'draft')}`;
}

async function nowyTekst(folder, tresc, typ) {
  if (!tresc.trim()) throw blad(400, 'pusty-tekst');
  typ = sprawdzTyp(typ);
  const folderAbs = await folderNaDysku(folder, { zaloz: true });
  const baza = nazwaZTresci(tresc);
  for (let i = 1; i < 200; i++) {
    const nazwa = `${baza}${i > 1 ? `-${i}` : ''}.md`;
    const p = plikTekstu(folderAbs, nazwa);
    try {
      await fsp.writeFile(p, tresc, { flag: 'wx' }); // wx: nigdy nie nadpisuje istniejącego pliku
      odnotujTekst(folder, nazwa, typ); ustawFolder(folder); policzDzien(folder, nazwa, tresc, { nowy: true }); await zapamietajStan();
      return { folder, nazwa, wersja: wersja(await fsp.stat(p)), typ, dzis: slowaDzis() };
    } catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
  throw blad(500, 'brak-nazwy');
}

async function zapiszTekst(folder, nazwa, tresc, znanaWersja) {
  const p = plikTekstu(await folderNaDysku(folder), nazwa);
  if (!wSpisie(folder, nazwa)) throw blad(403, 'obcy-plik');
  const st = await stanPliku(p);
  if (!st) throw blad(409, 'brak-na-dysku', { powod: 'brak' });
  if (wersja(st) !== znanaWersja) throw blad(409, 'zmieniony', { powod: 'zmieniony' });
  if (!tresc.trim() && st.size > 0) throw blad(409, 'pusty-nadpis', { powod: 'pusty' });
  await zapiszAtomowo(p, tresc);
  policzDzien(folder, nazwa, tresc);
  return { folder, nazwa, wersja: wersja(await fsp.stat(p)), dzis: slowaDzis() };
}

async function czytajTekst(folder, nazwa) {
  const p = plikTekstu(await folderNaDysku(folder), nazwa);
  if (!wSpisie(folder, nazwa)) throw blad(403, 'obcy-plik');
  const st = await stanPliku(p);
  if (!st) throw blad(404, 'brak-pliku');
  // otwarcie tekstu z kosza nie robi z kosza bieżącego folderu: nowe kartki powstają tam, gdzie dotąd
  const tresc = await fsp.readFile(p, 'utf8');
  odnotujTekst(folder, nazwa); if (folder !== KOSZ) ustawFolder(folder);
  // Licznik dnia liczy tylko to, co napisano w aplikacji. Punktem wyjścia jest więc liczba słów
  // z dysku w chwili otwarcia: gdy plik zmienił się poza aplikacją (inny edytor, poprawki
  // modelu), różnica przesuwa też dzisiejszy punkt wyjścia i nie liczy się ani na plus, ani na minus.
  const wpis = stan.teksty.find((t) => t.folder === folder && t.nazwa === nazwa);
  if (wpis) {
    const naDysku = slowaTekstu(tresc);
    const dzisiejszy = stan.dni[dzisiaj()] && stan.dni[dzisiaj()].teksty ? stan.dni[dzisiaj()].teksty[`${folder}/${nazwa}`] : null;
    if (dzisiejszy && Number.isFinite(wpis.slowa)) { dzisiejszy.od += naDysku - wpis.slowa; dzisiejszy.jest = naDysku; }
    wpis.slowa = naDysku;
  }
  zapamietajStan();
  return { folder, nazwa, tresc, wersja: wersja(st), typ: typTekstu(folder, nazwa) };
}

// Zapamiętuje typ tekstu, który ma już plik.
async function ustawTyp(folder, nazwa, typ) {
  typ = sprawdzTyp(typ);
  const p = plikTekstu(await folderNaDysku(folder), nazwa);
  if (!wSpisie(folder, nazwa)) throw blad(403, 'obcy-plik');
  if (!(await stanPliku(p))) throw blad(404, 'brak-pliku');
  odnotujTekst(folder, nazwa, typ); await zapamietajStan();
  return { folder, nazwa, typ };
}

// Kładzie plik w nowym miejscu i zdejmuje go ze starego. Nigdy nie nadpisuje: gdy nazwa jest
// zajęta, kończy się błędem EEXIST. Dowiązanie i usunięcie starej nazwy nie kopiuje treści,
// a na dysku, który nie zna dowiązań (albo między dwoma dyskami), zastępuje je kopia.
async function polozBezNadpisania(skad, dokad) {
  try {
    await fsp.link(skad, dokad);
  } catch (e) {
    if (!['EXDEV', 'EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'EMLINK'].includes(e.code)) throw e;
    await fsp.copyFile(skad, dokad, fs.constants.COPYFILE_EXCL);
  }
  // gdyby stara nazwa nie dała się usunąć, znika nowa, żeby tekst nie leżał w dwóch miejscach
  try { await fsp.unlink(skad); } catch (e) { await fsp.unlink(dokad).catch(() => {}); throw e; }
}

// Przenosi tekst do innego folderu razem z plikiem. Gdy w nowym folderze jest już plik
// o tej nazwie, przenoszony dostaje dopisek -2, -3 i tak dalej.
async function przeniesTekst(folder, nazwa, doFolderu, znanaWersja, jako) {
  const skadAbs = await folderNaDysku(folder);
  const p = plikTekstu(skadAbs, nazwa);
  if (!wSpisie(folder, nazwa)) throw blad(403, 'obcy-plik');
  const st = await stanPliku(p);
  if (!st) throw blad(409, 'brak-na-dysku', { powod: 'brak' });
  if (wersja(st) !== znanaWersja) throw blad(409, 'zmieniony', { powod: 'zmieniony' });
  const dokadAbs = await folderNaDysku(doFolderu, { zaloz: true });
  // ten sam folder zapisany inaczej (wielkość liter, dowiązanie): plik zostaje na miejscu
  const [a, b] = await Promise.all([fsp.stat(skadAbs), fsp.stat(dokadAbs)]);
  if (a.dev === b.dev && a.ino === b.ino) return { folder, nazwa, wersja: wersja(st) };
  // jako: nazwa, pod którą plik ma leżeć w nowym folderze (cofnięcie przenosin oddaje mu dawną nazwę)
  const baza = (jako ?? nazwa).replace(/\.md$/, '');
  for (let i = 1; i < 200; i++) {
    const nowa = `${baza}${i > 1 ? `-${i}` : ''}.md`;
    const cel = plikTekstu(dokadAbs, nowa);
    try {
      await polozBezNadpisania(p, cel);
    } catch (e) {
      if (e.code === 'EEXIST') continue;
      throw e.kod ? e : blad(500, 'przenoszenie', { szczegol: e.code || e.message });
    }
    const dawny = stan.teksty.find((t) => t.folder === folder && t.nazwa === nazwa) || {};
    const typ = dawny.typ || null; // typ tekstu wędruje razem z plikiem
    stan.teksty = stan.teksty.filter((t) => !(t.folder === folder && t.nazwa === nazwa));
    odnotujTekst(doFolderu, nowa, typ); ustawFolder(doFolderu);
    // liczba słów i dzisiejszy wpis licznika idą za tekstem
    if (Number.isFinite(dawny.slowa)) stan.teksty[0].slowa = dawny.slowa;
    przepiszDzien(`${folder}/${nazwa}`, `${doFolderu}/${nowa}`, doFolderu === KOSZ);
    await zapamietajStan();
    return { folder: doFolderu, nazwa: nowa, wersja: wersja(await fsp.stat(cel)), typ, dzis: slowaDzis() };
  }
  throw blad(500, 'brak-nazwy');
}

// Wyrzuca do kosza cały tekst albo jedną jego kartkę. Wersja pliku jest sprawdzana, zanim
// cokolwiek trafi na dysk. Bieżący folder zostaje ten sam, więc następna kartka powstanie tam,
// gdzie powstawała, a wyrzucony tekst nie wraca sam po ponownym otwarciu aplikacji.
async function wyrzucTekst(folder, nazwa, znanaWersja, reszta, wyciete, kartka) {
  if (KOSZ === null) throw blad(400, 'brak-kosza');
  const p = plikTekstu(await folderNaDysku(folder), nazwa);
  if (!wSpisie(folder, nazwa)) throw blad(403, 'obcy-plik');
  if (folder === KOSZ) throw blad(400, 'juz-w-koszu');
  const st = await stanPliku(p);
  if (!st) throw blad(409, 'brak-na-dysku', { powod: 'brak' });
  if (wersja(st) !== znanaWersja) throw blad(409, 'zmieniony', { powod: 'zmieniony' });
  const koszAbs = await folderNaDysku(KOSZ, { zaloz: true });
  const baza = nazwa.replace(/\.md$/, '');

  if (reszta === undefined || reszta === null) {
    // cały tekst: plik zmienia miejsce, tak samo bezpiecznie jak przy przenoszeniu do folderu
    for (let i = 1; i < 200; i++) {
      const nowa = `${baza}${i > 1 ? `-${i}` : ''}.md`;
      const cel = plikTekstu(koszAbs, nowa);
      try {
        await polozBezNadpisania(p, cel);
      } catch (e) {
        if (e.code === 'EEXIST') continue;
        throw e.kod ? e : blad(500, 'przenoszenie', { szczegol: e.code || e.message });
      }
      const dawny = stan.teksty.find((t) => t.folder === folder && t.nazwa === nazwa);
      stan.teksty = stan.teksty.filter((t) => !(t.folder === folder && t.nazwa === nazwa));
      // wpis idzie do kosza razem z tekstem, żeby po cofnięciu wrócił typ i liczba słów
      if (dawny) stan.teksty = [{ ...dawny, folder: KOSZ, nazwa: nowa, kiedy: Date.now() }, ...stan.teksty].slice(0, 600);
      if (stan.ostatni && stan.ostatni.folder === folder && stan.ostatni.nazwa === nazwa) stan.ostatni = null;
      przepiszDzien(`${folder}/${nazwa}`, `${KOSZ}/${nowa}`, true);
      await zapamietajStan();
      return { kosz: { folder: KOSZ, nazwa: nowa, wersja: wersja(await fsp.stat(cel)) }, dzis: slowaDzis() };
    }
    throw blad(500, 'brak-nazwy');
  }

  // jedna kartka z kilku: najpierw wycięty fragment ląduje w koszu jako nowy plik, a dopiero
  // potem zapisuje się skrócony tekst, żeby w żadnej chwili słowa nie były tylko w pamięci
  if (typeof reszta !== 'string' || typeof wyciete !== 'string' || !wyciete.trim()) throw blad(400, 'brak-tresci');
  if (!reszta.trim()) throw blad(409, 'pusty-nadpis', { powod: 'pusty' });
  const numer = Number.isInteger(kartka) && kartka > 0 && kartka < 100000 ? kartka : 1;
  let wKoszu = null;
  for (let i = 1; i < 200 && !wKoszu; i++) {
    const nowa = `${baza}-kartka-${numer}${i > 1 ? `-${i}` : ''}.md`;
    try {
      await fsp.writeFile(plikTekstu(koszAbs, nowa), wyciete.endsWith('\n') ? wyciete : `${wyciete}\n`, { flag: 'wx' });
      wKoszu = nowa;
    } catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
  if (!wKoszu) throw blad(500, 'brak-nazwy');
  await zapiszAtomowo(p, reszta);
  policzDzien(folder, nazwa, reszta);
  return { folder, nazwa, wersja: wersja(await fsp.stat(p)), kosz: { folder: KOSZ, nazwa: wKoszu }, dzis: slowaDzis() };
}

// ---------- folder główny wybierany w panelu ustawień

// Ścieżka do pokazania i do zapisu w ustawieniach: folder domowy skrócony do "~".
const DOM = os.homedir();
const krotko = (p) => (p === DOM ? '~' : (p.startsWith(DOM + path.sep) ? `~/${path.relative(DOM, p).split(path.sep).join('/')}` : p));
const doUstawien = (p) => (p === DOM ? p : krotko(p));

// Zapisuje pola w pliku ustawień. Pole zachowuje nazwę, pod którą już jest w pliku (angielską
// albo dawną polską), a reszta pliku zostaje bez zmian.
const NAZWY_POL = { root: ['root', 'korzen'], textsFolder: ['textsFolder', 'folderTekstow'] };
async function zapiszUstawienia(zmiany) {
  const nowe = { ...konf };
  for (const [pole, wartosc] of Object.entries(zmiany)) nowe[NAZWY_POL[pole].find((n) => nowe[n] !== undefined) || NAZWY_POL[pole][0]] = wartosc;
  await zapiszAtomowo(PLIK_USTAWIEN, `${JSON.stringify(nowe, null, 2)}\n`);
  konf = nowe;
}

const korzenZmienny = () => !KORZEN_Z_POLECENIA && !KONF_ZEPSUTY;

// Zmienia folder główny w trakcie pracy: zapisuje go w pliku ustawień, przelicza szufladę i kosz,
// przenosi pamięć i porzuca spis folderów. Szuflada zostaje tam, gdzie była, jeśli leży w nowym
// folderze głównym. W innym wypadku wraca na miejsce, które miała przy tym folderze głównym
// poprzednio, a przy pierwszym razie staje się nią folder "Typewriting Simulator" w jego wnętrzu.
// Plików serwer przy tym nie rusza: teksty z dawnej szuflady zostają na dysku tam, gdzie były.
async function zmienKorzen(podana) {
  if (KORZEN_Z_POLECENIA) throw blad(409, 'korzen-z-polecenia');
  if (KONF_ZEPSUTY) throw blad(409, 'ustawienia-nieczytelne', { plik: path.basename(PLIK_USTAWIEN) });
  if (typeof podana !== 'string' || !podana.trim() || podana.includes('\0')) throw blad(400, 'zly-korzen');
  let p = podana.trim();
  if (p === '~') p = DOM; else if (p.startsWith('~/')) p = path.join(DOM, p.slice(2));
  if (!path.isAbsolute(p)) throw blad(400, 'zly-korzen');
  const nowy = path.resolve(p);
  if (nowy === path.parse(nowy).root) throw blad(400, 'zly-korzen');
  const st = await stanPliku(nowy);
  if (!st) throw blad(404, 'brak-folderu', { powod: 'brak-folderu' });
  if (!st.isDirectory()) throw blad(400, 'nie-folder');
  const dawnaSzuflada = TEKSTY;
  if (nowy !== KORZEN) {
    const wNowym = (f) => typeof f === 'string' && (f === nowy || f.startsWith(nowy + path.sep));
    const pamietana = stan.szuflady[nowy];
    const teksty = wNowym(TEKSTY) ? TEKSTY : (wNowym(pamietana) ? pamietana : path.join(nowy, 'Typewriting Simulator'));
    // najpierw plik ustawień: gdy zapis się nie uda, serwer zostaje przy dawnym folderze głównym
    await zapiszUstawienia(teksty === TEKSTY ? { root: doUstawien(nowy) } : { root: doUstawien(nowy), textsFolder: doUstawien(teksty) });
    if (czasZapisuStanu) { clearTimeout(czasZapisuStanu); czasZapisuStanu = null; }
    const dawna = { ...stan, szuflady: { ...stan.szuflady, [KORZEN]: TEKSTY } };
    osadz(nowy, teksty);
    stan = przeniesPamiec(dawna, KORZEN, SZUFLADA);
    SPIS.numer++; SPIS.kiedy = 0; SPIS.trwa = null; SPIS.foldery = [];
    await zapamietajStan();
    console.log(pisz('konsola.foldery', { sciezka: KORZEN }));
    console.log(pisz('konsola.szuflada', { sciezka: TEKSTY }));
    spisFolderow().catch(() => {});
  }
  // strona mówi o dawnej szufladzie tylko wtedy, gdy zostały w niej jakieś teksty
  let zostaly = false;
  if (dawnaSzuflada !== TEKSTY) {
    try { zostaly = (await fsp.readdir(dawnaSzuflada)).some((n) => NAZWA.test(n)); } catch { /* dawnej szuflady nie ma na dysku */ }
  }
  return { ...opisStanu(), dawnaSzuflada: zostaly ? krotko(dawnaSzuflada) : null };
}

// Systemowe okno wyboru folderu. Jest tylko na macOS; gdzie indziej strona prosi o wpisanie ścieżki.
// Okno otwiera osobny proces, więc serwer w tym czasie normalnie zapisuje teksty.
let wyborTrwa = false;
function wybierzFolder(jezyk) {
  if (process.platform !== 'darwin') throw blad(501, 'brak-okna-wyboru');
  if (wyborTrwa) throw blad(409, 'wybor-trwa');
  wyborTrwa = true;
  const opis = napis(jezyk === 'pl' || jezyk === 'en' ? jezyk : JEZYK, 'korzen.okno-wyboru');
  return new Promise((ok, zle) => {
    // tekst podpowiedzi i folder startowy idą jako argumenty, więc nie stają się częścią skryptu
    const proces = spawn('/usr/bin/osascript', ['-e', 'on run argv', '-e', 'tell me to activate',
      '-e', 'POSIX path of (choose folder with prompt (item 1 of argv) default location (POSIX file (item 2 of argv)))',
      '-e', 'end run', opis, fs.existsSync(KORZEN) ? KORZEN : DOM], { stdio: ['ignore', 'pipe', 'pipe'] });
    let wyjscie = ''; let bledy = '';
    proces.stdout.on('data', (c) => { wyjscie += c; });
    proces.stderr.on('data', (c) => { bledy += c; });
    proces.on('error', () => { wyborTrwa = false; zle(blad(501, 'brak-okna-wyboru')); });
    proces.on('close', (kod) => {
      wyborTrwa = false;
      if (kod === 0 && wyjscie.trim()) ok({ sciezka: wyjscie.trim() });
      else if (bledy.includes('-128')) ok({ anulowano: true }); // okno zamknięte przyciskiem Anuluj
      else zle(blad(501, 'brak-okna-wyboru'));
    });
  });
}

const opisStanu = () => ({
  api: API, korzen: KORZEN, szuflada: SZUFLADA, kosz: KOSZ, dzis: slowaDzis(), folder: stan.folder, sciezka: path.resolve(KORZEN, stan.folder),
  ostatni: stan.ostatni,
  // do panelu ustawień: ścieżki do pokazania, czy folder główny da się tu zmienić i czy jest systemowe okno wyboru
  korzenOpis: krotko(KORZEN), szufladaOpis: krotko(TEKSTY), korzenZmienny: korzenZmienny(), korzenBlokada: KORZEN_Z_POLECENIA ? 'polecenie' : (KONF_ZEPSUTY ? 'ustawienia' : null),
  oknoWyboru: process.platform === 'darwin',
});

// ---------- okno aplikacji

function znajdzChrome() {
  const k = [];
  if (process.platform === 'darwin') {
    k.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium');
  } else if (process.platform === 'win32') {
    for (const b of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)) {
      k.push(path.join(b, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(b, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    }
  } else {
    k.push('/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
      '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge');
  }
  return k.find((p) => fs.existsSync(p));
}

function otworzOkno(adres = ADRES) {
  const uruchom = (cmd, args) => spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref();
  if (PRZEGLADARKA === 'chrome-window' || PRZEGLADARKA === 'chrome-okno') {
    const chrome = znajdzChrome();
    if (chrome) return uruchom(chrome, [`--app=${adres}`, '--window-size=1500,980']);
  } else if (PRZEGLADARKA && process.platform === 'darwin') {
    // gdy programu o tej nazwie nie ma, otwiera się domyślna przeglądarka
    const p = spawn('open', ['-a', PRZEGLADARKA, adres], { detached: true, stdio: 'ignore' });
    p.on('exit', (kod) => { if (kod) uruchom('open', [adres]); });
    p.on('error', () => uruchom('open', [adres]));
    return p.unref();
  }
  if (process.platform === 'darwin') return uruchom('open', [adres]);
  if (process.platform === 'win32') return uruchom('cmd', ['/c', 'start', '', adres]);
  return uruchom('xdg-open', [adres]);
}

// Folder podany przy uruchomieniu (--folder): strona otwiera się od razu w tym folderze.
function folderZPolecenia() {
  const f = arg('--folder');
  if (!f) return null;
  const p = path.resolve(process.cwd(), f);
  if (!wKorzeniu(p)) { console.error(pisz('konsola.folder-poza', { folder: p, korzen: KORZEN })); return null; }
  return wzgledna(p);
}
const adresOkna = (folder) => (folder ? `${ADRES}/?folder=${encodeURIComponent(folder)}` : ADRES);

// ---------- HTTP

const lokalny = (host) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host || '');
// Żądanie, które cokolwiek zmienia, musi pochodzić ze strony tej aplikacji: nagłówek Origin, który
// wysyła przeglądarka, ma wskazywać ten sam adres i port co nagłówek Host. Strona otwarta pod innym
// portem tego komputera (na przykład cudzy serwer próbny) nie zapisze więc tekstu ani nie zmieni
// folderu głównego. Programy spoza przeglądarki nie wysyłają tego nagłówka i przechodzą.
const zTejStrony = (req) => {
  if (!req.headers.origin) return true;
  try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
};

function json(res, kod, dane) {
  res.writeHead(kod, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(dane));
}

function cialo(req) {
  return new Promise((ok, zle) => {
    const czesci = []; let ile = 0;
    req.on('data', (c) => {
      ile += c.length;
      if (ile > LIMIT) { zle(blad(413, 'za-duzy')); req.destroy(); return; }
      czesci.push(c);
    });
    req.on('end', () => {
      try { ok(JSON.parse(Buffer.concat(czesci).toString('utf8') || '{}')); } catch { zle(blad(400, 'zly-format')); }
    });
    req.on('error', zle);
  });
}

async function api(req, res, url) {
  const sciezka = url.pathname;
  const pyt = url.searchParams;
  if (req.method === 'GET' && sciezka === '/api/zdrowie') return json(res, 200, { maszynopis: true, api: API, kod: KOD, korzen: KORZEN });
  if (req.method === 'GET' && sciezka === '/api/stan') return json(res, 200, opisStanu());
  if (req.method === 'GET' && sciezka === '/api/foldery') return json(res, 200, { foldery: await szukajFolderow(pyt.get('q')) });
  if (req.method === 'GET' && sciezka === '/api/teksty') {
    const folder = pyt.get('folder') ?? stan.folder;
    const kosz = KOSZ === null ? [] : (await listaTekstow(KOSZ)).slice(0, 30);
    return json(res, 200, { folder, sciezka: path.resolve(KORZEN, folder), teksty: await listaTekstow(folder), ostatnie: await ostatnieTeksty(), kosz, dzis: slowaDzis() });
  }
  if (req.method === 'GET' && sciezka === '/api/tekst') return json(res, 200, await czytajTekst(pyt.get('folder') ?? stan.folder, pyt.get('nazwa')));
  if (req.method === 'POST' && sciezka === '/api/folder') {
    const d = await cialo(req);
    await folderNaDysku(d.folder, { zaloz: true });
    ustawFolder(d.folder); await zapamietajStan();
    return json(res, 200, opisStanu());
  }
  if (req.method === 'POST' && sciezka === '/api/korzen') return json(res, 200, await zmienKorzen((await cialo(req)).sciezka));
  if (req.method === 'POST' && sciezka === '/api/wybierz-folder') return json(res, 200, await wybierzFolder((await cialo(req)).jezyk));
  if (req.method === 'POST' && sciezka === '/api/nowy') {
    const d = await cialo(req);
    if (typeof d.tresc !== 'string') throw blad(400, 'brak-tresci');
    return json(res, 200, await nowyTekst(d.folder ?? stan.folder, d.tresc, d.typ));
  }
  if (req.method === 'POST' && sciezka === '/api/zapisz') {
    const d = await cialo(req);
    if (typeof d.tresc !== 'string') throw blad(400, 'brak-tresci');
    return json(res, 200, await zapiszTekst(d.folder ?? stan.folder, d.nazwa, d.tresc, d.wersja));
  }
  if (req.method === 'POST' && sciezka === '/api/wyrzuc') {
    const d = await cialo(req);
    return json(res, 200, await wyrzucTekst(d.folder, d.nazwa, d.wersja, d.reszta, d.wyciete, d.kartka));
  }
  if (req.method === 'POST' && sciezka === '/api/typ') {
    const d = await cialo(req);
    return json(res, 200, await ustawTyp(d.folder, d.nazwa, d.typ));
  }
  if (req.method === 'POST' && sciezka === '/api/przenies') {
    const d = await cialo(req);
    return json(res, 200, await przeniesTekst(d.folder, d.nazwa, d.doFolderu, d.wersja, d.jako));
  }
  if (req.method === 'POST' && sciezka === '/api/diagnoza') {
    // raport z próby samosprawdzającej (adres strony z dopiskiem ?diagnoza): trafia tylko do okna serwera
    console.log(`DIAGNOZA ${JSON.stringify(await cialo(req))}`);
    return json(res, 200, { ok: true });
  }
  if (req.method === 'POST' && sciezka === '/api/koniec') {
    // nowsza kopia serwera prosi starszą o zwolnienie miejsca (po zmianie kodu)
    json(res, 200, { ok: true });
    await zapamietajStan(); // także to, co czekało na odroczony zapis licznika dnia
    setTimeout(() => process.exit(0), 100);
    return undefined;
  }
  throw blad(404, 'nieznane');
}

async function plikStatyczny(res, baza, sciezka) {
  const p = path.normalize(path.join(baza, decodeURIComponent(sciezka)));
  if (!p.startsWith(baza + path.sep)) { res.writeHead(403); return res.end(); }
  try {
    const dane = await fsp.readFile(p);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(dane);
  } catch { res.writeHead(404); res.end(pisz('konsola.nie-znaleziono')); }
}

const serwer = http.createServer(async (req, res) => {
  try {
    if (!lokalny(req.headers.host)) { res.writeHead(403); return res.end(); }
    if (req.method !== 'GET' && !zTejStrony(req)) { res.writeHead(403); return res.end(); }
    const url = new URL(req.url, ADRES);
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    return await plikStatyczny(res, PUBLIC, url.pathname === '/' ? 'index.html' : url.pathname);
  } catch (e) {
    return json(res, typeof e.kod === 'number' ? e.kod : 500, { blad: e.message, ...(e.wiecej || {}) });
  }
});

let proby = 0;
serwer.on('error', async (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  try {
    const z = await (await fetch(`${ADRES}/api/zdrowie`)).json();
    if (z.maszynopis) {
      if (z.api === API && z.kod === KOD && z.korzen === KORZEN) {
        // ten sam serwer już działa: wystarczy otworzyć okno
        console.log(pisz('konsola.juz-dziala', { adres: ADRES }));
        if (OKNO) otworzOkno(adresOkna(folderZPolecenia()));
        setTimeout(() => process.exit(0), 300); // nie czekamy na zamknięcie połączenia z działającym serwerem
        return;
      }
      if (z.api >= 2 && proby++ < 2) {
        console.log(pisz('konsola.wymiana'));
        await fetch(`${ADRES}/api/koniec`, { method: 'POST' }).catch(() => {});
        setTimeout(() => serwer.listen(PORT, '127.0.0.1'), 700);
        return;
      }
      console.error(pisz('konsola.stara-wersja', { port: PORT }));
      // okno otwiera się mimo to: strona sama pokaże, że serwer jest za stary i co zrobić
      if (OKNO) otworzOkno();
      setTimeout(() => process.exit(1), 300);
      return;
    }
  } catch { /* niżej */ }
  console.error(pisz('konsola.port-zajety', { port: PORT }));
  process.exitCode = 1;
});

serwer.on('listening', () => {
  const folder = folderZPolecenia();
  if (folder && fs.existsSync(path.resolve(KORZEN, folder))) { ustawFolder(folder); zapamietajStan(); }
  console.log(pisz('konsola.adres', { adres: ADRES }));
  console.log(pisz('konsola.foldery', { sciezka: KORZEN }));
  console.log(pisz('konsola.szuflada', { sciezka: TEKSTY }));
  if (OKNO) { console.log(pisz('konsola.okno', { przegladarka: PRZEGLADARKA || pisz('konsola.przegladarka-domyslna') })); otworzOkno(adresOkna(folder)); }
  spisFolderow().then((s) => console.log(pisz('konsola.spis', { ile: s.length, ms: SPIS.czas }))).catch(() => {});
});

serwer.listen(PORT, '127.0.0.1');
