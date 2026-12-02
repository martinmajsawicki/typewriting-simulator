#!/usr/bin/env python3
"""Stopnie mocy odbicia: ten sam tekst literami z odbitek, od wagi ze skanu do wagi pisma używanego dziś.

Litery są te same, zmienia się tylko odsunięcie brzegu, czyli ilość tuszu. Strona pokazuje stopnie
jeden pod drugim na kartce aplikacji, żeby dało się wybrać moc odbicia wzrokiem.

Użycie: python3 proba_waga.py [--obraz ../../PLAN-kroj-moc-odbicia.png]
Przed uruchomieniem: python3 odbitki.py czytaj SKANY...
"""
import argparse
import html
import re
import sys

import kroj
import odbitki
import proba
import proba_odbitki as po
from pomiar import pokrycie

STOPNIE = [None, 0.825, 0.88, 0.935, 0.99]      # część tuszu pisma używanego dziś; None to waga ze skanu
TEKST = po.AKAPIT[:3]
DUZY = "Kędzierski Kazimierz"


def strona(opisy):
    ch = proba.ROZMIAR * kroj.SZER / kroj.EM
    lh = round(proba.ROZMIAR * 1.45)
    czcionki = "\n".join(
        f'  @font-face {{ font-family: "Maszynopis Moc {i}"; src: url("maszynopis-moc-{i}.ttf") format("truetype"); font-display: block; }}'
        for i in range(len(STOPNIE)))

    def blok(pismo, opis, tresc, rozmiar=None):
        styl = f"--pismo: {pismo}, cursive;"
        if rozmiar:
            styl += f" --rozmiar: {rozmiar}px; --lh: {round(rozmiar * 1.3)}px; --ch: {rozmiar * kroj.SZER / kroj.EM}px;"
        return f"<div class=\"opis\">{opis}</div><div class=\"pismo\" style='{styl}'>{tresc}</div>"
    w_aplikacji = blok('"Olivetti Lettera 22"', "pismo używane dziś", proba.wiersze_z_odmianami(TEKST)) + "".join(
        blok(f'"Maszynopis Moc {i}"', o, proba.wiersze_z_odmianami(TEKST)) for i, o in enumerate(opisy))
    duze = blok('"Olivetti Lettera 22"', "pismo używane dziś", proba.wiersze([DUZY]), 96) + "".join(
        blok(f'"Maszynopis Moc {i}"', o, proba.wiersze([DUZY]), 96) for i, o in enumerate(opisy))
    return f"""<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<title>Maszynopis: moc odbicia</title>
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
  .opis {{ font: 600 13px/1.3 -apple-system, "Helvetica Neue", sans-serif; letter-spacing: .02em; color: #6f675a;
           margin: 24px 0 2px; }}
  #stan {{ display: none; }}
</style>
</head>
<body>
<div class="kartka">
  <h2>1. Moc odbicia tak, jak w aplikacji: od najlżejszego do najmocniejszego</h2>
  {w_aplikacji}
  <h2>2. Te same stopnie w powiększeniu</h2>
  {duze}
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
    ap.add_argument("--obraz", default=str(proba.APP / "PLAN-kroj-moc-odbicia.png"))
    a = ap.parse_args()
    _, odmiany, _ = odbitki.litery()
    odbicia_ = odmiany[0]
    tekst = " ".join(po.AKAPIT)
    cel = pokrycie(proba.OBECNY, tekst)
    opisy = []
    for i, stopien in enumerate(STOPNIE):
        plik = proba.WYNIK / f"maszynopis-moc-{i}.ttf"
        rodzina = f"Maszynopis Moc {i}"
        if stopien is None:
            kroj.zapisz_czcionke(odbicia_, plik, rodzina)
            d = 0.0
        else:
            d = po.dociaz(odbicia_, plik, rodzina, tekst, cel * stopien)
        udzial = pokrycie(plik, tekst) / cel
        opisy.append(f"stopień {i + 1}: {udzial * 100:.0f}% tuszu pisma używanego dziś"
                     + (" (tak jak na skanie z 1952 roku)" if stopien is None else ""))
        print(f"stopień {i + 1}: odsunięcie brzegu {d:.1f} jednostki, {udzial * 100:.0f}% tuszu wzorca")
    plik_strony = proba.WYNIK / "moc-odbicia.html"
    plik_strony.write_text(strona(opisy), encoding="utf-8")
    dom = proba.chrome(f"--window-size={proba.SZER_OKNA},1200", "--dump-dom", plik_strony.as_uri())
    stan = html.unescape(re.search(r'<pre id="stan">(.*?)</pre>', dom, re.S).group(1))
    kroje = re.findall(r"KROJ (.+) (\w+)", stan)
    assert len(kroje) >= len(STOPNIE) + 1 and all(s == "loaded" for _, s in kroje), "nie każdy krój się wczytał"
    wysokosc = int(re.search(r"WYSOKOSC (\d+)", stan).group(1))
    proba.chrome(f"--window-size={proba.SZER_OKNA},{wysokosc}", f"--screenshot={a.obraz}", plik_strony.as_uri())
    print(f"obraz: {a.obraz}")


if __name__ == "__main__":
    sys.exit(main())
