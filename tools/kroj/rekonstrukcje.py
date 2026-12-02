"""Rekonstrukcje: znaki, których nie ma na pobranych stronach, zbudowane z części prawdziwych odbić.

Każdy przepis bierze kawałki znaków tej samej maszyny (pień, łuk, kreskę, kropkę) i składa z nich
brakujący znak, tak żeby grubość kresek i kształt zakończeń zostały takie jak w oryginale.
Znak zrekonstruowany ma w wyniku liczbę odbić 0, więc da się go odróżnić od odbitego.

Wszystkie operacje dzieją się na mapach tuszu w powiększeniu (wiersz rośnie w dół):
`linia` to linia pisma, `gora` to górna linia małych liter, `szczyt` to górna linia wielkich liter.
"""
import zlib
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

# Krój wzorcowy dla znaków o złożonym rysunku, których nie da się wiarygodnie złożyć z części:
# Special Elite, autor Brian J. Bonislawsky (Astigmatic), licencja Apache 2.0. Wzorowany na czcionkach
# maszyn Smith Corona i Remington Noiseless. Plik i licencja leżą w look-source/special-elite/.
WZORZEC = Path(__file__).resolve().parents[2] / "look-source" / "special-elite" / "SpecialElite-Regular.ttf"
ZE_WZORCA = "?!&@$"
WZORZEC_WYS_WIELKICH = 1412 / 2048          # wysokość wielkiej litery kroju wzorcowego jako część jego em


def zrekonstruuj(zlozone, linia, gora, prog, unormuj, POW):
    """Dokłada do słownika `zlozone` znaki zbudowane z części. Zwraca słownik: znak -> opis przepisu."""
    opisy = {}
    H, W = next(iter(zlozone.values()))[0].shape
    cx = W / 2

    # ---------- narzędzia

    def norm(m):
        return unormuj(m)

    def afin(m, macierz):
        return cv2.warpAffine(m, np.float32(macierz), (W, H), flags=cv2.INTER_LINEAR)

    def przesun(m, dx, dy):
        return afin(m, [[1, 0, dx], [0, 1, dy]])

    def skaluj(m, sx, sy, ox, oy):
        return afin(m, [[sx, 0, ox - sx * ox], [0, sy, oy - sy * oy]])

    def obroc(m, kat, ox, oy):
        """Obrót o kąt w stopniach, dodatni przeciwnie do ruchu wskazówek zegara."""
        return cv2.warpAffine(m, cv2.getRotationMatrix2D((ox, oy), kat, 1.0), (W, H), flags=cv2.INTER_LINEAR)

    def ramka(m, p=0.3):
        """Skrajne wiersze i kolumny tuszu: (góra, dół, lewo, prawo)."""
        b = cv2.GaussianBlur(m, (0, 0), 2.4) > p
        w, k = np.where(b.any(axis=1))[0], np.where(b.any(axis=0))[0]
        return int(w.min()), int(w.max()), int(k.min()), int(k.max())

    def srodek(m):
        s = max(float(m.sum()), 1e-6)
        return (float((m.sum(axis=0) * np.arange(W)).sum() / s), float((m.sum(axis=1) * np.arange(H)).sum() / s))

    def wytnij(m, w0=None, w1=None, k0=None, k1=None):
        """Zostawia tylko prostokąt wierszy w0..w1 i kolumn k0..k1."""
        n = np.zeros_like(m)
        w0, w1 = int(w0 if w0 is not None else 0), int(w1 if w1 is not None else H)
        k0, k1 = int(k0 if k0 is not None else 0), int(k1 if k1 is not None else W)
        n[w0:w1, k0:k1] = m[w0:w1, k0:k1]
        return n

    def lustro(m):
        """Odbicie lustrzane w poziomie, w tym samym miejscu pola."""
        x = srodek(m)[0]
        n = m[:, ::-1].copy()
        return przesun(n, x - srodek(n)[0], 0)

    def pogrub(m, k):
        return cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(k), int(k))))

    def pocien(m, k):
        return cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(k), int(k))))

    def na_srodek(m, x=None, y=None):
        sx, sy = srodek(m)
        return przesun(m, (x - sx) if x is not None else 0, (y - sy) if y is not None else 0)

    def zloz(*mapy):
        return np.maximum.reduce(mapy)

    def wersje(znak):
        sr, lista, _ = zlozone[znak]
        return [norm(sr)] + [norm(lista[k % len(lista)]) for k in range(3)]

    def zapisz(znak, mapy, opis):
        zlozone[znak] = (mapy[0], list(mapy[1:]), 0)
        opisy[znak] = opis

    def mam(*znaki):
        return all(z in zlozone for z in znaki)

    def przepis(znak, potrzebne, opis, funkcja, nadpisz=False):
        """Buduje znak czterokrotnie: z map średnich i z każdego z trzech odbić części."""
        if (znak in zlozone and not nadpisz) or not mam(*potrzebne):
            return
        zestawy = [wersje(z) for z in potrzebne]
        zapisz(znak, [funkcja(*[zestaw[k] for zestaw in zestawy]) for k in range(4)], opis)

    wielkie = [z for z in "NKPRBDELMZ" if z in zlozone]
    szczyt = float(np.median([ramka(norm(zlozone[z][0]))[0] for z in wielkie]))
    wys_w = linia - szczyt                 # wysokość wielkiej litery
    wys_m = linia - gora                   # wysokość małej litery
    os_y = linia - 0.42 * wys_w            # wysokość, na której leżą znaki działań (+, =, łącznik)

    def pien(m, od, do, gdzie_od=0.30, gdzie_do=0.40):
        """Pionowa kreska bez szeryfów: przekrój pnia litery powielony od wiersza `od` do `do`, na środku pola."""
        g, d, _, _ = ramka(m)
        przekroj = m[int(g + gdzie_od * (d - g)):int(g + gdzie_do * (d - g))].mean(axis=0)
        n = np.zeros_like(m)
        n[int(od):int(do)] = przekroj
        # zaokrąglone końce, jak przy odbitej kresce
        n = cv2.GaussianBlur(n, (0, 0), 1.5)
        return na_srodek(n, x=cx)

    def kreska_pozioma(lacznik, szer=1.0, grub=1.0, y=None):
        """Łącznik przeskalowany i ustawiony na środku pola, na wysokości y."""
        sx, sy = srodek(lacznik)
        n = skaluj(lacznik, szer, grub, sx, sy)
        return na_srodek(n, x=cx, y=os_y if y is None else y)

    # ---------- interpunkcja

    def wykrzyknik(l, kropka):
        return zloz(pien(l, szczyt, linia - 0.30 * wys_w), na_srodek(kropka, x=cx))
    przepis("!", "l.", "pień litery l bez szeryfów nad kropką", wykrzyknik, nadpisz=True)

    def pytajnik(dwa, kropka):
        g, d, l, p = ramka(dwa)
        hak = wytnij(dwa, w1=g + 0.60 * (d - g))
        # koniec haka ma trafić nad kropkę
        dol = wytnij(hak, w0=g + 0.50 * (d - g))
        return zloz(przesun(hak, cx - srodek(dol)[0], 0), na_srodek(kropka, x=cx))
    przepis("?", "2.", "górny łuk cyfry 2 nad kropką", pytajnik, nadpisz=True)

    def srednik(przecinek, kropka):
        glowka = wytnij(przecinek, w1=linia)
        gorna = przesun(kropka, srodek(glowka)[0] - srodek(kropka)[0], -0.62 * wys_m)
        return zloz(przecinek, gorna)
    przepis(";", ",.", "kropka nad przecinkiem", srednik, nadpisz=True)

    def nawias_lewy(o):
        g, d, l, p = ramka(o)
        luk = wytnij(o, k1=l + 0.40 * (p - l))
        luk = skaluj(luk, 1.0, 1.34, cx, (g + d) / 2 + 0.06 * wys_w)
        return na_srodek(luk, x=cx + 0.06 * W)
    przepis("(", "O", "lewy łuk litery O, wydłużony w pionie", nawias_lewy)
    przepis(")", "(", "lustrzane odbicie nawiasu", lambda n: na_srodek(lustro(n), x=cx - 0.06 * W))

    def kwadratowy(l, lacznik):
        g, d = szczyt - 0.10 * wys_w, linia + 0.22 * wys_w
        slup = przesun(pien(l, g, d), -0.14 * W, 0)
        belka = kreska_pozioma(lacznik, 0.62, 0.62)
        x = cx - 0.14 * W + 0.19 * W
        return zloz(slup, na_srodek(belka, x=x, y=g + 0.03 * wys_w), na_srodek(belka, x=x, y=d - 0.03 * wys_w))
    przepis("[", "l-", "pień litery l i dwie krótkie kreski z łącznika", kwadratowy)
    przepis("]", "[", "lustrzane odbicie nawiasu kwadratowego", lambda n: na_srodek(lustro(n), x=cx - (srodek(n)[0] - cx)))

    przepis("\\", "/", "lustrzane odbicie ukośnika", lustro)
    przepis("|", "l", "pień litery l bez szeryfów", lambda l: pien(l, szczyt - 0.10 * wys_w, linia + 0.22 * wys_w))

    def podkreslnik(lacznik):
        return kreska_pozioma(lacznik, 1.95, 0.55, y=linia + 0.16 * wys_w)
    przepis("_", "-", "łącznik wydłużony na całe pole, pod linią pisma", podkreslnik)

    def wielokropek(kropka):
        mala = skaluj(kropka, 0.62, 0.62, *srodek(kropka))
        _, d, _, _ = ramka(mala)
        mala = przesun(mala, 0, ramka(kropka)[1] - d)
        return zloz(*[na_srodek(mala, x=cx + dx * W) for dx in (-0.30, 0.0, 0.30)])
    przepis("…", ".", "trzy pomniejszone kropki", wielokropek)

    def grawis(o_kreska):
        granica = int(gora - 2.0 * POW)
        return lustro(wytnij(o_kreska, w1=granica))
    przepis("`", "ó", "lustrzane odbicie kreski znad litery ó", grawis)

    # ---------- wielkie litery

    def litera_u(h, o):
        g, d, _, _ = ramka(h)
        wys = d - g
        gora_h = wytnij(h, w1=g + 0.30 * wys)
        przekroj = h[int(g + 0.28 * wys):int(g + 0.36 * wys)].mean(axis=0)
        pnie = np.zeros_like(h)
        pnie[int(g + 0.28 * wys):int(g + 0.62 * wys)] = przekroj
        kol = np.where(przekroj > 0.3)[0]
        go, do_, lo, po = ramka(o)
        misa = wytnij(o, w0=go + 0.60 * (do_ - go))
        misa = skaluj(misa, (kol.max() - kol.min()) / max(po - lo, 1), 1.0, (lo + po) / 2, do_)
        misa = przesun(misa, (kol.max() + kol.min()) / 2 - (lo + po) / 2, (g + wys) - do_ + 0.01 * wys)
        return zloz(gora_h, pnie, misa)
    przepis("U", "HO", "górna część litery H, jej pnie i dolny łuk litery O", litera_u)

    def litera_q(o, ukosnik):
        g, d, l, p = ramka(o)
        gs, ds, _, _ = ramka(ukosnik)
        ogon = lustro(wytnij(ukosnik, w0=gs + 0.36 * (ds - gs), w1=gs + 0.66 * (ds - gs)))
        return zloz(o, na_srodek(ogon, x=l + 0.70 * (p - l), y=d - 0.02 * wys_w))
    przepis("Q", "O/", "litera O z ogonkiem wyciętym z ukośnika", litera_q)

    def litera_x(x):
        # mała litera powiększona do wysokości wielkiej, a potem pocieniona do grubości kresek wielkich liter
        k = wys_w / wys_m
        duza = skaluj(x, k, k, cx, linia)
        return pocien(duza, max(3, round(0.06 * (k - 1) * wys_m / 2) * 2 + 1))
    przepis("X", "x", "mała litera x powiększona i pocieniona", litera_x, nadpisz=True)

    # ---------- znaki działań i symbole

    def plus(lacznik):
        b = kreska_pozioma(lacznik, 1.15, 0.70)
        return zloz(b, obroc(b, 90, cx, os_y))
    przepis("+", "-", "łącznik i ten sam łącznik obrócony do pionu", plus)

    def rownosc(lacznik):
        b = kreska_pozioma(lacznik, 1.10, 0.55)
        return zloz(przesun(b, 0, -0.15 * wys_w), przesun(b, 0, 0.15 * wys_w))
    przepis("=", "-", "dwa łączniki jeden nad drugim", rownosc)

    def gwiazdka(lacznik):
        b = kreska_pozioma(lacznik, 0.92, 0.42, y=szczyt + 0.28 * wys_w)
        return zloz(*[obroc(b, kat, cx, szczyt + 0.28 * wys_w) for kat in (90, 30, 150)])
    przepis("*", "-", "trzy krótkie łączniki skrzyżowane w gwiazdkę", gwiazdka)

    def krzyzyk(ukosnik, lacznik):
        g, d, l, p = ramka(ukosnik)
        # ukośnik zajmuje prawie całe pole, więc dwa obok siebie wychodziły poza nie i były ucinane;
        # tutaj jest zwężony (bardziej stromy), tak żeby cały znak mieścił się w polu z zapasem
        u = skaluj(ukosnik, 0.42, 0.84, (l + p) / 2, (g + d) / 2)
        u = pogrub(u, 5)
        b = kreska_pozioma(lacznik, 1.50, 0.46)
        return zloz(przesun(u, -0.115 * W, 0), przesun(u, 0.115 * W, 0),
                    przesun(b, 0.015 * W, -0.15 * wys_w), przesun(b, -0.015 * W, 0.15 * wys_w))
    przepis("#", "/-", "dwa ukośniki i dwa łączniki", krzyzyk)

    def male_kolko(o, skala):
        m = skaluj(o, skala, skala, *srodek(o))
        return pogrub(m, max(3, round((1 - skala) * 0.07 * wys_w / 2) * 2 + 1))

    def procent(o, ukosnik):
        k = male_kolko(o, 0.50)
        return zloz(ukosnik, na_srodek(k, x=cx - 0.24 * W, y=szczyt + 0.20 * wys_w),
                    na_srodek(k, x=cx + 0.24 * W, y=linia - 0.16 * wys_w))
    przepis("%", "o/", "ukośnik i dwie pomniejszone litery o", procent)

    przepis("°", "o", "pomniejszona litera o u góry pola",
            lambda o: na_srodek(male_kolko(o, 0.44), x=cx, y=szczyt + 0.16 * wys_w))

    def malpa(o_duze, a):
        g, d, l, p = ramka(o_duze)
        pierscien = skaluj(o_duze, 1.12, 1.0, (l + p) / 2, (g + d) / 2)
        pierscien = na_srodek(pierscien, x=cx)
        srodek_a = male_kolko(a, 0.50)
        return zloz(pierscien, na_srodek(srodek_a, x=cx, y=(g + d) / 2 + 0.02 * wys_w))
    przepis("@", "Oa", "litera O z pomniejszoną literą a w środku", malpa)

    def dolar(s, l):
        slup = pocien(pien(l, szczyt - 0.10 * wys_w, linia + 0.10 * wys_w), 2 * round(0.02 * wys_w) + 1)
        return zloz(s, na_srodek(slup, x=srodek(s)[0]))
    przepis("$", "Sl", "litera S przebita pionową kreską", dolar)

    def ampersand(osiem, ukosnik):
        g, d, l, p = ramka(osiem)
        gs, ds, _, _ = ramka(ukosnik)
        noga = lustro(wytnij(ukosnik, w0=gs + 0.45 * (ds - gs), w1=gs + 0.88 * (ds - gs)))
        ramie = wytnij(ukosnik, w0=gs + 0.40 * (ds - gs), w1=gs + 0.62 * (ds - gs))
        cialo = przesun(osiem, -0.07 * W, 0)
        return zloz(cialo, na_srodek(noga, x=l + 0.80 * (p - l), y=d - 0.20 * (d - g)),
                    na_srodek(ramie, x=l + 0.98 * (p - l), y=d - 0.40 * (d - g)))
    przepis("&", "8/", "cyfra 8 z nogą i ramieniem wyciętymi z ukośnika", ampersand)

    def mniejszy(ukosnik):
        g, d, _, _ = ramka(ukosnik)
        ramie = wytnij(ukosnik, w0=g + 0.22 * (d - g), w1=g + 0.78 * (d - g))
        x, y = srodek(ramie)
        kat_ukosnika = 64.0
        gorne = obroc(ramie, -(kat_ukosnika - 26), x, y)        # kreska wznosząca się łagodnie w prawo
        gorne = na_srodek(gorne, x=cx, y=os_y - 0.085 * wys_w)
        dolne = gorne[::-1].copy()
        dolne = na_srodek(dolne, x=cx, y=os_y + 0.085 * wys_w)
        return pocien(zloz(gorne, dolne), 5)
    przepis("<", "/", "dwa kawałki ukośnika złożone w grot", mniejszy)
    przepis(">", "<", "lustrzane odbicie znaku mniejszości", lambda m: na_srodek(lustro(m), x=cx))

    def daszek(mniej):
        x, y = srodek(mniej)
        d = obroc(mniej, -90, x, y)
        d = skaluj(d, 0.62, 0.62, x, y)
        return na_srodek(d, x=cx, y=szczyt + 0.18 * wys_w)
    przepis("^", "<", "znak mniejszości obrócony grotem do góry i pomniejszony", daszek)

    def tylda(o):
        g, d, l, p = ramka(o)
        sy = (g + d) / 2
        gora_o = wytnij(o, w1=sy)
        dol_o = wytnij(o, w0=sy)
        luk_g = skaluj(gora_o, 0.56, 0.42, (l + p) / 2, sy)
        luk_d = skaluj(dol_o, 0.56, 0.42, (l + p) / 2, sy)
        pol = 0.56 * (p - l) / 2
        grub = 0.07 * wys_w
        fala = zloz(przesun(luk_g, -pol + grub / 2, 0), przesun(luk_d, pol - grub / 2, 0))
        return na_srodek(pocien(fala, 3), x=cx, y=os_y)
    przepis("~", "o", "górny i dolny łuk litery o złożone w falę", tylda)

    # ---------- znaki z kroju wzorcowego

    if WZORZEC.exists():
        em = wys_w / WZORZEC_WYS_WIELKICH
        font = ImageFont.truetype(str(WZORZEC), int(round(em)))

        def odrysuj(znak):
            """Znak kroju wzorcowego jako mapa tuszu: na linii pisma, na środku pola, w wysokości naszych wielkich liter."""
            obraz = Image.new("L", (W * 3, H * 2), 0)
            ImageDraw.Draw(obraz).text((W, linia + H // 2), znak, font=font, fill=255, anchor="ls")
            m = np.asarray(obraz, np.float32)[H // 2:H // 2 + H] / 255.0
            kol = np.where(m.max(axis=0) > 0.3)[0]
            lewo, prawo = int(kol.min()), int(kol.max())
            m = m[:, max(lewo - 8, 0):prawo + 9]
            szer = m.shape[1]
            miejsce = W - 2 * int(2.6 * POW)               # tyle pola wolno zająć, żeby brzeg nie był ucinany
            if szer > miejsce:                             # znak szerszy niż pole: zwężony do pola
                m = cv2.resize(m, (miejsce, H), interpolation=cv2.INTER_AREA)
                szer = miejsce
            n = np.zeros((H, W), np.float32)
            x0 = int(round(cx - szer / 2))
            n[:, x0:x0 + szer] = m
            return n

        def grubosc_pnia(m):
            g, d, _, _ = ramka(m)
            przekroj = m[int(g + 0.35 * (d - g)):int(g + 0.55 * (d - g))].mean(axis=0)
            return int((przekroj > 0.5).sum())

        # grubość kreski: pień litery l w naszym piśmie i we wzorcu, w tej samej skali
        roznica = grubosc_pnia(norm(zlozone["l"][0])) - grubosc_pnia(odrysuj("l"))

        def dopasuj_grubosc(m):
            k = int(abs(roznica) // 2) * 2 + 1
            if k < 3:
                return m
            return pogrub(m, k) if roznica > 0 else pocien(m, k)

        def odbij(m, ziarno):
            """Nadaje czystemu kształtowi nierówność odbicia: brzeg przesuwa się o gładki szum, inny w każdej odmianie."""
            rng = np.random.default_rng(ziarno)
            pole = [cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), 2.2 * POW) for _ in range(2)]
            pole = [p / max(float(np.abs(p).max()), 1e-6) * 0.42 * POW for p in pole]
            yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
            n = cv2.remap(m, xx + pole[0], yy + pole[1], cv2.INTER_LINEAR)
            return cv2.GaussianBlur(n, (0, 0), 0.30 * POW)

        for znak in ZE_WZORCA:
            if "l" not in zlozone:
                break
            ksztalt = dopasuj_grubosc(odrysuj(znak))
            ziarno = zlib.crc32(znak.encode())
            zapisz(znak, [odbij(ksztalt, ziarno + k) for k in range(4)],
                   "znak z kroju Special Elite, dopasowany do wielkości i grubości kresek pisma")

    return opisy
