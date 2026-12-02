# Skąd są wzory wyglądu

Wygląd aplikacji opiera się na trzech prawdziwych wzorach. Pliki źródłowe w niezmienionej postaci leżą w folderze `look-source/`, a pliki używane przez aplikację w tym folderze.

## Krój pisma: `olivetti-lettera-22.ttf`

- Krój: „zai Olivetti Lettera 22 Typewriter”, wersja 1.2 z 17 września 2024, autor Tomasz Skowroński.
- Adres: https://www.dafont.com/zai-olivetti-lettera-22-typewriter.font
- Licencja według pliku `Licence.txt` z paczki: „This font is free only for personal use”. Krój wolno więc używać w prywatnej aplikacji. Przed udostępnieniem aplikacji publicznie albo użyciem zarobkowym trzeba uzyskać licencję od autora albo usunąć ten plik.
- Pobrana paczka: `look-source/zai_olivetti_lettera_22_typewriter.zip` (1,1 MB), pobrana 30 listopada 2026.
- Krój ma stałą szerokość znaku (0,488 wielkości pisma) i komplet polskich liter.

## Krój pisma Coslinum 52: `coslinum-52-a.ttf`, `coslinum-52-b.ttf`, `coslinum-52-c.ttf`

- Litery pochodzą z odbitek jednego maszynopisu: protokołów sesji Miejskiej Rady Narodowej w Koszalinie z 1952 roku (Archiwum Państwowe w Koszalinie, jednostka 26/130/0/1/6, https://www.szukajwarchiwach.gov.pl/jednostka/-/jednostka/9860744). Coslinum to łacińska nazwa Koszalina.
- Jedenaście pobranych stron ma swoje miejsce w `look-source/prl-koszalin-1952/`, obok opisu warunków wykorzystania skanów. Same skany (18 MB) są poza repozytorium; pobiera się je ze strony jednostki, a ich nazwy i sumy kontrolne podaje `tools/kroj/POCHODZENIE.md`.
- Trzy pliki zawierają trzy różne odbicia każdego znaku. Aplikacja wybiera plik według odmiany odbicia, którą nadaje każdemu znakowi, więc takie same litery obok siebie zwykle się różnią.
- Krój ma wszystkie znaki z klawiatury i polskie litery (113 znaków), więc aplikacja nie korzysta przy nim ze znaków innej czcionki. Większość znaków to obrysy prawdziwych odbić. Znaki, których na pobranych stronach nie ma, są zbudowane z części odbić tej samej maszyny: wielkie litery z polskimi znakami, `ź`, `q` i apostrof, a także `Q`, `U`, `X`, pytajnik, wykrzyknik, średnik, nawiasy i symbole takie jak `+ = * # % & @`. Przepis na każdy taki znak jest w `tools/kroj/rekonstrukcje.py`. Pięć znaków o złożonym rysunku (`?`, `!`, `&`, `@`, `$`) pochodzi z kroju Special Elite Briana J. Bonislawsky'ego (Astigmatic), dopasowanego do wielkości i grubości kresek tego pisma. Special Elite jest na licencji Apache 2.0, której tekst leży w `LICENCJA-special-elite.txt`; plik źródłowy jest w `look-source/special-elite/`. Półpauza, pauza, cudzysłowy drukarskie i nawiasy klamrowe pokazują się znakami maszyny: łącznikiem, prostym cudzysłowem i nawiasami okrągłymi.
- Krój ma stałą szerokość znaku (0,488 wielkości pisma), taką samą jak krój opisany wyżej.
- Licencja: Apache 2.0, czyli krój wolno używać, zmieniać i rozdawać dalej, także odpłatnie, pod warunkiem dołączenia tekstu licencji i noty oraz zaznaczenia zmian. Tekst licencji leży w `LICENCJA-coslinum-52.txt`, a nota o prawach i pochodzeniu w `NOTICE-coslinum-52.txt`; oba pliki rozdaje się razem z czcionkami. Ta sama informacja jest zapisana w plikach czcionek. Kod aplikacji pozostaje na licencji MIT.
- Pliki buduje `python3 tools/kroj/zbuduj_coslinum.py` po odczytaniu stron poleceniem `python3 tools/kroj/odbitki.py czytaj look-source/prl-koszalin-1952/*.jpg` (Python z bibliotekami numpy, scipy, OpenCV, shapely i fontTools). Cały przebieg pracy, z datami pobrań i sumami kontrolnymi, opisuje `tools/kroj/POCHODZENIE.md`.

## Krój pisma Special Elite: `special-elite.ttf`

- Krój: „Special Elite”, wersja 1.001, autor Brian J. Bonislawsky (Astigmatic). Autor wzorował go na czcionkach maszyn Smith Corona Special Elite i Remington Noiseless.
- Adres: https://github.com/google/fonts/tree/main/apache/specialelite
- Licencja: Apache 2.0, czyli wolno używać, zmieniać i rozdawać dalej, także odpłatnie, pod warunkiem dołączenia tekstu licencji i zaznaczenia zmian. Tekst licencji leży w `LICENCJA-special-elite.txt`.
- Pobrany plik: `look-source/special-elite/SpecialElite-Regular.ttf` (166 180 bajtów), pobrany 2 grudnia 2026. Plik w tym folderze jest jego kopią bez zmian.
- Krój ma komplet polskich liter. Jego znaki mają różną szerokość, więc na kartce każdy stoi na środku pola o szerokości litery M, a w trybie Modern wiersze nie mają równej liczby znaków.

## Papier: `papier.jpg`

- Wzór: „Paper 001” z serwisu ambientCG.
- Adres: https://ambientcg.com/view?id=Paper001
- Licencja: Creative Commons CC0 1.0, czyli wolno kopiować i przerabiać bez podawania autora.
- Pobrana paczka: `Paper001_2K-JPG.zip` (16 MB). Z paczki zachowany jest tylko obraz koloru, `look-source/Paper001_2K-JPG_Color.jpg` (2048 × 1201 px).
- Obraz powtarza się bez widocznego szwu. Arkusz stylów nakłada go na ciepły kolor tła kartki.

## Wałek: `walek.png`

- Zdjęcie: „Particolare Olivetti Lettera 22.JPG”, autor Pava, 9 października 2011, maszyna z muzeum Triennale Design Museum.
- Adres: https://commons.wikimedia.org/wiki/File:Particolare_Olivetti_Lettera_22.JPG
- Licencja: Creative Commons Uznanie autorstwa, Na tych samych warunkach 3.0 Włochy (CC BY-SA 3.0 IT), https://creativecommons.org/licenses/by-sa/3.0/it/deed.pl
- Plik źródłowy: `look-source/Particolare_Olivetti_Lettera_22.JPG` (4000 × 3000 px, 2,5 MB).
- Zmiany względem oryginału: zdjęcie obrócone o 1,57 stopnia, żeby pręt leżał poziomo; wycięty pas z prętem dociskowym, dwiema rolkami i górną częścią wałka; z wałka usunięty trójkątny znacznik i drobne elementy leżące przed nim (zastąpione sąsiednim fragmentem wałka); obszar nad prętem zrobiony przezroczysty.
- Plik `walek.png` jest utworem zależnym, więc podlega tej samej licencji CC BY-SA 3.0 IT i przy dalszym udostępnianiu wymaga podania autora zdjęcia.

## Ikona aplikacji: `ikona.png`

- Ikona pokazuje czerwony klawisz maszyny z jasną literą T na lakierze obudowy. To ten sam czerwony klawisz, który w pasku aplikacji oznacza wybrany tryb.
- Ikonę rysuje skrypt `tools/look/ikona.py` z samych prostych kształtów: zaokrąglonych prostokątów, przejść kolorów i cieni. Litera T to dwie belki. Skrypt nie używa żadnego zdjęcia ani kroju pisma, więc daje ten sam obraz na każdym komputerze z Pythonem i bibliotekami Pillow i numpy.
- Kolory są te same co w pasku: lakier `#b3b8a2`, czerwień `#a8261b` i jasny znak `#f0f6f2`.
- Obok dużej ikony skrypt zapisuje małą, `ikona-karta.png` (64 px), którą przeglądarka pokazuje na karcie z aplikacją.
- Poziomy logotyp `docs/logo.png` rysuje skrypt `tools/look/logotyp.py`: ikona, a obok czarna tabliczka z nazwą, przykręcona do podkładki w kolorze lakieru. Napis jest w kroju Futura, a na systemie bez tego kroju w dołączonym Special Elite.
- Ikona i logotyp są własnymi rysunkami i podlegają licencji kodu aplikacji.
- Skrypt `tools/zbuduj-aplikacje.sh` zamienia ten plik na zestaw wielkości `.icns` i wkłada go do budowanej aplikacji.

```bash
python3 tools/look/ikona.py public/look/ikona.png
python3 tools/look/logotyp.py public/look/ikona.png docs/logo.png
```

## Kolory paska i klawiszy

Pasek sterowania nie używa żadnego zdjęcia. Jego kolory są zmierzone na dwóch zdjęciach Olivetti Lettera 22 z Wikimedia Commons, oba w domenie publicznej (autor Matrobriva): https://commons.wikimedia.org/wiki/File:Lettera_22_2.JPG i https://commons.wikimedia.org/wiki/File:Lettera22_1.jpg

- Lakier obudowy: `#b3b8a2`.
- Klawisz: oświetlony wierzch `#3d4a56`, środek `#2b3640`, ciemny przód `#0d1016`, znak `#f0f6f2`.
- Jedyny czerwony klawisz: `#a8261b`.
- Panele: ten sam lakier, druk `#20241d`, czarna tabliczka pod nazwą grupy i pod zaznaczoną pozycją `#15181c`, jasne wnętrze pól `#dfe3d2`.

Kształt klawisza jest wzorowany na belce spacji. Napisy na klawiszach są w kroju Futura, który jest częścią macOS; na innych systemach wyświetla się czcionka systemowa. Wartości kolorów leżą na początku pliku `public/styl.css`.

## Odtworzenie plików

Skrypt wymaga Pythona z bibliotekami Pillow i numpy. Polecenie uruchamia się w folderze aplikacji:

```bash
python3 tools/look/przygotuj.py look-source public/look
```

Współrzędne cięcia zdjęcia są wpisane na początku skryptu i dotyczą tego konkretnego zdjęcia. Proporcje pliku `walek.png` (szerokość do wysokości) są też wpisane w tabeli `UKLAD` w `public/js/app.js`, więc po zmianie wysokości pasa trzeba poprawić oba miejsca.
