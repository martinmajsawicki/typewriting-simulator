# Pochodzenie kroju pisma Maszynopisu: zapis pracy

Ten plik opisuje, skąd wzięły się litery kroju pisma aplikacji Maszynopis i jak z nich powstał plik czcionki.
Spisany 2 grudnia 2026 r., w trakcie pracy, na prośbę Marcina Sawickiego, żeby dało się pokazać przebieg pracy,
gdyby ktoś zapytał o pochodzenie kroju. Kolejne etapy są dopisywane na końcu.

## Kto co robił

- **Marcin Sawicki** (autor aplikacji) podejmował decyzje: wybrał drogę, odrzucił pierwsze próby, wskazał rodzaj
  źródła, zaakceptował wynik, wybrał wielkość liter. Zapisywał też pobrane pliki na swoim komputerze.
- **Claude, asystent AI firmy Anthropic** (w programie Claude Code), wykonywał pracę techniczną pod jego kierunkiem:
  wyszukał źródło, napisał narzędzia, nazwał grupy odbić na podstawie ich uśrednionych obrazów i zbudował pliki czcionek.

Cytaty poniżej są dosłownymi słowami Marcina z rozmowy, w której ta praca się odbywała.

## Źródło liter

Litery pochodzą z jednego maszynopisu urzędowego:

- Archiwum Państwowe w Koszalinie, zespół 26/130/0 „Prezydium Miejskiej Rady Narodowej w Koszalinie”,
  jednostka 26/130/0/1/6 „Protokoły sesji Miejskiej Rady Narodowej”, rok 1952, 438 skanów.
- Adres jednostki: https://www.szukajwarchiwach.gov.pl/jednostka/-/jednostka/9860744
- Strony pobrane z serwisu Szukaj w Archiwach (prowadzi go Narodowe Archiwum Cyfrowe) przyciskami pobierania
  na stronie jednostki. Żadnych innych wzorów liter nie użyto.

Warunki wykorzystania przeczytane 1 grudnia 2026 r. na stronie
https://www.szukajwarchiwach.gov.pl/ponowne-wykorzystanie: kopie materiałów archiwalnych, o ile nie zastrzeżono
inaczej w opisach tych materiałów lub na samych kopiach, mogą być w dowolny sposób wykorzystywane, w tym pobierane,
kopiowane i rozpowszechniane. Serwis zaleca podanie źródła i czasu pozyskania. Opis tej jednostki nie zawiera
zastrzeżeń ani osobnego oznaczenia praw.

### Pobrane pliki

Godziny to czas zapisania pliku na komputerze Marcina (czas środkowoeuropejski). Kopie leżą w
`look-source/prl-koszalin-1952/` na jego komputerze; w repozytorium jest stamtąd tylko opis `ZRODLO.md`,
a skany pobiera się ze strony jednostki i sprawdza sumami z tabeli.

| Skan | Plik | Pobrano | SHA-256 |
|---|---|---|---|
| 6 | `26_130_0_1_6_82943673.jpg` | 2026-12-01 21:45 | `d1d6b3bf4ce8bee8960d4b102f77041401e81c56868d48df623009263f4015ed` |
| 7 | `26_130_0_1_6_82943674.jpg` | 2026-12-01 21:47 | `ea9d1877bb53e1a0b0b93e1523ae5eda2a7e6e0368f321fa3274cf08e0529855` |
| 8 | `26_130_0_1_6_82943749.jpg` | 2026-12-01 21:47 | `4591e0badc3f94d9afb840356ab5f0ea4ac007e4f49503f22d6235dedec99b6d` |
| 11 | `26_130_0_1_6_11_82943843.jpg` | 2026-12-02 05:50 | `8b4d5d747e2b1597eee7399eac33d5e66fde6b1c17ce392c3567e42536452496` |
| 14 | `26_130_0_1_6_14_82943860.jpg` | 2026-12-02 05:50 | `81714fe1ef676bb353151b1ad88f163e5138743c7c7bf15aaf0e2fd2a9ede5bd` |
| 15 | `26_130_0_1_6_15_82943916.jpg` | 2026-12-02 05:50 | `181e287bd310b6779ccc6bad5eaafb81175b78b4e4df4d4b2db14542f91db863` |
| 16 | `26_130_0_1_6_16_82943919.jpg` | 2026-12-02 05:50 | `75912cb2797cf81a4af513fa78ab3b1a5c02bf6a9818e25ff07638a23737612f` |
| 17 | `26_130_0_1_6_17_82943922.jpg` | 2026-12-02 05:50 | `8832227cf173c874adf20e3b5ad4a74325a31d065f722649c94b4990cd81a762` |
| 18 | `26_130_0_1_6_18_82943998.jpg` | 2026-12-02 05:50 | `7834604893ae9cd6420c942a2af7fd2fb2d68f6145fe59c480bba6b4c278dcaf` |
| 19 | `26_130_0_1_6_19_82944001.jpg` | 2026-12-02 05:50 | `c38c1dc95ab6a00775951a7afc628d9c2498e98efb0fcca97af71a44dce407bc` |
| 20 | `26_130_0_1_6_20_82944003.jpg` | 2026-12-02 05:50 | `3edfbd43d3e4627e29ef32f60f3c5151b5822337c04a19ab7e159d7a480b1315` |

Skany 11 i 14–20 przyszły w jednym archiwum `skany.zip` (13 915 812 bajtów,
SHA-256 `cf4e8f92aa3ffd31a5fbbbd2915a69e3506f077fbb83d54f4a918879b09e2cfd`).
Strony mają około 2500 × 3625 pikseli, czyli 300 dpi; maszyna pisze dziesięć znaków na cal.

## Przebieg pracy

### 1 grudnia 2026 r.

1. **Punkt wyjścia.** Aplikacja pisała krojem „zai Olivetti Lettera 22” Tomasza Skowrońskiego, który ma licencję
   tylko do użytku prywatnego i dlatego nie jest w repozytorium. Marcin wybrał drogę „własny krój, od zera”.
2. **Próby rysowane w kodzie** (obrazy `PLAN-kroj-proba-1.png`, `PLAN-kroj-proba-2.png`,
   `PLAN-kroj-proba-2-wielkie.png`; narzędzie `kroj.py`). Litery były opisane osiami kresek i pogrubiane programowo.
   Powstało 27 znaków.
3. **Decyzja Marcina:** „To nie wygląda źle, ale brakuje mu autentyczności.” oraz „Ja bym sięgnął po dokumenty z PRL,
   z lat 50-60 i z lat 70.” Dopowiedział, że mogą to być akta urzędowe, sądowe, protokoły.
4. **Szukanie źródła.** Przejrzane: Wikimedia Commons (prawie nic), przykładowe dokumenty oddziałów IPN (skany za małe),
   serwis Szukaj w Archiwach. Wybrana została teczka protokołów z Koszalina z 1952 roku.
5. **Pierwsze trzy strony** pobrane za zgodą Marcina („Tak, pobierz trzy”). Pomiar: 300 dpi, krok znaku około 29 pikseli.
6. **Próba 3** (`PLAN-kroj-proba-3.png`): 49 znaków złożonych z odbić. Decyzja Marcina:
   „Piękne. Bierzemy. Jeszcze nie wiem tylko, jak mocne odbicie potrzebne.”

### 2 grudnia 2026 r.

7. **Osiem kolejnych stron** tej samej teczki, żeby uzupełnić brakujące znaki.
8. **Próba 4** (`PLAN-kroj-proba-4.png`): 67 znaków i trzy różne odbicia każdej litery.
9. **Wielkość liter i moc odbicia** (`PLAN-kroj-odstepy.png`). Marcin: „Mnie się podoba najmocniejsze odbicie.”,
   a po obejrzeniu trzech wielkości: „Akceptuję rekomendację kroju.” Przyjęta wersja: litery pośredniej wielkości
   (mała litera ma 78 procent kroku znaku), bez pogrubiania brzegu.

10. **Nazwa kroju: „Coslinum 52”**, wybrana przez Marcina 2 grudnia 2026 r. Coslinum to łacińska nazwa Koszalina
    (tezaurus CERL, https://data.cerl.org/thesaurus/cnl00010759), a 52 to rok protokołu, z którego pochodzą litery.
    Wcześniej rozważane: „Maszynistka”, „Protokół 52”, „Protokoll 52” (odrzucona, bo istnieje handlowy krój Protokoll),
    „Protokolant 52”, „Kancelaria”. Przed wyborem sprawdzone wyszukiwarką, że nie ma kroju o nazwie „Coslinum”.

11. **Rzadkie znaki.** Znaki, które na jedenastu stronach występują raz albo dwa razy (`0`, `8`, `F`, `H`, `V`, `Y`,
    dwukropek), zostały nazwane po obejrzeniu pojedynczych odbić (`odbitki-etykiety-4-pojedyncze.json`).
12. **Znaki złożone z części.** Wielkie litery z polskimi znakami powstały z wielkiej litery i kreski, kropki, ogonka
    albo przekreślenia wziętych z odpowiedniej małej litery; `q` jest lustrzanym odbiciem `p`, a apostrof lewą kreską
    cudzysłowu. Wszystkie części są odbiciami tej samej maszyny.
13. **Znaki pominięte.** `X`, `?`, `!` i średnik są na pobranych stronach odbite za słabo, więc nie weszły do kroju.
    Brakuje też `Q`, `U`, nawiasów i znaków `% & + = * # @`.
14. **Włączenie do aplikacji** (2 grudnia 2026 r., na prośbę Marcina: „włącz do aplikacji jako wybór”). Pliki
    `public/look/coslinum-52-a.ttf`, `-b.ttf`, `-c.ttf`; wybór „Coslinum 52” w ustawieniach. Krój ma 85 znaków.

15. **Znaki zrekonstruowane** (2 grudnia 2026 r., na prośbę Marcina: „Chcę, żeby ta czcionka była w pełni samodzielna,
    bez używania znaków z innej”). Znaki, których nie ma na pobranych stronach albo są odbite za słabo, powstały
    z części prawdziwych odbić tej samej maszyny według przepisów w `rekonstrukcje.py`: `?` z górnego łuku cyfry 2
    i kropki, `!` z pnia litery l i kropki, średnik z kropki i przecinka, nawiasy z łuku litery O, `U` z górnej części
    litery H i dolnego łuku litery O, `Q` z litery O i kawałka ukośnika, `X` z powiększonej małej litery x,
    znaki `+ = * # _` z łącznika i ukośnika, `% ° @` z pomniejszonych liter o i a, `&` z cyfry 8, `$` z litery S,
    `< > ^ ~ | \ [ ]` z ukośnika, pnia litery l i łuków litery o, wielokropek z trzech kropek.
    Krój ma odtąd 113 znaków i aplikacja nie sięga przy nim po znaki innego kroju.
    Obraz propozycji: `PLAN-kroj-coslinum-rekonstrukcje.png`.
16. **Pięć znaków z kroju Special Elite** (2 grudnia 2026 r.). Marcin odrzucił moje rekonstrukcje pytajnika
    i wykrzyknika („tak złe, że nawet nie wiem, co to jest”), a znaki `&`, `@`, `$` uznał za „wyraźnie sztuczne”.
    Polecił wziąć dla tych znaków za podstawę istniejący, podobny krój. Wybrany został krój, którego licencja
    pozwala na takie użycie, a na pobranie Marcin zgodził się słowami „Tak, pobierz”. Znaki `?`, `!`, `&`, `@`, `$`
    pochodzą więc z kroju **Special Elite**, autor Brian J. Bonislawsky (Astigmatic), licencja Apache 2.0. Ich kształty zostały
    przeskalowane do wysokości wielkich liter Coslinum 52, pogrubione albo pocienione do grubości jego kresek,
    zwężone do pola znaku tam, gdzie były za szerokie, i poddane tej samej obróbce brzegu co odbitki.
    Wszystkie pozostałe znaki pochodzą z odbitek albo z ich części. Krzyżyk, który był ucinany na krawędziach
    pola, ma od tej chwili węższe ukośniki.

    | Plik | Pobrano | SHA-256 |
    |---|---|---|
    | `look-source/special-elite/SpecialElite-Regular.ttf` (166 180 bajtów) | 2026-12-02 07:47 | `a776fcb4ceb8bdf03e2967688ebdad42680de5b91a7e62c17e718ae212d14bc4` |
    | `look-source/special-elite/LICENSE.txt` (11 358 bajtów) | 2026-12-02 07:47 | `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30` |

    Źródło obu plików: https://github.com/google/fonts/tree/main/apache/specialelite. Kopia licencji leży też
    w `public/look/LICENCJA-special-elite.txt`, obok plików kroju.
17. **Przyjęcie zestawu znaków** (2 grudnia 2026 r.). Po obejrzeniu propozycji Marcin napisał o znakach zbudowanych
    z części: „Pozostałe akceptuję.”, a o pięciu znakach ze Special Elite: „Tak, przyjmuję”. Krój Coslinum 52
    ma 113 znaków w postaci opisanej wyżej.
18. **Licencja kroju Coslinum 52: Apache 2.0** (2 grudnia 2026 r.). Licencję wybrał Marcin.
    Ta sama licencja obejmuje pięć znaków wziętych ze Special Elite, więc cały krój ma jedne warunki.
    Licencja jest zapisana w trzech miejscach. Po pierwsze w samych plikach czcionek, w ich tabeli nazw:
    pole praw („Copyright 2026 Marcin Sawicki. Glyphs ? ! & @ $ adapted from Special Elite, Copyright (c) 2010
    by Brian J. Bonislawsky DBA Astigmatic (AOETI).”), pole licencji („Licensed under the Apache License,
    Version 2.0”), adres licencji, opis pochodzenia liter i wersja 1.000. Po drugie w pliku
    `public/look/LICENCJA-coslinum-52.txt`, który jest pełnym tekstem licencji Apache 2.0 (ten sam tekst co
    w pliku pobranym ze Special Elite). Po trzecie w pliku `public/look/NOTICE-coslinum-52.txt`, czyli w nocie,
    która mówi, skąd są litery, które znaki pochodzą ze Special Elite i co w nich zmieniono; licencja Apache
    wymaga zaznaczenia takich zmian. Opis w plikach czcionek i notę napisał Claude po angielsku, Marcin może je zmienić.
    Kod aplikacji i narzędzi w tym repozytorium pozostaje na licencji MIT; Apache 2.0 dotyczy plików kroju.

## Jak z odbitek powstają litery

Narzędzia: `odbitki.py` (cięcie stron, grupowanie, składanie liter), `kroj.py` (zapis pliku czcionki),
`proba_odbitki.py`, `proba_odmiany.py`, `proba_waga.py`, `proba_odstepy.py` (strony próbne i ich zdjęcia).

1. Skan zamienia się na mapę tuszu: o ile każdy punkt jest ciemniejszy od papieru wokół. Długie poziome kreski
   (podkreślenia nagłówków) są usuwane.
2. Strona maszynopisu jest siatką o stałym kroku. Program znajduje wiersze i krok znaku, a potem wycina pole
   każdego znaku. Na jedenastu stronach jest około 20 000 odbić.
3. Odbicia podobne do siebie łączą się w grupy. Każda grupa dostała nazwę znaku po obejrzeniu jej uśrednionego obrazu
   (pliki `odbitki-etykiety-1.json`, `-2.json`, `-3.json`). Nazwane wzorce leżą w `odbitki-wzorce.npz`.
4. Odbicia tego samego znaku są nakładane na siebie i dopasowywane. Do czcionki trafiają trzy pojedyncze odbicia
   każdego znaku: pełne, mocno odbite i możliwie różne od siebie.
5. Brzeg każdego odbicia jest obrysowywany (biblioteka OpenCV), przeliczany na jednostki kroju i zapisywany
   jako kontur znaku (biblioteka fontTools).

Znaki złożone z części: litera `ź` nie ma własnych odbić na pobranych stronach, więc powstała z odbić litery `z`
i kreski wziętej z odbić litery `ń`. Wszystkie pozostałe znaki są obrysami pojedynczych odbić.

Zmiany względem odbić: usunięte drobiny tuszu i papieru, brzeg lekko wygładzony, litery przeskalowane do pola znaku
aplikacji. Brzeg nie jest pogrubiany.

## Co pochodzi z kroju używanego wcześniej

Z kroju „zai Olivetti Lettera 22” wzięte są wyłącznie miary liczbowe, dzięki którym wiersz 62 znaków układa się
w aplikacji tak samo: 1024 jednostki na em, szerokość znaku 500, hhea 701 / −191 / 286, OS/2 typo 490 / −146 / 103
i win 701 / 191, wysokość małych liter 345, wysokość wielkich 491.

Do porównań na obrazach próbnych tamten krój był wyświetlany obok nowego, mierzona była ilość tuszu w tym samym
tekście i grubość kresek na wyrenderowanym obrazie, a raz odczytane zostały skrajne wymiary kilku liter.
Żaden kontur ani fragment konturu tamtego kroju nie został skopiowany, obrysowany ani zapisany w nowych plikach.

## Wynik

Trzy pliki czcionek, po jednym odbiciu każdego znaku w każdym (stan z 2 grudnia 2026 r., 67 znaków):

| Plik | SHA-256 |
|---|---|
| `wynik/maszynopis-posrednie-a.ttf` | `bc173598cf3ec725117b7fecbc6544134afa46a7cd450775902cd077b10731c9` |
| `wynik/maszynopis-posrednie-b.ttf` | `97d926ec0511ecccde510e901ab13130c871f4abbbb230486b64bcb549595cb4` |
| `wynik/maszynopis-posrednie-c.ttf` | `1689c811b776f9bef6f57f81708ba24fc0167e832cc86af8d37cc648bbace0cd` |

Bank nazwanych wzorców `odbitki-wzorce.npz` w tamtym stanie: SHA-256
`e32255a5e028da8d6f2583b937baf1c8b4f120f4dde7cb29f53d9b83fb374e3a`. Bank urósł potem o wzorce rzadkich znaków
oraz liter `ś` i `ć`; w stanie, z którego zbudowana jest wersja 1.000, ma SHA-256
`86387a2771ac0011727d3cd14069a86d05bbc54ef967ccfbf2df31bd04dff2ae`.

Wersje narzędzi: Python 3.12.8, fontTools 4.60.1, shapely 2.1.2, numpy 2.2.4, scipy 1.16.3, OpenCV 4.12.0,
Pillow 11.3.0; zdjęcia stron próbnych robi Google Chrome bez okna.

Pliki włączone do aplikacji 2 grudnia 2026 r. (litery pośredniej wielkości):

| Plik | Stan | SHA-256 |
|---|---|---|
| `public/look/coslinum-52-a.ttf` | 85 znaków, około 7:10 | `f694c812671871b71afc51a836975c6a6f3ce88dcf13ab92896882e0e342467d` |
| `public/look/coslinum-52-b.ttf` | 85 znaków, około 7:10 | `1242031497eabab436545c7a2ab6e98947e28a2c3c1a2174e978058d4b981e8b` |
| `public/look/coslinum-52-c.ttf` | 85 znaków, około 7:10 | `0971d334981404d9910de11fc577b4e50aea1d53473494068f464c3f8fcf7d5d` |
| `public/look/coslinum-52-a.ttf` | 113 znaków, ze znakami zrekonstruowanymi | `3c7a32452e51e6c2e4df4c1025ee5618ad8c4c9c68677f725499bcbea9c9ba41` |
| `public/look/coslinum-52-b.ttf` | 113 znaków, ze znakami zrekonstruowanymi | `f6b0290bdcab87b3f9800c5e426c8d0c8f4d915c11de3cf873fbeea7fc9593cf` |
| `public/look/coslinum-52-c.ttf` | 113 znaków, ze znakami zrekonstruowanymi | `0f07ade56c245213a0b9b4732ef5f4a2d004766f2f1d14203777c4d7e5bfc76e` |
| `public/look/coslinum-52-a.ttf` | 113 znaków, z pięcioma znakami ze Special Elite | `b2427f464ff136cd22c63cb2f5da7cd92eb0c12eeb00fa336311629aab450d3e` |
| `public/look/coslinum-52-b.ttf` | 113 znaków, z pięcioma znakami ze Special Elite | `7334731f092286874595db1fd27d2b2e30643a978ae01b141e78ae7433ca0ff4` |
| `public/look/coslinum-52-c.ttf` | 113 znaków, z pięcioma znakami ze Special Elite | `bfa21b5fa05315100e052d822ed9e518a596323cdc72b1126b1ba5c5176edf96` |
| `public/look/coslinum-52-a.ttf` | wersja 1.000, z licencją Apache 2.0 w pliku | `c05238a1d05f3c0f1ed0ec79b2ab199b6e4114e8dcf1bb501e2b49558b330066` |
| `public/look/coslinum-52-b.ttf` | wersja 1.000, z licencją Apache 2.0 w pliku | `3cdde592c3f76b7727a827744da0e43c83e642e9dd40363625b6ded91211e026` |
| `public/look/coslinum-52-c.ttf` | wersja 1.000, z licencją Apache 2.0 w pliku | `a5b0ae4ce76191d7a765ddbfdd108f884cf48c72765fa3ae82a1935ccfc6d5b9` |
| `public/look/LICENCJA-coslinum-52.txt` | tekst licencji Apache 2.0 | `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30` |
| `public/look/NOTICE-coslinum-52.txt` | nota o prawach i pochodzeniu | `8301a5db7fc1258626efcdeebec90ee7200473bfbd158e40df10e83809261cb6` |

Między budową z wierszy „z pięcioma znakami ze Special Elite” a wersją 1.000 zmienił się tylko opis przekazywany
do tabeli nazw pliku. Przepisy na znaki (`rekonstrukcje.py`, `odbitki.py`), bank wzorców i odczyt stron mają daty
zmiany wcześniejsze niż poprzednia budowa, więc rysunek znaków powstał z tych samych danych tym samym sposobem.

## Czego ten zapis nie rozstrzyga

- **Jaki to krój.** Maszyny ani jej producenta nie ustalono. Jest to pismo typu pica, dziesięć znaków na cal.
  Pliki czcionek i opisy nie używają nazwy żadnego producenta maszyn ani kroju.
- **Stan prawny samego rysunku liter.** Ten plik opisuje fakty: skąd są litery i co z nimi zrobiono.
  Nie jest opinią prawną. Dotyczy to także pytania, czy do kroju zbudowanego programem z odbitek maszyny
  powstają prawa autorskie.

## Inne ślady tej pracy

- Rozmowa, w której praca się odbywała, jest zapisana w aplikacji Claude i da się ją wyeksportować.
- Obrazy kolejnych prób leżą w folderze aplikacji na komputerze Marcina jako `PLAN-kroj-*.png`,
  a stan pracy w `PLAN-kroj.md`; oba są poza repozytorium.
- Wypadek przy pracy z 2 grudnia: bank wzorców został uszkodzony błędną poprawką i odtworzony z plików etykiet;
  liczby odbić po odtworzeniu zgadzały się z wcześniejszymi.
