#!/usr/bin/env python3
"""Próba 4: pełne polskie litery z odbitek i trzy różne odbicia każdej litery.

Buduje trzy czcionki, z których każda zawiera inne prawdziwe odbicie każdego znaku. Strona próbna
przydziela znakom czcionki według tej samej odmiany odbicia (v0-v5), którą aplikacja nadaje każdemu
znakowi, więc dwie takie same litery obok siebie zwykle różnią się od siebie.

Użycie: python3 proba_odmiany.py [--tusz 0.88] [--obraz ../../PLAN-kroj-proba-4.png]
Przed uruchomieniem: python3 odbitki.py czytaj SKANY...
"""
import argparse
import html
import re
import sys

from fontTools.ttLib import TTFont

import kroj
import odbitki
import proba
import proba_odbitki as po
from pomiar import pokrycie

AKAPIT = [
    "Zażółć gęślą jaźń. Ta metoda pisania jest dużo lepsza. Pisanie",
    "w ten sposób jest ładniejsze. Dźwięk jest dużo lepszy. Podoba",
    "mi się to dużo bardziej. To jest ładne. To jest zabawne. To",
    "daje skupienie.",
]
DUZE = ["Zażółć gęślą jaźń.", "aaa eee nnn zzz oo"]
LITERY = "ABC"


def blok(opis, pismo, tresc, klasa="", rozmiar=None):
    styl = f"--pismo: {pismo}, cursive;"
    if rozmiar:
        styl += f" --rozmiar: {rozmiar}px; --lh: {round(rozmiar * 1.3)}px; --ch: {rozmiar * kroj.SZER / kroj.EM}px;"
    return f"<div class=\"opis\">{opis}</div><div class=\"pismo {klasa}\" style='{styl}'>{tresc}</div>"


def strona(udzial):
    ch = proba.ROZMIAR * kroj.SZER / kroj.EM
    lh = round(proba.ROZMIAR * 1.45)
    czcionki = "\n".join(
        f'  @font-face {{ font-family: "Maszynopis Odbicie {l}"; src: url("maszynopis-odbicie-{l.lower()}.ttf") format("truetype"); font-display: block; }}'
        for l in LITERY)
    obecne, jedno, trzy = '"Olivetti Lettera 22"', '"Maszynopis Odbicie A"', '"Maszynopis Odbicie A"'
    return f"""<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<title>Maszynopis: próba kroju 4</title>
<link rel="stylesheet" href="../../../public/styl.css">
<style>
{czcionki}
  :root {{ --rozmiar: {proba.ROZMIAR}px; --lh: {lh}px; --ch: {ch}px; --kolumny: {proba.KOLUMNY}; --margines: {proba.MARGINES}px;
           --gora: 70px; --dol: 80px; --grubosc: 400; }}
  html, body {{ height: auto; }}
  body {{ overflow: visible; padding: 40px 0 60px; }}
  .kartka {{ height: auto; margin: 0 auto; }}
  /* trzy odbicia: odmiana znaku, którą nadaje aplikacja, wybiera jedną z trzech czcionek */
  .trzy .z.v1, .trzy .z.v4 {{ font-family: "Maszynopis Odbicie B", cursive; }}
  .trzy .z.v2, .trzy .z.v5 {{ font-family: "Maszynopis Odbicie C", cursive; }}
  h2 {{ font: 600 15px/1.3 -apple-system, "Helvetica Neue", sans-serif; letter-spacing: .02em; color: #4a4439;
        margin: 54px 0 4px; padding-top: 14px; border-top: 1px solid #6f675a55; }}
  h2:first-child {{ margin-top: 0; padding-top: 0; border-top: 0; }}
  .opis {{ font: 600 13px/1.3 -apple-system, "Helvetica Neue", sans-serif; letter-spacing: .02em; color: #6f675a;
           margin: 24px 0 2px; }}
  #stan {{ display: none; }}
</style>
</head>
<body>
<div class="kartka">
  <h2>1. Twój tekst na kartce, tak jak w aplikacji</h2>
  {blok("pismo używane dziś", obecne, proba.wiersze_z_odmianami(AKAPIT))}
  {blok(f"nowe pismo z odbitek, trzy różne odbicia każdej litery ({udzial * 100:.0f}% tuszu pisma używanego dziś)", trzy, proba.wiersze_z_odmianami(AKAPIT), "trzy")}
  {blok("nowe pismo z odbitek, jedno odbicie każdej litery", jedno, proba.wiersze_z_odmianami(AKAPIT))}

  <h2>2. Powiększenie: te same litery obok siebie</h2>
  {blok("pismo używane dziś", obecne, proba.wiersze_z_odmianami(DUZE), "", proba.POW)}
  {blok("nowe pismo, trzy różne odbicia każdej litery", trzy, proba.wiersze_z_odmianami(DUZE), "trzy", proba.POW)}
  {blok("nowe pismo, jedno odbicie każdej litery", jedno, proba.wiersze_z_odmianami(DUZE), "", proba.POW)}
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
    ap.add_argument("--tusz", type=float, default=0.88, help="ile tuszu ma mieć pismo jako część pisma używanego dziś")
    ap.add_argument("--obraz", default=str(proba.APP / "PLAN-kroj-proba-4.png"))
    a = ap.parse_args()
    assert max(len(w) for w in AKAPIT) <= proba.KOLUMNY

    _, odmiany, licznosc = odbitki.litery()
    potrzebne = set("".join(AKAPIT + DUZE)) - {" "}
    brak = sorted(potrzebne - set(odmiany[0]))
    assert not brak, f"w odbitkach brakuje znaków: {brak}"
    print(f"znaków: {len(odmiany[0])}: " + "".join(sorted(odmiany[0])))
    print("złożone z części (bez własnych odbić): " + "".join(z for z, n in licznosc.items() if n == 0))

    tekst = " ".join(AKAPIT)
    cel = pokrycie(proba.OBECNY, tekst)
    pliki = [proba.WYNIK / f"maszynopis-odbicie-{l.lower()}.ttf" for l in LITERY]
    d = po.dociaz(odmiany[0], pliki[0], "Maszynopis Odbicie A", tekst, cel * a.tusz)
    for nr in (1, 2):
        kroj.zapisz_czcionke(odbitki.pogrub(odmiany[nr], d), pliki[nr], f"Maszynopis Odbicie {LITERY[nr]}")
    udzialy = [pokrycie(p, tekst) / cel for p in pliki]
    print(f"odsunięcie brzegu {d:.1f} jednostki; tusz trzech czcionek: " + ", ".join(f"{u * 100:.0f}%" for u in udzialy))
    for p in pliki:
        cmap = TTFont(str(p)).getBestCmap()
        assert all(ord(z) in cmap for z in potrzebne)
        f = TTFont(str(p))
        assert {adv for adv, _ in f["hmtx"].metrics.values()} == {kroj.SZER} and f["post"].isFixedPitch == 1
        nazwy = " ".join(str(n) for n in f["name"].names).lower()
        assert "olivetti" not in nazwy and "lettera" not in nazwy

    plik_strony = proba.WYNIK / "proba-4.html"
    plik_strony.write_text(strona(sum(udzialy) / 3), encoding="utf-8")
    dom = proba.chrome(f"--window-size={proba.SZER_OKNA},1200", "--dump-dom", plik_strony.as_uri())
    stan = html.unescape(re.search(r'<pre id="stan">(.*?)</pre>', dom, re.S).group(1))
    kroje = re.findall(r"KROJ (.+) (\w+)", stan)
    assert len(kroje) >= 4 and all(s == "loaded" for _, s in kroje), f"nie każdy krój się wczytał: {kroje}"
    wysokosc = int(re.search(r"WYSOKOSC (\d+)", stan).group(1))
    proba.chrome(f"--window-size={proba.SZER_OKNA},{wysokosc}", f"--screenshot={a.obraz}", plik_strony.as_uri())
    print(f"obraz: {a.obraz}")


if __name__ == "__main__":
    sys.exit(main())
