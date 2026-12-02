#!/usr/bin/env node
// Próba słownika: każdy napis ma obie wersje językowe z tymi samymi miejscami na dane, każdy
// klucz użyty na stronie i w serwerze istnieje, a poza słownikiem nie zostały napisy wpisane
// na stałe po polsku. Użycie: node tools/test-jezyka.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NAPISY, JEZYKI, napis, ileSlow, ileZnakow, czasCzytania, maNapis } from '../public/js/slownik.js';

const KAT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const czytaj = (p) => fs.readFileSync(path.join(KAT, p), 'utf8');
const miejsca = (t) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

// ---------- słownik
assert.deepEqual(JEZYKI, ['pl', 'en']);
for (const [klucz, para] of Object.entries(NAPISY)) {
  assert.ok(Array.isArray(para) && para.length === 2, `${klucz}: napis ma mieć dwie wersje`);
  for (const wersja of para) assert.ok(typeof wersja === 'string' && wersja.trim(), `${klucz}: pusta wersja`);
  assert.equal(miejsca(para[0]), miejsca(para[1]), `${klucz}: obie wersje mają mieć te same miejsca na dane`);
}

// ---------- wstawianie danych i odmiana
assert.equal(napis('pl', 'status.zapisane-o', { godzina: '11:30' }), 'zapisane o 11:30');
assert.equal(napis('en', 'status.zapisane-o', { godzina: '11:30' }), 'saved at 11:30');
assert.equal(napis('en', 'nie.ma.takiego'), 'nie.ma.takiego', 'nieznany klucz wraca jako on sam');
assert.equal(napis('pl', 'blad.kod', {}), 'błąd ', 'brak danych zostawia puste miejsce');
assert.deepEqual([1, 2, 4, 5, 12, 14, 22, 25, 112].map((n) => ileSlow('pl', n)),
  ['1 słowo', '2 słowa', '4 słowa', '5 słów', '12 słów', '14 słów', '22 słowa', '25 słów', '112 słów']);
assert.deepEqual([0, 1, 2, 22].map((n) => ileSlow('en', n)), ['0 words', '1 word', '2 words', '22 words']);
assert.deepEqual([1, 3, 280, 1387].map((n) => ileZnakow('pl', n)), ['1 znak', '3 znaki', '280 znaków', '1387 znaków']);
assert.deepEqual([1, 1387].map((n) => ileZnakow('en', n)), ['1 character', '1387 characters']);
// czas czytania: 150 słów na minutę, zaokrąglenie do pięciu sekund, od dziesięciu minut pełne minuty
assert.deepEqual([0, 100, 150, 200, 1300, 1500].map((n) => czasCzytania('pl', n, 150)), ['0 s', '40 s', '1 min', '1 min 20 s', '8 min 40 s', '10 min']);
assert.equal(czasCzytania('en', 200, 100), '2 min');

// ---------- klucze użyte w kodzie
const przestrzenie = new Set(Object.keys(NAPISY).map((k) => k.split('.')[0]));
const uzyte = new Set();
const bezKomentarzy = (kod) => kod.split('\n').map((w) => w.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
// klucz wygląda jak "przestrzen.nazwa-z-myslnikami" i stoi w cudzysłowie, apostrofach albo odwróconych apostrofach
function kluczeZKodu(plik, kod) {
  for (const m of kod.matchAll(/['"`]([a-z-]+)\.([a-z0-9-]+)['"`]/g)) {
    if (!przestrzenie.has(m[1])) continue;
    const klucz = `${m[1]}.${m[2]}`;
    assert.ok(maNapis(klucz), `${plik}: nie ma napisu ${klucz}`);
    uzyte.add(klucz);
  }
  // klucz z doklejaną końcówką, na przykład tl(`przenies.gotowe${zNazwa}`)
  for (const m of kod.matchAll(/`([a-z-]+\.[a-z0-9-]*)\$\{/g)) {
    const pasujace = Object.keys(NAPISY).filter((k) => k.startsWith(m[1]));
    assert.ok(pasujace.length, `${plik}: żaden napis nie zaczyna się od ${m[1]}`);
    pasujace.forEach((k) => uzyte.add(k));
  }
}
for (const plik of ['public/js/app.js', 'public/js/dzwiek.js', 'public/js/jezyk.js']) kluczeZKodu(plik, bezKomentarzy(czytaj(plik)));

const html = czytaj('public/index.html').replace(/<!--[\s\S]*?-->/g, '');
for (const m of html.matchAll(/data-t(?:-title|-placeholder|-aria)?="([^"]+)"/g)) {
  assert.ok(maNapis(m[1]), `index.html: nie ma napisu ${m[1]}`);
  uzyte.add(m[1]);
}

const serwer = bezKomentarzy(czytaj('server.js'));
for (const m of serwer.matchAll(/\bblad\(\d+, '([a-z0-9-]+)'/g)) {
  assert.ok(maNapis(`blad.${m[1]}`), `server.js: nie ma napisu blad.${m[1]}`);
  uzyte.add(`blad.${m[1]}`);
}
kluczeZKodu('server.js', serwer);
assert.ok(uzyte.size > 100, 'spis użytych kluczy jest podejrzanie krótki');

// każdy napis ze słownika jest gdzieś użyty; odmiana słów idzie przez ileSlow()
for (const klucz of Object.keys(NAPISY)) {
  assert.ok(uzyte.has(klucz) || /^(slowo|znak|czas)\./.test(klucz), `napis ${klucz} nie jest nigdzie użyty`);
}

// ---------- poza słownikiem nie ma napisów wpisanych na stałe po polsku
const POLSKIE = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
// wyjątki: próbny tekst do sprawdzania kroju i wybór języka, podpisany w obu językach naraz
const WOLNO = ['Zażółć gęślą jaźń', "szer('ąęłńóśźżĄĘŁŃÓŚŹŻ')", 'Język / Language'];
for (const plik of ['public/js/app.js', 'public/js/dzwiek.js', 'public/js/jezyk.js', 'public/js/model.js']) {
  bezKomentarzy(czytaj(plik)).split('\n').forEach((wiersz, i) => {
    if (WOLNO.some((w) => wiersz.includes(w))) return;
    for (const m of wiersz.matchAll(/(['"`])((?:(?!\1).)*)\1/g)) {
      assert.ok(!POLSKIE.test(m[2]), `${plik}:${i + 1}: napis po polsku poza słownikiem: ${m[2].slice(0, 60)}`);
    }
  });
}
html.split('\n').forEach((wiersz, i) => {
  if (WOLNO.some((w) => wiersz.includes(w))) return;
  assert.ok(!POLSKIE.test(wiersz), `index.html:${i + 1}: napis po polsku poza słownikiem`);
});
assert.ok(!POLSKIE.test(czytaj('public/styl.css').replace(/\/\*[\s\S]*?\*\//g, '')), 'styl.css: napis po polsku poza słownikiem');

console.log(`język: wszystkie próby przeszły (${Object.keys(NAPISY).length} napisów w dwóch językach)`);
