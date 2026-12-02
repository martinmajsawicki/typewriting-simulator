# Typewriting Simulator: przewodnik

**Po polsku** · [English](GUIDE.md) · [powrót do opisu aplikacji](../README.pl.md)

Ten dokument opisuje, jak używać aplikacji. Instalację opisuje [`README.pl.md`](../README.pl.md).

- [Dwa tryby](#dwa-tryby)
- [Czystopis](#czystopis)
- [Kartka](#kartka)
- [Gdzie leżą teksty](#gdzie-leżą-teksty)
- [Pasek i ustawienia](#pasek-i-ustawienia)
- [Druk](#druk)
- [Ochrona tekstu](#ochrona-tekstu)
- [Sposoby uruchamiania](#sposoby-uruchamiania)

## Dwa tryby

Przełącznik w pasku ma dwie pozycje, „Classic” i „Modern”. Nazwy obu trybów są po angielsku także w polskiej wersji aplikacji.

**Classic** to klasyczna maszyna do pisania. Znaki można tylko dopisywać na końcu. Backspace skreśla ostatni znak literą x, tak jak robi się to na maszynie, a w pliku skreślony fragment jest zapisany między znakami `~~`, więc widać, co zostało odrzucone. Strzałki i wklejanie są wyłączone. Kółko myszy cofa kartkę, żeby przeczytać wcześniejszy tekst, a pierwsze uderzenie w klawisz wraca do linii pisania.

Na końcu wiersza maszyna zachowuje się jak prawdziwa. Klawisze się blokują, dopóki Enter nie przestawi karetki, a przez pół sekundy powrotu karetki nie da się pisać. Odrzucone uderzenie słychać jako głuchy stuk. Każdy taki Enter zapisuje się w pliku jako koniec wiersza, a wyraz, który się nie mieści, przenosi się łącznikiem. Ustawienie „Powrót karetki w trybie Classic” pozwala to zmienić: przy pozycji „sam” słowo, które nie mieści się w wierszu, przechodzi do następnego wiersza bez udziału piszącego.

**Modern** to nowoczesne pisanie na tym samym papierze, tym samym krojem i z tym samym dźwiękiem. Wiersz zawija się sam, a cały tekst poprawia się jak w zwykłym edytorze, z kursorem, zaznaczaniem i wklejaniem. W tym trybie tekst leży na jednej ciągłej kartce, bez podziału na strony.

Znaki Markdownu, takie jak `#` i `**`, są na kartce widoczne tak, jak zostały wpisane, ponieważ maszyna nie zmienia kroju pisma.

## Czystopis

Przycisk „Czystopis” kopiuje do schowka tekst bez skreślonych fragmentów, gotowy do wklejenia w innym programie. Plik na dysku zachowuje pełny zapis razem ze skreśleniami.

Wiersze przerwane końcem wiersza maszyny łączą się w czystopisie z powrotem w akapit, a wyraz przeniesiony łącznikiem skleja się w całość. Trzy rzeczy zostają na swoim miejscu:

- koniec wiersza postawiony wcześniej, przed końcem wiersza maszyny,
- koniec akapitu, który na kartce zajmuje kilka wierszy, czyli akapitu pisanego z samoczynnym zawijaniem,
- łącznik w wyrazie takim jak „biało-czerwony”, jeżeli przy przenoszeniu został powtórzony na początku następnego wiersza.

Pusty wiersz zawsze rozdziela akapity.

## Kartka

- Kartka zajmuje prawie całą szerokość okna, a z maszyny widać tylko wałek u dołu ekranu, razem z prętem dociskającym papier. Wielkość pisma wynika z szerokości okna, tak żeby wiersz wypełniał kartkę od marginesu do marginesu.
- Kartka wysuwa się zza wałka w górę, wiersz po wierszu. Linia pisania jest zawsze tuż nad wałkiem, a w poziomie przesuwa się tylko prowadnica, czyli znacznik miejsca, w które uderzy następna czcionka.
- Wiersz ma 62 znaki. Siedem znaków przed końcem wiersza dzwoni dzwonek.
- Kartka mieści 30 wierszy. Gdy się zapełni, wysuwa się w górę, a następna wkręca się sama. Przy cofaniu kółkiem myszy widać kartki jedna nad drugą, a każda kolejna ma w rogu numer strony. Podział na kartki jest tylko widokiem i w pliku `.md` nie zostawia śladu.
- Przy pierwszym uderzeniu w klawisz znika pasek sterowania i kursor myszy, a przeglądarka przechodzi na pełny ekran. Pasek wraca po ruchu myszy. Esc wraca z pełnego ekranu do okna i aplikacja nie włącza go wtedy ponownie sama. Na Macu okno, które już wypełnia ekran, zostaje bez zmian, ponieważ przejście w pełny ekran jest tam animacją całego ekranu. Pełny ekran wyłącza się w ustawieniach.
- Na górnym marginesie kartki jest słaby dopisek z folderem i nazwą pliku. Dzięki niemu widać, dokąd trafia tekst, także wtedy, gdy pasek jest schowany. Dopisek wyłącza się w ustawieniach i nigdy się nie drukuje.

## Gdzie leżą teksty

Tekst powstaje w folderze projektu, nad którym akurat pracujesz. Folderem projektu może być każdy folder wewnątrz folderu głównego. Teksty bez projektu trafiają do szuflady.

Folder główny wybiera się w ustawieniach, w części „Folder główny”. Przycisk „Zmień…” otwiera na Macu systemowe okno wyboru folderu, a na innych systemach pole na pełną ścieżkę. Aplikacja zapisuje wybór w pliku `config.json` (pole `root`, a dla szuflady pole `textsFolder`). Po zmianie szuflada zostaje tam, gdzie była, jeśli leży w nowym folderze głównym. W innym wypadku staje się nią folder `Typewriting Simulator` w nowym folderze głównym, a teksty z dawnej szuflady zostają na dysku tam, gdzie były. Lista tekstów idzie za plikami: teksty, które leżą także w nowym folderze głównym, zostają na liście, a pozostałe wracają na nią, gdy folder główny znowu je obejmie. Gdy folder główny podaje polecenie, którym uruchomiono aplikację, w ustawieniach się go nie zmienia.

- **Folder trzyma się, dopóki go nie zmienisz.** Nowa kartka powstaje w tym samym folderze co poprzednia. Aplikacja po starcie wraca do ostatnio pisanego tekstu razem z jego folderem.
- **Wybór folderu.** Przycisk z nazwą folderu w pasku otwiera pole szukania. Wystarczy wpisać fragment nazwy, na przykład „blog” albo „ksiazka” (bez polskich znaków też działa), wybrać strzałkami i zatwierdzić Enterem. Przed wpisaniem czegokolwiek lista pokazuje ostatnio używane foldery.
- **Tekst idzie za tobą do nowego folderu.** Kartka, która nie ma jeszcze pliku, zmienia tylko miejsce, w którym plik powstanie. Jeżeli tekst ma już plik, wybór innego folderu przenosi go tam razem z plikiem, więc pisanie można zacząć w szufladzie, a miejsce wskazać później. Gdy w nowym folderze jest już plik o tej samej nazwie, przenoszony dostaje dopisek `-2`. Komunikat po przeniesieniu ma przycisk „Cofnij”.
- **Czysta kartka w innym folderze.** Najpierw „Nowa kartka”, a dopiero potem wybór folderu. Poprzedni tekst zostaje wtedy tam, gdzie był.

Nowy plik dostaje nazwę z daty i kilku pierwszych słów, na przykład `2027-01-15-drogi-terminie-musimy-porozmawiac-o.md`, i powstaje wtedy, gdy na kartce jest już kilka słów. Potem tekst zapisuje się sam, mniej więcej sekundę po ostatnim uderzeniu, a także przy przejściu do innego okna. Skrót Cmd+S (na Windows i na Linuksie Ctrl+S) zapisuje od razu.

Przycisk „Teksty” pokazuje najpierw ostatnio pisane teksty ze wszystkich folderów, a pod nimi teksty z bieżącego folderu. W folderze projektu lista zawiera tylko teksty napisane w tej aplikacji. Inne pliki `.md` z tego folderu, takie jak notatki albo README, nie pojawiają się na niej, a aplikacja ich nie otwiera ani nie zapisuje.

## Pasek i ustawienia

Pasek sterowania wygląda jak obudowa maszyny: ma kolor jej lakieru, przyciski są ciemnymi, lekko wypukłymi klawiszami, a wybrany tryb jest jedynym czerwonym klawiszem. Pod klawiszami jest wiersz danych z nazwą pliku, stanem zapisu i licznikami. Przycisk „Ustawienia” otwiera dźwięk, głośność, powrót karetki, pełny ekran, czcionkę, język, część „Widok” i folder główny. Ustawienia zapamiętuje przeglądarka.

- **Dźwięk.** Ustawienie ma trzy pozycje. „Wszystko” gra każde uderzenie. „Dzwonek i karetka” jest przeznaczone do pisania na głośnej klawiaturze mechanicznej, która sama daje dźwięk klawiszy. „Cisza” wyłącza dźwięk.
- **Czcionka.** Pole ma pięć krojów, a szósty pojawia się po dodaniu jego pliku. Świeżo postawiona aplikacja pisze krojem Coslinum 52. Wszystkie kroje opisuje [`KROJE.md`](KROJE.md).
- **Język.** Aplikacja działa po polsku i po angielsku. Bez wyboru bierze język z przeglądarki: polski, gdy przeglądarka jest ustawiona na polski, a w każdym innym wypadku angielski. Pole „Język / Language” ustawia język na stałe, a zmiana działa od razu.
- **Liczniki.** W wierszu danych można pokazać słowa, znaki ze spacjami, czas czytania na głos i numer strony. Liczniki liczą tekst bez skreślonych fragmentów, czyli to samo, co trafia do czystopisu. Czas czytania wynika z tempa ustawianego w części „Widok”, domyślnie 150 słów na minutę.
- **Słowa napisane dziś.** Osobny licznik pokazuje, ile słów przybyło od północy we wszystkich tekstach razem, bez słów skreślonych. Liczy się tylko to, co napisano w aplikacji. Tekst wyrzucony do kosza przestaje się liczyć, dopóki z niego nie wróci. Wynik dnia widać też na górze listy tekstów.
- **Typ tekstu i podziałka długości.** Po włączeniu przycisku „Typ tekstu” w części „Widok” każdemu tekstowi można wybrać typ, na przykład krótki wpis, notkę albo wpis na bloga. Typ ma zamierzoną długość w znakach, słowach albo minutach czytania na głos i liczbę części: dwie, trzy albo cztery. Licznik pokazuje wtedy, ile jest z zamierzonej długości, a na lewym marginesie kartki pojawiają się kreski ołówkiem na granicach części i na końcu. Dla części jeszcze nienapisanej kreski są szacunkiem, rysowanym linią przerywaną. Długość, jednostkę i liczbę części każdego typu zmienia się w panelu typu tekstu.
- **Wyrzucanie kartki.** Po włączeniu przycisku „Wyrzuć kartkę” w części „Widok” można wyrzucić kartkę, którą widać. Jedyna kartka idzie do kosza razem z plikiem i zaczyna się czysta. Z kilku kartek znika 30 wierszy tej jednej, a dalszy tekst przesuwa się w górę. Kosz to folder `wyrzucone` w szufladzie, a przy systemie w innym języku niż polski `discarded`. Kosz założony wcześniej zachowuje swoją nazwę. Aplikacja niczego z niego nie usuwa, a jego zawartość widać na dole listy tekstów. Komunikat po wyrzuceniu ma przycisk „Cofnij”, który działa, dopóki do tekstu nic nie doszło.
- **Widok.** Każdy dodatek ma własny włącznik: dopisek z folderem, numer strony i podziałka długości na kartce, każdy z liczników oraz przyciski „Typ tekstu”, „Wyrzuć kartkę” i „Drukuj”. Włącznik „Czysta kartka” chowa dopisek z folderem i podziałkę, a numery stron zostawia, więc na ekranie zostaje sama kartka z tekstem.

## Druk

Przycisk „Drukuj” (albo Cmd+P, na Windows i na Linuksie Ctrl+P) drukuje cały tekst krojem maszyny, czarno na białym, bez faktury papieru, wałka i dopisku na marginesie. Każda kartka z ekranu to jedna strona wydruku, czyli 30 wierszy. Układ mieści się na papierze A4 i na amerykańskim Letter, a format wybiera się w oknie drukowania. Wiersz 62 znaków ma 160 mm szerokości, co daje około 10 znaków na cal, czyli tyle, ile w maszynie. Strony od drugiej mają numer w prawym górnym rogu, chyba że numer strony jest wyłączony w ustawieniach. Skreślenia zostają przebite literą x.

Nagłówek i stopkę z datą i adresem strony dodaje przeglądarka. Wyłącza się je w jej oknie drukowania, o czym aplikacja przypomina przy pierwszym druku z przycisku.

## Ochrona tekstu

- Pusta kartka nie tworzy pliku, a pusty tekst nie nadpisuje pliku, który ma treść.
- Jeżeli plik zmieni się na dysku poza aplikacją (inny edytor, synchronizacja), aplikacja wstrzymuje zapis i pyta, czy zapisać tekst z kartki jako nowy plik, czy wczytać wersję z dysku.
- Zanim aplikacja otworzy inny plik albo nową kartkę, zapisuje bieżący tekst. Gdy zapis się nie uda, tekst zostaje na kartce.
- Jeżeli serwer przestanie działać w trakcie pisania, pod linią pisania pojawia się ostrzeżenie, a tekst zostaje na kartce. Po ponownym uruchomieniu serwera zapis ponawia się sam, o ile okno z tekstem pozostało otwarte.
- Zapis odbywa się przez plik tymczasowy i zamianę nazwy, więc przerwany zapis nie zostawia uciętego pliku.
- Serwer słucha tylko na tym komputerze (127.0.0.1) i zapisuje wyłącznie pliki `.md` wewnątrz folderu głównego. Foldery ukryte i dowiązania prowadzące na zewnątrz są odrzucane.
- W folderze projektu aplikacja zapisuje tylko pliki, które sama utworzyła.
- Strona sprawdza przy starcie wersję serwera. Jeżeli serwer jest starszy niż strona, na przykład działa od wczoraj, a kod zmienił się dzisiaj, w wierszu danych pojawia się napis „serwer w starszej wersji, zapis wstrzymany”. Zapis wraca po ponownym uruchomieniu aplikacji.

## Sposoby uruchamiania

- **Ikona na macOS.** Jej zbudowanie opisuje README. Serwer uruchomiony z ikony działa w tle do wylogowania. Kolejne uruchomienie ikony korzysta z działającego serwera, a po zmianie kodu samo go wymienia. Ikona pamięta ścieżkę folderu aplikacji, więc po przeniesieniu folderu trzeba ją zbudować ponownie.
- **Plik `Typewriting Simulator.command` na macOS.** Dwuklik w Finderze otwiera okno terminala z serwerem i aplikację w przeglądarce. Zamknięcie okna terminala kończy pracę serwera, a tekst zapisany do tej chwili zostaje w pliku. Tego pliku nie da się uruchomić ze Spotlighta.
- **Polecenie w terminalu**, na każdym systemie: `node server.js --window`.
- **Od razu w wybranym folderze:** `node server.js --window --folder ~/Documents/jakis-temat` otwiera czystą kartkę w podanym folderze.

Przeglądarkę wskazuje pole `browser` w pliku `config.json`. Wartość `"Safari"` (albo nazwa innego programu) otwiera aplikację w tym programie, pusta wartość otwiera domyślną przeglądarkę systemu, a `"chrome-window"` otwiera osobne okno Chrome bez pasków. W Safari własne okno z ikoną w Docku daje polecenie „Dodaj do Docka” z menu „Plik”.
