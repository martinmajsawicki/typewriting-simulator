#!/usr/bin/env python3
"""Buduje krój Coslinum 52 dla aplikacji: trzy pliki czcionek w public/look/.

Każdy plik zawiera inne prawdziwe odbicie każdego znaku. Aplikacja wybiera plik według odmiany odbicia,
którą nadaje każdemu znakowi, więc takie same litery obok siebie zwykle się różnią.

Użycie: python3 zbuduj_coslinum.py [--wynik ../../public/look]
Przed uruchomieniem: python3 odbitki.py czytaj ../../look-source/prl-koszalin-1952/*.jpg
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
from fontTools.ttLib import TTFont
from shapely import affinity

import kroj
import odbitki

RODZINY = ["Coslinum 52", "Coslinum 52 B", "Coslinum 52 C"]
PLIKI = ["coslinum-52-a.ttf", "coslinum-52-b.ttf", "coslinum-52-c.ttf"]
# Opis w pliku czcionki: prawa, licencja i pochodzenie. Licencję wybrał Marcin 2 grudnia 2026 r.
OPIS = {
    "copyright": ("Copyright 2026 Marcin Sawicki. Glyphs ? ! & @ $ adapted from Special Elite, "
                  "Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI)."),
    "version": "Version 1.000",
    "designer": "Marcin Sawicki",
    "description": ("Outlines of typewriter impressions found in a 1952 typescript: minutes of the Municipal National "
                    "Council in Koszalin, held by Archiwum Panstwowe w Koszalinie (unit 26/130/0/1/6). "
                    "Coslinum is the Latin name of Koszalin. The three files hold three different impressions "
                    "of every character."),
    "licenseDescription": "Licensed under the Apache License, Version 2.0",
    "licenseInfoURL": "http://www.apache.org/licenses/LICENSE-2.0",
}
# znaki, których maszyna z 1952 roku nie miała osobno: pokazują się jej znakiem
ZASTEPSTWA = {"–": "-", "—": "-", "‑": "-", "−": "-", "„": '"', "”": '"', "“": '"', "«": '"', "»": '"',
              "’": "'", "‘": "'", "‚": ",", "{": "(", "}": ")", "×": "x", "\u00a0": " "}
# znaki, które nie wchodzą do kroju mimo odbić na stronach (dziś żaden)
WYKLUCZONE = ""
# krój ma wystarczyć do pisania po polsku i po angielsku bez pomocy innej czcionki:
# wszystkie znaki z klawiatury, polskie litery i znaki, które wstawia system przy pisaniu
POTRZEBNE = ("abcdefghijklmnopqrstuvwxyząćęłńóśźż" "ABCDEFGHIJKLMNOPQRSTUVWXYZĄĆĘŁŃÓŚŹŻ" "0123456789"
             ".,:;!?-_()[]{}/\\|'`~@#$%^&*+=<>§°…–—„”’" + '"')


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--wynik", default=str(Path(__file__).resolve().parents[2] / "public" / "look"))
    a = ap.parse_args()
    _, odmiany, licznosc = odbitki.litery()
    # wielkość liter: pośrednia między pismem używanym wcześniej a skanem (decyzja z 2 grudnia 2026 r.)
    pola_ = json.loads((odbitki.WYNIK / "pola.json").read_text(encoding="utf-8"))
    kroki = []
    for strona in sorted({p["strona"] for p in pola_}):
        for wiersz in sorted({p["wiersz"] for p in pola_ if p["strona"] == strona})[5:8]:
            x = sorted(p["x"] for p in pola_ if p["strona"] == strona and p["wiersz"] == wiersz)
            kroki += [d for d in np.diff(x) if 20 < d < 40]
    krok_px = float(np.median(kroki))
    jak_skan = kroj.SZER / (krok_px * odbitki.OSTATNIA_SKALA)
    skala = (1 + jak_skan) / 2
    print(f"krok znaku na skanie {krok_px:.2f} px; litery powiększone {skala:.3f} raza (mała litera to {kroj.XH * skala / kroj.SZER * 100:.0f}% kroku znaku)")
    for nr, (rodzina, plik) in enumerate(zip(RODZINY, PLIKI)):
        ksztalty = {z: affinity.scale(g, xfact=skala, yfact=skala, origin=(kroj.SZER / 2, 0))
                    for z, g in odmiany[nr].items() if z not in WYKLUCZONE}
        kroj.zapisz_czcionke(ksztalty, Path(a.wynik) / plik, rodzina, zastepstwa=ZASTEPSTWA,
                             opis=dict(OPIS, uniqueFontIdentifier=f"{rodzina} 1.000"))
        f = TTFont(str(Path(a.wynik) / plik))
        assert {adv for adv, _ in f["hmtx"].metrics.values()} == {kroj.SZER} and f["post"].isFixedPitch == 1
        nazwy = " ".join(str(n) for n in f["name"].names).lower()
        assert "olivetti" not in nazwy and "lettera" not in nazwy
    cmap = TTFont(str(Path(a.wynik) / PLIKI[0])).getBestCmap()
    mam = "".join(z for z in POTRZEBNE if ord(z) in cmap)
    brak = "".join(z for z in POTRZEBNE if ord(z) not in cmap)
    licznosc = {z: n for z, n in licznosc.items() if z not in WYKLUCZONE}
    print(f"znaków w kroju: {len(licznosc)}")
    print("z prawdziwych odbić:", "".join(sorted(z for z, n in licznosc.items() if n > 0)))
    print("z jednego lub dwóch odbić:", "".join(sorted(z for z, n in licznosc.items() if 0 < n < 3)))
    zrek = set(odbitki.OSTATNIE_REKONSTRUKCJE)
    print("złożone z części:", "".join(sorted(z for z, n in licznosc.items() if n == 0 and z not in zrek)))
    print("zrekonstruowane:", "".join(sorted(z for z in licznosc if z in zrek)))
    print("brakuje do polskiego i angielskiego:", brak)
    (Path(__file__).parent / "wynik" / "coslinum-znaki.json").write_text(json.dumps(
        {"licznosc": licznosc, "rekonstrukcje": odbitki.OSTATNIE_REKONSTRUKCJE, "brak": brak, "skala": skala},
        ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    sys.exit(main())
