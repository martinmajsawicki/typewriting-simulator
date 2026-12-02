# Typefaces · Kroje pisma

**English** below · [Po polsku](#kroje-pisma-po-polsku)

![A sheet typed in Coslinum 52: uneven ink, slightly different impressions of the same letter](coslinum-52.jpg)

## The choices

The *Font* field in *Settings* offers five typefaces out of the box. Two come from font files in `public/look/`, three are system fonts. A sixth one, Olivetti Lettera 22, appears in the field once you add its file.

| Typeface | Where it comes from | In this repository | Licence |
|---|---|---|---|
| Coslinum 52 | made for this app from a 1952 typescript | yes, three files | Apache 2.0 |
| Olivetti Lettera 22 | “zai Olivetti Lettera 22 Typewriter” by Tomasz Skowroński | no, you add the file yourself | free for personal use only |
| Special Elite | by Brian J. Bonislawsky (Astigmatic), copied without changes | yes | Apache 2.0 |
| Courier, Courier New, PT Mono | fonts that come with macOS | system fonts | belong to the system |

A fresh installation types in Coslinum 52. The Olivetti Lettera 22 typeface also looks very good on the sheet, and we recommend it for private use. Its file is not part of the repository, so the choice appears in the *Font* field only after you add the file. To add it, download the archive from https://www.dafont.com/zai-olivetti-lettera-22-typewriter.font, put it in `look-source/` and run `python3 tools/look/przygotuj.py look-source public/look` (needs Python with Pillow and numpy).

## Coslinum 52

Coslinum 52 is the app's own typeface. Its letters are outlines of real typewriter impressions found in a 1952 typescript: minutes of the Municipal National Council in Koszalin, kept by the State Archive in Koszalin (unit 26/130/0/1/6) and published on szukajwarchiwach.gov.pl. Coslinum is the Latin name of Koszalin, and 52 is the year.

- **Three impressions of every character.** The typeface is three font files, `coslinum-52-a.ttf`, `-b.ttf` and `-c.ttf`, and each holds a different impression of every character. The app gives every typed character one of six small variations of ink and position, and that variation also picks the file. Two identical letters next to each other usually look slightly different, as they do on paper.
- **Character set.** 113 characters: the whole keyboard and all Polish letters, so texts in Polish and in English need no other font. Most characters are outlines of impressions. Characters missing from the scanned pages were assembled from parts of impressions of the same typewriter (for example capital letters with Polish marks, `Q`, `U`, brackets, `+ = * #`). Five characters with a complex drawing, `? ! & @ $`, are adapted from Special Elite. The en dash, em dash, typographic quotes and curly brackets show as the characters the machine had: hyphen, straight quote, round brackets.
- **Fixed width.** Every character is 0.488 of the type size wide, so a 62-character line fills the sheet exactly as with the Olivetti face.
- **Licence.** Apache 2.0. You may use, change and redistribute the typeface, also commercially, as long as the licence text and the notice travel with it and changes are marked. The files to keep together are the three fonts, `LICENCJA-coslinum-52.txt` and `NOTICE-coslinum-52.txt`, all in `public/look/`. The code of the app stays under MIT.
- **Using it outside the app.** Each file works as an ordinary font on its own. A web page that wants the three impressions declares three font families and switches between them per character, as `public/styl.css` does.

The full record of how the typeface was made, with dates, decisions, downloaded files and checksums, is in [`tools/kroj/POCHODZENIE.md`](../tools/kroj/POCHODZENIE.md) (in Polish).

### Rebuilding the font files

The tools are in `tools/kroj/` and need Python with numpy, scipy, OpenCV, shapely, fontTools and Pillow.

1. The eleven scanned pages (18 MB) are kept outside the repository. Download them from the unit's page, https://www.szukajwarchiwach.gov.pl/jednostka/-/jednostka/9860744, and put them in `look-source/prl-koszalin-1952/`. The file names and SHA-256 sums are listed in `POCHODZENIE.md`.
2. Read the pages. This cuts every character out of the scans and recognises it with the named samples stored in `tools/kroj/odbitki-wzorce.npz`:

```bash
python3 tools/kroj/odbitki.py czytaj look-source/prl-koszalin-1952/*.jpg
```

3. Build the three files into `public/look/`:

```bash
python3 tools/kroj/zbuduj_coslinum.py
```

## Special Elite

Special Elite is a typewriter face modelled by its author on the types of Smith Corona Special Elite and Remington Noiseless machines. The file `public/look/special-elite.ttf` is an unchanged copy, with its licence in `LICENCJA-special-elite.txt`. Its characters have different widths. On the sheet every character stands in the middle of a cell as wide as the letter M, so the 62-character line still works, and the type comes out smaller than with the other faces. In Modern mode lines do not hold an equal number of characters.

## Adding another typeface

1. Put the font file in `public/look/` and declare it with `@font-face` in `public/styl.css`.
2. Add an entry to the `CZCIONKI` object at the top of `public/js/app.js`: the font family, the weight, optionally the line spacing, and in `pliki` the family names that must load before the sheet is measured.
3. Add an `<option>` to the `czcionka` field in `public/index.html`.
4. Describe the source and the licence in `public/look/ZRODLO.md`.

---

# Kroje pisma po polsku

## Pozycje do wyboru

Pole „Czcionka” w ustawieniach ma od razu pięć krojów. Dwa pochodzą z plików w folderze `public/look/`, a trzy są czcionkami systemu. Szósty, Olivetti Lettera 22, pojawia się w polu po dodaniu jego pliku.

| Krój | Skąd pochodzi | W repozytorium | Licencja |
|---|---|---|---|
| Coslinum 52 | zrobiony dla tej aplikacji z maszynopisu z 1952 roku | tak, trzy pliki | Apache 2.0 |
| Olivetti Lettera 22 | „zai Olivetti Lettera 22 Typewriter” Tomasza Skowrońskiego | plik dodaje się samemu | za darmo tylko do użytku osobistego |
| Special Elite | autor Brian J. Bonislawsky (Astigmatic), kopia bez zmian | tak | Apache 2.0 |
| Courier, Courier New, PT Mono | czcionki dostarczane z macOS | czcionki systemu | należą do systemu |

Świeżo postawiona aplikacja pisze krojem Coslinum 52. Bardzo ładnie wypada również czcionka Olivetti Lettera 22, którą polecamy do prywatnego użytku. Jej pliku nie ma w repozytorium, więc pozycja pojawia się w polu „Czcionka” dopiero po dodaniu pliku. Żeby go dodać, pobierz paczkę ze strony https://www.dafont.com/zai-olivetti-lettera-22-typewriter.font, włóż ją do folderu `look-source/` i uruchom `python3 tools/look/przygotuj.py look-source public/look` (wymaga Pythona z bibliotekami Pillow i numpy).

## Coslinum 52

Coslinum 52 to własny krój aplikacji. Jego litery są obrysami prawdziwych odbić czcionek maszyny do pisania, zdjętymi z maszynopisu z 1952 roku: protokołów sesji Miejskiej Rady Narodowej w Koszalinie, które przechowuje Archiwum Państwowe w Koszalinie (jednostka 26/130/0/1/6) i udostępnia serwis szukajwarchiwach.gov.pl. Coslinum to łacińska nazwa Koszalina, a 52 to rok protokołu.

- **Trzy odbicia każdego znaku.** Krój składa się z trzech plików, `coslinum-52-a.ttf`, `-b.ttf` i `-c.ttf`, a każdy zawiera inne odbicie każdego znaku. Aplikacja nadaje każdemu wpisanemu znakowi jedną z sześciu drobnych odmian tuszu i położenia, a ta odmiana wybiera też plik. Dwie takie same litery obok siebie zwykle trochę się różnią, tak jak na papierze. W trybie Modern tekst leży w zwykłym polu edycji, więc wszystkie znaki pochodzą tam z pierwszego pliku.
- **Zestaw znaków.** 113 znaków, czyli cała klawiatura i wszystkie polskie litery, więc tekst po polsku i po angielsku obywa się bez innej czcionki. Większość znaków to obrysy odbić. Znaki, których na pobranych stronach nie ma, są złożone z części odbić tej samej maszyny, na przykład wielkie litery z polskimi znakami, `Q`, `U`, nawiasy i `+ = * #`. Pięć znaków o złożonym rysunku, `? ! & @ $`, pochodzi z kroju Special Elite i jest dopasowanych do wielkości i grubości kresek tego pisma. Półpauza, pauza, cudzysłowy drukarskie i nawiasy klamrowe pokazują się znakami, które miała maszyna: łącznikiem, prostym cudzysłowem i nawiasami okrągłymi.
- **Stała szerokość.** Każdy znak ma szerokość 0,488 wielkości pisma, więc wiersz 62 znaków wypełnia kartkę tak samo jak przy kroju Olivetti.
- **Licencja.** Apache 2.0. Krój wolno używać, zmieniać i rozdawać dalej, także odpłatnie, pod warunkiem że idzie z nim tekst licencji i nota oraz że zmiany są zaznaczone. Razem trzyma się trzy pliki czcionek, `LICENCJA-coslinum-52.txt` i `NOTICE-coslinum-52.txt`; wszystkie leżą w `public/look/`. Kod aplikacji pozostaje na licencji MIT.
- **Użycie poza aplikacją.** Każdy z trzech plików działa osobno jak zwykła czcionka. Strona, która chce pokazać trzy odbicia, deklaruje trzy rodziny czcionek i przełącza je znak po znaku, tak jak robi to `public/styl.css`.

Pełny zapis powstawania kroju, z datami, decyzjami, pobranymi plikami i sumami kontrolnymi, jest w [`tools/kroj/POCHODZENIE.md`](../tools/kroj/POCHODZENIE.md).

### Jak z odbitek powstają litery

Strona maszynopisu jest siatką o stałym kroku, bo maszyna stawia dziesięć znaków na cal. Program znajduje na skanie wiersze i krok znaku, wycina pole każdego znaku i łączy podobne odbicia w grupy. Każda grupa dostała nazwę znaku po obejrzeniu jej uśrednionego obrazu, a nazwane wzorce leżą w `tools/kroj/odbitki-wzorce.npz`. Na jedenastu stronach jest około 20 000 odbić. Dla każdego znaku program wybiera trzy odbicia pełne, mocne i możliwie różne od siebie, obrysowuje ich brzeg i zapisuje jako kontur znaku w pliku czcionki. Miary liczbowe pliku (jednostki, szerokość znaku, linie pisma) są takie same jak w kroju Olivetti, dzięki czemu kartka układa się jednakowo przy obu krojach.

### Ponowne zbudowanie plików kroju

Narzędzia leżą w `tools/kroj/` i wymagają Pythona z bibliotekami numpy, scipy, OpenCV, shapely, fontTools i Pillow.

1. Jedenaście skanów stron (18 MB) leży poza repozytorium. Pobiera się je ze strony jednostki, https://www.szukajwarchiwach.gov.pl/jednostka/-/jednostka/9860744, i wkłada do `look-source/prl-koszalin-1952/`. Nazwy plików i sumy SHA-256 podaje `POCHODZENIE.md`.
2. Odczytanie stron. Program wycina każdy znak ze skanów i rozpoznaje go według nazwanych wzorców:

```bash
python3 tools/kroj/odbitki.py czytaj look-source/prl-koszalin-1952/*.jpg
```

3. Budowa trzech plików w `public/look/`:

```bash
python3 tools/kroj/zbuduj_coslinum.py
```

Pozostałe pliki w `tools/kroj/` to przepisy na znaki składane z części (`rekonstrukcje.py`), zapis pliku czcionki (`kroj.py`), pliki z nazwami grup odbić (`odbitki-etykiety-*.json`) i skrypty robiące strony próbne (`proba*.py`, `pomiar.py`, `podglad.py`). Folder `proba-1/` zachowuje pierwszą próbę, w której litery były rysowane w kodzie.

## Special Elite

Special Elite to krój maszynowy, który autor wzorował na czcionkach maszyn Smith Corona Special Elite i Remington Noiseless. Plik `public/look/special-elite.ttf` jest kopią bez zmian, a jego licencja leży w `LICENCJA-special-elite.txt`. Znaki tego kroju mają różną szerokość. Na kartce każdy znak stoi na środku pola o szerokości litery M, więc wiersz 62 znaków działa dalej, a pismo wychodzi mniejsze niż przy pozostałych krojach. W trybie Modern wiersze nie mają równej liczby znaków.

## Dodanie kolejnego kroju

1. Plik czcionki trafia do `public/look/`, a jego deklaracja `@font-face` do `public/styl.css`.
2. Obiekt `CZCIONKI` na początku `public/js/app.js` dostaje nowy wpis: rodzinę czcionek, grubość, w razie potrzeby interlinię, a w polu `pliki` nazwy rodzin, które muszą się wczytać przed pomiarem kartki.
3. Pole `czcionka` w `public/index.html` dostaje nową pozycję `<option>`.
4. Pochodzenie i licencję opisuje się w `public/look/ZRODLO.md`.
