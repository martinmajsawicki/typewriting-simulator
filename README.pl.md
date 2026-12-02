<p align="center"><img src="docs/logo.png" alt="Typewriting Simulator" width="640"></p>

# Typewriting Simulator

> Aplikacja do pisania, która wygląda i działa jak maszyna do pisania, tylko że na ekranie. Wymusza wolniejsze pisanie z namysłem oraz wspomaga koncentrację. Czcionki wyglądają klasycznie i masz wrażenie pisania starą maszyną na ładnym papierze, co daje przyjemność z komponowania tekstu.

**Po polsku** · [English](README.md)

![Kartka z polskim tekstem pisanym krojem Coslinum 52, wysuwająca się zza wałka maszyny](docs/screenshot-pl.jpg)

## Od autora

Jestem dziennikarzem i interesuję się sztuczną inteligencją. Sprawdzam na sobie, jak jej używanie zmienia naszą pracę umysłową.

Od jakiegoś czasu próbuję radzić sobie z przesytem bodźców, z tym, że tak wiele rzeczy nas rozprasza. Na początku mojej kariery zawodowej ludzie pisali jeszcze na maszynach do pisania i ja też się na takiej uczyłem. Przyszło mi do głowy, że pisanie na maszynie daje ten rodzaj skupienia, którego bardzo potrzebujemy. Obsługa maszyny spowalnia pisanie i każe bardziej skupić się na tekście. Komponowanie tekstu znów staje się też doświadczeniem estetycznym.

Jeszcze nie wiem, jak będę używał tej aplikacji. Może do pierwszych wersji tekstu, które potem większość z nas opracuje z pomocą AI. A może odwrotnie: najpierw zbieramy mnóstwo myśli, a kiedy mamy już obraz sytuacji, opracowujemy go na maszynie.

Zapraszam do używania. Komentarze proszę pisać na adres marcin.sawicki@rewolucjaai.com.

Marcin Sawicki

## Co to jest

Typewriting Simulator to mała aplikacja, która działa na twoim komputerze i otwiera się w przeglądarce. Piszesz na kartce wkręconej w maszynę, każdy klawisz ma swój dźwięk, a tekst jest przez cały czas zwykłym plikiem `.md` na dysku. Po napisaniu otworzysz go w dowolnym edytorze albo przekażesz do dalszej pracy z AI.

- **Dwa tryby.** Classic to klasyczna maszyna, na której pisze się tylko do przodu. Modern to nowoczesne pisanie i poprawianie na tym samym papierze, tym samym krojem i z tym samym dźwiękiem.
- **Dźwięk** pochodzi z nagrania prawdziwej Olivetti Lettera 22, razem z dzwonkiem przed końcem wiersza i powrotem karetki.
- **Pismo** to Coslinum 52, krój zrobiony dla tej aplikacji z odbitek maszynopisu z 1952 roku. W ustawieniach czekają cztery inne kroje.
- **Druk** daje maszynopis czarno na białym, po 30 wierszy na stronie.
- **Wszystko zostaje na twoim komputerze.** Aplikacja działa bez konta, bez haseł i bez połączenia z internetem.

## Instalacja

Potrzebujesz [Node.js](https://nodejs.org) w wersji 18 lub nowszej i współczesnej przeglądarki. Aplikacja nie ma żadnych paczek do doinstalowania. Powstała i jest używana na macOS z Safari, a na Windows i na Linuksie uruchamia się tym samym poleceniem.

```bash
git clone https://github.com/martinmajsawicki/typewriting-simulator.git
cd typewriting-simulator
node server.js --window
```

Kto nie używa Gita, pobiera kod przyciskiem „Code”, a potem „Download ZIP” na stronie repozytorium, rozpakowuje go i uruchamia trzecie polecenie w rozpakowanym folderze.

Polecenie uruchamia serwer pod adresem `http://localhost:4750` i otwiera aplikację w przeglądarce. Na ekranie jest kartka nad wałkiem maszyny. Po kilku pierwszych słowach w folderze `texts/` obok kodu powstaje plik z twoim tekstem.

### Instalacja z pomocą AI

Repozytorium można dać swojemu asystentowi AI i to jest całkiem dobry sposób instalacji. Asystent, który może wykonywać polecenia na twoim komputerze (na przykład Claude Code, Codex albo Gemini CLI), zrobi wszystko sam. Czat bez takiego dostępu (ChatGPT, Claude albo Gemini w przeglądarce) poprowadzi cię krok po kroku; jeżeli nie otworzy adresu repozytorium, wklej mu ten opis. Polecenie dla asystenta:

```text
Zainstaluj na tym komputerze aplikację Typewriting Simulator z repozytorium
https://github.com/martinmajsawicki/typewriting-simulator. Najpierw przeczytaj
README.pl.md. Sprawdź, czy jest Node.js w wersji 18 lub nowszej, pobierz
repozytorium, uruchom „node server.js --window” i potwierdź, że strona
http://localhost:4750 pokazuje kartkę. Na macOS zbuduj też ikonę poleceniem
tools/build-app.sh. Potem zapytaj mnie, w jakim folderze trzymam
swoje teksty, i wpisz go do pliku config.json. Na koniec powiedz mi,
jak uruchomić aplikację następnym razem.
```

### Ikona na macOS

```bash
tools/build-app.sh
```

Powstaje `~/Applications/Typewriting Simulator.app` z własną ikoną. Otwiera się ją ze Spotlighta albo z Launchpada i można ją przeciągnąć do Docka. Serwer startuje wtedy w tle, bez okna terminala, a folder upuszczony na ikonę otwiera czystą kartkę w tym folderze.

### Własne foldery

Bez ustawień aplikacja niczego nie zakłada poza własnym folderem i pisze do `texts/`. Żeby pisać do swoich folderów, otwórz „Ustawienia” i naciśnij „Zmień…” w części „Folder główny”. Na Macu otwiera się systemowe okno wyboru folderu, a na innych systemach wpisujesz pełną ścieżkę folderu. Folder główny to ten, wewnątrz którego wybierasz foldery projektów, na przykład `~/Documents`, i poza nim aplikacja niczego nie zapisuje. Teksty bez projektu trafiają do szuflady, czyli do folderu `Typewriting Simulator` w folderze głównym.

Aplikacja zapisuje ten wybór w pliku `config.json` we własnym folderze. Ten plik można też napisać ręcznie: skopiuj `config.example.json` pod nazwą `config.json` i wpisz własne ścieżki. Ścieżka może być pełna, liczona od folderu aplikacji albo zaczynać się od `~/`, czyli od folderu domowego.

- `root` to folder główny.
- `textsFolder` to szuflada na teksty bez projektu. Musi leżeć w folderze głównym.
- `browser` to program, w którym otwiera się aplikacja, na przykład `"Safari"`. Pusta wartość oznacza domyślną przeglądarkę systemu.
- `port` to port serwera lokalnego.

## Pierwsza kartka

1. Zacznij pisać. Pasek sterowania i kursor myszy znikają, a przeglądarka przechodzi na pełny ekran. Esc wraca do okna.
2. Pomyłkę skreśl klawiszem Backspace. Znak zostaje na kartce przebity literą x, tak jak na maszynie.
3. Siedem znaków przed końcem wiersza dzwoni dzwonek. Dokończ słowo albo przenieś je łącznikiem i naciśnij Enter, żeby przestawić karetkę.
4. Rusz myszą, żeby wrócił pasek sterowania. Są na nim teksty, nowa kartka, folder, przełącznik „Classic” i „Modern”, czystopis i ustawienia.
5. Gdy skończysz, przycisk „Czystopis” skopiuje do schowka tekst bez skreśleń, z wierszami złożonymi z powrotem w akapity.

![Ta sama kartka z paskiem sterowania nad nią: ciemne wypukłe klawisze na lakierze, a wybrany tryb jako jedyny czerwony klawisz](docs/screenshot-bar-pl.jpg)

## Dokumenty

- [`docs/PRZEWODNIK.md`](docs/PRZEWODNIK.md): jak używać aplikacji, czyli tryby, foldery i pliki, ustawienia, druk i ochrona tekstu.
- [`docs/KROJE.md`](docs/KROJE.md): kroje pisma, opis kroju Coslinum 52 i dodawanie kolejnych.
- [`docs/BUDOWA.md`](docs/BUDOWA.md): z jakich plików składa się aplikacja, jak ją sprawdzać i co da się w niej przestawić.
- [`ODTWORZENIE.md`](ODTWORZENIE.md): postawienie aplikacji na innym komputerze.
- [`tools/kroj/POCHODZENIE.md`](tools/kroj/POCHODZENIE.md): zapis powstawania kroju Coslinum 52, ze źródłami, datami i sumami kontrolnymi.
- [`public/look/ZRODLO.md`](public/look/ZRODLO.md) i [`public/sounds/ZRODLO.md`](public/sounds/ZRODLO.md): pochodzenie i licencje wzorów wyglądu oraz dźwięku.

## Licencje

- **Kod:** licencja MIT, której treść zawiera plik `LICENSE`.
- **Kroje Coslinum 52 i Special Elite:** licencja Apache 2.0. Teksty licencji i nota leżą obok plików czcionek w `public/look/`. Pięć znaków kroju Coslinum 52 (`? ! & @ $`) pochodzi z kroju Special Elite Briana J. Bonislawsky'ego (Astigmatic).
- **Krój Olivetti Lettera 22:** bardzo ładnie wypada również ta czcionka, którą polecamy do prywatnego użytku. Jej autor, Tomasz Skowroński, udostępnia ją za darmo tylko do użytku osobistego, więc pliku nie ma w repozytorium. Dodanie go opisuje `docs/KROJE.md`.
- **Dźwięk:** nagranie maszyny Olivetti Lettera 22, autor keithpeter, serwis Freesound, licencja CC0.
- **Papier:** wzór „Paper 001” z serwisu ambientCG, licencja CC0.
- **Wałek:** przeróbka zdjęcia „Particolare Olivetti Lettera 22”, autor Pava, Wikimedia Commons, licencja CC BY-SA 3.0 IT. Plik `public/look/walek.png` podlega tej samej licencji.
- **Ikona:** własny rysunek aplikacji, czerwony klawisz maszyny z literą T. Rysuje go skrypt `tools/look/ikona.py` z prostych kształtów i obejmuje go licencja kodu.

Aplikacja powstała z pomocą Claude Code, według pomysłu i pod kierunkiem autora.

Autor: Marcin Sawicki. [Obserwuj mnie na LinkedInie](https://www.linkedin.com/in/msawicki/).
