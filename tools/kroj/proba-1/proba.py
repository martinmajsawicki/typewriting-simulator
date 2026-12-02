#!/usr/bin/env python3
"""Próba kroju: buduje czcionki, składa stronę porównawczą na stylach kartki i robi jej zdjęcie.

Strona używa prawdziwego public/styl.css (papier, kolor tuszu, text-shadow, wysokość wiersza)
i pokazuje te same wiersze krojem używanym dziś w aplikacji oraz krojem próbnym. Zdjęcie robi
Chrome bez okna, z adresu file://, tak jak tools/zrzut-ekranu.sh.

Użycie: python3 proba.py [--grubosc 77] [--obraz ../../PLAN-kroj-proba-1.png]
"""
import argparse
import html
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from fontTools.ttLib import TTFont

import kroj
from pomiar import pokrycie

TU = Path(__file__).resolve().parent
APP = TU.parent.parent
WYNIK = TU / "wynik"
OBECNY = APP / "public" / "look" / "olivetti-lettera-22.ttf"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

ZDANIE = "Zażółć gęślą jaźń."
WIERSZ = "Zażółć gęślą jaźń. maszynopis"
AKAPIT = [
    "Zażółć gęślą jaźń. Zosia pisze na maszynie całą noc i się nie",
    "myli. Zielone gałęzie milczą. Zza gałęzi miga nam słońce i",
    "gaśnie. Zosia się śmieje. Zmęczony maszynopis leży na ziemi.",
]
KONTROLNE = "noaóą"

ROZMIAR, KOLUMNY, MARGINES = 37, 62, 110      # pismo w px, znaków w wierszu, margines kartki
SZER_OKNA = 1470
POW, POW_KONTR = 124, 138                     # wielkość pisma w powiększeniach

# zapas dla wierszy próbnych jest celowo obcy: brakujący znak od razu rzuca się w oczy
PISMO = {
    "obecny": '"Olivetti Lettera 22", cursive',
    "czysty": f'"{kroj.RODZINA_CZYSTY}", cursive',
    "tusz": f'"{kroj.RODZINA_TUSZ}", cursive',
}
NAZWA = {
    "obecny": "pismo używane dziś",
    "czysty": "próba 1: same kształty",
    "tusz": "próba 1: z nierówno nałożonym tuszem",
}


def sprawdz_znaki(plik):
    """Każdy znak próby musi być w tabeli cmap, inaczej przeglądarka narysuje go inną czcionką."""
    cmap = TTFont(str(plik)).getBestCmap()
    potrzebne = set("".join(AKAPIT) + WIERSZ + KONTROLNE)
    brak = sorted(z for z in potrzebne if ord(z) not in cmap)
    assert not brak, f"{plik.name}: brakuje znaków {brak}"
    assert max(len(w) for w in AKAPIT) <= KOLUMNY


def wiersze(teksty):
    return "".join(f'<div class="wiersz">{html.escape(t)}</div>' for t in teksty)


def wiersze_z_odmianami(teksty):
    """Wiersze złożone tak jak w aplikacji: każdy znak osobno, z odmianą odbicia v0-v5."""
    wynik, i = [], 0
    for t in teksty:
        znaki = []
        for z in t:
            v = 0 if z == " " else (i * 7 + ord(z) * 13) % 6       # ten sam wzór co w app.js
            znaki.append(f'<span class="z v{v}">{html.escape(z)}</span>')
            i += 1
        i += 1
        wynik.append(f'<div class="wiersz">{"".join(znaki)}</div>')
    return "".join(wynik)


def blok(ktory, tresc, rozmiar=None):
    styl = f"--pismo: {PISMO[ktory]};"
    if rozmiar:
        styl += f" --rozmiar: {rozmiar}px; --lh: {round(rozmiar * 1.45)}px; --ch: {rozmiar * kroj.SZER / kroj.EM}px;"
    return (f'<div class="opis">{NAZWA[ktory]}</div>'
            f"<div class=\"pismo\" data-kroj=\"{ktory}\" style='{styl}'>{tresc}</div>")


def strona():
    ch = ROZMIAR * kroj.SZER / kroj.EM
    lh = round(ROZMIAR * 1.45)
    kontrolne = "".join(
        f"<div class=\"pol\">{blok(k, wiersze([KONTROLNE]), POW_KONTR)}</div>" for k in ("obecny", "czysty", "tusz"))
    return f"""<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<title>Maszynopis: próba kroju 1</title>
<link rel="stylesheet" href="../../../public/styl.css">
<style>
  @font-face {{ font-family: "{kroj.RODZINA_CZYSTY}"; src: url("maszynopis-proba-czysty.ttf") format("truetype"); font-display: block; }}
  @font-face {{ font-family: "{kroj.RODZINA_TUSZ}"; src: url("maszynopis-proba-tusz.ttf") format("truetype"); font-display: block; }}
  :root {{ --rozmiar: {ROZMIAR}px; --lh: {lh}px; --ch: {ch}px; --kolumny: {KOLUMNY}; --margines: {MARGINES}px;
           --gora: 70px; --dol: 80px; --grubosc: 400; }}
  html, body {{ height: auto; }}
  body {{ overflow: visible; padding: 40px 0 60px; }}
  .kartka {{ height: auto; margin: 0 auto; }}
  h2 {{ font: 600 15px/1.3 -apple-system, "Helvetica Neue", sans-serif; letter-spacing: .02em; color: #4a4439;
        margin: 54px 0 4px; padding-top: 14px; border-top: 1px solid #6f675a55; }}
  h2:first-child {{ margin-top: 0; padding-top: 0; border-top: 0; }}
  .opis {{ font: 12.5px/1.3 -apple-system, "Helvetica Neue", sans-serif; letter-spacing: .02em; color: #6f675a;
           margin: 22px 0 2px; }}
  .trojka {{ display: flex; justify-content: space-between; }}
  #stan {{ display: none; }}
</style>
</head>
<body>
<div class="kartka">
  <h2>1. Tak jak w aplikacji: pismo {ROZMIAR} px, każdy znak odbity trochę inaczej, linia pisma lekko faluje</h2>
  {blok("obecny", wiersze_z_odmianami(AKAPIT))}
  {blok("tusz", wiersze_z_odmianami(AKAPIT))}

  <h2>2. Ten sam wiersz bez dodatków aplikacji, żeby było widać sam rysunek liter</h2>
  {blok("obecny", wiersze([WIERSZ]))}
  {blok("czysty", wiersze([WIERSZ]))}
  {blok("tusz", wiersze([WIERSZ]))}

  <h2>3. Powiększenie</h2>
  {blok("obecny", wiersze([ZDANIE]), POW)}
  {blok("czysty", wiersze([ZDANIE]), POW)}
  {blok("tusz", wiersze([ZDANIE]), POW)}

  <h2>4. Litery kontrolne</h2>
  <div class="trojka">{kontrolne}</div>
</div>
<pre id="stan"></pre>
<script>
  // Kontrola: czy każdy krój się wczytał i czy wiersze próbne mają szerokość pisma o stałym kroku.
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


def chrome(*argumenty):
    with tempfile.TemporaryDirectory(prefix="maszynopis-kroj-") as profil:
        return subprocess.run(
            [CHROME, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
             "--hide-scrollbars", f"--user-data-dir={profil}", "--force-device-scale-factor=2",
             "--virtual-time-budget=20000", "--run-all-compositor-stages-before-draw", *argumenty],
            capture_output=True, text=True, timeout=120).stdout


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--grubosc", type=float, default=77.0)
    ap.add_argument("--obraz", default=str(APP / "PLAN-kroj-proba-1.png"))
    a = ap.parse_args()

    pliki = {"czysty": WYNIK / "maszynopis-proba-czysty.ttf", "tusz": WYNIK / "maszynopis-proba-tusz.ttf"}
    for ktory, plik in pliki.items():
        kroj.zbuduj(a.grubosc, plik, z_tuszem=(ktory == "tusz"))
        sprawdz_znaki(plik)
        nazwy = " ".join(str(n) for n in TTFont(str(plik))["name"].names).lower()
        assert "olivetti" not in nazwy and "lettera" not in nazwy

    wzorzec = pokrycie(OBECNY, WIERSZ)
    print(f"pokrycie tuszem, wiersz „{WIERSZ}”: pismo używane dziś {wzorzec:.4f}")
    for ktory, plik in pliki.items():
        p = pokrycie(plik, WIERSZ)
        print(f"  {NAZWA[ktory]}: {p:.4f}, czyli {p / wzorzec * 100:.0f}% wzorca")
        assert abs(p / wzorzec - 1) <= 0.10, "pokrycie różni się o więcej niż 10%: zmień --grubosc"

    plik_strony = WYNIK / "proba-1.html"
    plik_strony.write_text(strona(), encoding="utf-8")
    adres = plik_strony.as_uri()

    dom = chrome(f"--window-size={SZER_OKNA},1200", "--dump-dom", adres)
    stan = html.unescape(re.search(r'<pre id="stan">(.*?)</pre>', dom, re.S).group(1))
    print(stan)
    kroje = re.findall(r"KROJ (.+) (\w+)", stan)
    assert len(kroje) >= 3 and all(s == "loaded" for _, s in kroje), "nie każdy krój się wczytał"
    for ktory, szer, oczek in re.findall(r"WIERSZ (\w+) szer=([\d.]+) oczekiwana=([\d.]+)", stan):
        assert abs(float(szer) - float(oczek)) < 1.5, f"wiersz „{ktory}” nie jest złożony pismem o stałym kroku"
    wysokosc = int(re.search(r"WYSOKOSC (\d+)", stan).group(1))

    chrome(f"--window-size={SZER_OKNA},{wysokosc}", f"--screenshot={a.obraz}", adres)
    assert Path(a.obraz).stat().st_size > 0
    print(f"obraz: {a.obraz}")


if __name__ == "__main__":
    sys.exit(main())
