#!/usr/bin/env python3
"""Własny krój pisma Maszynopisu, próba 1: rysunek liter i budowa pliku TrueType.

Każda litera jest opisana osiami kresek (odcinki, łuki, krzywe Béziera). Kreska powstaje przez
pogrubienie osi w shapely, kreski łączy unary_union, a para buffer(+r).buffer(-r) wypełnia
złączenia tak, jak robi to tusz. Niczego tu się nie rasteryzuje ani nie obrysowuje z obrazów.

Z kroju używanego dziś w aplikacji pochodzą wyłącznie miary liczbowe (stałe poniżej), dzięki
którym wiersz 62 znaków układa się tak samo. Rysunek liter jest własny.

Użycie:
  python3 kroj.py [--grubosc 77] [--wynik wynik]
Powstają dwa pliki: maszynopis-proba-czysty.ttf (same kształty) i maszynopis-proba-tusz.ttf
(te same kształty z nierówno nałożonym tuszem).
"""
import argparse
import zlib
from pathlib import Path

import numpy as np
import shapely
from scipy import ndimage
from shapely import affinity
from shapely.geometry import LinearRing, LineString, Point, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

# ---- miary (same liczby), wspólne z krojem używanym dziś w aplikacji
EM = 1024            # jednostek na em
SZER = 500           # szerokość każdego znaku
HHEA = (701, -191, 286)
TYPO = (490, -146, 103)
WIN = (701, 191)
XH = 345             # wysokość małych liter
CAP = 491            # wysokość wielkich liter
WYD = 500            # wysokość wydłużeń górnych (l, ł)
DOL = -150           # głębokość wydłużeń dolnych (p, g, j, y)

NAD = 8              # o ile okrągłe litery wychodzą poza linię pisma i linię małych liter
QS = 16              # liczba odcinków na ćwierć okręgu przy pogrubianiu

RODZINA_CZYSTY = "Maszynopis Proba Czysty"
RODZINA_TUSZ = "Maszynopis Proba Tusz"


# ---------- narzędzia do rysowania osi kresek

def bez(p0, p1, p2, p3, n=28):
    """Punkty krzywej Béziera trzeciego stopnia."""
    t = np.linspace(0, 1, n + 1)[:, None]
    p0, p1, p2, p3 = (np.array(p, float) for p in (p0, p1, p2, p3))
    pts = (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3
    return [tuple(p) for p in pts]


def luk(cx, cy, rx, ry, a0, a1, wyk=2.25, n=72):
    """Łuk nadelipsy (wykładnik > 2 daje brzuszek lekko kwadratowy, jak w piśmie maszynowym)."""
    a = np.radians(np.linspace(a0, a1, n + 1))
    c, s = np.cos(a), np.sin(a)
    x = cx + rx * np.sign(c) * np.abs(c) ** (2 / wyk)
    y = cy + ry * np.sign(s) * np.abs(s) ** (2 / wyk)
    return list(zip(x, y))


def sciezka(*kawalki):
    """Skleja kawałki osi w jedną linię, bez powtarzania punktów na stykach."""
    pts = []
    for k in kawalki:
        for p in k:
            p = (float(p[0]), float(p[1]))
            if not pts or abs(pts[-1][0] - p[0]) + abs(pts[-1][1] - p[1]) > 1e-6:
                pts.append(p)
    return pts


def litery(W):
    """Zwraca słownik: nazwa znaku -> (trzon, dodatki, liczba konturów zewnętrznych, liczba otworów).

    Trzon to kreski, które się stykają i mają się zlać. Dodatki (kropki i kreski nad literami)
    stoją osobno i są dokładane po zlaniu trzonu, żeby tusz nie skleił ich z literą.
    Pismo jest ciężkie (kreska to około jednej piątej wysokości małych liter), więc wymiary
    liter są dobrane tak, żeby światła w środku zostały otwarte.
    """
    H = W / 2
    SL, SI = 86, 64              # wysięg szeryfu belkowego od osi pnia: na zewnątrz i do środka litery
    T = XH - H + NAD             # oś górnego łuku małych liter
    B = H - NAD                  # oś dolnego łuku małych liter
    RK = 0.57 * W                # promień zgrubienia na końcu kreski (kropla tuszu)
    RP = 0.62 * W                # promień kropki nad literą

    def kr(pts, w=W, koniec="flat"):
        return LineString(pts).buffer(w / 2, quad_segs=QS, cap_style=koniec, join_style="round")

    def pion(x, y0, y1, w=W):
        return kr([(x, y0), (x, y1)], w)

    def belka(x0, x1, y, w=W):
        return kr([(x0, y), (x1, y)], w)

    def kropla(p, r=RK):
        return Point(p).buffer(r, quad_segs=QS)

    def kropka(x):
        return Point(x, XH + 60 + RP).buffer(RP, quad_segs=QS)

    def akcent(x):
        """Polska kreska: stroma, około 64 stopni, dolnym końcem nad środkiem litery."""
        return kr([(x - 20, XH + 88), (x + 32, XH + 194)], w=0.86 * W, koniec="round")

    def ogonek(x, y):
        """Ogonek zaczyna się wewnątrz litery w punkcie (x, y), schodzi w lewo i zawija w prawo."""
        return kr(sciezka(
            bez((x, y), (x - 50, y - 34), (x - 86, y - 82), (x - 60, y - 118), n=20),
            bez((x - 60, y - 118), (x - 40, y - 148), (x + 6, y - 152), (x + 46, y - 136), n=20),
        ), w=0.78 * W, koniec="round")

    g = {}

    # --- n: pień, łuk odchodzący nisko z pnia, trzy szeryfy belkowe
    def n_trzon():
        xl, xr = 152, 348
        return [
            pion(xl, 0, XH), belka(xl - SL - 6, xl + H, XH - H),
            belka(xl - SL, xl + SI, H), belka(xr - SI, xr + SL, H),
            kr(sciezka(
                bez((xl, 186), (xl, 280), (204, T), (264, T)),
                bez((264, T), (320, T), (xr, 290), (xr, 206)),
                [(xr, 0)])),
        ]
    g["n"] = (n_trzon(), [], 1, 0)
    g["nacute"] = (n_trzon(), [akcent(254)], 2, 0)

    # --- o: nadelipsa prawie tak szeroka jak wysoka
    def o_trzon():
        return [LinearRing(luk(250, XH / 2, 170 - H, XH / 2 + NAD - H, 0, 360)[:-1]).buffer(H, quad_segs=QS)]
    g["o"] = (o_trzon(), [], 1, 1)
    g["oacute"] = (o_trzon(), [akcent(252)], 2, 1)

    # --- c: ten sam owal co w „o”, otwarty z prawej, z kroplą na górnym końcu
    def c_trzon():
        os_ = luk(256, XH / 2, 168 - H, XH / 2 + NAD - H, 38, 316)
        return [kr(os_), kropla((os_[0][0] - 4, os_[0][1] - 8), RK * 1.06)]
    g["c"] = (c_trzon(), [], 1, 0)
    g["cacute"] = (c_trzon(), [akcent(262)], 2, 0)

    # --- e: owal z poprzeczką nieco powyżej połowy
    def e_trzon():
        cx, cy, rx, ry = 250, XH / 2, 168 - H, XH / 2 + NAD - H
        os_ = luk(cx, cy, rx, ry, 6, 320)
        py = os_[0][1]
        return [kr(os_), belka(cx - rx, os_[0][0], py, 0.8 * W)]
    g["e"] = (e_trzon(), [], 1, 1)
    g["eogonek"] = (e_trzon() + [ogonek(322, 24)], [], 1, 1)

    # --- a: dwupiętrowe, z kroplą u góry i podwiniętym ogonem przy linii pisma
    def a_trzon():
        xs = 318                        # oś pnia
        gb = 178                        # oś górnej krawędzi brzuszka
        cyb = (gb + B) / 2
        return [
            kr(sciezka(                 # daszek, pień i podwinięty ogon
                bez((126, 292), (146, 312), (184, T), (230, T), n=24),
                bez((230, T), (288, T), (xs, 296), (xs, 232), n=24),
                [(xs, 84)],
                bez((xs, 84), (xs, 44), (338, H), (378, H), n=20),
                [(436, H + 8)])),
            kropla((127, 293), H),
            kr(sciezka(                 # brzuszek
                bez((xs, gb + 4), (296, gb + 1), (262, gb), (212, gb), n=16),
                luk(212, cyb, 212 - (98 + H), (gb - B) / 2, 90, 270, n=48),
                bez((212, B), (264, B), (304, 40), (xs, 106), n=20))),
        ]
    g["a"] = (a_trzon(), [], 1, 1)
    g["aogonek"] = (a_trzon() + [ogonek(388, 24)], [], 1, 1)

    # --- i, j, l: wąskie litery dostają długie belki, żeby wypełnić pole znaku
    def i_trzon(x=258):
        return [pion(x, 0, XH), belka(x - 116, x + H, XH - H), belka(x - 134, x + 134, H)]
    g["i"] = (i_trzon(), [kropka(250)], 2, 0)

    def j_trzon(x=302):
        return [
            belka(x - 128, x + H, XH - H),
            kr(sciezka(
                [(x, XH), (x, -22)],
                bez((x, -22), (x, -104), (262, DOL + H), (208, DOL + H), n=24),
                bez((208, DOL + H), (170, DOL + H), (146, -112), (138, -86), n=16))),
            kropla((140, -80), RK * 1.06),
        ]
    g["j"] = (j_trzon(), [kropka(294)], 2, 0)

    def l_trzon(x=258):
        return [pion(x, 0, WYD), belka(x - 116, x + H, WYD - H), belka(x - 134, x + 134, H)]
    g["l"] = (l_trzon(), [], 1, 0)
    g["lslash"] = (l_trzon() + [kr([(258 - 116, 190), (258 + 116, 312)], 0.84 * W)], [], 1, 0)

    # --- m: trzy pnie w polu tej samej szerokości, więc kreska jest nieco cieńsza, łuki wąskie,
    #     a szeryfy krótkie
    def m_trzon():
        x1, x2, x3 = 94, 250, 406
        wm = 0.9 * W
        s = wm / 2 + 20

        def lukm(xa, xb):
            sr = (xa + xb) / 2 + 6
            return kr(sciezka(
                bez((xa, 200), (xa, 288), (sr - 34, T), (sr, T), n=22),
                bez((sr, T), (sr + 40, T), (xb, 300), (xb, 222), n=22),
                [(xb, 0)]), wm)
        return [
            pion(x1, 0, XH, wm), belka(x1 - 62, x1 + wm / 2, XH - H),
            belka(x1 - s - 6, x1 + s, H), belka(x2 - s, x2 + s, H), belka(x3 - s, x3 + s + 6, H),
            lukm(x1, x2), lukm(x2, x3),
        ]
    g["m"] = (m_trzon(), [], 1, 0)

    # --- p i g: ten sam brzuszek, raz po prawej, raz po lewej stronie pnia
    def brzuszek(xp, znak):
        """Oś brzuszka przy pniu xp; znak +1 rysuje go w prawo, -1 w lewo."""
        xw = xp + znak * 116            # wierzchołek łuku
        kon = xp + znak * (262 - H)     # skrajny punkt osi
        return kr(sciezka(
            bez((xp, 236), (xp + znak * 12, 296), (xw - znak * 54, T), (xw, T), n=22),
            [(xw + znak * (x - xw), y) for x, y in
             luk(xw, XH / 2, abs(kon - xw), XH / 2 - H + NAD, 90, -90, n=56)],
            bez((xw, B), (xw - znak * 56, B), (xp + znak * 12, 48), (xp, 108), n=22)))

    g["p"] = ([pion(150, DOL, XH), belka(150 - SL - 6, 150 + H, XH - H),
               belka(150 - SL, 150 + SL, DOL + H), brzuszek(150, +1)], [], 1, 1)

    g["g"] = ([
        belka(350 - H, 350 + 76, XH - H),      # krótkie ucho w prawo u szczytu pnia
        kr(sciezka(
            [(350, XH), (350, -30)],
            bez((350, -30), (350, -108), (308, DOL + H), (248, DOL + H), n=24),
            bez((248, DOL + H), (200, DOL + H), (166, -116), (156, -88), n=16))),
        kropla((158, -82), RK * 1.06),
        brzuszek(350, -1)], [], 1, 1)

    # --- s: kręgosłup z dwóch łuków, końce z pionowymi dziobkami
    def s_trzon():
        return [
            kr(sciezka(
                bez((364, 262), (350, 302), (306, T), (250, T), n=20),
                bez((250, T), (176, T), (130, 300), (130, 252), n=24),
                bez((130, 252), (130, 204), (192, 188), (250, 173), n=24),
                bez((250, 173), (312, 157), (376, 144), (376, 94), n=24),
                bez((376, 94), (376, 48), (324, B), (250, B), n=24),
                bez((250, B), (194, B), (150, 40), (136, 84), n=20))),
            pion(372, 232, XH - 2, 0.8 * W), pion(128, 2, 114, 0.8 * W),
        ]
    g["s"] = (s_trzon(), [], 1, 0)
    g["sacute"] = (s_trzon(), [akcent(250)], 2, 0)

    # --- y: dwa ramiona z szeryfami, prawe przechodzi w ogon zakończony kroplą
    g["y"] = ([
        belka(120 - 70, 120 + 66, XH - H), belka(384 - 66, 384 + 70, XH - H),
        kr([(120, XH - H), (252, 8)]),
        kr(sciezka(
            [(384, XH - H), (252, 8), (218, -86)],
            bez((218, -86), (206, -120), (186, DOL + H), (150, DOL + H), n=18),
            [(128, DOL + H)])),
        kropla((124, DOL + H + 8), RK * 1.06),
    ], [], 1, 0)

    # --- z i Z: dwie belki, ukośnik i dziobki na końcach belek
    def z_trzon(wys, x0, x1, dziob):
        wd = 0.8 * W
        return [
            belka(x0 + 8, x1 - 6, wys - H), belka(x0, x1, H),
            kr([(x1 - 6 - H * 0.9, wys - H), (x0 + H * 0.9, H)]),
            pion(x0 + 8 + wd / 2, wys - W - dziob, wys, wd), pion(x1 - wd / 2, 0, W + dziob, wd),
        ]
    g["z"] = (z_trzon(XH, 98, 406, 42), [], 1, 0)
    g["zacute"] = (z_trzon(XH, 98, 406, 42), [akcent(250)], 2, 0)
    g["zdotaccent"] = (z_trzon(XH, 98, 406, 42), [kropka(250)], 2, 0)
    g["Z"] = (z_trzon(CAP, 84, 418, 56), [], 1, 0)

    # --- kropka: duża i okrągła, jak odbita z osobnej czcionki
    g["period"] = ([Point(250, 0.98 * W - 5).buffer(0.98 * W, quad_segs=QS)], [], 1, 0)
    return g


ZNAKI = {
    "Z": "Z", "a": "a", "c": "c", "e": "e", "g": "g", "i": "i", "j": "j", "l": "l", "m": "m",
    "n": "n", "o": "o", "p": "p", "s": "s", "y": "y", "z": "z",
    "ą": "aogonek", "ć": "cacute", "ę": "eogonek", "ł": "lslash", "ń": "nacute",
    "ó": "oacute", "ś": "sacute", "ź": "zacute", "ż": "zdotaccent", ".": "period",
}


# ---------- tusz

def zlej(trzon, dodatki, zlanie=14.0, zbieranie=0.0):
    """Łączy kreski w jeden kształt: wypełnia złączenia i łagodzi narożniki.

    Z parametrem zbieranie tusz dodatkowo zbiera się w kątach między kreskami. Mocniejsze zlanie
    zalałoby całe światła liter, dlatego zostają z niego tylko małe kałuże w narożnikach.
    """
    kreski = unary_union(trzon)
    t = kreski.buffer(zlanie, quad_segs=QS).buffer(-zlanie, quad_segs=QS)
    if zbieranie:
        nadmiar = kreski.buffer(zbieranie, quad_segs=QS).buffer(-zbieranie, quad_segs=QS).difference(t)
        kaluze = [c for c in getattr(nadmiar, "geoms", [nadmiar]) if c.geom_type == "Polygon" and c.area < 1300]
        t = unary_union([t] + kaluze)
    cal = unary_union([t] + list(dodatki))
    return cal.buffer(-8.0, quad_segs=QS).buffer(8.0, quad_segs=QS)


class Szum:
    """Gładkie pole losowe o średniej zero i odchyleniu jeden, próbkowane w jednostkach kroju."""

    def __init__(self, rng, fala, oczko=4.0, rozmiar=(420, 320)):
        self.oczko = oczko
        pole = ndimage.gaussian_filter(rng.standard_normal(rozmiar), fala / oczko / 2.0, mode="wrap")
        self.pole = (pole - pole.mean()) / pole.std()

    def __call__(self, x, y):
        wsp = np.vstack([(y + 400) / self.oczko, (x + 300) / self.oczko])
        return ndimage.map_coordinates(self.pole, wsp, order=1, mode="wrap")


def tusz(geom, nazwa, W):
    """Nierówno nałożony tusz: brzeg przesuwa się wzdłuż normalnej o gładki szum.

    Długa fala daje miejsca, gdzie farby jest więcej i mniej (kreska raz grubsza, raz cieńsza),
    krótkie fale dają postrzępiony brzeg. Przesunięcie ma średnią zero na każdym konturze,
    więc litera nie tyje ani nie chudnie jako całość.
    """
    rng = np.random.default_rng(zlib.crc32(nazwa.encode()))
    gruby, sredni, drobny, pyl = Szum(rng, 150), Szum(rng, 46), Szum(rng, 14), Szum(rng, 6, oczko=2.0, rozmiar=(840, 640))

    def kontur(ring):
        p = np.array(ring.segmentize(2.5).coords[:-1])
        st = np.roll(p, -1, axis=0) - np.roll(p, 1, axis=0)
        st /= np.maximum(np.linalg.norm(st, axis=1, keepdims=True), 1e-9)
        normalna = np.column_stack([st[:, 1], -st[:, 0]])
        d = (0.105 * W * gruby(p[:, 0], p[:, 1]) + 0.055 * W * sredni(p[:, 0], p[:, 1])
             + 0.036 * W * drobny(p[:, 0], p[:, 1]) + 0.016 * W * pyl(p[:, 0], p[:, 1]))
        d -= d.mean()
        return p + normalna * d[:, None]

    czesci = []
    for wiel in (geom.geoms if geom.geom_type == "MultiPolygon" else [geom]):
        wiel = orient(wiel, sign=-1.0)
        nowy = shapely.make_valid(Polygon(kontur(wiel.exterior), [kontur(r) for r in wiel.interiors]))
        # przesunięty brzeg potrafi się zapętlić w ostrym narożniku; drobiny z takich pętli odpadają
        czesci += [c for c in getattr(nowy, "geoms", [nowy]) if c.geom_type == "Polygon" and c.area > 600]
    wynik = unary_union(czesci).buffer(1.0).buffer(-1.0)
    # ledwie widoczne przesunięcie i pochylenie całej litery, jak przy luźnej dźwigni
    dy, kat = rng.uniform(-5, 5), rng.uniform(-0.7, 0.7)
    wynik = affinity.rotate(wynik, kat, origin=(250, 170))
    return affinity.translate(wynik, 0, dy)


# ---------- zapis czcionki

def kontury(geom):
    """Zamienia kształt na listy punktów: współrzędne całkowite, zewnętrzne zgodnie z zegarem."""
    geom = shapely.set_precision(geom.simplify(0.4), 1.0)
    assert geom.is_valid and not geom.is_empty
    wynik, zewn, otw = [], 0, 0
    for wiel in (geom.geoms if geom.geom_type == "MultiPolygon" else [geom]):
        if wiel.area < 40:
            continue
        wiel = orient(wiel, sign=-1.0)
        for ring, zewnetrzny in [(wiel.exterior, True)] + [(r, False) for r in wiel.interiors]:
            pts = [(int(round(x)), int(round(y))) for x, y in ring.coords[:-1]]
            pole = sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1])) / 2
            if abs(pole) < 40:
                continue                      # drobina po zaokrągleniu
            assert (pole < 0) == zewnetrzny, "zły kierunek konturu"
            wynik.append(pts)
            zewn, otw = zewn + zewnetrzny, otw + (not zewnetrzny)
    return wynik, zewn, otw


def glif(lista):
    pioro = TTGlyphPen(None)
    for pts in lista:
        pioro.moveTo(pts[0])
        for p in pts[1:]:
            pioro.lineTo(p)
        pioro.closePath()
    return pioro.glyph()


def zbuduj(W, plik, z_tuszem=False, rodzina=None):
    """Buduje plik TrueType. Zwraca słownik kształtów (shapely) do pomiarów i podglądu."""
    rodzina = rodzina or (RODZINA_TUSZ if z_tuszem else RODZINA_CZYSTY)
    ksztalty, glify, miary = {}, {}, {}
    ramka = Polygon([(60, 0), (60, CAP), (440, CAP), (440, 0)],
                    [[(100, 40), (400, 40), (400, CAP - 40), (100, CAP - 40)]])
    glify[".notdef"], miary[".notdef"] = glif(kontury(ramka)[0]), (SZER, 60)
    glify["space"], miary["space"] = glif([]), (SZER, 0)
    for nazwa, (trzon, dodatki, ile_zewn, ile_otw) in litery(W).items():
        if z_tuszem:
            geom = tusz(zlej(trzon, dodatki, zlanie=16.0, zbieranie=36.0), nazwa, W)
        else:
            geom = zlej(trzon, dodatki)
        lista, zewn, otw = kontury(geom)
        assert (zewn, otw) == (ile_zewn, ile_otw), f"{nazwa}: kontury {zewn}/{otw}, oczekiwane {ile_zewn}/{ile_otw}"
        ksztalty[nazwa] = geom
        glify[nazwa] = glif(lista)
        miary[nazwa] = (SZER, min(x for pts in lista for x, _ in pts))

    kolejnosc = [".notdef", "space"] + [n for n in glify if n not in (".notdef", "space")]
    cmap = {32: "space", **{ord(z): n for z, n in ZNAKI.items()}}
    fb = FontBuilder(EM, isTTF=True)
    fb.setupGlyphOrder(kolejnosc)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glify)
    fb.setupHorizontalMetrics(miary)
    fb.setupHorizontalHeader(ascent=HHEA[0], descent=HHEA[1], lineGap=HHEA[2])
    fb.setupNameTable({"familyName": rodzina, "styleName": "Regular",
                       "uniqueFontIdentifier": f"{rodzina} proba 1", "fullName": rodzina,
                       "psName": rodzina.replace(" ", "") + "-Regular", "version": "Version 0.001"})
    fb.setupOS2(sTypoAscender=TYPO[0], sTypoDescender=TYPO[1], sTypoLineGap=TYPO[2],
                usWinAscent=WIN[0], usWinDescent=WIN[1], sxHeight=XH, sCapHeight=CAP,
                xAvgCharWidth=SZER, usWeightClass=400, version=3)
    fb.font["OS/2"].panose.bProportion = 9            # pismo o stałej szerokości
    fb.setupPost(isFixedPitch=1, underlinePosition=-110, underlineThickness=round(W))
    plik = Path(plik)
    plik.parent.mkdir(parents=True, exist_ok=True)
    fb.save(str(plik))
    return ksztalty


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--grubosc", type=float, default=77.0, help="grubość kreski w jednostkach kroju")
    ap.add_argument("--wynik", default=str(Path(__file__).parent / "wynik"))
    a = ap.parse_args()
    for z_tuszem, nazwa in ((False, "maszynopis-proba-czysty.ttf"), (True, "maszynopis-proba-tusz.ttf")):
        k = zbuduj(a.grubosc, Path(a.wynik) / nazwa, z_tuszem)
        print(f"{nazwa}: {len(k)} znaków, grubość kreski {a.grubosc}")


if __name__ == "__main__":
    main()
