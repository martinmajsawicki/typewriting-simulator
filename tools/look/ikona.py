# Rysuje ikonę aplikacji Typewriting Simulator: czerwony klawisz maszyny z jasną literą T
# na lakierze obudowy. Wszystko powstaje z prostych kształtów, bez zdjęć i bez kroju pisma,
# więc skrypt daje ten sam obraz na każdym komputerze. Kolory są te same co w pasku aplikacji
# (public/styl.css): lakier, czerwień jedynego czerwonego klawisza i jasny znak.
# Obok dużej ikony skrypt zapisuje małą, ikona-karta.png, którą przeglądarka pokazuje na karcie.
# Użycie: python3 tools/look/ikona.py public/look/ikona.png
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

wyjscie = sys.argv[1]
R = 1024                      # ikona powstaje w tej wielkości; mniejsze robi z niej system
N = 2                         # rysunek jest dwa razy większy i na końcu zmniejszany, dla gładkich brzegów
W = R * N
LAKIER = (179, 184, 162)
CZERWIEN_WIERZCH, CZERWIEN, CZERWIEN_DOL, CZERWIEN_PRZOD = (198, 58, 45), (168, 38, 27), (139, 28, 20), (109, 20, 13)
ZNAK = (240, 246, 242)

def s(v):
    return int(round(v * N))

def maska(prostokat, promien, rozmycie=0):
    """Maska zaokrąglonego prostokąta (współrzędne w pikselach ikony 1024)."""
    m = Image.new('L', (W, W), 0)
    ImageDraw.Draw(m).rounded_rectangle([s(v) for v in prostokat], radius=s(promien), fill=255)
    return m.filter(ImageFilter.GaussianBlur(s(rozmycie))) if rozmycie else m

def naloz(obraz, kolor, m, moc=1.0):
    """Nakłada jednolity kolor przez maskę, z podaną mocą."""
    if moc != 1.0:
        m = m.point(lambda v: int(v * moc))
    obraz.paste(Image.new('RGBA', (W, W), kolor + (255,)), (0, 0), m)

def gradient_pionowy(gora, dol, punkty):
    """Obraz RGB z pionowym przejściem kolorów; punkty to lista (wysokość 0..1, kolor) w obrębie pasa."""
    y = np.linspace(0, 1, s(dol - gora))
    kanaly = [np.interp(y, [p for p, _ in punkty], [k[i] for _, k in punkty]) for i in range(3)]
    pas = np.stack(kanaly, axis=1).astype(np.uint8)[:, None, :].repeat(W, axis=1)
    calosc = np.zeros((W, W, 3), np.uint8)
    calosc[s(gora):s(gora) + pas.shape[0]] = pas
    return Image.fromarray(calosc)

obraz = Image.new('RGBA', (W, W), (0, 0, 0, 0))
POLE, PROMIEN = (100, 100, 924, 924), 185        # zaokrąglony kwadrat według siatki ikon macOS
pole = maska(POLE, PROMIEN)

# ---------- cień pod ikoną
cien = Image.new('L', (W, W), 0)
cien.paste(pole.point(lambda v: int(v * 0.42)), (0, s(12)))
naloz(obraz, (0, 0, 0), cien.filter(ImageFilter.GaussianBlur(s(14))))

# ---------- lakier obudowy: światło z góry, u dołu lekkie przyciemnienie
jasny = tuple(min(255, int(c + (255 - c) * 0.24)) for c in LAKIER)
ciemny = tuple(int(c * 0.86) for c in LAKIER)
obraz.paste(gradient_pionowy(100, 924, [(0, jasny), (0.30, LAKIER), (0.66, LAKIER), (1, ciemny)]), (0, 0), pole)
# jasna krawędź u góry i ciemniejsza u dołu, jak na blasze paska
gorna = Image.new('L', (W, W), 0); gorna.paste(pole, (0, s(4)))
naloz(obraz, (255, 255, 255), Image.composite(Image.new('L', (W, W), 0), pole, gorna), 0.45)
dolna = Image.new('L', (W, W), 0); dolna.paste(pole, (0, -s(4)))
naloz(obraz, (0, 0, 0), Image.composite(Image.new('L', (W, W), 0), pole, dolna), 0.22)

# ---------- gniazdo klawisza: płytkie wgłębienie w blasze
GNIAZDO = (226, 204, 798, 776)
gniazdo = maska(GNIAZDO, 152)
naloz(obraz, (0, 0, 0), gniazdo, 0.20)
# cień wewnątrz gniazda od górnej krawędzi i jasna kreska pod dolną
wnetrze = Image.new('L', (W, W), 0); wnetrze.paste(gniazdo, (0, s(14)))
naloz(obraz, (0, 0, 0), Image.composite(Image.new('L', (W, W), 0), gniazdo, wnetrze).filter(ImageFilter.GaussianBlur(s(6))), 0.45)
pod = Image.new('L', (W, W), 0); pod.paste(gniazdo, (0, s(4)))
naloz(obraz, (255, 255, 255), Image.composite(Image.new('L', (W, W), 0), pod, gniazdo), 0.35)

# ---------- klawisz: cień rzucony, ciemny przód i wypukły wierzch
KLAWISZ, PROM_KL, PRZOD = (246, 206, 778, 738), 138, 28
kl = maska(KLAWISZ, PROM_KL)
rzucony = Image.new('L', (W, W), 0); rzucony.paste(kl, (0, s(PRZOD + 26)))
naloz(obraz, (30, 34, 26), rzucony.filter(ImageFilter.GaussianBlur(s(20))), 0.55)
przod = Image.new('L', (W, W), 0); przod.paste(kl, (0, s(PRZOD)))
naloz(obraz, tuple(int(c * 0.55) for c in CZERWIEN_PRZOD), przod.filter(ImageFilter.GaussianBlur(s(1.5))))   # ciemna dolna krawędź przodu
przod_jasny = Image.new('L', (W, W), 0); przod_jasny.paste(kl, (0, s(PRZOD - 4)))
naloz(obraz, CZERWIEN_PRZOD, przod_jasny)
obraz.paste(gradient_pionowy(KLAWISZ[1], KLAWISZ[3], [(0, CZERWIEN_WIERZCH), (0.52, CZERWIEN), (1, CZERWIEN_DOL)]), (0, 0), kl)
# odblask: jasna plama u góry wierzchu, zanikająca ku środkowi
yy, xx = np.mgrid[0:W, 0:W]
sx, sy = s((KLAWISZ[0] + KLAWISZ[2]) / 2), s(KLAWISZ[1] + 10)
plama = np.clip(1 - np.hypot((xx - sx) / s(330), (yy - sy) / s(250)), 0, 1) ** 1.6
naloz(obraz, (255, 255, 255), Image.composite(Image.fromarray((plama * 255).astype(np.uint8)), Image.new('L', (W, W), 0), kl), 0.26)
# jasna krawędź u góry wierzchu i przyciemnienie przy dolnej
gk = Image.new('L', (W, W), 0); gk.paste(kl, (0, s(6)))
naloz(obraz, (255, 190, 175), Image.composite(Image.new('L', (W, W), 0), kl, gk), 0.55)
dk = Image.new('L', (W, W), 0); dk.paste(kl, (0, -s(12)))
naloz(obraz, (0, 0, 0), Image.composite(Image.new('L', (W, W), 0), kl, dk).filter(ImageFilter.GaussianBlur(s(7))), 0.40)

# ---------- litera T z dwóch belek, lekko wgłębiona w wierzch klawisza
srodek = (KLAWISZ[0] + KLAWISZ[2]) / 2
BELKA = (srodek - 132, 318, srodek + 132, 374)            # poprzeczka
TRZON = (srodek - 31, 318, srodek + 31, 626)              # pion
def litera(dx=0, dy=0):
    m = Image.new('L', (W, W), 0)
    r = ImageDraw.Draw(m)
    for x0, y0, x1, y1 in (BELKA, TRZON):
        r.rounded_rectangle([s(x0 + dx), s(y0 + dy), s(x1 + dx), s(y1 + dy)], radius=s(5), fill=255)
    return m
naloz(obraz, (0, 0, 0), litera(0, -4).filter(ImageFilter.GaussianBlur(s(1.5))), 0.38)   # cień nad literą
naloz(obraz, (255, 255, 255), litera(0, 4).filter(ImageFilter.GaussianBlur(s(1.5))), 0.18)  # światło pod literą
naloz(obraz, ZNAK, litera())

gotowa = obraz.resize((R, R), Image.LANCZOS)
gotowa.save(wyjscie)
# ikonka karty przeglądarki: samo pole ikony, bez marginesu i cienia dookoła
karta = os.path.join(os.path.dirname(wyjscie), 'ikona-karta.png')
gotowa.crop(POLE).resize((64, 64), Image.LANCZOS).save(karta)
print('ikona:', wyjscie)
print('ikonka karty:', karta)
