# Skąd są dźwięki

Wszystkie pliki `.wav` w tym folderze pochodzą z jednego nagrania maszyny do pisania Olivetti Lettera 22.

- Nagranie: „typewriter-olivetti-lettra-22.wav”, autor keithpeter, serwis Freesound, rok 2011.
- Adres: https://freesound.org/s/123344
- Licencja: Creative Commons 0 (domena publiczna), więc nagranie wolno kopiować i przerabiać bez podawania autora.
- Pobrana wersja: publiczny plik do odsłuchu ze strony nagrania (MP3, 128 kb/s, mono, 44,1 kHz, 2,5 MB), pobrany 30 listopada 2026. Kopia leży w `sound-source/olivetti-lettera-22-hq.mp3`. Oryginalny plik WAV (8,9 MB) wymaga konta na Freesound.

## Co jest w plikach

| Pliki | Co to jest | Jak powstały |
|---|---|---|
| `uderzenie-01.wav` do `uderzenie-14.wav` | uderzenie litery razem z cichym stukiem wracającej dźwigni | 14 najczystszych z 210 uderzeń w nagraniu: bez przesterowania, z ciszą przed i bez innego uderzenia w ciągu 240 ms po |
| `spacja-1.wav` do `spacja-5.wav` | belka spacji: dwa ciche stuki w odstępie około 120 ms | wycięte spomiędzy liter |
| `pusty.wav` | pojedynczy cichy stuk | pierwsza połowa jednej spacji |
| `dzwonek.wav` | dzwonek przed końcem wiersza | patrz niżej |
| `karetka-1.wav`, `karetka-2.wav` | powrót karetki: dźwignia, przesuw, uderzenie o zderzak, ząbki interlinii | dwa z pięciu powrotów w nagraniu, podgłośnione, bo w nagraniu są dużo cichsze od liter |
| `kartka.wav` | wkręcanie kartki pokrętłem wałka | początek nagrania |
| `cofniecie.wav` | pojedynczy ząbek zapadki wałka | z wkręcania kartki; w nagraniu nikt nie cofa karetki, więc to najbliższy dźwięk z tej samej maszyny |

Głośność próbek jest wyrównana, a proporcje między dźwiękami ustawia tabela `GLOSNOSCI` w `public/js/dzwiek.js`.

## Dzwonek

W nagraniu dzwonek dźwięczy przez kilka następnych uderzeń, więc nie da się go wyciąć jako czystego fragmentu. Plik `dzwonek.wav` zawiera prawdziwy początek dzwonienia (pierwsze 40 ms po uderzeniu młotka), a dalej dwa tony zmierzone w tym nagraniu, 3071 Hz i 7666 Hz, gasnące w zmierzonym tempie około 36 dB na sekundę.

## Odtworzenie próbek

Skrypty leżą w `tools/sound/` i wymagają programu ffmpeg oraz Pythona z bibliotekami numpy i scipy. Polecenia uruchamia się w folderze aplikacji:

```bash
ffmpeg -i sound-source/olivetti-lettera-22-hq.mp3 -ac 1 -ar 44100 -c:a pcm_s16le /tmp/calosc.wav
```

```bash
python3 tools/sound/zdarzenia.py /tmp/calosc.wav /tmp/zdarzenia.json
```

```bash
python3 tools/sound/potnij.py /tmp/calosc.wav /tmp/zdarzenia.json public/sounds
```

Miejsca cięcia dla dzwonka, powrotów karetki i wkręcania kartki są wpisane w `potnij.py` jako czasy w sekundach tego konkretnego nagrania. Przy innym nagraniu trzeba je wyznaczyć od nowa.
