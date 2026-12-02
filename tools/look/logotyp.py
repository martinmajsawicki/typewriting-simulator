# Rysuje poziomy logotyp aplikacji Typewriting Simulator: ikonę z czerwonym klawiszem, a obok
# czarną tabliczkę znamionową z nazwą, przykręconą dwoma wkrętami do podkładki w kolorze lakieru.
# Ikonę bierze z gotowego pliku (rysuje go tools/look/ikona.py). Napis składa krojem Futura, jeśli
# system go ma, a w innym wypadku krojem Special Elite z folderu public/look/, więc skrypt działa
# na każdym komputerze z Pythonem i bibliotekami Pillow i numpy.
# Użycie: python3 tools/look/logotyp.py public/look/ikona.png docs/logo.png
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ikona_plik, wyjscie = sys.argv[1], sys.argv[2]
N = 2                                   # rysunek dwa razy większy, na końcu zmniejszany
SZER, WYS = 1800, 380
NAZWA = 'TYPEWRITING SIMULATOR'
LAKIER, TABLICZKA, ZNAK = (179, 184, 162), (21, 24, 28), (240, 246, 242)

def s(v):
    return int(round(v * N))

def kroj(rozmiar):
    """Futura z systemu macOS albo, gdy jej nie ma, Special Elite dołączony do aplikacji."""
    for sciezka, numer in (('/System/Library/Fonts/Supplemental/Futura.ttc', 0),
                           (os.path.join(os.path.dirname(ikona_plik), 'special-elite.ttf'), 0)):
        try:
            return ImageFont.truetype(sciezka, s(rozmiar), index=numer)
        except OSError:
            continue
    return ImageFont.load_default()

def maska(prostokat, promien, rozmycie=0):
    m = Image.new('L', (s(SZER), s(WYS)), 0)
    ImageDraw.Draw(m).rounded_rectangle([s(v) for v in prostokat], radius=s(promien), fill=255)
    return m.filter(ImageFilter.GaussianBlur(s(rozmycie))) if rozmycie else m

def naloz(obraz, kolor, m, moc=1.0):
    if moc != 1.0:
        m = m.point(lambda v: int(v * moc))
    obraz.paste(Image.new('RGBA', obraz.size, kolor + (255,)), (0, 0), m)

def gradient(gora, dol, punkty):
    y = np.linspace(0, 1, s(dol - gora))
    pas = np.stack([np.interp(y, [p for p, _ in punkty], [k[i] for _, k in punkty]) for i in range(3)], axis=1)
    calosc = np.zeros((s(WYS), s(SZER), 3), np.uint8)
    calosc[s(gora):s(gora) + len(y)] = pas.astype(np.uint8)[:, None, :]
    return Image.fromarray(calosc)

obraz = Image.new('RGBA', (s(SZER), s(WYS)), (0, 0, 0, 0))

# ---------- ikona z lewej
ikona = Image.open(ikona_plik).convert('RGBA').resize((s(WYS), s(WYS)), Image.LANCZOS)
obraz.paste(ikona, (0, 0), ikona)

# ---------- podkładka w kolorze lakieru i jej cień
PODKLADKA = (392, 84, 1792, 296)
naloz(obraz, (0, 0, 0), maska((PODKLADKA[0], PODKLADKA[1] + 8, PODKLADKA[2], PODKLADKA[3] + 8), 30, 8), 0.40)
pod = maska(PODKLADKA, 30)
jasny = tuple(min(255, int(c + (255 - c) * 0.24)) for c in LAKIER)
ciemny = tuple(int(c * 0.84) for c in LAKIER)
obraz.paste(gradient(PODKLADKA[1], PODKLADKA[3], [(0, jasny), (0.4, LAKIER), (1, ciemny)]), (0, 0), pod)

# ---------- czarna tabliczka z cienką wytłoczoną ramką
TAB = (404, 96, 1780, 284)
tab = maska(TAB, 20)
obraz.paste(gradient(TAB[1], TAB[3], [(0, (44, 49, 55)), (0.38, TABLICZKA), (1, (10, 12, 15))]), (0, 0), tab)
gorna = Image.new('L', obraz.size, 0); gorna.paste(tab, (0, s(3)))
naloz(obraz, (255, 255, 255), Image.composite(Image.new('L', obraz.size, 0), tab, gorna), 0.22)   # jasna górna krawędź
ramka = Image.new('L', obraz.size, 0)
ImageDraw.Draw(ramka).rounded_rectangle([s(TAB[0] + 14), s(TAB[1] + 14), s(TAB[2] - 14), s(TAB[3] - 14)], radius=s(10), outline=255, width=s(2))
naloz(obraz, ZNAK, ramka, 0.28)

# ---------- wkręty przy krótszych bokach
def wkret(x, y, r=13):
    yy, xx = np.mgrid[0:s(WYS), 0:s(SZER)]
    odl = np.hypot(xx - s(x - r * 0.3), yy - s(y - r * 0.35)) / s(r * 1.6)
    jasnosc = np.clip(1 - odl, 0, 1)
    glowka = maska((x - r, y - r, x + r, y + r), r)
    obraz.paste(Image.fromarray(np.stack([(95 + 150 * jasnosc).astype(np.uint8)] * 3, axis=2)), (0, 0), glowka)
    rowek = Image.new('L', obraz.size, 0)
    ImageDraw.Draw(rowek).line([s(x - r * 0.62), s(y + r * 0.42), s(x + r * 0.62), s(y - r * 0.42)], fill=255, width=s(3))
    naloz(obraz, (27, 30, 34), rowek, 0.85)
srodek_y = (TAB[1] + TAB[3]) / 2
wkret(TAB[0] + 52, srodek_y)
wkret(TAB[2] - 52, srodek_y)

# ---------- nazwa: wersaliki z odstępami, dopasowane do szerokości między wkrętami
MIEJSCE = (TAB[2] - TAB[0]) - 2 * 110
rozmiar = 96
while True:
    f = kroj(rozmiar)
    odstep = rozmiar * 0.2
    szerokosci = [f.getlength(z) / N for z in NAZWA]
    calosc = sum(szerokosci) + odstep * (len(NAZWA) - 1)
    if calosc <= MIEJSCE or rozmiar <= 30:
        break
    rozmiar -= 2
napis = Image.new('L', obraz.size, 0)
pioro = ImageDraw.Draw(napis)
x = (TAB[0] + TAB[2]) / 2 - calosc / 2
gora, dol = f.getbbox('T')[1] / N, f.getbbox('T')[3] / N          # wysokość wersalika
y = srodek_y - (gora + dol) / 2
for znak, szer in zip(NAZWA, szerokosci):
    pioro.text((s(x), s(y)), znak, font=f, fill=255)
    x += szer + odstep
naloz(obraz, ZNAK, napis)

os.makedirs(os.path.dirname(os.path.abspath(wyjscie)), exist_ok=True)
obraz.resize((SZER, WYS), Image.LANCZOS).save(wyjscie)
print('logotyp:', wyjscie)
