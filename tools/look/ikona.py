# Rysuje ikonę aplikacji Maszynopis z tych samych wzorów co ekran pisania: kartka z kafla
# papieru, wałek wycięty ze zdjęcia Olivetti Lettera 22, a na kartce odbita litera M
# i czerwona prowadnica. Litera jest narysowana z prostych kształtów, bez żadnego kroju pisma.
# Użycie: python3 tools/look/ikona.py public/look public/look/ikona.png
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

wzory, wyjscie = sys.argv[1], sys.argv[2]
R = 1024                      # ikona powstaje w tej wielkości; mniejsze robi z niej system
POLE = (100, 100, 924, 924)   # zaokrąglony kwadrat według siatki ikon macOS
PROMIEN = 185
TUSZ = (37, 34, 44)
PAPIER = (242, 236, 221)
CZERWIEN = (179, 64, 46)

# ---------- maska zaokrąglonego kwadratu, liczona czterokrotnie większa dla gładkich brzegów
def maska_pola():
    m = Image.new('L', (R * 4, R * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([v * 4 for v in POLE], radius=PROMIEN * 4, fill=255)
    return m.resize((R, R), Image.LANCZOS)

pole = maska_pola()
obraz = Image.new('RGBA', (R, R), (0, 0, 0, 0))

# cień pod ikoną
cien = Image.new('L', (R, R), 0)
cien.paste(pole.point(lambda v: int(v * 0.42)), (0, 12))
cien = cien.filter(ImageFilter.GaussianBlur(14))
obraz.paste(Image.new('RGBA', (R, R), (0, 0, 0, 255)), (0, 0), cien)

# ---------- wnętrze: ciemne biurko, jaśniejsze u góry
wnetrze = Image.new('RGB', (R, R))
gradient = np.linspace(0, 1, R)[:, None]
gora, dol = np.array([52, 44, 37.0]), np.array([20, 16, 13.0])
wnetrze = Image.fromarray(np.repeat((gora + (dol - gora) * gradient[..., None]).astype(np.uint8), R, axis=1))

# ---------- kartka: kafel papieru nałożony na ciepły kolor, wychodzi zza wałka w górę
KARTKA = (212, 168, 812, 760)
papier = Image.open(os.path.join(wzory, 'papier.jpg')).convert('RGB').crop((300, 200, 300 + 600, 200 + 592))
kartka = ImageChops.multiply(papier, Image.new('RGB', papier.size, PAPIER))
cien_kartki = Image.new('L', (R, R), 0)
ImageDraw.Draw(cien_kartki).rectangle((KARTKA[0] - 4, KARTKA[1] + 10, KARTKA[2] + 4, KARTKA[3]), fill=150)
cien_kartki = cien_kartki.filter(ImageFilter.GaussianBlur(16))
wnetrze.paste(Image.new('RGB', (R, R), (0, 0, 0)), (0, 0), cien_kartki)
wnetrze.paste(kartka, KARTKA[:2])

# ---------- litera M: dwa słupki, dwa skosy i szeryfy jak w kroju maszynowym
S = 4
warstwa = Image.new('L', (R * S, R * S), 0)
d = ImageDraw.Draw(warstwa)
x0, x1, y0, y1 = 352, 632, 300, 572          # obrys litery
g = 50                                        # grubość kreski
def prostokat(a, b, c, e): d.rectangle((a * S, b * S, c * S, e * S), fill=255)
def wielokat(*p): d.polygon([(x * S, y * S) for x, y in p], fill=255)
prostokat(x0, y0, x0 + g, y1)                 # lewy słupek
prostokat(x1 - g, y0, x1, y1)                 # prawy słupek
srodek, spod = (x0 + x1) / 2, y0 + (y1 - y0) * 0.66
wielokat((x0, y0), (x0 + g * 1.05, y0), (srodek + g * 0.5, spod), (srodek - g * 0.55, spod))
wielokat((x1, y0), (x1 - g * 1.05, y0), (srodek - g * 0.5, spod), (srodek + g * 0.55, spod))
sz, ws = 30, 26                               # wysunięcie i wysokość szeryfu
for lewy in (x0, x1 - g):
    prostokat(lewy - sz, y1 - ws, lewy + g + sz, y1)   # szeryfy u dołu
prostokat(x0 - sz, y0, x0 + g, y0 + ws)       # szeryfy u góry, na zewnątrz
prostokat(x1 - g, y0, x1 + sz, y0 + ws)
litera = warstwa.resize((R, R), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6))
# nierówny tusz: jaśniejsze plamki tam, gdzie taśma odbiła słabiej
rng = np.random.default_rng(22)
ziarno = Image.fromarray((rng.random((R // 3, R // 3)) * 255).astype(np.uint8)).resize((R, R), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2))
moc = np.clip(0.86 + (np.asarray(ziarno) / 255.0) * 0.16, 0, 1)
litera = Image.fromarray((np.asarray(litera) * moc).astype(np.uint8))
wnetrze.paste(Image.new('RGB', (R, R), TUSZ), (0, 0), litera)

# czerwona prowadnica: miejsce, w które uderzy następna czcionka
ImageDraw.Draw(wnetrze).rounded_rectangle((x1 + sz + 34, y1 + 14, x1 + sz + 34 + 92, y1 + 30), radius=6, fill=CZERWIEN)

# ---------- wałek: wycinek pasa z jedną rolką, na całą szerokość ikony
pas = Image.open(os.path.join(wzory, 'walek.png')).convert('RGBA').crop((90, 0, 90 + 740, 260))
pas = pas.resize((POLE[2] - POLE[0], round(260 * (POLE[2] - POLE[0]) / 740)), Image.LANCZOS)
gora_pasa = POLE[3] - pas.height + 36         # dół pasa chowa się pod krawędzią ikony
cien_pasa = Image.new('L', (R, R), 0)
ImageDraw.Draw(cien_pasa).rectangle((KARTKA[0], gora_pasa + 4, KARTKA[2], gora_pasa + 60), fill=70)
wnetrze.paste(Image.new('RGB', (R, R), (0, 0, 0)), (0, 0), cien_pasa.filter(ImageFilter.GaussianBlur(12)))
wnetrze.paste(pas, (POLE[0], gora_pasa), pas)

# delikatna jasna krawędź u góry, żeby ikona nie zlewała się z ciemnym tłem
krawedz = ImageChops.subtract(pole, ImageChops.offset(pole, 0, 3)).point(lambda v: int(v * 0.16))
wnetrze.paste(Image.new('RGB', (R, R), (255, 244, 225)), (0, 0), krawedz)

obraz.paste(wnetrze, (0, 0), pole)
obraz.save(wyjscie)
print('zapisano', wyjscie, obraz.size)
