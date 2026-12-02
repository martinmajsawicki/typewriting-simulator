# Przygotowuje wzory wyglądu Maszynopisu z plików źródłowych:
#   - pas z wałkiem i prętem dociskowym, wycięty ze zdjęcia Olivetti Lettera 22,
#   - kafel papieru,
#   - krój pisma (rozpakowany z paczki).
# Użycie: python3 tools/look/przygotuj.py look-source public/look
import sys, os, zipfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

zrodlo, wyjscie = sys.argv[1], sys.argv[2]
os.makedirs(wyjscie, exist_ok=True)

# ---------- wałek
# Liczby poniżej są współrzędnymi tego konkretnego zdjęcia (4000 x 3000 px) po wypoziomowaniu.
OBROT = -1.57                      # zdjęcie jest przechylone o 1,57 stopnia; obrót poziomuje pręt
PAS = (870, 1058, 3870, 1318)      # lewy, górny, prawy, dolny brzeg pasa
PRET_GORA = 1094                   # górna krawędź pręta dociskowego
ROLKI = [(1131, 1064, 1296, 1166), (3141, 1063, 3306, 1166)]   # dwie radełkowane rolki na pręcie
WALEK_OD = 1200                    # od tej wysokości w dół retusz; wyżej zostają cienie pręta i rolek
ZNACZNIK = (2170, 1222, 2405, 1318)  # trójkątny znacznik leżący na wałku: usuwany w całości

zd = Image.open(os.path.join(zrodlo, 'Particolare_Olivetti_Lettera_22.JPG')).convert('RGB').rotate(OBROT, resample=Image.BICUBIC)
pas = np.asarray(zd.crop(PAS)).astype(np.float64)
h, w, _ = pas.shape
y0 = WALEK_OD - PAS[1]

# Retusz: wałek jest wzdłuż swojej długości jednolity, więc wszystko, co na nim leży i jest
# wyraźnie jaśniejsze od reszty wiersza (trójkątny znacznik, podziałka, blaszki), zostaje
# zastąpione fragmentem tego samego wiersza z czystego miejsca obok. Miejsca ciemniejsze od
# reszty to cienie i smugi samego wałka, więc zostają nietknięte.
jasn = pas.mean(axis=2)
mediana = np.median(jasn[y0:], axis=1, keepdims=True)
obce = np.zeros((h, w), bool)
obce[y0:] = (jasn[y0:] - mediana) > 45
obce[ZNACZNIK[1]-PAS[1]:ZNACZNIK[3]-PAS[1], ZNACZNIK[0]-PAS[0]:ZNACZNIK[2]-PAS[0]] = True
obce_img = Image.fromarray((obce * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(21))
obce = np.asarray(obce_img) > 0
ile = int(obce.sum())
wynik = pas.copy()
for y in range(y0, h):
    xs = np.where(obce[y])[0]
    if not len(xs): continue
    for x in xs:
        for przes in (-330, 330, -660, 660, -990, 990):
            z = x + przes
            if 0 <= z < w and not obce[y, z]:
                wynik[y, x] = pas[y, z]; break
miekka = np.asarray(Image.fromarray((obce * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))).astype(np.float64)[..., None] / 255
pas = pas * (1 - miekka) + wynik * miekka

# Przezroczystość: nad prętem widać kartkę, kryją tylko pręt, rolki i wałek.
maska = Image.new('L', (w, h), 0)
d = ImageDraw.Draw(maska)
d.rectangle([0, PRET_GORA - PAS[1], w, h], fill=255)
for (l, g, p, dol) in ROLKI:
    d.rounded_rectangle([l - PAS[0], g - PAS[1], p - PAS[0], dol - PAS[1]], radius=17, fill=255)
maska = maska.filter(ImageFilter.GaussianBlur(1.2))
obraz = Image.fromarray(np.clip(pas, 0, 255).astype(np.uint8)).convert('RGBA')
obraz.putalpha(maska)
obraz.save(os.path.join(wyjscie, 'walek.png'), optimize=True)
print(f'walek.png: {w} x {h} px, wyretuszowanych pikseli: {ile}, pret zaczyna sie {100*(PRET_GORA-PAS[1])/h:.1f}% od gory pasa')

# ---------- papier: kafel, który powtarza się bez szwu
pap = Image.open(os.path.join(zrodlo, 'Paper001_2K-JPG_Color.jpg')).convert('RGB')
pap.save(os.path.join(wyjscie, 'papier.jpg'), quality=82, optimize=True)
print('papier.jpg:', pap.size, 'sredni kolor:', pap.resize((1, 1)).getpixel((0, 0)))

# ---------- krój pisma
with zipfile.ZipFile(os.path.join(zrodlo, 'zai_olivetti_lettera_22_typewriter.zip')) as z:
    for n in z.namelist():
        if n.lower().endswith('.ttf') and '/' not in n and '..' not in n:
            open(os.path.join(wyjscie, 'olivetti-lettera-22.ttf'), 'wb').write(z.read(n)); print('kroj:', n)
