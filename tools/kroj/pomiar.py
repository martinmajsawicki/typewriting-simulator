#!/usr/bin/env python3
"""Pokrycie tuszem: jaka część pola znaków jest zadrukowana w tym samym wierszu różnymi krojami.

Użycie: python3 pomiar.py "tekst" wzorzec.ttf proba1.ttf [proba2.ttf ...]
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def pokrycie(plik, tekst, px=240):
    font = ImageFont.truetype(str(plik), px)
    pole = len(tekst) * px * 500 / 1024
    obraz = Image.new("L", (int(pole + px), int(px * 1.7)), 255)
    ImageDraw.Draw(obraz).text((px * 0.3, px * 1.05), tekst, font=font, fill=0, anchor="ls")
    return float((255 - np.asarray(obraz, float)).sum() / 255 / (pole * px))


if __name__ == "__main__":
    tekst, wzorzec, *proby = sys.argv[1:]
    w = pokrycie(wzorzec, tekst)
    print(f"wzorzec  {w:.4f}")
    for p in proby:
        v = pokrycie(p, tekst)
        print(f"{v:.4f}  {v / w * 100:5.1f}%  {p}")
