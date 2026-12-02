#!/usr/bin/env python3
"""Podgląd liter w dużym powiększeniu, do oglądania rysunku przed złożeniem strony próbnej.

Użycie: python3 podglad.py plik.ttf "tekst" wynik.png [wielkość pisma w px, domyślnie 300]
"""
import sys
from PIL import Image, ImageDraw, ImageFont

plik, tekst, wynik = sys.argv[1:4]
px = int(sys.argv[4]) if len(sys.argv) > 4 else 300
font = ImageFont.truetype(plik, px)
wiersze = tekst.split("|")
krok = px * 500 / 1024
szer = int(max(len(w) for w in wiersze) * krok + px * 0.4)
wys_w = int(px * 1.0)
obraz = Image.new("L", (szer, wys_w * len(wiersze) + int(px * 0.2)), 255)
rys = ImageDraw.Draw(obraz)
for i, w in enumerate(wiersze):
    baza = int(px * 0.68) + i * wys_w
    for y in (baza, baza - px * 345 / 1024):          # linia pisma i linia małych liter
        rys.line([(0, y), (szer, y)], fill=205)
    rys.text((px * 0.2, baza), w, font=font, fill=0, anchor="ls")
obraz.save(wynik)
print(wynik, obraz.size)
