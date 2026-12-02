// Testy czystych funkcji tekstu: node tools/test-modelu.mjs
import assert from 'node:assert/strict';
import { rozbierz, zloz, skresl, zawin, liczSlowa, liczZnaki, czystopis, podzialka, wytnijWiersze } from '../public/js/model.js';

const tekst = (znaki) => znaki.map((t) => t.z).join('');

// rozbiór i złożenie zwykłych wierszy Markdownu niczego nie zmieniają
for (const w of [
  '', 'Zażółć gęślą jaźń.', '# Nagłówek', '- punkt **gruby** i *pochyły*', '    kod = 1', '```js', '~~~',
  'stare ~~skreślone słowa~~ i dalej', '~~całość~~', 'a ~~b~~ c ~~d e~~ f', 'tylda ~ pojedyncza i ~~ wisząca',
]) assert.equal(zloz(rozbierz(w)), w, `wiersz bez zmian: ${JSON.stringify(w)}`);

// skreślanie idzie od końca, znak po znaku
let w = 'tekts';
w = skresl(w); assert.equal(w, 'tekt~~s~~');
w = skresl(w); assert.equal(w, 'tek~~ts~~');
w += 'st';
assert.equal(tekst(rozbierz(w)), 'tektsst');
w = skresl(w); assert.equal(w, 'tek~~ts~~s~~t~~');
w = skresl(w); assert.equal(w, 'tek~~ts~~~~st~~'.replace('~~~~', ''), 'sąsiednie skreślenia zlewają się w jedno');

// odstęp między skreślonymi słowami wchodzi do skreślenia, a z brzegu zostaje poza nim
w = 'abc def';
for (let i = 0; i < 3; i++) w = skresl(w);
assert.equal(w, 'abc ~~def~~');
w = skresl(w); assert.equal(w, 'ab~~c def~~');
assert.equal(zloz(rozbierz(w)), w);

// nie ma czego skreślać
assert.equal(skresl(''), null);
assert.equal(skresl('   '), null);
assert.equal(skresl('~~wszystko~~'), null);
// wiersz z nietypowym ~~ zostaje nietknięty
assert.equal(skresl('~~ a~~'), null);

// zawijanie
const linie = (s, k) => zawin(rozbierz(s), k).map(tekst);
assert.deepEqual(linie('', 10), ['']);
assert.deepEqual(linie('ala ma kota', 6), ['ala ma ', 'kota']);
assert.deepEqual(linie('ala ma kota', 11), ['ala ma kota']);
assert.deepEqual(linie('abcdefghijkl', 5), ['abcde', 'fghij', 'kl']);
assert.deepEqual(linie('ab      cd', 4), ['ab      ', 'cd']);
assert.deepEqual(linie('aa bb~~cc~~ dd', 6), ['aa ', 'bbcc ', 'dd']);

// dopisywanie: zawinięcie ostatniego wiersza z dopisanym tekstem daje to samo co zawinięcie całości
{
  const caly = 'To jest dłuższe zdanie, które zawija się na kilka wierszy kartki i dalej rośnie znak po znaku.';
  for (let n = 1; n <= caly.length; n++) {
    const pelne = zawin(rozbierz(caly.slice(0, n)), 20).map(tekst);
    const przed = zawin(rozbierz(caly.slice(0, n - 1)), 20);
    const ostatni = przed.pop();
    const dopisane = [...przed, ...zawin([...ostatni, { z: caly[n - 1], s: false, i: 0 }], 20)].map(tekst);
    assert.deepEqual(dopisane, pelne, `dopisanie znaku ${n}`);
  }
}

assert.equal(liczSlowa('ala ~~ma~~ kota'), 3);
assert.equal(liczSlowa(''), 0);

// czystopis: tekst bez skreśleń; celowe końce wierszy zostają
assert.equal(czystopis('tek~~ts~~st'), 'tekst\n');
assert.equal(czystopis('słowo ~~błąd~~ poprawka'), 'słowo poprawka\n');
assert.equal(czystopis('koniec zdania ~~źle~~.'), 'koniec zdania.\n');
assert.equal(czystopis('koniec zdania ~~źle~~ ~~gorzej~~.'), 'koniec zdania.\n', 'dwa skreślenia przed kropką');
assert.equal(czystopis('pierwszy wiersz\ndrugi wiersz\n\nnowy akapit'), 'pierwszy wiersz\ndrugi wiersz\n\nnowy akapit\n', 'krótkie wiersze zostają osobno');
assert.equal(czystopis('Wiersz A\nWiersz B\nWiersz C'), 'Wiersz A\nWiersz B\nWiersz C\n');
// wiersze przerwane końcem wiersza maszyny (ręczny powrót karetki) wracają do jednego akapitu
const pelny = 'To jest wiersz pisany na maszynie az do samego konca, czyli do';   // 61 znaków
const reczny = { laczWiersze: true };
assert.equal(czystopis(`${pelny}\nszescdziesieciu dwoch znakow.\nA to nowy wiersz.`, reczny), `${pelny} szescdziesieciu dwoch znakow.\nA to nowy wiersz.\n`);
assert.equal(czystopis('~~skreslone slowa zajmuja miejsce~~ wiec ten wiersz jest juz pelny\ndalej', reczny), 'wiec ten wiersz jest juz pelny dalej\n', 'skreślone znaki liczą się do długości wiersza');
assert.equal(czystopis('to przy-\nchodzi samo', reczny), 'to przychodzi samo\n', 'przeniesiony wyraz skleja się');
assert.equal(czystopis('flaga biało-\n-czerwona', reczny), 'flaga biało-czerwona\n', 'powtórzony łącznik zostaje');
assert.equal(czystopis(`${pelny}\n~~caly wiersz skreslony~~\ndalej`, reczny), `${pelny}\ndalej\n`, 'wiersz skreślony w całości znika');
assert.equal(czystopis('Wiersz A\nWiersz B', reczny), 'Wiersz A\nWiersz B\n', 'krótkie wiersze zostają osobno także przy ręcznym powrocie');
// bez tego ustawienia żaden koniec wiersza nie znika
// łączenie działa bez żadnego ustawienia, a wyłącza je laczWiersze: false
assert.equal(czystopis(`${pelny}\nszescdziesieciu`), `${pelny} szescdziesieciu\n`);
assert.equal(czystopis('to przy-\nchodzi samo'), 'to przychodzi samo\n');
assert.equal(czystopis(`${pelny}\nszescdziesieciu`, { laczWiersze: false }), `${pelny}\nszescdziesieciu\n`);
assert.equal(czystopis('to przy-\nchodzi samo', { laczWiersze: false }), 'to przy-\nchodzi samo\n');
// wiersz, który na kartce zajmuje kilka wierszy, powstał bez ręcznego powrotu, więc jego koniec zostaje
const dlugi = `${pelny} ${pelny}`;   // na kartce dwa wiersze, a drugi jest pełny
assert.equal(czystopis(`${dlugi}\nszescdziesieciu`), `${dlugi}\nszescdziesieciu\n`, 'akapit zawinięty przez kartkę nie skleja się z następnym');
assert.equal(czystopis(`${pelny} to przy-\nchodzi samo`), `${pelny} to przy-\nchodzi samo\n`, 'ani nie skleja przeniesienia');
assert.equal(czystopis('# Tytuł\ntekst\n- punkt\n- drugi\n> cytat'), '# Tytuł\ntekst\n- punkt\n- drugi\n> cytat\n');
assert.equal(czystopis('```\nkod  ~~zostaje~~\n```'), '```\nkod  ~~zostaje~~\n```\n', 'blok kodu bez zmian');
assert.equal(czystopis('a\n\n\n\n\nb\n\n'), 'a\n\nb\n');
assert.equal(czystopis(''), '\n');

// znaki ze spacjami: liczy się tekst czystopisu, koniec wiersza to jeden znak
assert.equal(liczZnaki('Zażółć gęślą jaźń'), 17);
assert.equal(liczZnaki('  dwa\nwiersze \n'), 11, 'puste miejsce na brzegach się nie liczy');
assert.equal(liczZnaki(czystopis('to ~~zle~~ źle')), 6, 'skreślony fragment nie wchodzi do licznika');
assert.equal(liczSlowa(czystopis('to ~~zle~~ źle')), 2);
assert.equal(liczZnaki(''), 0);

// podziałka długości: granice części dla tekstu napisanego są dokładne, dla reszty szacowane
const pelne = Array(10).fill(50); // dziesięć wierszy po 50 znaków, razem 500
assert.deepEqual(podzialka(pelne, 300, 3).map((k) => k.poWierszu), [2, 4, 6]);
assert.ok(podzialka(pelne, 300, 3).every((k) => k.pewna));
// cel 1500 znaków: pierwsza granica (500) wypada na końcu napisanego tekstu, dalsze są szacunkiem
assert.deepEqual(podzialka(pelne, 1500, 3).map((k) => [k.poWierszu, k.pewna]), [[10, true], [20, false], [30, false]]);
// pusta kartka: szacunek według typowego wiersza, kreska nigdy nie stoi przed pierwszym wierszem
assert.deepEqual(podzialka([0], 280, 2, 56).map((k) => k.poWierszu), [3, 5]);
// zaczęty wiersz najpierw się dopełnia: 20 znaków w pierwszym wierszu i jeszcze 36 do granicy to jeden wiersz
assert.deepEqual(podzialka([20], 56, 1, 56).map((k) => k.poWierszu), [1]);
assert.deepEqual(podzialka([], 10, 1).map((k) => k.poWierszu), [1]);
// puste wiersze między akapitami obniżają średnią, więc kreski schodzą niżej
assert.ok(podzialka([50, 1, 50, 1, 50, 1], 600, 1)[0].poWierszu > podzialka([50, 50, 50], 600, 1)[0].poWierszu);

// wycinanie kartki z tekstu: nic nie ginie, a akapity poza cięciem zostają co do znaku
{
  const ukladaj = (tekst, kolumny) => tekst.split('\n').map((surowy) => ({ surowy, wiersze: zawin(rozbierz(surowy), kolumny) }));
  const bezOdstepow = (t) => t.replace(/\s+/g, '');
  // litery tekstu bez odstępów i bez znaczników skreślenia: przecięte skreślenie ma potem dwie pary znaczników
  const znaki = (t) => [...bezOdstepow(t).replace(/~/g, '')].sort().join('');
  // dziesięć znaków w wierszu kartki, trzy wiersze na „kartkę”
  const tekst = 'aaaa bbbb cccc dddd eeee ffff gggg\n\nkrótki\nhhhh ~~iiii jjjj~~ kkkk llll mmmm nnnn oooo\nostatni wiersz';
  const a = ukladaj(tekst, 10);
  const wszystkich = a.reduce((n, x) => n + x.wiersze.length, 0);
  for (let od = 0; od < wszystkich; od += 3) {
    const { reszta, wyciete } = wytnijWiersze(a, od, 3);
    assert.equal(znaki(reszta + wyciete), znaki(tekst), `kartka od wiersza ${od}: nic nie ginie`);
    assert.ok(wyciete.length > 0);
    // skreślenia zostają skreśleniami po obu stronach cięcia
    assert.equal((reszta + wyciete).split('~~').length % 2, 1, 'znaczniki skreślenia są w parach');
  }
  // pierwsza kartka: zostaje reszta przeciętego akapitu jako osobny wiersz, dalsze akapity bez zmian
  const pierwsza = wytnijWiersze(a, 0, 3);
  assert.equal(pierwsza.wyciete, 'aaaa bbbb cccc dddd eeee ffff');
  assert.equal(pierwsza.reszta, 'gggg\n\nkrótki\nhhhh ~~iiii jjjj~~ kkkk llll mmmm nnnn oooo\nostatni wiersz');
  // środkowa kartka: akapit przecięty z obu stron zostawia początek i koniec jako osobne wiersze
  const dlugi = ukladaj('a1 a2 a3 a4 a5 a6 a7 a8 a9', 5); // jeden akapit zawinięty na kilka wierszy kartki
  const srodek = wytnijWiersze(dlugi, 1, 1);
  assert.equal(bezOdstepow(srodek.reszta + srodek.wyciete).length, bezOdstepow('a1 a2 a3 a4 a5 a6 a7 a8 a9').length);
  assert.equal(srodek.reszta.split('\n').length, 2, 'początek i koniec przeciętego akapitu to dwa wiersze');
  // ostatnia, niepełna kartka i ręczny powrót karetki (same krótkie wiersze surowe)
  const reczny = ukladaj('w1\nw2\nw3\nw4\nw5', 10);
  assert.deepEqual(wytnijWiersze(reczny, 3, 3), { reszta: 'w1\nw2\nw3', wyciete: 'w4\nw5' });
  assert.deepEqual(wytnijWiersze(reczny, 0, 3), { reszta: 'w4\nw5', wyciete: 'w1\nw2\nw3' });
  // skreślenie przecięte granicą kartki
  const skreslone = ukladaj('aaaa ~~bbbb cccc dddd~~ eeee', 10);
  const ciecie = wytnijWiersze(skreslone, 0, 1);
  assert.equal(znaki(ciecie.reszta + ciecie.wyciete), znaki('aaaa ~~bbbb cccc dddd~~ eeee'));
  assert.ok(ciecie.wyciete.includes('~~bbbb~~') && ciecie.reszta.includes('~~cccc dddd~~'), 'obie połowy skreślenia zostają skreślone');
}

console.log('model: wszystkie testy przeszły');
