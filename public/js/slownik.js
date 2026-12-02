// Wszystkie napisy Maszynopisu w dwóch językach: [po polsku, po angielsku]. Z tego jednego
// pliku korzysta strona (przez jezyk.js) i serwer (błędy oraz komunikaty w oknie terminala),
// dlatego nie ma tu niczego, co wymaga przeglądarki. Miejsca na dane mają postać {nazwa}.
// Nowy napis dopisuje się od razu w obu językach; pilnuje tego tools/test-jezyka.mjs.

export const JEZYKI = ['pl', 'en'];

export const NAPISY = {
  // ---------- pasek sterowania
  'pasek.teksty': ['Teksty', 'Texts'],
  'pasek.nowa': ['Nowa kartka', 'New sheet'],
  'pasek.wyrzuc': ['Wyrzuć kartkę', 'Throw away'],
  'pasek.wyrzuc-opis': [
    'Wyrzuca do kosza kartkę, którą widać. Kosz to folder „wyrzucone” w szufladzie i aplikacja niczego z niego nie usuwa.',
    'Throws the sheet you see into the basket. The basket is the folder “wyrzucone” in the drawer, and the app never deletes anything from it.',
  ],
  'pasek.tryb': ['Tryb pisania', 'Writing mode'],
  // nazwy obu trybów są po angielsku także w polskiej wersji
  'pasek.maszyna': ['Classic', 'Classic'],
  'pasek.maszyna-opis': ['Klasyczna maszyna: piszesz tylko do przodu, Backspace skreśla, a Enter przestawia karetkę.', 'A classic typewriter: you type forward only, Backspace strikes out and Enter returns the carriage.'],
  'pasek.korekta': ['Modern', 'Modern'],
  'pasek.korekta-opis': ['Nowoczesne pisanie: wiersz zawija się sam, a tekst poprawiasz jak w zwykłym edytorze.', 'Modern writing: lines wrap by themselves and you edit the text as in any editor.'],
  'pasek.drukuj': ['Drukuj', 'Print'],
  'pasek.drukuj-opis': ['Drukuje cały tekst na kartkach A4, krojem maszyny, czarno na białym', 'Prints the whole text on A4 pages in the typewriter face, black on white'],
  'pasek.czystopis': ['Czystopis', 'Clean copy'],
  'pasek.czystopis-opis': ['Kopiuje do schowka tekst bez skreśleń, gotowy do wklejenia dalej', 'Copies the text without the struck-out fragments to the clipboard, ready to paste elsewhere'],
  'pasek.ustawienia': ['Ustawienia', 'Settings'],
  'pasek.typ-opis': ['Typ tekstu: zamierzona długość i podziałka na marginesie kartki', 'Text type: the intended length and the marks in the margin of the sheet'],
  'kartka.nowa': ['nowa kartka', 'new sheet'],
  'pole.korekta': ['Tekst w trybie Modern', 'Text in Modern mode'],
  'pole.wejscie': ['Pisanie w trybie Classic', 'Typing in Classic mode'],

  // ---------- licznik i status
  'slowo.1': ['słowo', 'word'],
  'slowo.kilka': ['słowa', 'words'],
  'slowo.wiele': ['słów', 'words'],
  'znak.1': ['znak', 'character'],
  'znak.kilka': ['znaki', 'characters'],
  'znak.wiele': ['znaków', 'characters'],
  'licznik.strona': ['strona {strona}', 'page {strona}'],
  'czas.s': ['{s} s', '{s} s'],
  'czas.min-s': ['{min} min {s} s', '{min} min {s} s'],
  'czas.min': ['{min} min', '{min} min'],
  'status.serwer': ['serwer w starszej wersji, zapis wstrzymany', 'older server version, saving is on hold'],
  'status.zmieniony': ['plik zmienił się na dysku, zapis wstrzymany', 'the file changed on disk, saving is on hold'],
  'status.brak': ['pliku nie ma już na dysku, zapis wstrzymany', 'the file is no longer on disk, saving is on hold'],
  'status.nie-zapisano': ['nie zapisano: {blad}', 'not saved: {blad}'],
  'status.zapisuje': ['zapisuję…', 'saving…'],
  'status.niezapisane': ['niezapisane', 'unsaved'],
  'status.bez-pliku': ['jeszcze bez pliku', 'no file yet'],
  'status.zapisane-o': ['zapisane o {godzina}', 'saved at {godzina}'],
  'status.zapisane': ['zapisane', 'saved'],

  // ---------- typ tekstu i podziałka długości
  'podpis.linkedin': ['Obserwuj mnie na LinkedInie', 'Follow me on LinkedIn'],
  'typ.tytul': ['Typ tekstu', 'Text type'],
  'typ.brak': ['Bez planu', 'No plan'],
  'typ.x': ['Krótki wpis (X)', 'Short post (X)'],
  'typ.bluesky': ['Krótki wpis (Bluesky)', 'Short post (Bluesky)'],
  'typ.threads': ['Krótki wpis (Threads)', 'Short post (Threads)'],
  'typ.notka': ['Notka (LinkedIn, Facebook)', 'Note (LinkedIn, Facebook)'],
  'typ.dluga-notka': ['Długa notka', 'Long note'],
  'typ.blog': ['Wpis na bloga', 'Blog post'],
  'typ.na-glos': ['Tekst czytany na głos', 'Text read aloud'],
  'typ.wlasny': ['Własny', 'Custom'],
  // krótkie nazwy na przycisk w pasku
  'typ-krotko.brak': ['Typ tekstu', 'Text type'],
  'typ-krotko.x': ['X', 'X'],
  'typ-krotko.bluesky': ['Bluesky', 'Bluesky'],
  'typ-krotko.threads': ['Threads', 'Threads'],
  'typ-krotko.notka': ['Notka', 'Note'],
  'typ-krotko.dluga-notka': ['Długa notka', 'Long note'],
  'typ-krotko.blog': ['Blog', 'Blog'],
  'typ-krotko.na-glos': ['Na głos', 'Aloud'],
  'typ-krotko.wlasny': ['Własny', 'Custom'],
  'typ.opis': ['{dlugosc} · części: {czesci}', '{dlugosc} · parts: {czesci}'],
  'typ.opis-brak': ['bez zamierzonej długości i bez podziałki', 'no intended length and no marks'],
  'typ.dlugosc': ['Długość', 'Length'],
  'typ.czesci': ['Liczba części', 'Number of parts'],
  'typ.jednostka-znaki': ['znaków', 'characters'],
  'typ.jednostka-slowa': ['słów', 'words'],
  'typ.jednostka-minuty': ['minut', 'minutes'],
  'typ.podpowiedz': [
    'Kreski na lewym marginesie kartki pokazują granice części i koniec zamierzonej długości. Ich położenie jest szacunkiem i poprawia się w trakcie pisania.',
    'The marks in the left margin of the sheet show the borders of the parts and the end of the intended length. Their position is an estimate and adjusts as you type.',
  ],
  'typ.nie-zapamietano': ['Nie udało się zapamiętać typu tekstu: {blad}.', 'Could not remember the text type: {blad}.'],
  'podzialka.koniec': ['koniec', 'end'],
  'licznik.dzis': ['dziś {ile}', 'today {ile}'],
  'licznik.z-celem': ['{jest} z {cel}', '{jest} of {cel}'],

  // ---------- pisanie
  'pisanie.koniec-wiersza': ['Koniec wiersza. Enter przestawia karetkę.', 'End of the line. Enter returns the carriage.'],
  'pisanie.bez-wklejania': ['W trybie Classic nie ma wklejania. Wklejanie działa w trybie Modern.', 'Classic mode does not paste. Pasting works in Modern mode.'],

  // ---------- zapis
  'zapis.alarm-serwer': [
    'Zapis nie działa, bo serwer aplikacji nie odpowiada. Tekst jest teraz tylko na tej kartce. Nie zamykaj okna i uruchom aplikację ponownie, a zapis ponowi się sam.',
    'Saving does not work, because the server of the app is not responding. The text is now only on this sheet. Keep this window open and start the app again, and saving will resume by itself.',
  ],
  'zapis.alarm': ['Zapis się nie udał: {blad}. Tekst jest teraz tylko na tej kartce.', 'Saving failed: {blad}. The text is now only on this sheet.'],
  'zapis.zostaje': ['Bieżący tekst nie jest zapisany, więc zostaje na kartce.', 'The current text is not saved, so it stays on the sheet.'],
  'konflikt.brak': ['Tego pliku nie ma już na dysku.', 'This file is no longer on disk.'],
  'konflikt.zmieniony': ['Ten plik zmienił się na dysku poza aplikacją.', 'This file was changed on disk outside the app.'],
  'konflikt.jako-nowy': ['Zapisz mój tekst jako nowy plik', 'Save my text as a new file'],
  'konflikt.wczytaj': ['Wczytaj wersję z dysku', 'Load the version from disk'],
  'plik.nie-otwarto': ['Nie udało się otworzyć pliku: {blad}', 'Could not open the file: {blad}'],
  'serwer.stary': [
    'Serwer aplikacji działa w starszej wersji niż ta strona, więc zapis jest wstrzymany. Zatrzymaj serwer (Ctrl+C w jego oknie terminala), uruchom go ponownie i odśwież tę stronę.',
    'The server of the app is running in an older version than this page, so saving is on hold. Stop the server (Ctrl+C in its terminal window), start it again and reload this page.',
  ],

  // ---------- folder projektu
  'folder.caly': ['cały folder projektów', 'the whole projects folder'],
  'folder.opis-tekst': ['Tekst leży w folderze {folder}. Kliknij, żeby przenieść go do innego.', 'The text is in the folder {folder}. Click to move it to another one.'],
  'folder.opis-kartka': ['Tekst powstanie w folderze {folder}. Kliknij, żeby wybrać inny.', 'The text will be created in the folder {folder}. Click to choose another one.'],
  'folder.nie-zmieniono': ['Nie udało się zmienić folderu: {blad}', 'Could not change the folder: {blad}'],
  'foldery.tytul': ['Folder projektu', 'Project folder'],
  'foldery.szukaj': ['Wpisz fragment nazwy folderu', 'Type a fragment of the folder name'],
  'foldery.szukaj-opis': ['Szukaj folderu', 'Search for a folder'],
  'foldery.brak': ['Nie ma folderu o takiej nazwie.', 'There is no folder with such a name.'],
  'foldery.wpisz': ['Wpisz fragment nazwy folderu.', 'Type a fragment of the folder name.'],
  'foldery.szuflada': ['{nazwa} (szuflada na teksty bez projektu)', '{nazwa} (the drawer for texts without a project)'],
  'foldery.glowny': ['w głównym folderze projektów', 'in the main projects folder'],
  'foldery.tu-piszesz': ['tu teraz piszesz', 'you are writing here'],
  'foldery.podpowiedz-przenies': [
    'Strzałki wybierają, Enter zatwierdza, Esc zamyka. Tekst z kartki przeniesie się do wybranego folderu razem z plikiem. Czystą kartkę w innym folderze daje „{przycisk}”, a dopiero po niej wybór folderu.',
    'Arrows choose, Enter confirms, Esc closes. The text on the sheet will move to the chosen folder together with its file. For a clean sheet in another folder, use “{przycisk}” first and choose the folder after that.',
  ],
  'foldery.podpowiedz-kartka': [
    'Strzałki wybierają, Enter zatwierdza, Esc zamyka. Plik tej kartki powstanie w wybranym folderze.',
    'Arrows choose, Enter confirms, Esc closes. The file for this sheet will be created in the chosen folder.',
  ],

  // ---------- przenoszenie tekstu do innego folderu
  'przenies.niezapisany': ['Tekst nie jest zapisany, więc zostaje w dotychczasowym folderze.', 'The text is not saved, so it stays in its current folder.'],
  'przenies.gotowe': ['Tekst jest teraz w folderze {folder}.', 'The text is now in the folder {folder}.'],
  'przenies.gotowe-nazwa': [
    'Tekst jest teraz w folderze {folder}. Plik nazywa się teraz {nazwa}, bo poprzednia nazwa była tam zajęta.',
    'The text is now in the folder {folder}. The file is now called {nazwa}, because its previous name was taken there.',
  ],
  'przenies.wrocil': ['Tekst wrócił do folderu {folder}.', 'The text is back in the folder {folder}.'],
  'przenies.wrocil-nazwa': [
    'Tekst wrócił do folderu {folder}. Plik nazywa się teraz {nazwa}, bo poprzednia nazwa była tam zajęta.',
    'The text is back in the folder {folder}. The file is now called {nazwa}, because its previous name was taken there.',
  ],
  'przenies.cofnij': ['Cofnij', 'Undo'],
  'przenies.blad': ['Nie udało się przenieść tekstu: {blad}.', 'Could not move the text: {blad}.'],

  // ---------- wyrzucanie kartki
  'wyrzuc.pusta': ['Kartka jest pusta, nie ma czego wyrzucać.', 'The sheet is empty, there is nothing to throw away.'],
  'wyrzuc.w-korekcie': ['Kartki wyrzuca się w trybie Classic.', 'Sheets are thrown away in Classic mode.'],
  'wyrzuc.niezapisany': ['Tekst nie jest zapisany, więc kartka zostaje.', 'The text is not saved, so the sheet stays.'],
  'wyrzuc.gotowe-tekst': ['Kartka jest w koszu.', 'The sheet is in the basket.'],
  'wyrzuc.gotowe-kartka': ['Kartka {numer} jest w koszu.', 'Sheet {numer} is in the basket.'],
  'wyrzuc.wrocila': ['Kartka wróciła na miejsce.', 'The sheet is back in place.'],
  'wyrzuc.blad': ['Nie udało się wyrzucić kartki: {blad}.', 'Could not throw the sheet away: {blad}.'],
  'wyrzuc.nie-wrocila': ['Nie udało się przywrócić kartki z kosza: {blad}.', 'Could not bring the sheet back from the basket: {blad}.'],

  // ---------- lista tekstów
  'teksty.tytul': ['Teksty', 'Texts'],
  'teksty.ostatnie': ['Ostatnio pisane', 'Recently written'],
  'teksty.w-folderze': ['W folderze {folder}', 'In the folder {folder}'],
  'teksty.kosz': ['Wyrzucone', 'Thrown away'],
  'teksty.dzis': ['Dziś przybyło: {slowa}', 'Added today: {slowa}'],
  'teksty.pusto': ['W tym folderze nie ma jeszcze tekstów napisanych w tej aplikacji.', 'There are no texts written in this app in this folder yet.'],
  'teksty.serwer-milczy': ['Serwer nie odpowiada.', 'The server is not responding.'],

  // ---------- czystopis
  'czystopis.pusto': ['Kartka jest pusta, nie ma czego kopiować.', 'The sheet is empty, there is nothing to copy.'],
  'czystopis.gotowe': ['Czystopis jest w schowku: {slowa}, bez skreśleń.', 'The clean copy is on the clipboard: {slowa}, without the struck-out fragments.'],
  'czystopis.blad': ['Nie udało się skopiować czystopisu do schowka.', 'Could not copy the clean copy to the clipboard.'],

  // ---------- ustawienia
  'ustawienia.tytul': ['Ustawienia', 'Settings'],
  'ustawienia.dzwiek': ['Dźwięk', 'Sound'],
  'ustawienia.dzwiek-wszystko': ['wszystko', 'everything'],
  'ustawienia.dzwiek-dzwonek': ['dzwonek i karetka', 'bell and carriage return'],
  'ustawienia.dzwiek-cisza': ['cisza', 'silence'],
  'ustawienia.glosnosc': ['Głośność', 'Volume'],
  'ustawienia.powrot': ['Powrót karetki w trybie Classic', 'Carriage return in Classic mode'],
  'ustawienia.powrot-sam': ['sam (słowa same przechodzą do nowego wiersza)', 'automatic (words move to the next line by themselves)'],
  'ustawienia.powrot-reczny': ['ręczny (na końcu wiersza trzeba nacisnąć Enter)', 'manual (at the end of a line you have to press Enter)'],
  'ustawienia.pelny-ekran': ['Pełny ekran przy pisaniu (Esc wraca do okna)', 'Full screen while typing (Esc returns to the window)'],
  'ustawienia.pelny-ekran-opis': [
    'Na Macu okno, które już wypełnia ekran, zostaje bez zmian.',
    'On a Mac, a window that already fills the screen stays as it is.',
  ],
  'ustawienia.czcionka': ['Czcionka', 'Font'],
  'ustawienia.jezyk-auto': ['jak w przeglądarce', 'same as the browser'],

  // ---------- folder główny w ustawieniach
  'korzen.tytul': ['Folder główny', 'Root folder'],
  'korzen.szuflada': ['Teksty bez projektu trafiają do {sciezka}', 'Texts without a project go to {sciezka}'],
  'korzen.zmien': ['Zmień…', 'Change…'],
  'korzen.pole': ['Pełna ścieżka folderu', 'Full path of the folder'],
  'korzen.ustaw': ['Ustaw', 'Set'],
  'korzen.blokada-polecenie': [
    'Ten folder wskazuje polecenie, którym uruchomiono aplikację, więc tutaj się go nie zmienia.',
    'This folder is set by the command that started the app, so it cannot be changed here.',
  ],
  'korzen.blokada-ustawienia': [
    'Pliku ustawień nie da się odczytać, więc aplikacja go nie nadpisuje. Popraw plik i uruchom aplikację ponownie.',
    'The settings file cannot be read, so the app does not overwrite it. Fix the file and start the app again.',
  ],
  'korzen.okno-wyboru': [
    'Wybierz folder główny. Foldery projektów wybiera się potem w jego wnętrzu.',
    'Choose the root folder. Project folders are then picked inside it.',
  ],
  'korzen.zmieniony': [
    'Folder główny to teraz {korzen}. Teksty bez projektu trafiają do {szuflada}.',
    'The root folder is now {korzen}. Texts without a project go to {szuflada}.',
  ],
  'korzen.dawna-szuflada': ['Teksty z dawnej szuflady zostają w {sciezka}.', 'Texts from the previous drawer stay in {sciezka}.'],
  'korzen.dobrze': ['Dobrze', 'OK'],
  'korzen.blad': ['Nie udało się zmienić folderu głównego: {blad}', 'Could not change the root folder: {blad}'],

  // ---------- druk
  'druk.podpowiedz': [
    'W oknie drukowania wyłącz nagłówki i stopki. Inaczej przeglądarka dopisze na kartce datę i adres strony.',
    'In the print window, turn off headers and footers. Otherwise the browser adds the date and the page address to the sheet.',
  ],

  // ---------- ustawienia: widok
  'widok.tytul': ['Widok', 'View'],
  'widok.czysta': ['Czysta kartka: bez dopisku z folderem i bez podziałki', 'Clean sheet: no folder note and no length marks'],
  'widok.na-kartce': ['Na kartce', 'On the sheet'],
  'widok.dopisek': ['Dopisek z folderem i nazwą pliku', 'Note with the folder and the file name'],
  'widok.numer': ['Numer strony', 'Page number'],
  'widok.podzialka': ['Podziałka długości (gdy tekst ma wybrany typ)', 'Length marks (when the text has a type)'],
  'widok.liczniki': ['Liczniki w pasku', 'Counters in the bar'],
  'widok.slowa': ['Słowa', 'Words'],
  'widok.znaki': ['Znaki ze spacjami', 'Characters with spaces'],
  'widok.czas': ['Czas czytania na głos', 'Reading-aloud time'],
  'widok.strona': ['Strona', 'Page'],
  'widok.dzis': ['Słowa napisane dziś', 'Words written today'],
  'widok.tempo': ['Tempo czytania na głos, słów na minutę', 'Reading-aloud pace, words per minute'],
  'widok.przyciski': ['Przyciski w pasku', 'Buttons in the bar'],
  'widok.drukuj': ['Drukuj', 'Print'],
  'widok.wyrzuc': ['Wyrzuć kartkę', 'Throw away'],
  'widok.typ': ['Typ tekstu', 'Text type'],

  // ---------- dźwięk
  'dzwiek.nie-wczytano': ['Dźwięki maszyny się nie wczytały: {blad}.', 'The typewriter sounds did not load: {blad}.'],
  'dzwiek.brak-spisu': ['brak spisu próbek ({kod})', 'the list of samples is missing ({kod})'],
  'dzwiek.brak-pliku': ['brak pliku {plik}', 'the file {plik} is missing'],
  'dzwiek.blad': ['nie udało się wczytać próbek', 'the samples could not be loaded'],

  // ---------- próba samosprawdzająca (adres z dopiskiem ?diagnoza)
  'diagnoza.karta': [
    'KARTA PRÓBNA. Tekst stąd trafia do folderu próbnego. Pisz w karcie localhost:4750.',
    'TEST TAB. Text typed here goes to the test folder. Write in the localhost:4750 tab.',
  ],
  'diagnoza.koniec': ['Próba zakończona. Raport jest w oknie serwera. Teraz naciśnij pięć dowolnych klawiszy, żeby sprawdzić dźwięk.', 'The test is finished. The report is in the server window. Now press any five keys to check the sound.'],
  'diagnoza.dzwiek': ['Raport o dźwięku jest w oknie serwera.', 'The sound report is in the server window.'],
  'diagnoza.koniec-bez-raportu': ['Próba zakończona, ale raportu nie udało się wysłać.', 'The test is finished, but the report could not be sent.'],

  // ---------- błędy: te, które rozpoznaje strona
  'blad.serwer-milczy': ['serwer nie odpowiada', 'the server is not responding'],
  'blad.kod': ['błąd {kod}', 'error {kod}'],
  'blad.stary-serwer': [
    'działający serwer jest starszy niż ta strona. Uruchom aplikację jeszcze raz (ikoną albo poleceniem), a serwer sam się wymieni',
    'the running server is older than this page. Start the app again (from the icon or with the command) and the server will replace itself',
  ],

  // ---------- błędy: te, które zgłasza serwer (strona dostaje klucz i sama dobiera język)
  'blad.zly-folder': ['Zły folder', 'wrong folder'],
  'blad.folder-poza': ['Folder leży poza dozwolonym miejscem', 'the folder lies outside the allowed place'],
  'blad.brak-folderu': ['Nie ma takiego folderu', 'there is no such folder'],
  'blad.folder-dowiazanie': ['Folder prowadzi poza dozwolone miejsce', 'the folder leads outside the allowed place'],
  'blad.nie-folder': ['To nie jest folder', 'this is not a folder'],
  'blad.zla-nazwa': ['Zła nazwa pliku', 'wrong file name'],
  'blad.pusty-tekst': ['Pusty tekst nie tworzy pliku', 'an empty text does not create a file'],
  'blad.brak-nazwy': ['Nie udało się dobrać wolnej nazwy pliku', 'no free file name could be found'],
  'blad.obcy-plik': ['Tego pliku nie napisano w tej aplikacji', 'this file was not written in this app'],
  'blad.brak-na-dysku': ['Pliku nie ma już na dysku', 'the file is no longer on disk'],
  'blad.zmieniony': ['Plik zmienił się na dysku', 'the file changed on disk'],
  'blad.pusty-nadpis': ['Pusty tekst nie nadpisuje pliku z treścią', 'an empty text does not overwrite a file that has content'],
  'blad.brak-pliku': ['Nie ma takiego pliku', 'there is no such file'],
  'blad.przenoszenie': ['Nie udało się przenieść pliku ({szczegol})', 'the file could not be moved ({szczegol})'],
  'blad.za-duzy': ['Tekst jest za duży', 'the text is too large'],
  'blad.zly-format': ['Zły format danych', 'malformed data'],
  'blad.brak-tresci': ['Brak treści', 'the content is missing'],
  'blad.zly-typ': ['Zły typ tekstu', 'wrong text type'],
  'blad.brak-kosza': ['Kosz jest niedostępny, bo szuflada leży poza folderem głównym', 'the basket is unavailable, because the drawer lies outside the root folder'],
  'blad.juz-w-koszu': ['Ten tekst już leży w koszu', 'this text is already in the basket'],
  'blad.zly-korzen': ['Folder główny trzeba podać pełną ścieżką', 'the root folder must be given as a full path'],
  'blad.korzen-z-polecenia': ['Folder główny wskazuje polecenie uruchomienia', 'the root folder is set by the start command'],
  'blad.ustawienia-nieczytelne': ['Pliku ustawień {plik} nie da się odczytać', 'the settings file {plik} cannot be read'],
  'blad.brak-okna-wyboru': ['Okno wyboru folderu jest niedostępne, wpisz ścieżkę', 'the folder chooser is unavailable, type the path'],
  'blad.wybor-trwa': ['Okno wyboru folderu jest już otwarte', 'the folder chooser is already open'],
  'blad.nieznane': ['Nieznane polecenie', 'unknown command'],

  // ---------- okno terminala serwera
  'konsola.adres': ['Typewriting Simulator: {adres}', 'Typewriting Simulator: {adres}'],
  'konsola.foldery': ['Foldery:    {sciezka}', 'Folders:    {sciezka}'],
  'konsola.szuflada': ['Szuflada:   {sciezka}', 'Drawer:     {sciezka}'],
  'konsola.okno': ['Okno:       {przegladarka}', 'Window:     {przegladarka}'],
  'konsola.przegladarka-domyslna': ['domyślna przeglądarka', 'default browser'],
  'konsola.spis': ['Spis:       {ile} folderów ({ms} ms)', 'Index:      {ile} folders ({ms} ms)'],
  'konsola.juz-dziala': ['Typewriting Simulator już działa: {adres}', 'Typewriting Simulator is already running: {adres}'],
  'konsola.wymiana': ['Działa starsza kopia serwera. Proszę ją o zakończenie i uruchamiam nową.', 'An older copy of the server is running. Asking it to quit and starting the new one.'],
  'konsola.stara-wersja': [
    'Na porcie {port} działa starsza wersja aplikacji. Zatrzymaj ją (Ctrl+C w jej oknie terminala) i uruchom ponownie.',
    'An older version of the app is running on port {port}. Stop it (Ctrl+C in its terminal window) and start again.',
  ],
  'konsola.port-zajety': ['Port {port} jest zajęty przez inny program. Zmień "port" w config.json.', 'Port {port} is used by another program. Change "port" in config.json.'],
  'konsola.korzen-zmieniony': [
    'Folder główny zmienił się z {stary} na {nowy}. Spis tekstów obejmuje te, które leżą w nowym.',
    'The root folder changed from {stary} to {nowy}. The list of texts covers those that lie in the new one.',
  ],
  'konsola.stan-niezapisany': ['Nie zapisano pamięci aplikacji: {blad}', 'The app memory was not saved: {blad}'],
  'konsola.folder-poza': ['Folder {folder} leży poza {korzen}, więc zostaje bieżący.', 'The folder {folder} lies outside {korzen}, so the current one stays.'],
  'konsola.nie-znaleziono': ['Nie znaleziono', 'Not found'],
};

export const maNapis = (klucz) => Object.hasOwn(NAPISY, klucz);

// Napis w podanym języku z wstawionymi danymi. Nieznany klucz wraca jako on sam, żeby brak
// było widać na ekranie zamiast pustego miejsca.
export function napis(jezyk, klucz, dane = {}) {
  const para = NAPISY[klucz];
  if (!para) return klucz;
  return para[jezyk === 'en' ? 1 : 0].replace(/\{(\w+)\}/g, (_, n) => (dane && dane[n] !== undefined && dane[n] !== null ? String(dane[n]) : ''));
}

// Liczba razem z odmienionym wyrazem. Rdzeń to początek klucza: 'slowo' albo 'znak'.
// „1 słowo”, „3 słowa”, „5 słów”; „1 word”, „5 words”.
export function odmien(jezyk, n, rdzen) {
  let forma = 'wiele';
  if (n === 1) forma = '1';
  else if (jezyk !== 'en') {
    const j = n % 10; const d = n % 100;
    if (j >= 2 && j <= 4 && (d < 12 || d > 14)) forma = 'kilka';
  }
  return `${n} ${napis(jezyk, `${rdzen}.${forma}`)}`;
}
export const ileSlow = (jezyk, n) => odmien(jezyk, n, 'slowo');
export const ileZnakow = (jezyk, n) => odmien(jezyk, n, 'znak');

// Czas czytania na głos przy podanym tempie (słów na minutę), zaokrąglony do pięciu sekund,
// a od dziesięciu minut do pełnych minut: „40 s”, „1 min 20 s”, „12 min”.
export function czasCzytania(jezyk, slow, tempo) {
  const sekundy = Math.round((slow / Math.max(1, tempo)) * 60 / 5) * 5;
  if (sekundy < 60) return napis(jezyk, 'czas.s', { s: sekundy });
  if (sekundy >= 600) return napis(jezyk, 'czas.min', { min: Math.round(sekundy / 60) });
  return sekundy % 60
    ? napis(jezyk, 'czas.min-s', { min: Math.floor(sekundy / 60), s: sekundy % 60 })
    : napis(jezyk, 'czas.min', { min: sekundy / 60 });
}
