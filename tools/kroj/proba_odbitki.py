#!/usr/bin/env python3
"""Próba 3: litery złożone z odbić prawdziwej maszyny (skany z 1952 roku) obok pisma używanego dziś.

Buduje trzy czcionki z kształtów przygotowanych przez odbitki.py, składa stronę porównawczą
na stylach kartki i robi jej zdjęcie w Chrome bez okna.

Użycie: python3 proba_odbitki.py SKAN_WZORCOWY.jpg [--obraz ../../PLAN-kroj-proba-3.png]
Przed uruchomieniem: python3 odbitki.py czytaj SKANY...
"""
import argparse
import html
import json
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from fontTools.ttLib import TTFont

import kroj
import odbitki
import proba
from pomiar import pokrycie

WYNIK = proba.WYNIK
OBECNY = proba.OBECNY

AKAPIT = [
    "Józef, Czerniak Maria, Kocik Mieczysław, Pruchniak Stanisław,",
    "dyszewski Adam, Kędzierski Kazimierz, Cichocki Aleksander,",
    "Szczepańska Zofia, Milewicz Antoni, Kaczmarek Jan. Przed-",
    "stawiciele Zakładów Rybnych, Browaru Państwowego i Centrali.",
]
ZDANIE = "Kędzierski Józef."
WZOR_STRONA, WZOR_WIERSZE = 0, (11, 12)       # wiersze skanu, które pokazuje wycinek wzorca

RODZINY = {
    "srednia": "Maszynopis Proba 3 Srednia",
    "mocna": "Maszynopis Proba 3 Mocna",
    "odbicia": "Maszynopis Proba 3 Odbicia",
}
NAZWA = {
    "obecny": "pismo używane dziś",
    "srednia": "próba 3: litery złożone z wielu odbić, tak mocne jak na skanie",
    "mocna": "próba 3: te same litery, odbite mocniej",
    "odbicia": "próba 3: jedno prawdziwe odbicie każdej litery, odbite mocniej",
}
PISMO = {"obecny": '"Olivetti Lettera 22", cursive', **{k: f'"{v}", cursive' for k, v in RODZINY.items()}}


def blok(ktory, tresc, rozmiar=None):
    styl = f"--pismo: {PISMO[ktory]};"
    if rozmiar:
        styl += f" --rozmiar: {rozmiar}px; --lh: {round(rozmiar * 1.45)}px; --ch: {rozmiar * kroj.SZER / kroj.EM}px;"
    return (f'<div class="opis">{NAZWA[ktory]}</div>'
            f"<div class=\"pismo\" data-kroj=\"{ktory}\" style='{styl}'>{tresc}</div>")


def wycinek_wzorca(skan, plik):
    """Wycina ze skanu wiersze, które strona pokazuje jako wzór, w skali pisma na kartce."""
    pola_ = json.loads((odbitki.WYNIK / "pola.json").read_text(encoding="utf-8"))
    moje = [p for p in pola_ if p["strona"] == WZOR_STRONA and p["wiersz"] in WZOR_WIERSZE]
    x0 = min(p["x"] for p in moje) - 16
    y0, y1 = min(p["y"] for p in moje) - 52, max(p["y"] for p in moje) + 26
    krok = np.median(np.diff(sorted({round(p["x"], 1) for p in moje if p["wiersz"] == WZOR_WIERSZE[0]})))
    obraz = cv2.imread(str(skan))[int(y0):int(y1), int(x0):int(x0 + 62 * krok)]
    cv2.imwrite(str(plik), obraz, [cv2.IMWRITE_JPEG_QUALITY, 92])
    return obraz.shape[1], obraz.shape[0], float(krok)


def strona(szer_wzoru, krok_wzoru):
    ch = proba.ROZMIAR * kroj.SZER / kroj.EM
    lh = round(proba.ROZMIAR * 1.45)
    czcionki = "\n".join(
        f'  @font-face {{ font-family: "{r}"; src: url("maszynopis-proba3-{k}.ttf") format("truetype"); font-display: block; }}'
        for k, r in RODZINY.items())
    return f"""<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<title>Maszynopis: próba kroju 3</title>
<link rel="stylesheet" href="../../../public/styl.css">
<style>
{czcionki}
  :root {{ --rozmiar: {proba.ROZMIAR}px; --lh: {lh}px; --ch: {ch}px; --kolumny: {proba.KOLUMNY}; --margines: {proba.MARGINES}px;
           --gora: 70px; --dol: 80px; --grubosc: 400; }}
  html, body {{ height: auto; }}
  body {{ overflow: visible; padding: 40px 0 60px; }}
  .kartka {{ height: auto; margin: 0 auto; }}
  h2 {{ font: 600 15px/1.3 -apple-system, "Helvetica Neue", sans-serif; letter-spacing: .02em; color: #4a4439;
        margin: 54px 0 4px; padding-top: 14px; border-top: 1px solid #6f675a55; }}
  h2:first-child {{ margin-top: 0; padding-top: 0; border-top: 0; }}
  .opis {{ font: 12.5px/1.3 -apple-system, "Helvetica Neue", sans-serif; letter-spacing: .02em; color: #6f675a;
           margin: 22px 0 2px; }}
  .wzor {{ display: block; margin: 8px 0 0; width: {szer_wzoru * ch / krok_wzoru:.1f}px; }}
  #stan {{ display: none; }}
</style>
</head>
<body>
<div class="kartka">
  <h2>1. Wzór: wycinek protokołu z 23 lutego 1952 roku (Archiwum Państwowe w Koszalinie), w skali pisma na kartce</h2>
  <img class="wzor" src="wzor-skan.jpg" alt="">

  <h2>2. Ten sam tekst na kartce aplikacji, tak jak w aplikacji: linia pisma lekko faluje</h2>
  {blok("obecny", proba.wiersze_z_odmianami(AKAPIT))}
  {blok("odbicia", proba.wiersze_z_odmianami(AKAPIT))}
  {blok("mocna", proba.wiersze_z_odmianami(AKAPIT))}
  {blok("srednia", proba.wiersze_z_odmianami(AKAPIT))}

  <h2>3. Powiększenie, bez falowania</h2>
  {blok("obecny", proba.wiersze([ZDANIE]), proba.POW)}
  {blok("odbicia", proba.wiersze([ZDANIE]), proba.POW)}
  {blok("mocna", proba.wiersze([ZDANIE]), proba.POW)}
  {blok("srednia", proba.wiersze([ZDANIE]), proba.POW)}
</div>
<pre id="stan"></pre>
<script>
  document.fonts.ready.then(() => {{
    const stan = [...document.fonts].map((f) => `KROJ ${{f.family}} ${{f.status}}`);
    for (const p of document.querySelectorAll('.pismo')) {{
      const w = p.querySelector('.wiersz');
      const zakres = document.createRange(); zakres.selectNodeContents(w);
      const krok = parseFloat(getComputedStyle(p).getPropertyValue('--ch'));
      stan.push(`WIERSZ ${{p.dataset.kroj}} szer=${{zakres.getBoundingClientRect().width.toFixed(1)}} oczekiwana=${{(w.textContent.length * krok).toFixed(1)}}`);
    }}
    stan.push(`WYSOKOSC ${{Math.ceil(document.documentElement.scrollHeight)}}`);
    document.getElementById('stan').textContent = stan.join('\\n');
  }});
</script>
</body>
</html>
"""


def dociaz(ksztalty, plik, rodzina, tekst, cel):
    """Dobiera pogrubienie brzegu tak, żeby tuszu w tekście było tyle co w piśmie używanym dziś."""
    d_min, d_maks = 0.0, 30.0
    for _ in range(7):
        d = (d_min + d_maks) / 2
        kroj.zapisz_czcionke(odbitki.pogrub(ksztalty, d), plik, rodzina)
        if pokrycie(plik, tekst) < cel:
            d_min = d
        else:
            d_maks = d
    return d


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("skan")
    ap.add_argument("--obraz", default=str(proba.APP / "PLAN-kroj-proba-3.png"))
    a = ap.parse_args()

    srednie, odmiany, licznosc = odbitki.litery()
    odbicia_ = odmiany[0]
    print("znaki i liczba odbić: " + " ".join(f"{z}:{n}" for z, n in sorted(licznosc.items(), key=lambda x: -x[1])))
    potrzebne = set("".join(AKAPIT) + ZDANIE) - {" "}
    brak = sorted(potrzebne - set(srednie))
    assert not brak, f"w odbitkach brakuje znaków: {brak}"
    assert max(len(w) for w in AKAPIT) <= proba.KOLUMNY

    pliki = {k: WYNIK / f"maszynopis-proba3-{k}.ttf" for k in RODZINY}
    tekst = " ".join(AKAPIT)
    cel = pokrycie(OBECNY, tekst)
    kroj.zapisz_czcionke(srednie, pliki["srednia"], RODZINY["srednia"])
    d1 = dociaz(srednie, pliki["mocna"], RODZINY["mocna"], tekst, cel * 0.97)
    d2 = dociaz(odbicia_, pliki["odbicia"], RODZINY["odbicia"], tekst, cel * 0.97)
    print(f"pogrubienie brzegu: litery uśrednione {d1:.1f}, pojedyncze odbicia {d2:.1f} jednostek")
    print(f"pokrycie tuszem akapitu: pismo używane dziś {cel:.4f}")
    for k, plik in pliki.items():
        cmap = TTFont(str(plik)).getBestCmap()
        assert all(ord(z) in cmap for z in potrzebne)
        nazwy = " ".join(str(n) for n in TTFont(str(plik))["name"].names).lower()
        assert "olivetti" not in nazwy and "lettera" not in nazwy
        print(f"  {NAZWA[k]}: {pokrycie(plik, tekst) / cel * 100:.0f}% wzorca")

    szer, _, krok = wycinek_wzorca(a.skan, WYNIK / "wzor-skan.jpg")
    plik_strony = WYNIK / "proba-3.html"
    plik_strony.write_text(strona(szer, krok), encoding="utf-8")
    dom = proba.chrome(f"--window-size={proba.SZER_OKNA},1200", "--dump-dom", plik_strony.as_uri())
    stan = html.unescape(re.search(r'<pre id="stan">(.*?)</pre>', dom, re.S).group(1))
    kroje = re.findall(r"KROJ (.+) (\w+)", stan)
    print("\n".join(l for l in stan.splitlines() if not l.startswith("WIERSZ")))
    assert len(kroje) >= 4 and all(s == "loaded" for _, s in kroje), "nie każdy krój się wczytał"
    for ktory, sz, oczek in re.findall(r"WIERSZ (\w+) szer=([\d.]+) oczekiwana=([\d.]+)", stan):
        assert abs(float(sz) - float(oczek)) < 1.5, f"wiersz „{ktory}” nie jest złożony pismem o stałym kroku"
    wysokosc = int(re.search(r"WYSOKOSC (\d+)", stan).group(1))
    proba.chrome(f"--window-size={proba.SZER_OKNA},{wysokosc}", f"--screenshot={a.obraz}", plik_strony.as_uri())
    print(f"obraz: {a.obraz}")


if __name__ == "__main__":
    sys.exit(main())
