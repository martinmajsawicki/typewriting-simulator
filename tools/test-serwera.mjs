#!/usr/bin/env node
// Próba serwera na folderze tymczasowym: zakładanie tekstu, zapis i przenoszenie między
// folderami. Uruchamia własną kopię serwera na osobnym porcie, więc nie dotyka prawdziwych
// tekstów ani działającej aplikacji. Użycie: node tools/test-serwera.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KAT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PORT = 4791;
const ADRES = `http://localhost:${PORT}`;
const korzen = fs.mkdtempSync(path.join(os.tmpdir(), 'maszynopis-proba-'));
for (const f of ['szuflada', 'projekt-a', 'projekt-b']) fs.mkdirSync(path.join(korzen, f));

// Pierwsze uruchomienie podaje parametry po angielsku, a drugie (niżej, „jutro”) dawnymi polskimi
// nazwami, więc próby sprawdzają obie pisownie.
const serwer = spawn(process.execPath, [path.join(KAT, 'server.js'), '--port', String(PORT), '--root', korzen,
  '--texts', path.join(korzen, 'szuflada'), '--state', path.join(korzen, 'stan.json'), '--language', 'en'], { stdio: 'ignore' });

const wyslij = async (sciezka, cialo) => {
  const r = await fetch(`${ADRES}${sciezka}`, cialo
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cialo) }
    : undefined);
  return { kod: r.status, d: await r.json() };
};
const jest = (folder, nazwa) => fs.existsSync(path.join(korzen, folder, nazwa));
const tresc = (folder, nazwa) => fs.readFileSync(path.join(korzen, folder, nazwa), 'utf8');

try {
  for (let i = 0; ; i++) {
    try { if ((await wyslij('/api/zdrowie')).d.maszynopis) break; } catch { /* serwer jeszcze wstaje */ }
    if (i > 50) throw new Error('serwer próbny nie wstał');
    await new Promise((r) => { setTimeout(r, 100); });
  }

  // nowy tekst trafia do szuflady
  const TEKST = 'Pierwsze słowa próbnego tekstu o przenoszeniu\ndrugi wiersz ~~skreślony~~\n';
  let { kod, d } = await wyslij('/api/nowy', { folder: 'szuflada', tresc: TEKST });
  assert.equal(kod, 200);
  const nazwa = d.nazwa; let wersja = d.wersja;
  assert.ok(jest('szuflada', nazwa), 'plik powstał w szufladzie');

  // przeniesienie do folderu projektu: plik znika ze starego miejsca, treść jest ta sama
  ({ kod, d } = await wyslij('/api/przenies', { folder: 'szuflada', nazwa, doFolderu: 'projekt-a', wersja }));
  assert.equal(kod, 200);
  assert.deepEqual([d.folder, d.nazwa], ['projekt-a', nazwa]);
  assert.ok(!jest('szuflada', nazwa) && jest('projekt-a', nazwa), 'plik leży tylko w nowym folderze');
  assert.equal(tresc('projekt-a', nazwa), TEKST);
  wersja = d.wersja;

  // pamięć aplikacji idzie za plikiem: bieżący folder, ostatni tekst, lista tekstów w folderze
  ({ d } = await wyslij('/api/stan'));
  assert.equal(d.folder, 'projekt-a');
  assert.deepEqual(d.ostatni, { folder: 'projekt-a', nazwa });
  ({ d } = await wyslij('/api/teksty?folder=projekt-a'));
  assert.deepEqual(d.teksty.map((t) => t.nazwa), [nazwa]);
  ({ d } = await wyslij('/api/teksty?folder=szuflada'));
  assert.equal(d.teksty.length, 0, 'w szufladzie nic nie zostało');

  // zapis w nowym miejscu działa z wersją, którą oddało przeniesienie
  ({ kod, d } = await wyslij('/api/zapisz', { folder: 'projekt-a', nazwa, tresc: `${TEKST}dopisek\n`, wersja }));
  assert.equal(kod, 200);
  const stara = wersja; wersja = d.wersja;

  // nieaktualna wersja: serwer odmawia, plik zostaje
  ({ kod, d } = await wyslij('/api/przenies', { folder: 'projekt-a', nazwa, doFolderu: 'projekt-b', wersja: stara }));
  assert.deepEqual([kod, d.powod, d.klucz], [409, 'zmieniony', 'zmieniony']);
  // serwer uruchomiony po angielsku opisuje błąd po angielsku, a strona i tak tłumaczy go po kluczu
  assert.equal(d.blad, 'the file changed on disk');
  assert.ok(jest('projekt-a', nazwa) && !jest('projekt-b', nazwa));

  // zajęta nazwa w folderze docelowym: cudzy plik zostaje nietknięty, przenoszony dostaje dopisek
  fs.writeFileSync(path.join(korzen, 'projekt-b', nazwa), 'cudzy plik\n');
  ({ kod, d } = await wyslij('/api/przenies', { folder: 'projekt-a', nazwa, doFolderu: 'projekt-b', wersja }));
  assert.equal(kod, 200);
  const nazwa2 = nazwa.replace(/\.md$/, '-2.md');
  assert.deepEqual([d.folder, d.nazwa], ['projekt-b', nazwa2]);
  assert.equal(tresc('projekt-b', nazwa), 'cudzy plik\n');
  assert.equal(tresc('projekt-b', nazwa2), `${TEKST}dopisek\n`);
  assert.ok(!jest('projekt-a', nazwa));
  wersja = d.wersja;

  // cudzego pliku z folderu projektu serwer nie przenosi
  const cudzy = fs.statSync(path.join(korzen, 'projekt-b', nazwa));
  ({ kod, d } = await wyslij('/api/przenies', { folder: 'projekt-b', nazwa, doFolderu: 'projekt-a', wersja: `${Math.round(cudzy.mtimeMs)}-${cudzy.size}` }));
  assert.deepEqual([kod, d.klucz], [403, 'obcy-plik']);
  assert.ok(jest('projekt-b', nazwa) && !jest('projekt-a', nazwa));

  // ten sam folder: nic się nie dzieje, także gdy nazwa folderu różni się wielkością liter
  ({ kod, d } = await wyslij('/api/przenies', { folder: 'projekt-b', nazwa: nazwa2, doFolderu: 'projekt-b', wersja }));
  assert.deepEqual([kod, d.folder, d.nazwa], [200, 'projekt-b', nazwa2]);
  if (fs.existsSync(path.join(korzen, 'PROJEKT-B'))) {
    ({ kod, d } = await wyslij('/api/przenies', { folder: 'projekt-b', nazwa: nazwa2, doFolderu: 'PROJEKT-B', wersja }));
    assert.deepEqual([kod, d.folder, d.nazwa], [200, 'projekt-b', nazwa2]);
    assert.ok(!jest('projekt-b', nazwa.replace(/\.md$/, '-3.md')), 'nie powstała kopia z dopiskiem');
  }

  // folder poza korzeniem i folder, którego nie ma
  ({ kod } = await wyslij('/api/przenies', { folder: 'projekt-b', nazwa: nazwa2, doFolderu: '../gdzie-indziej', wersja }));
  assert.equal(kod, 400);
  ({ kod, d } = await wyslij('/api/przenies', { folder: 'projekt-b', nazwa: nazwa2, doFolderu: 'nie-ma-takiego', wersja }));
  assert.deepEqual([kod, d.powod], [404, 'brak-folderu']);
  assert.ok(jest('projekt-b', nazwa2));

  // powrót do szuflady pod dawną nazwą, tak jak przy cofnięciu przenosin
  ({ kod, d } = await wyslij('/api/przenies', { folder: 'projekt-b', nazwa: nazwa2, doFolderu: 'szuflada', wersja, jako: nazwa }));
  assert.deepEqual([kod, d.folder, d.nazwa], [200, 'szuflada', nazwa]);
  assert.ok(jest('szuflada', nazwa) && !jest('projekt-b', nazwa2));
  // nazwa podana przez stronę przechodzi te same sprawdzenia co każda nazwa pliku
  ({ kod } = await wyslij('/api/przenies', { folder: 'szuflada', nazwa, doFolderu: 'projekt-a', wersja: d.wersja, jako: '../ucieczka.md' }));
  assert.equal(kod, 400);
  assert.ok(jest('szuflada', nazwa));
  ({ kod, d } = await wyslij(`/api/tekst?folder=szuflada&nazwa=${encodeURIComponent(nazwa)}`));
  assert.equal(d.tresc, `${TEKST}dopisek\n`);

  // w żadnym folderze nie został plik tymczasowy
  for (const f of ['szuflada', 'projekt-a', 'projekt-b']) assert.ok(fs.readdirSync(path.join(korzen, f)).every((n) => n.endsWith('.md') || n === 'discarded'));

  // typ tekstu: serwer go pamięta, oddaje przy otwarciu i przenosi razem z plikiem
  ({ kod, d } = await wyslij('/api/typ', { folder: 'szuflada', nazwa, typ: 'notka' }));
  assert.deepEqual([kod, d.typ], [200, 'notka']);
  ({ d } = await wyslij(`/api/tekst?folder=szuflada&nazwa=${encodeURIComponent(nazwa)}`));
  assert.equal(d.typ, 'notka');
  ({ kod, d } = await wyslij('/api/przenies', { folder: 'szuflada', nazwa, doFolderu: 'projekt-a', wersja: d.wersja }));
  assert.deepEqual([kod, d.typ], [200, 'notka']);
  ({ d } = await wyslij(`/api/tekst?folder=projekt-a&nazwa=${encodeURIComponent(nazwa)}`));
  assert.equal(d.typ, 'notka', 'typ przeszedł do nowego folderu');
  ({ kod, d } = await wyslij('/api/typ', { folder: 'projekt-a', nazwa, typ: '../zly typ' }));
  assert.deepEqual([kod, d.klucz], [400, 'zly-typ']);
  ({ kod, d } = await wyslij('/api/typ', { folder: 'projekt-a', nazwa, typ: null }));
  assert.deepEqual([kod, d.typ], [200, null]);
  ({ d } = await wyslij(`/api/tekst?folder=projekt-a&nazwa=${encodeURIComponent(nazwa)}`));
  assert.equal(d.typ, null, 'pusty typ kasuje wybór');
  // nowy tekst może dostać typ od razu przy założeniu pliku
  ({ kod, d } = await wyslij('/api/nowy', { folder: 'szuflada', tresc: 'Drugi tekst z typem od początku\n', typ: 'blog' }));
  assert.deepEqual([kod, d.typ], [200, 'blog']);
  ({ d } = await wyslij(`/api/tekst?folder=szuflada&nazwa=${encodeURIComponent(d.nazwa)}`));
  assert.equal(d.typ, 'blog');

  // ---------- kosz: wyrzucenie całego tekstu i jednej kartki
  ({ d } = await wyslij('/api/stan'));
  assert.equal(d.kosz, 'szuflada/discarded');
  const folderPrzed = d.folder;
  ({ kod, d } = await wyslij('/api/nowy', { folder: 'projekt-a', tresc: 'Tekst do wyrzucenia w całości\n', typ: 'notka' }));
  const doKosza = d.nazwa;
  ({ kod, d } = await wyslij('/api/wyrzuc', { folder: 'projekt-a', nazwa: doKosza, wersja: 'nie ta' }));
  assert.deepEqual([kod, d.powod], [409, 'zmieniony']);
  assert.ok(jest('projekt-a', doKosza) && !fs.existsSync(path.join(korzen, 'szuflada', 'discarded', doKosza)), 'zła wersja niczego nie rusza');
  ({ d } = await wyslij(`/api/tekst?folder=projekt-a&nazwa=${encodeURIComponent(doKosza)}`));
  ({ kod, d } = await wyslij('/api/wyrzuc', { folder: 'projekt-a', nazwa: doKosza, wersja: d.wersja }));
  assert.deepEqual([kod, d.kosz.folder, d.kosz.nazwa], [200, 'szuflada/discarded', doKosza]);
  assert.ok(!jest('projekt-a', doKosza) && jest('szuflada/discarded', doKosza), 'plik leży tylko w koszu');
  const wersjaWKoszu = d.kosz.wersja;
  // po wyrzuceniu aplikacja nie wraca sama do wyrzuconego tekstu i zostaje w tym samym folderze
  ({ d } = await wyslij('/api/stan'));
  assert.equal(d.ostatni, null);
  assert.equal(d.folder, 'projekt-a');
  // kosz widać na liście, tekst z kosza da się otworzyć, a typ poszedł razem z nim
  ({ d } = await wyslij('/api/teksty?folder=projekt-a'));
  assert.deepEqual(d.kosz.map((t) => t.nazwa), [doKosza]);
  assert.ok(!d.ostatnie.some((t) => t.folder === 'szuflada/discarded'), 'wyrzucony tekst nie wraca na listę ostatnio pisanych');
  ({ kod, d } = await wyslij(`/api/tekst?folder=${encodeURIComponent('szuflada/discarded')}&nazwa=${encodeURIComponent(doKosza)}`));
  assert.deepEqual([kod, d.typ, d.tresc], [200, 'notka', 'Tekst do wyrzucenia w całości\n']);
  // tekstu z kosza nie wyrzuca się drugi raz
  ({ kod, d } = await wyslij('/api/wyrzuc', { folder: 'szuflada/discarded', nazwa: doKosza, wersja: wersjaWKoszu }));
  assert.deepEqual([kod, d.klucz], [400, 'juz-w-koszu']);
  // cofnięcie: zwykłe przeniesienie z kosza na dawne miejsce, razem z typem
  ({ kod, d } = await wyslij('/api/przenies', { folder: 'szuflada/discarded', nazwa: doKosza, doFolderu: 'projekt-a', wersja: wersjaWKoszu, jako: doKosza }));
  assert.deepEqual([kod, d.folder, d.nazwa, d.typ], [200, 'projekt-a', doKosza, 'notka']);
  // jedna kartka z kilku: fragment trafia do kosza jako nowy plik, a w tekście zostaje reszta
  ({ kod, d } = await wyslij('/api/wyrzuc', { folder: 'projekt-a', nazwa: doKosza, wersja: d.wersja, reszta: 'Tekst do wyrzucenia', wyciete: 'w całości', kartka: 2 }));
  const fragment = doKosza.replace(/\.md$/, '-kartka-2.md');
  assert.deepEqual([kod, d.kosz.nazwa], [200, fragment]);
  assert.equal(tresc('projekt-a', doKosza), 'Tekst do wyrzucenia');
  assert.equal(tresc('szuflada/discarded', fragment), 'w całości\n');
  // druga taka sama kartka nie nadpisuje pierwszej
  ({ kod, d } = await wyslij('/api/wyrzuc', { folder: 'projekt-a', nazwa: doKosza, wersja: d.wersja, reszta: 'Tekst', wyciete: 'do wyrzucenia', kartka: 2 }));
  assert.equal(d.kosz.nazwa, doKosza.replace(/\.md$/, '-kartka-2-2.md'));
  assert.equal(tresc('szuflada/discarded', fragment), 'w całości\n', 'pierwszy fragment został nietknięty');
  // pusta reszta i pusty fragment są odrzucane, zanim cokolwiek się zapisze
  ({ kod } = await wyslij('/api/wyrzuc', { folder: 'projekt-a', nazwa: doKosza, wersja: d.wersja, reszta: '  ', wyciete: 'Tekst', kartka: 1 }));
  assert.equal(kod, 409);
  ({ kod } = await wyslij('/api/wyrzuc', { folder: 'projekt-a', nazwa: doKosza, wersja: d.wersja, reszta: 'Tekst', wyciete: ' ', kartka: 1 }));
  assert.equal(kod, 400);
  assert.equal(tresc('projekt-a', doKosza), 'Tekst');
  void folderPrzed;

  // ---------- dzienny licznik słów
  const dzis = async () => (await wyslij('/api/stan')).d.dzis;
  const start = await dzis();
  assert.ok(Number.isFinite(start));
  // nowy tekst liczy się od zera
  ({ d } = await wyslij('/api/nowy', { folder: 'projekt-b', tresc: 'raz dwa trzy cztery pięć\n' }));
  const liczony = d.nazwa; let wl = d.wersja;
  assert.equal(d.dzis, start + 5);
  // dopisane słowa dochodzą, skreślone odchodzą
  ({ d } = await wyslij('/api/zapisz', { folder: 'projekt-b', nazwa: liczony, tresc: 'raz dwa trzy cztery pięć sześć siedem osiem\n', wersja: wl })); wl = d.wersja;
  assert.equal(d.dzis, start + 8);
  ({ d } = await wyslij('/api/zapisz', { folder: 'projekt-b', nazwa: liczony, tresc: 'raz dwa trzy cztery pięć sześć ~~siedem osiem~~\n', wersja: wl })); wl = d.wersja;
  assert.equal(d.dzis, start + 6);
  // tekst, który istniał wcześniej, liczy się od liczby słów z chwili otwarcia
  fs.writeFileSync(path.join(korzen, 'szuflada', 'stary-tekst.md'), 'dziesięć słów które były tu już wczoraj i dawniej też\n');
  ({ d } = await wyslij('/api/tekst?folder=szuflada&nazwa=stary-tekst.md'));
  ({ d } = await wyslij('/api/zapisz', { folder: 'szuflada', nazwa: 'stary-tekst.md', tresc: `${d.tresc}plus dwa\n`, wersja: d.wersja }));
  assert.equal(d.dzis, start + 8, 'stary tekst dokłada tylko to, co przybyło');
  const ws = d.wersja;
  // tekst, który stracił słowa, niczego nie odejmuje innym
  ({ d } = await wyslij('/api/zapisz', { folder: 'szuflada', nazwa: 'stary-tekst.md', tresc: 'trzy słowa zostały\n', wersja: ws }));
  assert.equal(d.dzis, start + 6);
  // przeniesienie niczego nie zmienia, kosz zdejmuje tekst z licznika, powrót z kosza go przywraca
  ({ d } = await wyslij('/api/przenies', { folder: 'projekt-b', nazwa: liczony, doFolderu: 'projekt-a', wersja: wl })); wl = d.wersja;
  assert.equal(d.dzis, start + 6);
  ({ d } = await wyslij('/api/wyrzuc', { folder: 'projekt-a', nazwa: liczony, wersja: wl }));
  assert.equal(d.dzis, start);
  ({ d } = await wyslij('/api/przenies', { folder: d.kosz.folder, nazwa: d.kosz.nazwa, doFolderu: 'projekt-a', wersja: d.kosz.wersja, jako: liczony })); wl = d.wersja;
  assert.equal(d.dzis, start + 6);
  ({ d } = await wyslij('/api/zapisz', { folder: 'projekt-a', nazwa: liczony, tresc: 'raz dwa trzy cztery pięć sześć siedem\n', wersja: wl }));
  assert.equal(d.dzis, start + 7, 'po powrocie z kosza tekst liczy się dalej od tego samego punktu');
  ({ d } = await wyslij('/api/teksty?folder=projekt-a'));
  assert.equal(d.dzis, start + 7);
  // słowa dopisane do pliku poza aplikacją nie liczą się jako napisane dziś, ani w tekście
  // nieruszanym dziś, ani w takim, który ma już dzisiejszy wpis
  fs.appendFileSync(path.join(korzen, 'projekt-a', liczony), 'cztery słowa spoza aplikacji\n');
  ({ d } = await wyslij(`/api/tekst?folder=projekt-a&nazwa=${encodeURIComponent(liczony)}`));
  assert.equal(await dzis(), start + 7, 'samo otwarcie zmienionego pliku nie rusza licznika');
  ({ d } = await wyslij('/api/zapisz', { folder: 'projekt-a', nazwa: liczony, tresc: `${d.tresc}plus dwa\n`, wersja: d.wersja }));
  assert.equal(d.dzis, start + 9, 'liczą się tylko dwa słowa dopisane w aplikacji');
  fs.writeFileSync(path.join(korzen, 'szuflada', 'cudza-praca.md'), 'pięć słów sprzed dzisiejszej pracy\n');
  ({ d } = await wyslij('/api/tekst?folder=szuflada&nazwa=cudza-praca.md'));
  fs.appendFileSync(path.join(korzen, 'szuflada', 'cudza-praca.md'), 'sto słów dopisał ktoś inny w innym programie\n');
  ({ d } = await wyslij('/api/tekst?folder=szuflada&nazwa=cudza-praca.md'));
  ({ d } = await wyslij('/api/zapisz', { folder: 'szuflada', nazwa: 'cudza-praca.md', tresc: `${d.tresc}jedno\n`, wersja: d.wersja }));
  assert.equal(d.dzis, start + 10);

  // nieznane polecenie: po tym strona poznaje serwer starszy od siebie
  ({ kod, d } = await wyslij('/api/nie-ma-takiego', {}));
  assert.deepEqual([kod, d.klucz, d.powod], [404, 'nieznane', undefined]);

  // ---------- zmiana dnia: ten sam folder i ta sama pamięć, serwer z datą następnego dnia
  const wczoraj = await dzis();
  serwer.kill();
  await new Promise((r) => { setTimeout(r, 400); });
  const jutro = spawn(process.execPath, [path.join(KAT, 'server.js'), '--port', String(PORT), '--korzen', korzen,
    '--teksty', path.join(korzen, 'szuflada'), '--stan', path.join(korzen, 'stan.json'), '--jezyk', 'en'],
    { stdio: 'ignore', env: { ...process.env, MASZYNOPIS_DZIEN: '2999-01-02' } });
  try {
    for (let i = 0; ; i++) {
      try { if ((await wyslij('/api/zdrowie')).d.maszynopis) break; } catch { /* serwer jeszcze wstaje */ }
      if (i > 50) throw new Error('drugi serwer próbny nie wstał');
      await new Promise((r) => { setTimeout(r, 100); });
    }
    assert.equal(await dzis(), 0, 'nowy dzień zaczyna od zera');
    // tekst pisany wczoraj liczy się dziś od wczorajszej liczby słów
    ({ d } = await wyslij(`/api/tekst?folder=projekt-a&nazwa=${encodeURIComponent(liczony)}`));
    ({ d } = await wyslij('/api/zapisz', { folder: 'projekt-a', nazwa: liczony, tresc: `${d.tresc}osiem dziewięć\n`, wersja: d.wersja }));
    assert.equal(d.dzis, 2);
    await new Promise((r) => { setTimeout(r, 3400); }); // odroczony zapis pamięci
    const pamiec = JSON.parse(fs.readFileSync(path.join(korzen, 'stan.json'), 'utf8'));
    const dni = Object.keys(pamiec.dni).sort();
    assert.equal(dni.length, 2);
    assert.deepEqual(pamiec.dni[dni[0]], { slowa: wczoraj }, 'miniony dzień został jako sama liczba');
    assert.ok(pamiec.dni['2999-01-02'].teksty);
  } finally {
    jutro.kill();
  }

  // ---------- kosz założony wcześniej pod polską nazwą zostaje koszem także przy angielskim serwerze,
  // a tekst bez słów dostaje nazwę ze słowem zastępczym w języku serwera
  await new Promise((r) => { setTimeout(r, 400); });
  const dawny = fs.mkdtempSync(path.join(os.tmpdir(), 'maszynopis-proba-'));
  fs.mkdirSync(path.join(dawny, 'szuflada', 'wyrzucone'), { recursive: true });
  const trzeci = spawn(process.execPath, [path.join(KAT, 'server.js'), '--port', String(PORT), '--root', dawny,
    '--texts', path.join(dawny, 'szuflada'), '--state', path.join(dawny, 'stan.json'), '--language', 'en'], { stdio: 'ignore' });
  try {
    for (let i = 0; ; i++) {
      try { if ((await wyslij('/api/zdrowie')).d.korzen === dawny) break; } catch { /* serwer jeszcze wstaje */ }
      if (i > 50) throw new Error('trzeci serwer próbny nie wstał');
      await new Promise((r) => { setTimeout(r, 100); });
    }
    ({ d } = await wyslij('/api/stan'));
    assert.equal(d.kosz, 'szuflada/wyrzucone', 'istniejący kosz zachowuje nazwę');
    ({ d } = await wyslij('/api/nowy', { folder: 'szuflada', tresc: '...\n' }));
    assert.match(d.nazwa, /^\d{4}-\d{2}-\d{2}-draft\.md$/, 'słowo zastępcze po angielsku');
  } finally {
    trzeci.kill();
  }

  // ---------- folder główny zmieniany w trakcie pracy (panel ustawień). Serwer czyta próbny plik
  // ustawień wskazany parametrem --config, z dawnymi polskimi nazwami pól, i sam go przepisuje.
  await new Promise((r) => { setTimeout(r, 400); });
  const baza = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'maszynopis-proba-')));
  const pierwszy = path.join(baza, 'pierwszy'); const drugi = path.join(baza, 'drugi');
  fs.mkdirSync(path.join(pierwszy, 'szuflada'), { recursive: true });
  fs.mkdirSync(path.join(pierwszy, 'projekt'));
  fs.mkdirSync(drugi);
  const plikUstawien = path.join(baza, 'ustawienia.json');
  fs.writeFileSync(plikUstawien, JSON.stringify({ korzen: pierwszy, folderTekstow: path.join(pierwszy, 'szuflada'), pomijane: ['archiwum'] }));
  const ustawieniaTeraz = () => JSON.parse(fs.readFileSync(plikUstawien, 'utf8'));
  const czwarty = spawn(process.execPath, [path.join(KAT, 'server.js'), '--port', String(PORT), '--config', plikUstawien,
    '--state', path.join(baza, 'stan.json'), '--language', 'en'], { stdio: 'ignore' });
  try {
    for (let i = 0; ; i++) {
      try { if ((await wyslij('/api/zdrowie')).d.korzen === pierwszy) break; } catch { /* serwer jeszcze wstaje */ }
      if (i > 50) throw new Error('czwarty serwer próbny nie wstał');
      await new Promise((r) => { setTimeout(r, 100); });
    }
    ({ d } = await wyslij('/api/stan'));
    assert.deepEqual([d.korzenZmienny, d.korzenBlokada, d.szuflada], [true, null, 'szuflada']);
    ({ d } = await wyslij('/api/nowy', { folder: 'projekt', tresc: 'Tekst w folderze projektu ma pięć słów\n' }));
    const wProjekcie = d.nazwa;
    ({ d } = await wyslij('/api/nowy', { folder: 'szuflada', tresc: 'Luźna kartka w szufladzie\n' }));
    const wSzufladzie = d.nazwa;
    const napisane = await dzis();
    assert.ok(napisane > 0);

    // zła ścieżka niczego nie zmienia
    ({ kod, d } = await wyslij('/api/korzen', { sciezka: 'wzgledna/sciezka' }));
    assert.deepEqual([kod, d.klucz], [400, 'zly-korzen']);
    ({ kod, d } = await wyslij('/api/korzen', { sciezka: path.join(baza, 'nie-ma') }));
    assert.deepEqual([kod, d.klucz], [404, 'brak-folderu']);
    ({ kod, d } = await wyslij('/api/korzen', { sciezka: plikUstawien }));
    assert.deepEqual([kod, d.klucz], [400, 'nie-folder']);
    assert.equal(ustawieniaTeraz().korzen, pierwszy);

    // żądanie ze strony otwartej pod innym portem tego komputera albo pod obcym adresem jest odrzucane,
    // a to samo żądanie ze strony aplikacji przechodzi do zwykłego sprawdzania ścieżki
    const zObcejStrony = (origin) => fetch(`${ADRES}/api/korzen`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ sciezka: drugi }) }).then((r) => r.status);
    assert.equal(await zObcejStrony('http://localhost:9999'), 403);
    assert.equal(await zObcejStrony('https://example.com'), 403);
    assert.equal(await zObcejStrony('null'), 403);
    assert.equal(ustawieniaTeraz().korzen, pierwszy, 'obce żądanie nie zmieniło folderu głównego');
    assert.equal(await fetch(`${ADRES}/api/korzen`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ADRES },
      body: JSON.stringify({ sciezka: 'wzgledna' }) }).then((r) => r.status), 400);

    // inny folder główny: szuflada powstaje w jego wnętrzu, plik ustawień zachowuje nazwy pól i resztę treści
    ({ kod, d } = await wyslij('/api/korzen', { sciezka: drugi }));
    assert.equal(kod, 200);
    assert.deepEqual([d.korzen, d.szuflada, d.folder, d.ostatni], [drugi, 'Typewriting Simulator', 'Typewriting Simulator', null]);
    assert.equal(d.dawnaSzuflada, path.join(pierwszy, 'szuflada'));
    assert.deepEqual(ustawieniaTeraz(), { korzen: drugi, folderTekstow: path.join(drugi, 'Typewriting Simulator'), pomijane: ['archiwum'] });
    assert.equal((await wyslij('/api/zdrowie')).d.korzen, drugi);
    assert.equal(await dzis(), napisane, 'licznik dnia zostaje po zmianie folderu głównego');
    ({ d } = await wyslij('/api/teksty'));
    assert.deepEqual([d.teksty.length, d.ostatnie.length], [0, 0]);
    ({ kod, d } = await wyslij('/api/nowy', { folder: 'Typewriting Simulator', tresc: 'Kartka w nowym miejscu\n' }));
    assert.equal(kod, 200);
    const wDrugim = d.nazwa;
    assert.ok(fs.existsSync(path.join(drugi, 'Typewriting Simulator', wDrugim)), 'serwer sam założył nową szufladę');
    ({ d } = await wyslij('/api/foldery?q=projekt'));
    assert.deepEqual(d.foldery, [], 'spis folderów należy do nowego folderu głównego');

    // powrót: szuflada wraca na dawne miejsce, a spis tekstów pamięta oba teksty
    ({ kod, d } = await wyslij('/api/korzen', { sciezka: `${pierwszy}/` }));
    assert.deepEqual([kod, d.korzen, d.szuflada], [200, pierwszy, 'szuflada']);
    assert.deepEqual(d.ostatni, { folder: 'szuflada', nazwa: wSzufladzie }, 'ostatnio pisany tekst wraca razem z folderem głównym');
    assert.deepEqual(ustawieniaTeraz(), { korzen: pierwszy, folderTekstow: path.join(pierwszy, 'szuflada'), pomijane: ['archiwum'] });
    ({ d } = await wyslij('/api/teksty?folder=projekt'));
    assert.deepEqual(d.teksty.map((t) => t.nazwa), [wProjekcie]);
    assert.deepEqual(d.ostatnie.map((t) => `${t.folder}/${t.nazwa}`).sort(), [`projekt/${wProjekcie}`, `szuflada/${wSzufladzie}`].sort());
    ({ d } = await wyslij('/api/foldery?q=projekt'));
    assert.deepEqual(d.foldery.map((f) => f.folder), ['projekt']);

    // folder nadrzędny obejmuje oba: szuflada zostaje, gdzie była, a wpisy dostają dłuższe ścieżki
    ({ kod, d } = await wyslij('/api/korzen', { sciezka: baza }));
    assert.deepEqual([kod, d.korzen, d.szuflada, d.dawnaSzuflada], [200, baza, 'pierwszy/szuflada', null]);
    assert.deepEqual(ustawieniaTeraz(), { korzen: baza, folderTekstow: path.join(pierwszy, 'szuflada'), pomijane: ['archiwum'] });
    ({ d } = await wyslij('/api/teksty'));
    assert.deepEqual(d.ostatnie.map((t) => `${t.folder}/${t.nazwa}`).sort(),
      [`pierwszy/projekt/${wProjekcie}`, `pierwszy/szuflada/${wSzufladzie}`, `drugi/Typewriting Simulator/${wDrugim}`].sort());
    assert.equal(await dzis(), napisane + 4, 'słowa napisane w obu folderach głównych liczą się razem');
    // tekst otwarty spod nowej ścieżki zapisuje się i liczy dalej od swojej liczby słów
    ({ d } = await wyslij(`/api/tekst?folder=${encodeURIComponent('pierwszy/projekt')}&nazwa=${encodeURIComponent(wProjekcie)}`));
    ({ kod, d } = await wyslij('/api/zapisz', { folder: 'pierwszy/projekt', nazwa: wProjekcie, tresc: `${d.tresc}i dwa\n`, wersja: d.wersja }));
    assert.deepEqual([kod, d.dzis], [200, napisane + 6]);
  } finally {
    czwarty.kill();
  }

  // serwer uruchomiony z folderem głównym w poleceniu nie zmienia go z panelu
  await new Promise((r) => { setTimeout(r, 400); });
  const piaty = spawn(process.execPath, [path.join(KAT, 'server.js'), '--port', String(PORT), '--config', plikUstawien, '--root', pierwszy,
    '--texts', path.join(pierwszy, 'szuflada'), '--state', path.join(baza, 'stan-2.json'), '--language', 'en'], { stdio: 'ignore' });
  try {
    for (let i = 0; ; i++) {
      try { if ((await wyslij('/api/zdrowie')).d.korzen === pierwszy) break; } catch { /* serwer jeszcze wstaje */ }
      if (i > 50) throw new Error('piąty serwer próbny nie wstał');
      await new Promise((r) => { setTimeout(r, 100); });
    }
    ({ d } = await wyslij('/api/stan'));
    assert.deepEqual([d.korzenZmienny, d.korzenBlokada], [false, 'polecenie']);
    ({ kod, d } = await wyslij('/api/korzen', { sciezka: drugi }));
    assert.deepEqual([kod, d.klucz], [409, 'korzen-z-polecenia']);
    assert.equal(ustawieniaTeraz().korzen, baza, 'plik ustawień został nietknięty');
  } finally {
    piaty.kill();
  }

  console.log(`Serwer: wszystkie próby przeszły. Folder próbny: ${korzen}`);
} finally {
  serwer.kill();
}
