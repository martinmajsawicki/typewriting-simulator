// Maszynopis: czyste funkcje tekstu. Działają tak samo w przeglądarce i w Node (testy).
//
// Źródłem prawdy jest surowy tekst Markdown, wiersz po wierszu. Maszyna tylko dopisuje
// znaki na końcu, a jedyną operacją, która przepisuje fragment, jest skreślenie: znak
// trafia między ~~ i ~~. Skreślenie dotyka wyłącznie bieżącego wiersza.

const SKRESLENIE = /~~(.+?)~~/g;
const bialy = (z) => z === ' ' || z === '\t';

// Wiersz surowy -> lista widocznych znaków. Znaczniki ~~ znikają, a znaki między nimi
// dostają s: true. Pole i to numer znaku w wierszu (do nierówności tuszu).
export function rozbierz(wiersz) {
  const znaki = [];
  let od = 0;
  const dodaj = (tekst, s) => { for (const z of tekst) znaki.push({ z, s, i: znaki.length }); };
  for (const m of wiersz.matchAll(SKRESLENIE)) {
    dodaj(wiersz.slice(od, m.index), false);
    dodaj(m[1], true);
    od = m.index + m[0].length;
  }
  dodaj(wiersz.slice(od), false);
  return znaki;
}

// Lista znaków -> wiersz surowy. Skreślone znaki rozdzielone samymi odstępami łączą się
// w jedno skreślenie, a odstępy z brzegów skreślenia zostają poza znacznikami.
export function zloz(znaki) {
  let out = '';
  let i = 0;
  while (i < znaki.length) {
    const t = znaki[i];
    if (!t.s || bialy(t.z)) { out += t.z; i++; continue; }
    let koniec = i; // ostatni skreślony znak tej serii
    let j = i + 1;
    while (j < znaki.length && (znaki[j].s || bialy(znaki[j].z))) {
      if (znaki[j].s && !bialy(znaki[j].z)) koniec = j;
      j++;
    }
    out += '~~';
    for (let k = i; k <= koniec; k++) out += znaki[k].z;
    out += '~~';
    i = koniec + 1;
  }
  return out;
}

// Skreśla ostatni nieskreślony znak wiersza. Zwraca nowy wiersz albo null, gdy nie ma
// czego skreślić lub gdy wiersza nie da się bezpiecznie przepisać (nietypowe użycie ~~).
export function skresl(wiersz) {
  const znaki = rozbierz(wiersz);
  if (zloz(znaki) !== wiersz) return null;
  for (let i = znaki.length - 1; i >= 0; i--) {
    if (!znaki[i].s && !bialy(znaki[i].z)) {
      znaki[i].s = true;
      return zloz(znaki);
    }
  }
  return null;
}

// Dzieli znaki wiersza na wiersze kartki o szerokości `kolumny`. Łamie po odstępie,
// odstępy na końcu wiersza mogą wystawać, a słowo dłuższe od kartki jest cięte.
// Wcześniejsze wiersze nie zależą od dalszego tekstu, więc przy dopisywaniu wystarczy
// zawinąć na nowo ostatni wiersz.
export function zawin(znaki, kolumny) {
  const wiersze = [];
  let w = [];
  let poOdstepie = -1; // miejsce w w[], od którego zaczyna się ostatnie słowo
  for (const t of znaki) {
    w.push(t);
    if (bialy(t.z)) { poOdstepie = w.length; continue; }
    if (w.length > kolumny) {
      const ciecie = poOdstepie > 0 && poOdstepie < w.length ? poOdstepie : kolumny;
      const reszta = w.splice(ciecie);
      wiersze.push(w);
      w = reszta;
      poOdstepie = -1;
    }
  }
  wiersze.push(w);
  return wiersze;
}

export const liczSlowa = (tekst) => (tekst.replace(/~~/g, '').match(/\S+/g) || []).length;

// Znaki ze spacjami, tak jak liczą je redakcje i platformy: koniec wiersza to jeden znak,
// a puste miejsce na początku i na końcu tekstu się nie liczy.
export const liczZnaki = (tekst) => [...tekst.trim()].length;

// Wycina z tekstu wiersze kartki: `ile` wierszy na kartce, począwszy od wiersza numer `od`
// (liczonego od zera przez cały tekst). `akapity` to wiersze surowego tekstu razem z ich
// podziałem na wiersze kartki: [{ surowy, wiersze: [[znak, ...], ...] }]. Zwraca tekst, który
// zostaje, i tekst wycięty. Akapit, którego cięcie nie dotyka, przechodzi bez zmian, a akapit
// przecięty granicą kartki dzieli się na osobne wiersze tekstu, tak jak rozcina go papier.
export function wytnijWiersze(akapity, od, ile) {
  const reszta = []; const wyciete = [];
  let nr = 0;
  for (const a of akapity) {
    const przed = []; const srodek = []; const po = [];
    let ilePrzed = 0; let ileSrodek = 0; let ilePo = 0;
    for (const linia of a.wiersze) {
      if (nr < od) { przed.push(...linia); ilePrzed++; } else if (nr < od + ile) { srodek.push(...linia); ileSrodek++; } else { po.push(...linia); ilePo++; }
      nr++;
    }
    if (!ileSrodek) { reszta.push(a.surowy); continue; }
    if (!ilePrzed && !ilePo) { wyciete.push(a.surowy); continue; }
    const bezOgona = (t) => t.replace(/[ \t]+$/, '');
    if (ilePrzed) reszta.push(bezOgona(zloz(przed)));
    wyciete.push(ilePo ? bezOgona(zloz(srodek)) : zloz(srodek));
    if (ilePo) reszta.push(zloz(po));
  }
  return { reszta: reszta.join('\n'), wyciete: wyciete.join('\n') };
}

// Podziałka długości: po którym wierszu na kartce (licząc od pierwszego) wypada granica każdej
// części tekstu o zamierzonej długości `cel` znaków, podzielonego na `czesci` części. Ostatnia
// granica to koniec zamierzonej długości. `wiersze` to liczby znaków w kolejnych wierszach
// na kartce, bez znaków skreślonych. Dla tekstu już napisanego wynik jest dokładny (pewna: true).
// Dla części jeszcze nienapisanej brakujące znaki przelicza się na wiersze według tego, jak
// pełne były dotychczasowe, a przy krótkim tekście według wartości `typowo`.
export function podzialka(wiersze, cel, czesci, typowo = 56) {
  const razem = wiersze.reduce((a, b) => a + b, 0);
  // ostatni wiersz jest jeszcze pisany, więc średnią liczy się z wierszy przed nim
  const pelne = wiersze.slice(0, -1);
  const ostatni = wiersze.length ? wiersze[wiersze.length - 1] : 0;
  const srednio = pelne.length >= 3 ? Math.max(1, pelne.reduce((a, b) => a + b, 0) / pelne.length) : typowo;
  const kreski = [];
  for (let k = 1; k <= czesci; k++) {
    const granica = (cel * k) / czesci;
    let poWierszu;
    if (granica <= razem) {
      let suma = 0; poWierszu = wiersze.length;
      for (let i = 0; i < wiersze.length; i++) { suma += wiersze[i]; if (suma >= granica) { poWierszu = i + 1; break; } }
    } else {
      // brakujące znaki najpierw dopełniają bieżący wiersz, a potem zajmują następne
      poWierszu = pelne.length + Math.ceil((ostatni + granica - razem) / srednio);
    }
    kreski.push({ czesc: k, poWierszu: Math.max(1, poWierszu), pewna: granica <= razem });
  }
  return kreski;
}

// Czystopis: tekst bez skreśleń, gotowy do przekazania dalej (na przykład do rozmowy z AI).
// Łączą się wiersze, które przerwał koniec wiersza maszyny przy ręcznym powrocie karetki: takie,
// w których pierwsze słowo następnego wiersza już by się nie zmieściło, oraz takie, które kończą
// się przeniesieniem wyrazu. Wiersz pisany z ręcznym powrotem zawsze mieści się w jednym wierszu
// kartki, bo klawisze blokują się na jego końcu. Dlatego koniec wiersza, który na kartce zajmuje
// kilka wierszy (pisanego z samoczynnym zawijaniem albo w trybie Modern), zawsze zostaje na miejscu,
// tak samo jak koniec postawiony przed końcem wiersza maszyny. Nagłówki, punkty list, cytaty i bloki
// kodu zostają w swoich wierszach. Ustawienie laczWiersze: false wyłącza łączenie w całości.
export function czystopis(tekst, { laczWiersze = true, kolumny = 62 } = {}) {
  const osobny = (w) => /^\s*(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|\|)/.test(w) || /^( {4,}|\t)\S/.test(w);
  // ile kolumn zajmuje ostatni wiersz na kartce i czy cały wiersz tekstu mieści się w jednym wierszu
  // kartki; skreślone znaki też zajmują miejsce
  const zajete = (surowy) => { const w = zawin(rozbierz(surowy), kolumny); return { kolumn: w[w.length - 1].length, jeden: w.length === 1 }; };
  const wyj = [];
  let akapit = null;      // składany akapit: { tekst, kolumn: zajęte kolumny jego ostatniego wiersza, jeden }
  let wKodzie = false;
  const zrzuc = () => { if (akapit) { wyj.push(akapit.tekst); akapit = null; } };
  const dolacz = (w, miejsce) => {
    const przeniesienie = akapit && /\p{L}-$/u.test(akapit.tekst);
    if (!akapit) akapit = { tekst: w };
    else if (!laczWiersze || !akapit.jeden) { zrzuc(); akapit = { tekst: w }; }
    // łącznik powtórzony na początku następnego wiersza („biało-” i „-czerwony”) należy do wyrazu
    else if (przeniesienie && /^-\p{L}/u.test(w)) akapit.tekst += w.slice(1);
    // przeniesienie wyrazu: „przy-” i „chodzi” dają „przychodzi”
    else if (przeniesienie && /^\p{Ll}/u.test(w)) akapit.tekst = akapit.tekst.slice(0, -1) + w;
    // wiersz był pełny: pierwsze słowo następnego już by się w nim nie zmieściło
    else if (akapit.kolumn + 1 + w.split(/\s/)[0].length > kolumny) akapit.tekst += ` ${w}`;
    else { zrzuc(); akapit = { tekst: w }; } // koniec wiersza postawiony celowo
    Object.assign(akapit, miejsce);
  };
  for (const surowy of tekst.split('\n')) {
    if (/^\s*(```|~~~)/.test(surowy)) { zrzuc(); wKodzie = !wKodzie; wyj.push(surowy); continue; }
    if (wKodzie) { wyj.push(surowy); continue; }
    if (!surowy.trim()) { zrzuc(); wyj.push(''); continue; }
    const w = surowy
      .replace(/~~.+?~~/g, '\u0000')
      .replace(/ ?(\u0000 ?)+(?=[.,;:!?])/g, '') // skreślenie przed znakiem przestankowym zabiera też odstęp
      .replace(/\u0000/g, '')
      .replace(/(\S)[ \t]{2,}/g, '$1 ')
      .replace(/[ \t]+$/, '');
    if (!w.trim()) { if (akapit) Object.assign(akapit, zajete(surowy)); continue; } // wiersz skreślony w całości znika
    if (osobny(w)) { zrzuc(); wyj.push(w); continue; }
    dolacz(w.trim(), zajete(surowy));
  }
  zrzuc();
  return `${wyj.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}
