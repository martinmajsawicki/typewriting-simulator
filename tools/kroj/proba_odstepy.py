#!/usr/bin/env python3
"""Odstępy i moc odbicia: te same litery z odbitek w trzech wielkościach względem pola znaku.

Krok znaku w aplikacji jest stały (62 znaki w wierszu), więc „odstępy” zależą od tego, jak duża
jest litera w swoim polu. Strona pokazuje: litery wielkości pisma używanego dziś (z najmocniejszym
odbiciem), litery tak duże jak na skanie z 1952 roku i wielkość pośrednią.

Użycie: python3 proba_odstepy.py [--obraz ../../PLAN-kroj-odstepy.png]
"""
import argparse
import html
import json
import re
import sys

import numpy as np
from shapely import affinity

import kroj
import odbitki
import proba
import proba_odbitki as po
import proba_odmiany as pm
from pomiar import pokrycie

LITERY = "ABC"


def powieksz(ksztalty, skala):
    return {z: affinity.scale(g, xfact=skala, yfact=skala, origin=(kroj.SZER / 2, 0)) for z, g in ksztalty.items()}


def strona(warianty):
    ch = proba.ROZMIAR * kroj.SZER / kroj.EM
    lh = round(proba.ROZMIAR * 1.45)
    czcionki, reguly, bloki, duze = [], [], [], []
    for klucz, opis in warianty:
        for l in LITERY:
            czcionki.append(f'  @font-face {{ font-family: "Maszynopis {klucz} {l}"; src: url("maszynopis-{klucz}-{l.lower()}.ttf") format("truetype"); font-display: block; }}')
        reguly.append(f'  .{klucz} .z.v1, .{klucz} .z.v4 {{ font-family: "Maszynopis {klucz} B", cursive; }}')
        reguly.append(f'  .{klucz} .z.v2, .{klucz} .z.v5 {{ font-family: "Maszynopis {klucz} C", cursive; }}')
        bloki.append(pm.blok(opis, f'"Maszynopis {klucz} A"', proba.wiersze_z_odmianami(pm.AKAPIT), klucz))
        duze.append(pm.blok(opis, f'"Maszynopis {klucz} A"', proba.wiersze_z_odmianami(["Ta metoda pisania."]), klucz, proba.POW))
    nl = "\n"
    return f"""<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<title>Maszynopis: odstępy i moc odbicia</title>
<link rel="stylesheet" href="../../../public/styl.css">
<style>
{nl.join(czcionki)}
{nl.join(reguly)}
  :root {{ --rozmiar: {proba.ROZMIAR}px; --lh: {lh}px; --ch: {ch}px; --kolumny: {proba.KOLUMNY}; --margines: {proba.MARGINES}px;
           --gora: 70px; --dol: 80px; --grubosc: 400; }}
  html, body {{ height: auto; }}
  body {{ overflow: visible; padding: 40px 0 60px; }}
  .kartka {{ height: auto; margin: 0 auto; }}
  h2 {{ font: 600 15px/1.3 -apple-system, "Helvetica Neue", sans-serif; letter-spacing: .02em; color: #4a4439;
        margin: 54px 0 4px; padding-top: 14px; border-top: 1px solid #6f675a55; }}
  h2:first-child {{ margin-top: 0; padding-top: 0; border-top: 0; }}
  .opis {{ font: 600 13px/1.3 -apple-system, "Helvetica Neue", sans-serif; letter-spacing: .02em; color: #6f675a;
           margin: 24px 0 2px; }}
  .wzor {{ display: block; margin: 8px 0 0; width: 100%; }}
  #stan {{ display: none; }}
</style>
</head>
<body>
<div class="kartka">
  <h2>1. Wzór: wycinek skanu z 1952 roku w skali kartki (ten sam krok znaku)</h2>
  <img class="wzor" src="wzor-skan.jpg" alt="">
  <h2>2. Twój tekst na kartce, tak jak w aplikacji</h2>
  {pm.blok("pismo używane dziś", '"Olivetti Lettera 22"', proba.wiersze_z_odmianami(pm.AKAPIT))}
  {"".join(bloki)}
  <h2>3. Powiększenie</h2>
  {pm.blok("pismo używane dziś", '"Olivetti Lettera 22"', proba.wiersze_z_odmianami(["Ta metoda pisania."]), "", proba.POW)}
  {"".join(duze)}
</div>
<pre id="stan"></pre>
<script>
  document.fonts.ready.then(() => {{
    const stan = [...document.fonts].map((f) => `KROJ ${{f.family}} ${{f.status}}`);
    stan.push(`WYSOKOSC ${{Math.ceil(document.documentElement.scrollHeight)}}`);
    document.getElementById('stan').textContent = stan.join('\\n');
  }});
</script>
</body>
</html>
"""


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--obraz", default=str(proba.APP / "PLAN-kroj-odstepy.png"))
    a = ap.parse_args()
    _, odmiany, _ = odbitki.litery()
    # krok znaku na skanie w jednostkach kroju przy literach wielkości dzisiejszej: z miar skanu
    pola_ = json.loads((odbitki.WYNIK / "pola.json").read_text(encoding="utf-8"))
    x = sorted(p["x"] for p in pola_ if p["strona"] == 8 and p["wiersz"] == 11)
    krok_px = float(np.median(np.diff(x)))
    tekst = " ".join(pm.AKAPIT)
    cel = pokrycie(proba.OBECNY, tekst)
    skala_px = odbitki_skala()
    jak_skan = kroj.SZER / (krok_px * skala_px)          # o ile powiększyć litery, żeby krok był jak na skanie
    posrednia = (1 + jak_skan) / 2
    print(f"krok znaku na skanie: {krok_px:.2f} px; litery jak na skanie są {jak_skan:.2f} raza większe niż dziś")
    warianty = []
    for klucz, skala, tusz in (("dzis", 1.0, 0.99), ("posrednie", posrednia, None), ("skan", jak_skan, None)):
        ksztalty = [powieksz(o, skala) for o in odmiany]
        pliki = [proba.WYNIK / f"maszynopis-{klucz}-{l.lower()}.ttf" for l in LITERY]
        if tusz:
            d = po.dociaz(ksztalty[0], pliki[0], f"Maszynopis {klucz} A", tekst, cel * tusz)
        else:
            d = 0.0
            kroj.zapisz_czcionke(ksztalty[0], pliki[0], f"Maszynopis {klucz} A")
        for nr in (1, 2):
            kroj.zapisz_czcionke(odbitki.pogrub(ksztalty[nr], d), pliki[nr], f"Maszynopis {klucz} {LITERY[nr]}")
        udzial = float(np.mean([pokrycie(p, tekst) for p in pliki])) / cel
        nazwa = {"dzis": "litery wielkości dzisiejszej, odbite najmocniej",
                 "posrednie": "litery pośredniej wielkości, bez pogrubiania",
                 "skan": "litery tak duże jak na skanie, bez pogrubiania"}[klucz]
        opis = f"{nazwa}: wysokość małej litery {kroj.XH * skala / kroj.SZER * 100:.0f}% kroku znaku, {udzial * 100:.0f}% tuszu pisma używanego dziś"
        warianty.append((klucz, opis))
        print(f"  {opis} (odsunięcie brzegu {d:.1f})")
    plik_strony = proba.WYNIK / "odstepy.html"
    plik_strony.write_text(strona(warianty), encoding="utf-8")
    dom = proba.chrome(f"--window-size={proba.SZER_OKNA},1200", "--dump-dom", plik_strony.as_uri())
    stan = html.unescape(re.search(r'<pre id="stan">(.*?)</pre>', dom, re.S).group(1))
    kroje = re.findall(r"KROJ (.+) (\w+)", stan)
    assert len(kroje) >= 10 and all(s == "loaded" for _, s in kroje), f"nie każdy krój się wczytał: {kroje}"
    wysokosc = int(re.search(r"WYSOKOSC (\d+)", stan).group(1))
    proba.chrome(f"--window-size={proba.SZER_OKNA},{wysokosc}", f"--screenshot={a.obraz}", plik_strony.as_uri())
    print(f"obraz: {a.obraz}")


def odbitki_skala():
    """Jednostki kroju na piksel skanu, tak jak liczy je odbitki.litery (wysokość małej litery = 345)."""
    return odbitki.OSTATNIA_SKALA


if __name__ == "__main__":
    sys.exit(main())
