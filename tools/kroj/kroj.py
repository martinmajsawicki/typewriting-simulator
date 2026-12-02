#!/usr/bin/env python3
"""Własny krój pisma Maszynopisu, próba 2: rysunek liter i budowa pliku TrueType.

Każda litera jest opisana osiami kresek (odcinki, łuki, krzywe Béziera). Kreska powstaje przez
pogrubienie osi w shapely (piórem eliptycznym: piony grubsze, poziomy cieńsze), kreski łączy unary_union, a para buffer(+r).buffer(-r) wypełnia
złączenia tak, jak robi to tusz. Niczego tu się nie rasteryzuje ani nie obrysowuje z obrazów.

Z kroju używanego dziś w aplikacji pochodzą wyłącznie miary liczbowe (stałe poniżej), dzięki
którym wiersz 62 znaków układa się tak samo. Rysunek liter jest własny.

Użycie:
  python3 kroj.py [--pion 100] [--poziom 66] [--wynik wynik]
Powstają dwa pliki: maszynopis-proba2-czysty.ttf (same kształty) i maszynopis-proba2-tusz.ttf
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

RODZINA_CZYSTY = "Maszynopis Proba 2 Czysty"
RODZINA_TUSZ = "Maszynopis Proba 2 Tusz"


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


def litery(WP, WH):
    """Zwraca słownik: nazwa znaku -> (trzon, dodatki, liczba konturów zewnętrznych, liczba otworów).

    WP to grubość kreski pionowej, WH grubość kreski poziomej. Kreskę rysuje pióro w kształcie
    elipsy szerokiej na WP i wysokiej na WH, więc pnie wychodzą grube, belki i szczyty łuków
    cieńsze, a ukośniki pośrednie. Technicznie jest to zwykłe pogrubienie osi w układzie
    ściśniętym w poziomie, a potem rozciągnięcie wyniku z powrotem.

    Trzon to kreski, które się stykają i mają się zlać. Dodatki (kropki i kreski nad literami)
    stoją osobno i są dokładane po zlaniu trzonu, żeby tusz nie skleił ich z literą.
    """
    K = WP / WH
    HP, HH = WP / 2, WH / 2
    SL, SI = HP + 40, HP + 18    # wysięg szeryfu belkowego od osi pnia: na zewnątrz i do środka litery
    T = XH - HH + NAD            # oś górnego łuku małych liter
    B = HH - NAD                 # oś dolnego łuku małych liter
    RK = 0.45 * WP               # promień zgrubienia na końcu kreski (kropla tuszu)
    RP = 0.56 * WP               # promień kropki nad literą

    def rozciagnij(geom):
        return affinity.scale(geom, xfact=K, yfact=1.0, origin=(0, 0))

    def kr(pts, w=1.0, koniec="flat"):
        os_ = LineString([(x / K, y) for x, y in pts])
        return rozciagnij(os_.buffer(HH * w, quad_segs=QS, cap_style=koniec, join_style="round"))

    def pion(x, y0, y1, w=1.0):
        return kr([(x, y0), (x, y1)], w)

    def belka(x0, x1, y, w=1.0):
        return kr([(x0, y), (x1, y)], w)

    def kropla(p, r=RK):
        return Point(p).buffer(r, quad_segs=QS)

    def kropka(x):
        return Point(x, XH + 52 + RP).buffer(RP, quad_segs=QS)

    def akcent(x):
        """Polska kreska: stroma, około 64 stopni, dolnym końcem nad środkiem litery."""
        return kr([(x - 20, XH + 86), (x + 32, XH + 192)], 0.70, "round")

    def ogonek(x, y):
        """Ogonek zaczyna się wewnątrz litery w punkcie (x, y), schodzi w lewo i zawija w prawo."""
        return kr(sciezka(
            bez((x, y), (x - 50, y - 34), (x - 86, y - 82), (x - 60, y - 118), n=20),
            bez((x - 60, y - 118), (x - 40, y - 148), (x + 6, y - 152), (x + 48, y - 136), n=20),
        ), 0.66, "round")

    g = {}

    # --- n: pień, łuk odchodzący nisko z pnia, trzy szeryfy belkowe
    def n_trzon():
        xl, xr = 150, 350
        return [
            pion(xl, 0, XH), belka(xl - SL - 6, xl + HP, XH - HH),
            belka(xl - SL, xl + SI, HH), belka(xr - SI, xr + SL, HH),
            kr(sciezka(
                bez((xl, 186), (xl, 280), (206, T), (264, T)),
                bez((264, T), (322, T), (xr, 290), (xr, 206)),
                [(xr, 0)])),
        ]
    g["n"] = (n_trzon(), [], 1, 0)
    g["nacute"] = (n_trzon(), [akcent(254)], 2, 0)

    # --- o: nadelipsa prawie tak szeroka jak wysoka
    def o_trzon():
        os_ = luk(250, XH / 2, 172 - HP, XH / 2 + NAD - HH, 0, 360)[:-1]
        return [rozciagnij(LinearRing([(x / K, y) for x, y in os_]).buffer(HH, quad_segs=QS))]
    g["o"] = (o_trzon(), [], 1, 1)
    g["oacute"] = (o_trzon(), [akcent(252)], 2, 1)

    # --- c: ten sam owal co w „o”, otwarty z prawej, z kroplą na górnym końcu
    def c_trzon():
        os_ = luk(258, XH / 2, 170 - HP, XH / 2 + NAD - HH, 38, 316)
        return [kr(os_), kropla((os_[0][0] - 6, os_[0][1] - 4), RK * 1.04)]
    g["c"] = (c_trzon(), [], 1, 0)
    g["cacute"] = (c_trzon(), [akcent(264)], 2, 0)

    # --- e: owal z poprzeczką nieco powyżej połowy
    def e_trzon():
        cx, cy, rx, ry = 250, XH / 2, 170 - HP, XH / 2 + NAD - HH
        os_ = luk(cx, cy, rx, ry, 6, 320)
        py = os_[0][1]
        return [kr(os_), belka(cx - rx, os_[0][0], py, 0.84)]
    g["e"] = (e_trzon(), [], 1, 1)
    g["eogonek"] = (e_trzon() + [ogonek(322, 22)], [], 1, 1)

    # --- a: dwupiętrowe, z kroplą u góry i podwiniętym ogonem przy linii pisma
    def a_trzon():
        xs = 316                        # oś pnia
        gb = 176                        # oś górnej krawędzi brzuszka
        cyb = (gb + B) / 2
        return [
            kr(sciezka(                 # daszek, pień i podwinięty ogon
                bez((130, 290), (148, 312), (188, T), (232, T), n=24),
                bez((232, T), (290, T), (xs, 296), (xs, 232), n=24),
                [(xs, 84)],
                bez((xs, 84), (xs, 44), (340, HH), (384, HH), n=20),
                [(440, HH + 8)])),
            kropla((134, 288), RK * 0.9),
            kr(sciezka(                 # brzuszek
                bez((xs, gb + 4), (296, gb + 1), (262, gb), (214, gb), n=16),
                luk(214, cyb, 214 - (96 + HP), (gb - B) / 2, 90, 270, n=48),
                bez((214, B), (266, B), (302, 40), (xs, 106), n=20))),
        ]
    g["a"] = (a_trzon(), [], 1, 1)
    g["aogonek"] = (a_trzon() + [ogonek(392, 22)], [], 1, 1)

    # --- i, j, l: wąskie litery dostają długie belki, żeby wypełnić pole znaku
    def i_trzon(x=258):
        return [pion(x, 0, XH), belka(x - 122, x + HP, XH - HH), belka(x - 138, x + 138, HH)]
    g["i"] = (i_trzon(), [kropka(250)], 2, 0)

    def j_trzon(x=304):
        return [
            belka(x - 134, x + HP, XH - HH),
            kr(sciezka(
                [(x, XH), (x, -22)],
                bez((x, -22), (x, -104), (264, DOL + HH), (212, DOL + HH), n=24),
                bez((212, DOL + HH), (176, DOL + HH), (154, -114), (146, -88), n=16))),
            kropla((148, -82), RK * 1.04),
        ]
    g["j"] = (j_trzon(), [kropka(296)], 2, 0)

    def l_trzon(x=258):
        return [pion(x, 0, WYD), belka(x - 122, x + HP, WYD - HH), belka(x - 138, x + 138, HH)]
    g["l"] = (l_trzon(), [], 1, 0)
    g["lslash"] = (l_trzon() + [kr([(258 - 120, 190), (258 + 120, 312)], 0.82)], [], 1, 0)

    # --- m: trzy pnie w polu tej samej szerokości, więc kreska jest cieńsza, łuki wąskie,
    #     a szeryfy krótkie
    def m_trzon():
        x1, x2, x3 = 96, 250, 404
        wm = 0.78
        hp, tm = HP * wm, XH - HH * wm + NAD
        s = hp + 15

        def lukm(xa, xb):
            sr = (xa + xb) / 2 + 6
            return kr(sciezka(
                bez((xa, 200), (xa, 288), (sr - 34, tm), (sr, tm), n=22),
                bez((sr, tm), (sr + 40, tm), (xb, 300), (xb, 222), n=22),
                [(xb, 0)]), wm)
        return [
            pion(x1, 0, XH, wm), belka(x1 - hp - 20, x1 + hp, XH - HH * 0.9, 0.9),
            belka(x1 - s - 4, x1 + s, HH * 0.9, 0.9), belka(x2 - s, x2 + s, HH * 0.9, 0.9),
            belka(x3 - s, x3 + s + 4, HH * 0.9, 0.9),
            lukm(x1, x2), lukm(x2, x3),
        ]
    g["m"] = (m_trzon(), [], 1, 0)

    # --- p i g: ten sam brzuszek, raz po prawej, raz po lewej stronie pnia
    def brzuszek(xp, znak):
        """Oś brzuszka przy pniu xp; znak +1 rysuje go w prawo, -1 w lewo."""
        xw = xp + znak * 122            # wierzchołek łuku
        kon = xp + znak * (268 - HP)    # skrajny punkt osi
        return kr(sciezka(
            bez((xp, 236), (xp + znak * 12, 296), (xw - znak * 54, T), (xw, T), n=22),
            [(xw + znak * (x - xw), y) for x, y in
             luk(xw, XH / 2, abs(kon - xw), XH / 2 - HH + NAD, 90, -90, n=56)],
            bez((xw, B), (xw - znak * 56, B), (xp + znak * 12, 48), (xp, 108), n=22)))

    g["p"] = ([pion(148, DOL, XH), belka(148 - SL - 6, 148 + HP, XH - HH),
               belka(148 - SL, 148 + SL, DOL + HH), brzuszek(148, +1)], [], 1, 1)

    g["g"] = ([
        belka(352 - HP, 352 + HP + 34, XH - HH),      # krótkie ucho w prawo u szczytu pnia
        kr(sciezka(
            [(352, XH), (352, -30)],
            bez((352, -30), (352, -108), (310, DOL + HH), (250, DOL + HH), n=24),
            bez((250, DOL + HH), (204, DOL + HH), (176, -118), (166, -90), n=16))),
        kropla((168, -84), RK * 1.04),
        brzuszek(352, -1)], [], 1, 1)

    # --- s: kręgosłup z dwóch łuków, końce z pionowymi dziobkami
    def s_trzon():
        return [
            kr(sciezka(
                bez((358, 262), (346, 302), (304, T), (250, T), n=20),
                bez((250, T), (182, T), (140, 300), (140, 254), n=24),
                bez((140, 254), (140, 206), (194, 190), (250, 174), n=24),
                bez((250, 174), (308, 158), (366, 144), (366, 94), n=24),
                bez((366, 94), (366, 48), (320, B), (250, B), n=24),
                bez((250, B), (198, B), (158, 40), (146, 84), n=20))),
            pion(374, 232, XH - 2, 0.6), pion(128, 2, 114, 0.6),
        ]
    g["s"] = (s_trzon(), [], 1, 0)
    g["sacute"] = (s_trzon(), [akcent(250)], 2, 0)

    # --- y: dwa ramiona z szeryfami, prawe przechodzi w ogon zakończony kroplą
    g["y"] = ([
        belka(122 - 74, 122 + 66, XH - HH), belka(382 - 66, 382 + 74, XH - HH),
        kr([(122, XH - HH), (252, 8)], 0.9),
        kr(sciezka(
            [(382, XH - HH), (252, 8), (220, -84)],
            bez((220, -84), (208, -118), (188, DOL + HH), (154, DOL + HH), n=18),
            [(134, DOL + HH)]), 0.9),
        kropla((132, DOL + HH + 10), RK * 1.04),
    ], [], 1, 0)

    # --- z i Z: dwie belki, ukośnik i dziobki na końcach belek
    def z_trzon(wys, x0, x1, dziob):
        wd = 0.6
        return [
            belka(x0 + 8, x1 - 6, wys - HH), belka(x0, x1, HH),
            kr([(x1 - 6 - HP * 0.8, wys - HH), (x0 + HP * 0.8, HH)]),
            pion(x0 + 8 + HP * wd, wys - WH - dziob, wys, wd), pion(x1 - HP * wd, 0, WH + dziob, wd),
        ]
    g["z"] = (z_trzon(XH, 98, 406, 46), [], 1, 0)
    g["zacute"] = (z_trzon(XH, 98, 406, 46), [akcent(250)], 2, 0)
    g["zdotaccent"] = (z_trzon(XH, 98, 406, 46), [kropka(250)], 2, 0)
    g["Z"] = (z_trzon(CAP, 84, 418, 60), [], 1, 0)

    # --- wielkie litery: pnie z belkami u góry i u dołu (daszki), ukośniki schodzą się ciasno,
    #     żeby tusz miał gdzie się zebrać
    WW = 0.9                        # wielkie litery mają kreskę nieco cieńszą, bo są gęściej zabudowane
    hw, pw = HH * WW, HP * WW       # pół grubości belki i pół grubości pnia wielkiej litery
    ZL, ZS = pw + 34, pw + 12       # wysięg belki: na zewnątrz i do środka litery

    def pien_w(x, lewo, prawo):
        """Pień wielkiej litery z belką u góry (daszkiem) i u dołu."""
        return [pion(x, 0, CAP, WW), belka(x - lewo, x + prawo, CAP - hw, WW), belka(x - lewo, x + prawo, hw, WW)]

    xl, xr = 142, 358
    g["H"] = (pien_w(xl, ZL - 8, ZS - 4) + pien_w(xr, ZS - 4, ZL - 8) + [belka(xl, xr, 252, 0.84)], [], 1, 0)

    g["K"] = (pien_w(148, ZL, ZS) + [
        kr([(176, 200), (384, CAP - hw)], 0.64),           # ramię: cieńsze, z daszkiem u góry
        belka(384 - 62, 384 + 60, CAP - hw, WW),
        kr([(238, 272), (396, hw)], 0.86),                 # noga: gruba, wychodzi z ramienia
        belka(396 - 64, 396 + 62, hw, WW),
    ], [], 1, 0)

    g["Y"] = ([
        belka(120 - 66, 120 + 60, CAP - hw, WW), belka(380 - 60, 380 + 66, CAP - hw, WW),
        kr([(120, CAP - hw), (250, 224)], 0.92), kr([(380, CAP - hw), (250, 224)], 0.7),
        pion(250, 0, 238, WW), belka(250 - 92, 250 + 92, hw, WW),
    ], [], 1, 0)

    g["A"] = ([
        kr([(112, hw), (244, CAP - hw)], 0.68), kr([(388, hw), (256, CAP - hw)], 0.9),
        belka(250 - 90, 250 + 56, CAP - hw, WW),           # daszek na szczycie, wysunięty w lewo
        belka(112 - 58, 112 + 54, hw, WW), belka(388 - 56, 388 + 60, hw, WW),
        belka(152, 348, 148, 0.74),
    ], [], 1, 1)

    # --- kropka: duża i okrągła, jak odbita z osobnej czcionki
    g["period"] = ([Point(250, 0.93 * WP - 5).buffer(0.93 * WP, quad_segs=QS)], [], 1, 0)
    return g


ZNAKI = {
    "A": "A", "H": "H", "K": "K", "Y": "Y", "Z": "Z", "a": "a", "c": "c", "e": "e", "g": "g", "i": "i", "j": "j", "l": "l", "m": "m",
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
        # kałuża potrafi odciąć drobne oczko w kącie między kreskami; takie oczka tusz zalewa
        t = unary_union([Polygon(c.exterior, [r for r in c.interiors if Polygon(r).area > 900])
                         for c in getattr(t, "geoms", [t])])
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


def tusz(geom, nazwa, W=77.0):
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
    # w ciasnym kącie pętla brzegu potrafi też zostawić oczko wielkości ziarnka; tusz je zalewa
    wynik = unary_union([Polygon(c.exterior, [r for r in c.interiors if Polygon(r).area > 600])
                         for c in getattr(wynik, "geoms", [wynik])])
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


def zbuduj(WP, WH, plik, z_tuszem=False, rodzina=None):
    """Buduje plik TrueType. Zwraca słownik kształtów (shapely) do pomiarów i podglądu."""
    rodzina = rodzina or (RODZINA_TUSZ if z_tuszem else RODZINA_CZYSTY)
    ksztalty, glify, miary = {}, {}, {}
    ramka = Polygon([(60, 0), (60, CAP), (440, CAP), (440, 0)],
                    [[(100, 40), (400, 40), (400, CAP - 40), (100, CAP - 40)]])
    glify[".notdef"], miary[".notdef"] = glif(kontury(ramka)[0]), (SZER, 60)
    glify["space"], miary["space"] = glif([]), (SZER, 0)
    for nazwa, (trzon, dodatki, ile_zewn, ile_otw) in litery(WP, WH).items():
        if z_tuszem:
            geom = tusz(zlej(trzon, dodatki, zlanie=16.0, zbieranie=36.0), nazwa)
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
    fb.setupPost(isFixedPitch=1, underlinePosition=-110, underlineThickness=round(WH))
    plik = Path(plik)
    plik.parent.mkdir(parents=True, exist_ok=True)
    fb.save(str(plik))
    return ksztalty


def zapisz_czcionke(ksztalty, plik, rodzina, podkreslenie=60, zastepstwa=None, opis=None):
    """Zapisuje plik TrueType z gotowych kształtów: słownik znak -> kształt shapely w jednostkach kroju.

    Służy krojom, których litery nie są rysowane z osi kresek, tylko pochodzą z odbitek.
    """
    glify, miary, cmap = {}, {}, {32: "space"}
    ramka = Polygon([(60, 0), (60, CAP), (440, CAP), (440, 0)],
                    [[(100, 40), (400, 40), (400, CAP - 40), (100, CAP - 40)]])
    glify[".notdef"], miary[".notdef"] = glif(kontury(ramka)[0]), (SZER, 60)
    glify["space"], miary["space"] = glif([]), (SZER, 0)
    for znak, geom in ksztalty.items():
        nazwa = f"uni{ord(znak):04X}"
        lista, _, _ = kontury(geom)
        glify[nazwa] = glif(lista)
        miary[nazwa] = (SZER, min(x for pts in lista for x, _ in pts))
        cmap[ord(znak)] = nazwa
    # znaki, których maszyna nie miała osobno (np. półpauza, cudzysłów drukarski), pokazują się znakiem maszyny
    for znak, zamiast in (zastepstwa or {}).items():
        if zamiast == " ":
            cmap[ord(znak)] = "space"
        elif zamiast in ksztalty and ord(znak) not in cmap:
            cmap[ord(znak)] = f"uni{ord(zamiast):04X}"
    fb = FontBuilder(EM, isTTF=True)
    fb.setupGlyphOrder(list(glify))
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glify)
    fb.setupHorizontalMetrics(miary)
    fb.setupHorizontalHeader(ascent=HHEA[0], descent=HHEA[1], lineGap=HHEA[2])
    nazwy = {"familyName": rodzina, "styleName": "Regular",
             "uniqueFontIdentifier": f"{rodzina} proba", "fullName": rodzina,
             "psName": rodzina.replace(" ", "") + "-Regular", "version": "Version 0.001"}
    nazwy.update(opis or {})                  # prawa autorskie, licencja i opis pochodzenia, gdy krój je ma
    fb.setupNameTable(nazwy)
    fb.setupOS2(sTypoAscender=TYPO[0], sTypoDescender=TYPO[1], sTypoLineGap=TYPO[2],
                usWinAscent=WIN[0], usWinDescent=WIN[1], sxHeight=XH, sCapHeight=CAP,
                xAvgCharWidth=SZER, usWeightClass=400, version=3)
    fb.font["OS/2"].panose.bProportion = 9
    fb.setupPost(isFixedPitch=1, underlinePosition=-110, underlineThickness=podkreslenie)
    Path(plik).parent.mkdir(parents=True, exist_ok=True)
    fb.save(str(plik))


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--pion", type=float, default=100.0, help="grubość kreski pionowej w jednostkach kroju")
    ap.add_argument("--poziom", type=float, default=66.0, help="grubość kreski poziomej")
    ap.add_argument("--wynik", default=str(Path(__file__).parent / "wynik"))
    a = ap.parse_args()
    for z_tuszem, nazwa in ((False, "maszynopis-proba2-czysty.ttf"), (True, "maszynopis-proba2-tusz.ttf")):
        k = zbuduj(a.pion, a.poziom, Path(a.wynik) / nazwa, z_tuszem)
        print(f"{nazwa}: {len(k)} znaków, kreska pionowa {a.pion}, pozioma {a.poziom}")


if __name__ == "__main__":
    main()
