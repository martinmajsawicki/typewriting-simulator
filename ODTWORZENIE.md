# Odtworzenie aplikacji Typewriting Simulator na innym komputerze

Ten plik opisuje, jak postawić aplikację od zera na innym sprzęcie, także spoza Apple, i co przy tym zależy od systemu. Instalację krok po kroku zawiera `README.pl.md`, a opis plików `docs/BUDOWA.md`.

## Co jest potrzebne

- Node.js w wersji 18 lub nowszej. Aplikacja nie ma żadnych paczek npm, więc nie wymaga instalacji zależności.
- Dowolna współczesna przeglądarka. Pole `browser` w pliku `config.json` wskazuje program, w którym otwiera się aplikacja. Puste pole oznacza domyślną przeglądarkę systemu.
- Folder aplikacji skopiowany w całości albo pobrany z repozytorium.

## Kroki

1. Skopiuj folder aplikacji w dowolne miejsce.
2. Skopiuj `config.example.json` pod nazwą `config.json` i wpisz własne foldery. Pole `root` wskazuje folder główny, wewnątrz którego wybiera się foldery projektów, a pole `textsFolder` szufladę na teksty bez projektu (musi leżeć w folderze głównym). Ścieżka może być pełna, liczona od folderu aplikacji albo zaczynać się od `~/`. Bez pliku ustawień aplikacja pisze do folderu `texts/` obok kodu. Folder główny można też wybrać po uruchomieniu, w panelu ustawień, i wtedy aplikacja sama zapisuje plik `config.json`.
3. Uruchom aplikację:
   - macOS: polecenie `tools/build-app.sh` buduje ikonę `~/Applications/Typewriting Simulator.app`, którą potem uruchamia się jak każdy program. Aplikacja dostaje ikonę z pliku `public/look/ikona.png`. Ikona pamięta ścieżkę folderu aplikacji, więc po przeniesieniu folderu trzeba ją zbudować ponownie. Zamiast ikony działa też dwuklik pliku `Typewriting Simulator.command` w Finderze; jeżeli system nie pozwala go uruchomić, nadaj mu prawo wykonywania poleceniem `chmod +x "Typewriting Simulator.command"`.
   - Windows i Linux: w terminalu, w folderze aplikacji, polecenie `node server.js --window`.
4. Aplikacja otwiera się pod adresem `http://localhost:4750`. Port zmienia pole `port` w `config.json`.

## Rzeczy zależne od systemu

- **Czcionki.** Kroje Coslinum 52 i Special Elite są plikami w folderze `public/look/`, należą do repozytorium i działają na każdym systemie. Coslinum 52 jest krojem domyślnym, więc świeżo postawiona aplikacja pisze nim od razu. Krój Olivetti Lettera 22 też jest plikiem w tym folderze, ale jego licencja pozwala tylko na użytek osobisty, więc repozytorium go nie zawiera. Kopiuje się razem z folderem aplikacji, a po pobraniu samego repozytorium dodaje się go według `public/look/ZRODLO.md`. Pozycja tego kroju pojawia się w ustawieniach dopiero wtedy, gdy plik jest na miejscu. Pozostałe trzy czcionki z listy (Courier, Courier New i PT Mono) są częścią macOS. Na Windows jest z nich Courier New, a na Linuksie zwykle żadna, więc po ich wybraniu przeglądarka weźmie domyślną czcionkę o stałej szerokości. Aplikacja mierzy szerokość znaku przy starcie, dlatego układ kartki pozostaje poprawny przy każdej czcionce o stałej szerokości. Listę czcionek ustawia obiekt `CZCIONKI` na początku `public/js/app.js`. Ponowne zbudowanie kroju Coslinum 52 ze skanów wymaga Pythona z bibliotekami numpy, scipy, OpenCV, shapely, fontTools i Pillow, a kroki opisuje `docs/KROJE.md`.
- **Wygląd.** Papier i wałek to pliki z folderu `public/look/`. Ich ponowne przygotowanie ze źródeł wymaga Pythona z bibliotekami Pillow i numpy, a polecenie podaje `public/look/ZRODLO.md`.
- **Dźwięk.** To pliki WAV z folderu `public/sounds/`, kopiowane razem z aplikacją, więc do pisania nie trzeba niczego doinstalowywać. Ponowne pocięcie nagrania na próbki wymaga programu ffmpeg oraz Pythona z bibliotekami numpy i scipy, a kroki opisuje `public/sounds/ZRODLO.md`.
- **Ustawienia.** Wybór dźwięku, głośności, powrotu karetki, pełnego ekranu, czcionki, języka, tempa czytania i włączników widoku przeglądarka pamięta osobno dla każdego komputera i portu.
- **Język.** Strona bierze język z przeglądarki (polski albo angielski), a serwer z systemu. Oba da się ustawić na stałe: stronę w panelu ustawień, serwer polem `"language"` w `config.json`. Okna z błędem przy uruchamianiu z ikony wybierają język przy każdym uruchomieniu, ale są wpisane w ikonę w chwili jej budowania, więc po zmianie skryptu `tools/build-app.sh` ikonę trzeba zbudować ponownie.
- **Ikona aplikacji.** Plik `public/look/ikona.png` kopiuje się razem z aplikacją. Zestaw wielkości `.icns` robią z niego narzędzia macOS (`sips`, `iconutil`) w skrypcie `tools/build-app.sh`. Ponowne narysowanie ikony skryptem `tools/look/ikona.py` wymaga Pythona z bibliotekami Pillow i numpy.
- **Pamięć aplikacji.** Plik `stan.json` w folderze aplikacji trzyma bieżący folder, ostatnio używane foldery i spis tekstów napisanych w aplikacji. Ścieżki są w nim zapisane względem folderu głównego, a sam folder główny jest zapisany obok. Po zmianie folderu głównego wpisy o tekstach, które leżą także w nowym folderze głównym, dostają nowe ścieżki, a pozostałe czekają w tym samym pliku z pełnymi ścieżkami i wracają do spisu, gdy folder główny znowu je obejmie. Bez tego pliku aplikacja działa, ale lista tekstów w folderach projektów zaczyna się od zera (same pliki zostają na dysku).

## Sekrety

Aplikacja nie używa żadnych kluczy ani haseł i z niczym się nie łączy przez sieć.
