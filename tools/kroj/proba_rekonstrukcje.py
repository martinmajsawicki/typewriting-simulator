#!/usr/bin/env python3
"""Propozycje brakujących znaków kroju Coslinum 52: każdy zrekonstruowany znak z opisem, z czego powstał.

Strona pokazuje znaki w powiększeniu razem z przepisem oraz kilka wierszy tekstu na kartce aplikacji,
w których te znaki stoją obok znaków odbitych.

Użycie: python3 proba_rekonstrukcje.py [--obraz ../../PLAN-kroj-coslinum-rekonstrukcje.png]
Przed uruchomieniem: python3 zbuduj_coslinum.py
"""
import argparse
import html
import json
import re
import sys

import kroj
import proba

WIERSZE = [
    "Uwaga! Czy to działa? Quo vadis; Xawery (tak) [nie] {może}.",
    "100% & 50% = 1+1 * #tag @adres _nazwa_ <a> ~ ^ ` $ 20° … | \\",
    "Urszula, Quentin i Xymena. Co? Nic! A; b: c. „Cytat” – 'tak'.",
    "Żółć, Łódź, Świt, Ćma, Ńe, Ósmy, Źrebię, Ęe, Ąa; q jak quiz.",
]
KOLEJNOSC = "?!;()[]UQX+=*#%&@$<>^~_|\\`°…"


def strona(opisy, zlozone):
    ch = proba.ROZMIAR * kroj.SZER / kroj.EM
    lh = round(proba.ROZMIAR * 1.45)
    ze_wzorca = "?!&@$"
    kafle_wzorzec = "".join(
        f'<div class="kafel"><div class="znak">{html.escape(z)}</div><div class="skad">Special Elite</div></div>'
        for z in ze_wzorca if z in opisy)
    kafle = "".join(
        f'<div class="kafel"><div class="znak">{html.escape(z)}</div><div class="skad">{html.escape(opisy[z])}</div></div>'
        for z in KOLEJNOSC if z in opisy and z not in ze_wzorca)
    kafle2 = "".join(
        f'<div class="kafel"><div class="znak">{html.escape(z)}</div><div class="skad">{html.escape(o)}</div></div>'
        for z, o in zlozone.items())
    return f"""<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<title>Coslinum 52: propozycje brakujących znaków</title>
<link rel="stylesheet" href="../../../public/styl.css">
<style>
  :root {{ --rozmiar: {proba.ROZMIAR}px; --lh: {lh}px; --ch: {ch}px; --kolumny: {proba.KOLUMNY}; --margines: {proba.MARGINES}px;
           --gora: 70px; --dol: 80px; --grubosc: 400; --pismo: "Coslinum 52", cursive; }}
  html, body {{ height: auto; }}
  body {{ overflow: visible; padding: 40px 0 60px; }}
  .kartka {{ height: auto; margin: 0 auto; }}
  h2 {{ font: 600 15px/1.3 -apple-system, "Helvetica Neue", sans-serif; letter-spacing: .02em; color: #4a4439;
        margin: 54px 0 14px; padding-top: 14px; border-top: 1px solid #6f675a55; }}
  h2:first-child {{ margin-top: 0; padding-top: 0; border-top: 0; }}
  .siatka {{ display: grid; grid-template-columns: repeat(7, 1fr); gap: 18px 10px; }}
  .kafel {{ text-align: center; }}
  .znak {{ font: 400 96px/1.35 "Coslinum 52", cursive; color: var(--tusz); text-shadow: 0 0 .03em #25222c8c; height: 150px; padding-top: 14px; }}
  .skad {{ font: 11.5px/1.3 -apple-system, "Helvetica Neue", sans-serif; color: #6f675a; padding: 0 4px; }}
  #stan {{ display: none; }}
</style>
</head>
<body data-kroj="coslinum">
<div class="kartka">
  <h2>1. Pięć znaków z kroju Special Elite, dopasowanych do wielkości i grubości kresek pisma</h2>
  <div class="siatka">{kafle_wzorzec}</div>
  <h2>1a. Znaki zbudowane z części prawdziwych odbić</h2>
  <div class="siatka">{kafle}</div>
  <h2>2. Znaki złożone wcześniej z części: wielkie litery z polskimi znakami, ź, q i apostrof</h2>
  <div class="siatka">{kafle2}</div>
  <h2>3. Te znaki w tekście, tak jak w aplikacji</h2>
  <div class="pismo">{proba.wiersze_z_odmianami(WIERSZE)}</div>
</div>
<pre id="stan"></pre>
<script>
  document.fonts.ready.then(() => {{
    const stan = [...document.fonts].map((f) => `KROJ ${{f.family}} ${{f.status}}`);
    const p = document.querySelector('.pismo .wiersz');
    const zakres = document.createRange(); zakres.selectNodeContents(p);
    stan.push(`WIERSZ szer=${{zakres.getBoundingClientRect().width.toFixed(1)}} oczekiwana=${{(p.textContent.length * {ch}).toFixed(1)}}`);
    stan.push(`WYSOKOSC ${{Math.ceil(document.documentElement.scrollHeight)}}`);
    document.getElementById('stan').textContent = stan.join('\\n');
  }});
</script>
</body>
</html>
"""


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--obraz", default=str(proba.APP / "PLAN-kroj-coslinum-rekonstrukcje.png"))
    a = ap.parse_args()
    assert max(len(w) for w in WIERSZE) <= proba.KOLUMNY, [len(w) for w in WIERSZE]
    dane = json.loads((proba.WYNIK / "coslinum-znaki.json").read_text(encoding="utf-8"))
    opisy = dane["rekonstrukcje"]
    zlozone = {z: "złożone z części" for z, n in dane["licznosc"].items() if n == 0 and z not in opisy}
    plik_strony = proba.WYNIK / "coslinum-rekonstrukcje.html"
    plik_strony.write_text(strona(opisy, zlozone), encoding="utf-8")
    dom = proba.chrome(f"--window-size={proba.SZER_OKNA},1200", "--dump-dom", plik_strony.as_uri())
    stan = html.unescape(re.search(r'<pre id="stan">(.*?)</pre>', dom, re.S).group(1))
    print(stan)
    kroje = re.findall(r"KROJ (Coslinum[^\n]*?) (\w+)$", stan, re.M)
    assert kroje and all(s == "loaded" for _, s in kroje), "krój się nie wczytał"
    szer, oczek = re.search(r"WIERSZ szer=([\d.]+) oczekiwana=([\d.]+)", stan).groups()
    assert abs(float(szer) - float(oczek)) < 1.5, "w wierszu jest znak spoza kroju"
    wysokosc = int(re.search(r"WYSOKOSC (\d+)", stan).group(1))
    proba.chrome(f"--window-size={proba.SZER_OKNA},{wysokosc}", f"--screenshot={a.obraz}", plik_strony.as_uri())
    print(f"obraz: {a.obraz}")


if __name__ == "__main__":
    sys.exit(main())
