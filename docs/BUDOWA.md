# Typewriting Simulator: budowa

Ten dokument jest dla osób, które chcą zajrzeć do kodu, coś w nim przestawić albo sprawdzić aplikację po zmianie. Używanie aplikacji opisuje [`PRZEWODNIK.md`](PRZEWODNIK.md), a instalację [`README.pl.md`](../README.pl.md).

Nazwy plików, pól ustawień i komentarze w kodzie są po polsku.

## Pliki

| Plik | Rola |
|---|---|
| `server.js` | Serwer lokalny bez paczek npm: podaje aplikację i czyta oraz zapisuje pliki `.md`. |
| `config.json` | Ustawienia osobiste: port, folder główny, szuflada i przeglądarka. Plik jest poza repozytorium, a jego wzorem jest `config.example.json`. Dawna nazwa pliku, `konfiguracja.json`, i dawne polskie nazwy pól działają nadal. |
| `stan.json` | Pamięć aplikacji: bieżący folder, ostatnio używane foldery, spis tekstów napisanych w aplikacji razem z typem każdego tekstu i liczba słów napisanych każdego dnia. Powstaje przy pierwszym zapisie. |
| `public/index.html`, `public/styl.css` | Kartka, wałek, pasek sterowania. |
| `public/js/app.js` | Pisanie po kartce, przesuw kartki, zapis, tryby. |
| `public/js/model.js` | Czyste funkcje tekstu: zawijanie wierszy, skreślanie i czystopis. |
| `public/js/dzwiek.js` | Wczytywanie i odtwarzanie próbek dźwięku. |
| `public/js/slownik.js` | Wszystkie napisy aplikacji w parach: po polsku i po angielsku. Korzysta z niego strona i serwer. |
| `public/js/jezyk.js` | Wybór języka strony i wstawianie napisów ze słownika. |
| `public/look/` | Kroje pisma z ich licencjami, kafel papieru, pas ze zdjęciem wałka, ikona aplikacji `ikona.png` i opis ich pochodzenia `ZRODLO.md`. |
| `public/sounds/` | Próbki dźwięków, ich spis `spis.json` i opis pochodzenia `ZRODLO.md`. |
| `tools/kroj/` | Narzędzia, które z odbitek maszynopisu budują krój Coslinum 52, i zapis jego powstawania `POCHODZENIE.md`. |
| `tools/look/`, `look-source/` | Skrypt przygotowujący wzory wyglądu, skrypt rysujący ikonę `ikona.py` i pliki źródłowe wzorów. |
| `tools/sound/`, `sound-source/` | Skrypty tnące nagranie na próbki i nagranie źródłowe maszyny (MP3, licencja CC0). |
| `tools/build-app.sh` | Skrypt budujący aplikację z własną ikoną na macOS. Dawna nazwa, `tools/zbuduj-aplikacje.sh`, uruchamia ten sam skrypt. |
| `tools/zrzut-ekranu.sh`, `docs/` | Skrypt robiący zrzuty ekranu do opisu aplikacji, same zrzuty i dokumenty. |
| `tools/test-*.mjs` | Trzy próby, opisane niżej. |

## Próby

Wszystkie trzy próby naraz uruchamia `npm test`.

- `node tools/test-modelu.mjs` sprawdza funkcje tekstu: zawijanie, skreślanie i czystopis.
- `node tools/test-serwera.mjs` sprawdza serwer na folderze tymczasowym: zakładanie, zapis i przenoszenie tekstu oraz zmianę folderu głównego.
- `node tools/test-jezyka.mjs` sprawdza słownik: obie wersje każdego napisu, klucze użyte w kodzie i to, czy wszystkie napisy strony pochodzą ze słownika.

Do prób bez dotykania prawdziwych tekstów serwer przyjmuje inny folder główny, inną szufladę, inny plik pamięci, inny plik ustawień i inny port (`--root`, `--texts`, `--state`, `--config`, `--port`). Folder główny podany w poleceniu nie zmienia się z panelu ustawień, więc próba tej zmiany wymaga własnego pliku ustawień (`--config`) bez `--root` i `--texts`. Samo `--texts` daje pracę w jednym folderze:

```bash
node server.js --port 4751 --texts /sciezka/do/folderu/probnego
```

Strona otwarta z dopiskiem `?diagnoza` w adresie sama wpisuje próbny tekst bez dźwięku, sprawdza próbki, czcionkę, układ kartki i zapis, a raport wypisuje w oknie serwera. Tak sprawdza się aplikację w przeglądarce, której nie da się obsłużyć z zewnątrz, na przykład w Safari. Zmienna środowiskowa `MASZYNOPIS_DZIEN` podstawia serwerowi inną datę i służy tylko do prób licznika słów dnia.

Serwer uruchomiony z ikony zapisuje swój dziennik w `~/Library/Logs/Typewriting Simulator/server.log`.

## Co da się przestawić

- **Układ kartki.** Stałe na początku `public/js/app.js` ustawiają szerokość wiersza, kolumnę dzwonka i liczbę wierszy na kartce, a tabela `UKLAD` proporcje kartki, marginesów, pisma i wałka.
- **Druk.** Wymiary wydruku ustawia tabela `DRUK` na początku `public/js/app.js`.
- **Kroje.** Listę krojów ustawia obiekt `CZCIONKI` na początku `public/js/app.js`. Pole `fala` każdego kroju mówi, jak nierówno znaki stoją w wierszu: 1 to pełna nierówność maszyny, 0 to równy wiersz. Dodawanie kroju opisuje [`KROJE.md`](KROJE.md).
- **Dźwięk.** Proporcje głośności między dźwiękami ustawia tabela `GLOSNOSCI` na początku `public/js/dzwiek.js`.
- **Foldery pomijane przy szukaniu.** Serwer pomija foldery techniczne, takie jak `node_modules`. Własne nazwy dopisuje się w polu `"skipped"` w `config.json`, na przykład `"skipped": ["archiwum"]`.
- **Napisy.** Nowy napis dopisuje się w `public/js/slownik.js` od razu w obu językach, czego pilnuje próba słownika.

## Dźwięk

Dźwięki to nagrania prawdziwej maszyny Olivetti Lettera 22, pocięte na pojedyncze próbki: 14 uderzeń liter, 5 spacji, dzwonek, 2 powroty karetki, wkręcanie kartki i pojedynczy ząbek zapadki. Leżą w `public/sounds/`, a ich pochodzenie, licencję i sposób cięcia opisuje `public/sounds/ZRODLO.md`. Aplikacja przy każdym uderzeniu losuje inną próbkę i lekko zmienia jej wysokość oraz głośność.

Żeby podmienić dźwięki na nagranie innej maszyny, wystarczy włożyć do `public/sounds/` własne pliki WAV i wpisać je do `spis.json`.

Dźwięku wyliczanego w kodzie aplikacja nie używa. Dwie takie wersje brzmiały sztucznie, pierwsza jak mały bębenek, druga jak łamanie patyków.

## Język

Strona bierze język z przeglądarki albo z pola „Język / Language” w ustawieniach. Dopisek `?lang=en` albo `?lang=pl` w adresie wymusza język na jedno otwarcie. Komunikaty serwera w oknie terminala idą za językiem systemu, a parametr `--language pl` albo pole `"language": "pl"` w `config.json` ustawia go na stałe.

## Pamięć i wersje

- Spis tekstów napisanych w aplikacji, typ każdego tekstu i liczbę słów napisanych każdego dnia trzyma `stan.json`. Słowa dnia liczy serwer przy każdym zapisie, więc wynik nie zależy od przeglądarki, a minione dni zostają w pamięci jako sama liczba.
- Typ tekstu jest zapamiętany w `stan.json`, a nie w pliku `.md`, i wędruje razem z tekstem przy przenoszeniu do innego folderu.
- Folder główny zmienia się w trakcie pracy serwera (`POST /api/korzen`). Serwer zapisuje wtedy plik ustawień, przelicza szufladę i kosz, porzuca spis folderów i przenosi pamięć: ścieżki w `stan.json` są zapisane względem folderu głównego, więc wpisy leżące w nowym folderze głównym dostają nowe ścieżki, a pozostałe przechodzą do pola `poza` z pełnymi ścieżkami. Pole `szuflady` pamięta, gdzie była szuflada przy każdym folderze głównym, który był już w użyciu. Systemowe okno wyboru folderu otwiera osobny proces (`POST /api/wybierz-folder`, tylko macOS).
- Strona sprawdza przy starcie wersję serwera. Jeżeli serwer jest starszy niż strona, zapis jest wstrzymany do ponownego uruchomienia serwera. Nowo uruchomiony serwer sam prosi starszą kopię o zakończenie i zajmuje jej miejsce.

## Pomysły na później

- Podmiana nagrania na oryginalny plik WAV z Freesound (wymaga konta) albo na nagranie innej maszyny.
- Licznik czasu pisania i cel w słowach.
