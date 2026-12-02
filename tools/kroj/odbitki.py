#!/usr/bin/env python3
"""Litery z prawdziwego maszynopisu: tnie skany stron na pola znaków i grupuje odbicia tej samej litery.

Maszyna pisze stałym krokiem, więc strona jest siatką: wiersze w równych odstępach, a w wierszu
pola znaków tej samej szerokości. Skrypt znajduje tę siatkę, wycina pole każdego znaku i łączy
w grupy odbicia podobne do siebie. Grupom nadaje się potem nazwy (plik etykiet), a z wielu odbić
tej samej litery powstaje jej kształt.

Użycie:
  python3 odbitki.py grupy  SKAN.jpg [SKAN.jpg ...]   # siatka, grupy, obraz grup do nazwania
  python3 odbitki.py wzorce ETYKIETY.json [nieznane]  # zapisuje nazwane grupy jako wzorce liter
  python3 odbitki.py czytaj SKAN.jpg [SKAN.jpg ...]   # rozpoznaje znaki według wzorców, grupuje resztę
Wyniki pośrednie trafiają do folderu wynik/odbitki/.
"""
import json
import os
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.cluster.hierarchy import fcluster, linkage

TU = Path(__file__).resolve().parent
WYNIK = TU / "wynik" / "odbitki"

POLE_W, POLE_H = 34, 72          # wycinek jednego znaku w pikselach skanu (krok 30 px plus zapas)
NAD_LINIA = 54                   # ile pikseli wycinka leży nad linią pisma


def tusz(plik):
    """Mapa tuszu 0..1: o ile piksel jest ciemniejszy od papieru w swojej okolicy."""
    szary = cv2.cvtColor(cv2.imread(str(plik)), cv2.COLOR_BGR2GRAY).astype(np.float32)
    papier = cv2.GaussianBlur(cv2.medianBlur(szary.astype(np.uint8), 31).astype(np.float32), (0, 0), 20)
    # faktura papieru daje szum o kilkanaście stopni jasności; odcinamy go, zanim policzymy tusz
    mapa = np.clip((papier - szary - 22) / np.maximum(papier - 22 - 70, 1), 0, 1)
    # Zmienna MASZYNOPIS_PODKRESLENIA=zostaw wyłącza usuwanie podkreśleń. Bank wzorców powstał
    # na stronach z podkreśleniami, więc tylko tak da się odtworzyć nazywanie grup z plików etykiet.
    return mapa if os.environ.get("MASZYNOPIS_PODKRESLENIA") == "zostaw" else bez_podkreslen(mapa)


def bez_podkreslen(mapa, dlugosc=50):
    """Usuwa podkreślenia i ozdobne linie: poziome kreski dłuższe niż jakakolwiek kreska litery.

    Podkreślenie myli wyznaczanie linii pisma i zlewa się z literami, a do kroju nie należy.
    """
    czarne = (mapa > 0.3).astype(np.uint8)
    linie = cv2.morphologyEx(czarne, cv2.MORPH_OPEN, np.ones((1, dlugosc), np.uint8))
    linie = cv2.dilate(linie, np.ones((5, 3), np.uint8))
    wynik = mapa.copy()
    wynik[linie > 0] = 0
    return wynik


def wyprostuj(mapa):
    """Obraca stronę tak, żeby wiersze pisma leżały poziomo (szuka kąta o najostrzejszym profilu)."""
    maly = cv2.resize(mapa, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    h, w = maly.shape

    def ostrosc(kat):
        m = cv2.getRotationMatrix2D((w / 2, h / 2), kat, 1.0)
        return float(np.var(cv2.warpAffine(maly, m, (w, h)).sum(axis=1)))
    katy = np.arange(-1.5, 1.51, 0.05)
    kat = float(katy[np.argmax([ostrosc(k) for k in katy])])
    h, w = mapa.shape
    m = cv2.getRotationMatrix2D((w / 2, h / 2), kat, 1.0)
    return cv2.warpAffine(mapa, m, (w, h), flags=cv2.INTER_CUBIC), kat


def wiersze(mapa):
    """Linie pisma: dolna krawędź pasma małych liter w każdym wierszu."""
    pas = mapa[:, int(mapa.shape[1] * 0.12):int(mapa.shape[1] * 0.92)]
    profil = cv2.GaussianBlur(pas.sum(axis=1).reshape(-1, 1), (1, 0), 1.5).ravel()
    prog = np.percentile(profil, 97) * 0.3
    wynik, start = [], None
    for y, v in enumerate(profil > prog):
        if v and start is None:
            start = y
        if not v and start is not None:
            if 14 <= y - start <= 60:
                # linia pisma leży tam, gdzie tusz urywa się najgwałtowniej: większość liter na niej stoi
                spadek = np.diff(profil[y - 12:y + 8])
                wynik.append(y - 12 + int(np.argmin(spadek)) + 1)
            start = None
    return wynik


def krok_znaku(mapa, linie):
    """Krok znaku z autokorelacji wierszy: szczyt przy dwudziestu krokach daje dokładność ułamka piksela."""
    ak = None
    for linia in linie:
        pasek = mapa[linia - 40:linia + 12].sum(axis=0)
        pasek = pasek - pasek.mean()
        widmo = np.fft.rfft(pasek, 2 * len(pasek))
        a = np.fft.irfft(widmo * np.conj(widmo))[:len(pasek)]
        ak = a if ak is None else ak + a
    k1 = int(np.argmax(ak[24:40])) + 24
    k20 = int(np.argmax(ak[20 * k1 - 12:20 * k1 + 13])) + 20 * k1 - 12
    return k20 / 20.0


def faza_wiersza(mapa, linia, krok):
    """Położenie pierwszego pola w wierszu: takie, przy którym na granicach pól jest najmniej tuszu."""
    pasek = mapa[linia - 40:linia + 12].sum(axis=0)
    x = np.arange(len(pasek))
    najlepsza, koszt_min = 0.0, np.inf
    for faza in np.arange(0, krok, 0.25):
        odl = np.abs(((x - faza + krok / 2) % krok) - krok / 2)
        koszt = float(pasek[odl < 2.5].mean())
        if koszt < koszt_min:
            najlepsza, koszt_min = faza, koszt
    return najlepsza


def pola(mapa, linia, krok, faza):
    """Wycinki kolejnych pól znaków w wierszu; pomija pola puste."""
    wynik = []
    k = 0
    while faza + (k + 1) * krok < mapa.shape[1]:
        x0 = faza + k * krok
        srodek = x0 + krok / 2
        okno = mapa[linia - 44:linia + 14, int(x0) + 2:int(x0 + krok) - 2]
        if okno.sum() > 12.0:
            m = np.float32([[1, 0, POLE_W / 2 - srodek], [0, 1, NAD_LINIA - linia]])
            wyc = cv2.warpAffine(mapa, m, (POLE_W, POLE_H), flags=cv2.INTER_CUBIC)
            wynik.append((k, float(srodek), wyc))
        k += 1
    return wynik


def zbierz(skany):
    """Wszystkie pola znaków ze wszystkich stron. Zwraca listę słowników i tablicę wycinków."""
    opis, wycinki = [], []
    for nr, plik in enumerate(skany):
        mapa, kat = wyprostuj(tusz(plik))
        linie = wiersze(mapa)
        krok = krok_znaku(mapa, linie)
        print(f"{Path(plik).name}: obrót {kat:+.2f}°, wierszy {len(linie)}, krok znaku {krok:.2f} px")
        for w, linia in enumerate(linie):
            faza = faza_wiersza(mapa, linia, krok)
            for k, srodek, wyc in pola(mapa, linia, krok, faza):
                opis.append({"strona": nr, "wiersz": w, "pole": k, "x": srodek, "y": linia})
                wycinki.append(wyc)
        cv2.imwrite(str(WYNIK / f"strona-{nr}.png"), (255 - mapa * 255).astype(np.uint8))
    return opis, np.array(wycinki, np.float32)


def podobienstwo(wycinki):
    """Macierz podobieństwa odbić: korelacja, najlepsza z kilku drobnych przesunięć."""
    n = len(wycinki)
    rdzen = wycinki[:, 4:-4, 3:-3]

    def unormuj(t):
        t = t.reshape(n, -1)
        t = t - t.mean(axis=1, keepdims=True)
        return t / np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-6)
    a = unormuj(rdzen)
    naj = a @ a.T
    for dy in (-2, -1, 0, 1, 2):
        for dx in (-2, -1, 0, 1, 2):
            if dx == 0 and dy == 0:
                continue
            b = unormuj(wycinki[:, 4 + dy:wycinki.shape[1] - 4 + dy, 3 + dx:wycinki.shape[2] - 3 + dx])
            naj = np.maximum(naj, a @ b.T)
    return np.maximum(naj, naj.T)


def grupuj(wycinki, prog=0.20):
    """Łączy odbicia w grupy (średnie wiązanie); próg to największa dopuszczalna odległość 1 - korelacja."""
    s = podobienstwo(wycinki)
    odl = np.clip(1 - s, 0, 2)
    np.fill_diagonal(odl, 0)
    iu = np.triu_indices(len(wycinki), 1)
    return fcluster(linkage(odl[iu], method="average"), prog, criterion="distance")


def obraz_grup(wycinki, grupy, plik, min_licznosc=3):
    """Jeden obraz ze średnią każdej grupy, jej numerem i liczbą odbić: do nadania nazw."""
    numery = [g for g in np.unique(grupy) if (grupy == g).sum() >= min_licznosc]
    numery.sort(key=lambda g: -(grupy == g).sum())
    skala, w_kol = 4, 12
    kafel_w, kafel_h = POLE_W * skala + 16, POLE_H * skala + 34
    plotno = np.full((kafel_h * ((len(numery) + w_kol - 1) // w_kol), kafel_w * w_kol), 255, np.uint8)
    for i, g in enumerate(numery):
        sr = wycinki[grupy == g].mean(axis=0)
        kaf = cv2.resize(255 - np.clip(sr * 255 * 1.2, 0, 255), None, fx=skala, fy=skala, interpolation=cv2.INTER_CUBIC)
        y, x = (i // w_kol) * kafel_h, (i % w_kol) * kafel_w
        plotno[y + 30:y + 30 + kaf.shape[0], x + 8:x + 8 + kaf.shape[1]] = kaf.astype(np.uint8)
        cv2.putText(plotno, f"{g} ({(grupy == g).sum()})", (x + 6, y + 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, 0, 2)
    cv2.imwrite(str(plik), plotno)
    return numery


# ---------- wzorce liter i czytanie stron

PLIK_WZORCOW = TU / "odbitki-wzorce.npz"


def wczytaj_wzorce():
    if not PLIK_WZORCOW.exists():
        return [], np.zeros((0, POLE_H, POLE_W), np.float32)
    d = np.load(PLIK_WZORCOW, allow_pickle=False)
    return [str(z) for z in d["znaki"]], d["obrazy"]


def dodaj_wzorce(wycinki, grupy, etykiety):
    """Dopisuje do banku wzorców średnie obrazy grup, którym nadano nazwy."""
    znaki, obrazy = wczytaj_wzorce()
    nowe = [wycinki[grupy == int(g)].mean(axis=0) for g in etykiety]
    znaki += list(etykiety.values())
    obrazy = np.concatenate([obrazy, np.array(nowe, np.float32)]) if len(nowe) else obrazy
    np.savez_compressed(PLIK_WZORCOW, znaki=np.array(znaki), obrazy=obrazy)
    return len(znaki)


def rozpoznaj(wycinki, zasieg=3):
    """Dla każdego odbicia: najbardziej podobny wzorzec, korelacja i przesunięcie, przy którym pasuje."""
    znaki, wzorce = wczytaj_wzorce()
    m = zasieg + 1

    def unormuj(t):
        t = t.reshape(len(t), -1)
        t = t - t.mean(axis=1, keepdims=True)
        return t / np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-6)
    b = unormuj(wzorce[:, m:-m, m:-m])
    naj = np.full(len(wycinki), -1.0)
    ktory = np.zeros(len(wycinki), int)
    przes = np.zeros((len(wycinki), 2), int)
    for dy in range(-zasieg, zasieg + 1):
        for dx in range(-zasieg, zasieg + 1):
            a = unormuj(wycinki[:, m + dy:wycinki.shape[1] - m + dy, m + dx:wycinki.shape[2] - m + dx])
            s = a @ b.T
            k = s.argmax(axis=1)
            w = s[np.arange(len(s)), k]
            lepsze = w > naj
            naj[lepsze], ktory[lepsze] = w[lepsze], k[lepsze]
            przes[lepsze] = (dx, dy)
    return [znaki[k] for k in ktory], naj, przes


def czytaj(skany, prog=0.70):
    """Tnie strony, rozpoznaje znaki według banku wzorców i grupuje to, czego nie rozpoznał."""
    opis, wycinki = zbierz(skany)
    znaki, zgodnosc, przes = rozpoznaj(wycinki)
    for o, z, c, p in zip(opis, znaki, zgodnosc, przes):
        o.update(znak=z if c >= prog else None, zgodnosc=round(float(c), 3), dx=int(p[0]), dy=int(p[1]))
    np.save(WYNIK / "wycinki.npy", wycinki)
    # odczyt tekstu wiersz po wierszu, do sprawdzenia nazw grup wzrokiem
    odczyt = []
    for nr in sorted({o["strona"] for o in opis}):
        for w in sorted({o["wiersz"] for o in opis if o["strona"] == nr}):
            pola_w = sorted((o for o in opis if o["strona"] == nr and o["wiersz"] == w), key=lambda o: o["pole"])
            pocz = pola_w[0]["pole"]
            linia = [" "] * (pola_w[-1]["pole"] - pocz + 1)
            for o in pola_w:
                linia[o["pole"] - pocz] = o["znak"] or "?"
            odczyt.append(f"{nr}/{w:02d}  " + "".join(linia))
    (WYNIK / "odczyt.txt").write_text("\n".join(odczyt), encoding="utf-8")
    nieznane = np.array([o["znak"] is None for o in opis])
    print(f"pól ze znakami: {len(opis)}, rozpoznanych: {int((~nieznane).sum())}, nierozpoznanych: {int(nieznane.sum())}")
    grupy = np.zeros(len(opis), int)
    if nieznane.sum() > 3:
        grupy[nieznane] = grupuj(wycinki[nieznane], prog=0.24)
        numery = obraz_grup(wycinki[nieznane], grupy[nieznane], WYNIK / "nieznane.png")
        print(f"grup nierozpoznanych z co najmniej trzema odbiciami: {len(numery)}")
    for o, g in zip(opis, grupy):
        o["grupa"] = int(g)
    (WYNIK / "pola.json").write_text(json.dumps(opis, ensure_ascii=False), encoding="utf-8")


# ---------- kształty liter z odbić

POW = 8                       # powiększenie wycinków przed obrysem
OSTATNIA_SKALA = None
OSTATNIE_REKONSTRUKCJE = {}
SLABO_ODBITE = set("xX?")        # znaki odbite na tych stronach tak słabo, że pojedyncze odbicie jest niepełne


def powieksz(wyc, dx=0.0, dy=0.0):
    """Wycinek powiększony POW razy, przesunięty o (dx, dy) pikseli skanu."""
    m = np.float32([[POW, 0, POW * dx], [0, POW, POW * dy]])
    return cv2.warpAffine(wyc, m, (wyc.shape[1] * POW, wyc.shape[0] * POW), flags=cv2.INTER_CUBIC)


def dopasuj(obraz, wzor, zasieg=14):
    """Przesunięcie (w pikselach powiększenia), przy którym obraz najlepiej pokrywa wzór."""
    a = cv2.resize(obraz, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    b = cv2.resize(wzor, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    z = zasieg // 2
    wynik = cv2.matchTemplate(cv2.copyMakeBorder(a, z, z, z, z, cv2.BORDER_CONSTANT, value=0), b, cv2.TM_CCORR_NORMED)
    _, w, _, (x, y) = cv2.minMaxLoc(wynik)
    return 2 * (z - x), 2 * (z - y), w


def zloz(znak, pola_, wycinki, min_zgodnosc=0.80, ile_odbic=3):
    """Składa kształt jednej litery z wielu jej odbić.

    Zwraca: średnią mapę tuszu (odbicia nałożone na siebie), listę do trzech pojedynczych odbić
    i liczbę użytych odbić. Położenie litery w polu znaku zostaje takie, jak średnio na stronie.
    """
    ktore = [i for i, p in enumerate(pola_) if p["znak"] == znak and p["zgodnosc"] >= min_zgodnosc and not p.get("smiec")]
    if len(ktore) < 1:
        return None
    # do klasy trafiają też podobne znaki, które nie mają jeszcze własnego wzorca (np. E brane za S);
    # pasują one do wzorca wyraźnie słabiej, więc zostają tylko odbicia bliskie najlepszym
    zg0 = np.array([pola_[i]["zgodnosc"] for i in ktore])
    bliskie = [i for i, z in zip(ktore, zg0) if z >= np.percentile(zg0, 75) - 0.06]
    if len(bliskie) >= 4:                # przy rzadkich znakach zostają wszystkie odbicia
        ktore = bliskie
    duze = [powieksz(wycinki[i]) for i in ktore]
    # zgrubne ustawienie według przesunięć z rozpoznawania, potem dwa przebiegi dokładnego dopasowania
    przes = np.array([[-pola_[i]["dx"] * POW, -pola_[i]["dy"] * POW] for i in ktore], float)
    przes -= np.median(przes, axis=0)

    def przesun(o, d):
        return cv2.warpAffine(o, np.float32([[1, 0, d[0]], [0, 1, d[1]]]), (o.shape[1], o.shape[0]))
    for _ in range(3 if len(duze) > 1 else 0):         # jedno odbicie nie ma do czego się dopasowywać
        ustawione = [przesun(o, d) for o, d in zip(duze, przes)]
        srednia = np.median(ustawione, axis=0).astype(np.float32)
        for k, o in enumerate(ustawione):
            ddx, ddy, _ = dopasuj(o, srednia)
            przes[k] += (ddx, ddy)
        przes -= np.median(przes, axis=0)          # litera zostaje tam, gdzie średnio stoi w polu
    ustawione = np.array([przesun(o, d) for o, d in zip(duze, przes)])

    def zgodnosc(wzor):
        return np.array([float((u * wzor).sum() / (np.linalg.norm(u) * np.linalg.norm(wzor) + 1e-6)) for u in ustawione])
    # drugi odsiew: odbicia, które po nałożeniu odstają od reszty, nie wchodzą do średniej
    zg = zgodnosc(np.median(ustawione, axis=0))
    dobre = zg >= np.median(zg) - 0.05
    if dobre.sum() >= 4:
        ustawione = ustawione[dobre]
    srednia = ustawione.mean(axis=0)
    # odbicia do czcionki: pełne (mocno odbite i zgodne ze średnią), a między sobą możliwie różne
    zg = zgodnosc(srednia)
    moc = ustawione.reshape(len(ustawione), -1).sum(axis=1)
    # pełne odbicie pokrywa prawie cały kształt średni; odbicie z urwaną kreską odpada,
    # bo w czcionce dałoby literę podobną do innej (np. ó bez prawego boku wygląda jak ć)
    wzor = cv2.GaussianBlur(unormuj_mape(srednia), (0, 0), 2.4) > 0.32
    pelnosc = np.array([float(((cv2.GaussianBlur(unormuj_mape(u), (0, 0), 3.2) > 0.32) & wzor).sum()) / max(int(wzor.sum()), 1)
                        for u in ustawione])
    kandydaci = np.where((moc >= np.percentile(moc, 50)) & (zg >= np.percentile(zg, 60)) & (pelnosc >= 0.93))[0]
    if len(kandydaci) == 0:
        kandydaci = np.array([int(np.argmax(zg + pelnosc))])
    wybrane = [int(kandydaci[np.argmax(zg[kandydaci])])]
    plaskie = ustawione.reshape(len(ustawione), -1)
    while len(wybrane) < min(ile_odbic, len(kandydaci)):
        # następne odbicie: to, które najmniej przypomina już wybrane
        podob = np.array([max(float(plaskie[k] @ plaskie[w] / (np.linalg.norm(plaskie[k]) * np.linalg.norm(plaskie[w]) + 1e-6))
                              for w in wybrane) for k in kandydaci])
        podob[[list(kandydaci).index(w) for w in wybrane]] = np.inf
        wybrane.append(int(kandydaci[np.argmin(podob)]))
    return srednia, [ustawione[w] for w in wybrane], len(ustawione)


def obrys(mapa, prog, wygladzenie=1.2):
    """Kształt (shapely) z mapy tuszu: próg po lekkim wygładzeniu, współrzędne w pikselach powiększenia."""
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    m = cv2.GaussianBlur(mapa, (0, 0), wygladzenie * POW / 4)
    bw = (m > prog).astype(np.uint8)
    kont, hier = cv2.findContours(bw, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    if hier is None:
        return None
    czesci = []
    for i, k in enumerate(kont):
        if hier[0][i][3] != -1 or len(k) < 8:
            continue
        otwory = [kont[j].reshape(-1, 2) for j in range(len(kont)) if hier[0][j][3] == i and len(kont[j]) >= 8]
        w = Polygon(k.reshape(-1, 2), otwory).buffer(0)
        if w.area > 0:
            czesci.append(w)
    return unary_union(czesci) if czesci else None


def unormuj_mape(mapa):
    """Sprowadza mapę tuszu do skali, w której pełna kreska ma wartość około 1."""
    szczyt = np.percentile(mapa[mapa > 0.08], 90) if (mapa > 0.08).any() else 1.0
    m = np.clip(mapa / max(szczyt, 1e-3), 0, 1.5)
    # sąsiednie litery zaglądają w wycinek z lewej i prawej strony; zostaje sam środek pola
    brzeg = int(2.0 * POW)
    m[:, :brzeg] = 0
    m[:, -brzeg:] = 0
    return m


def zloz_z_czesci(zlozone, linia, gora, prog):
    """Dokłada znaki, których na stronach nie ma, składając je z części prawdziwych odbić tej samej maszyny.

    Wielkie litery z polskimi znakami powstają z wielkiej litery i kreski, kropki, ogonka albo przekreślenia
    wziętych z małej litery. Każdy taki znak ma w wyniku liczbę odbić 0, żeby dało się go odróżnić.
    Zwraca słownik: znak -> opis, z czego powstał.
    """
    opisy = {}
    szer = next(iter(zlozone.values()))[0].shape[1]
    granica = int(gora - 2.0 * POW)                        # powyżej tej linii są kreski i kropki małych liter

    def norm(m):
        return unormuj_mape(m)

    def srodek_x(m, od=None, do=None):
        f = m[od:do]
        return float((f.sum(axis=0) * np.arange(f.shape[1])).sum() / max(float(f.sum()), 1e-6))

    def przesun(m, dx, dy):
        return cv2.warpAffine(m, np.float32([[1, 0, dx], [0, 1, dy]]), (m.shape[1], m.shape[0]))

    def gora_znaku(znak):
        m = cv2.GaussianBlur(norm(zlozone[znak][0]), (0, 0), 2.4) > prog
        return int(np.where(m.any(axis=1))[0].min())

    wielkie = [z for z in "NKPRBDELMZ" if z in zlozone]
    if not wielkie:
        return opisy
    szczyt = float(np.median([gora_znaku(z) for z in wielkie]))     # górna linia wielkich liter
    wyzej = gora - szczyt                                            # o ile wielka litera jest wyższa od małej

    def wersje(znak):
        """Mapa średnia i trzy odbicia danego znaku (powtarzane, gdy jest ich mniej)."""
        sr, lista, _ = zlozone[znak]
        return [sr] + [lista[k % len(lista)] for k in range(3)]

    def zapisz(znak, mapy, opis):
        if znak not in zlozone:
            zlozone[znak] = (mapy[0], mapy[1:], 0)
            opisy[znak] = opis

    # kreska albo kropka z małej litery nad wielką literą
    for znak, podstawa, dawca, co in (("Ć", "C", "ć", "kreska"), ("Ń", "N", "ń", "kreska"), ("Ó", "O", "ó", "kreska"),
                                      ("Ś", "S", "ś", "kreska"), ("Ź", "Z", "ź", "kreska"), ("Ż", "Z", "ż", "kropka")):
        if znak in zlozone or podstawa not in zlozone or dawca not in zlozone:
            continue
        mapy = []
        for b, d in zip(wersje(podstawa), wersje(dawca)):
            b, d = norm(b), norm(d)
            znaczek = d.copy()
            znaczek[granica:] = 0
            cialo = d.copy()
            cialo[:granica] = 0
            dx = srodek_x(b) + (srodek_x(znaczek) - srodek_x(cialo)) - srodek_x(znaczek)
            mapy.append(np.maximum(b, przesun(znaczek, dx, -wyzej)))
        zapisz(znak, mapy, f"{podstawa} i {co} z {dawca}")

    # ogonek z małej litery pod wielką literą: doczepiony do prawej stopy
    for znak, podstawa, dawca in (("Ą", "A", "ą"), ("Ę", "E", "ę")):
        if znak in zlozone or podstawa not in zlozone or dawca not in zlozone:
            continue
        mapy = []
        od = int(linia - 0.5 * POW)
        for b, d in zip(wersje(podstawa), wersje(dawca)):
            b, d = norm(b), norm(d)
            ogonek = d.copy()
            ogonek[:od] = 0
            x_ogonka = srodek_x(ogonek, od, od + 2 * POW)
            stopa = b.copy()
            stopa[:, :szer // 2] = 0
            x_stopy = srodek_x(stopa, int(linia - 3 * POW), int(linia))
            mapy.append(np.maximum(b, przesun(ogonek, x_stopy - x_ogonka, 0)))
        zapisz(znak, mapy, f"{podstawa} i ogonek z {dawca}")

    # przekreślenie z ł na pniu wielkiego L
    if "Ł" not in zlozone and all(z in zlozone for z in "Lłl"):
        def pien_x(m):
            return float(np.argmax(cv2.GaussianBlur(m[int(szczyt):int(gora)].sum(axis=0).reshape(1, -1), (0, 0), 3).ravel()))
        mapy = []
        for b, d, l in zip(wersje("L"), wersje("ł"), wersje("l")):
            b, d, l = norm(b), norm(d), norm(l)
            l = przesun(l, pien_x(d) - pien_x(l), 0)
            kreska = np.clip(d - cv2.dilate(l, np.ones((2 * POW, 2 * POW), np.uint8)), 0, None)
            kreska = cv2.morphologyEx(kreska, cv2.MORPH_OPEN, np.ones((POW, POW), np.uint8))
            mapy.append(np.maximum(b, przesun(kreska, pien_x(b) - pien_x(d), 0)))
        zapisz("Ł", mapy, "L i przekreślenie z ł")

    # q: odbicie lustrzane litery p
    if "q" not in zlozone and "p" in zlozone:
        mapy = []
        for b in wersje("p"):
            b = norm(b)
            lustro = b[:, ::-1].copy()
            mapy.append(przesun(lustro, srodek_x(b) - srodek_x(lustro), 0))
        zapisz("q", mapy, "lustrzane odbicie p")

    # apostrof: lewa kreska cudzysłowu
    if "'" not in zlozone and '"' in zlozone:
        mapy = []
        for b in wersje('"'):
            b = norm(b)
            x = srodek_x(b)
            lewa = b.copy()
            lewa[:, int(x):] = 0
            mapy.append(przesun(lewa, x - srodek_x(lewa), 0))
        zapisz("'", mapy, 'lewa kreska znaku "')

    # średnik: górna kropka dwukropka nad przecinkiem
    if ";" not in zlozone and ":" in zlozone and "," in zlozone:
        mapy = []
        polowa = int((linia + gora) / 2)
        for b, d in zip(wersje(","), wersje(":")):
            b, d = norm(b), norm(d)
            kropka = d.copy()
            kropka[polowa:] = 0
            glowka = b.copy()
            glowka[int(linia):] = 0
            mapy.append(np.maximum(b, przesun(kropka, srodek_x(glowka) - srodek_x(kropka), 0)))
        zapisz(";", mapy, "górna kropka znaku : i przecinek")
    return opisy


def litery(prog=0.32, min_odbic=1):
    """Kształty wszystkich rozpoznanych znaków w jednostkach kroju.

    Zwraca: kształty uśrednione, listę trzech słowników z pojedynczymi odbiciami (trzy odmiany
    każdego znaku) i liczbę odbić, z których powstał każdy znak.
    """
    from shapely import affinity
    import kroj
    pola_ = json.loads((WYNIK / "pola.json").read_text(encoding="utf-8"))
    wycinki = np.load(WYNIK / "wycinki.npy")
    # wiersze, które są ozdobną kreską albo podkreśleniem, nie są literami
    for p in pola_:
        p["smiec"] = False
    wiersze_ = {}
    for p in pola_:
        wiersze_.setdefault((p["strona"], p["wiersz"]), []).append(p)
    for lista in wiersze_.values():
        znaki = [p["znak"] for p in lista if p["znak"]]
        if znaki and max(znaki.count(z) for z in set(znaki)) > 0.6 * len(lista):
            for p in lista:
                p["smiec"] = True
    zlozone = {}
    for znak in sorted({p["znak"] for p in pola_ if p["znak"]}):
        w = zloz(znak, pola_, wycinki)
        if w and w[2] >= min_odbic:
            zlozone[znak] = w
    # linia pisma i wysokość małych liter: z liter o płaskim spodzie i płaskim wierzchu
    def zakres(znak):
        m = cv2.GaussianBlur(unormuj_mape(zlozone[znak][0]), (0, 0), 2.4) > prog
        y = np.where(m.any(axis=1))[0]
        return y.min(), y.max()
    spody = [zakres(z)[1] for z in "nmhkirzlu" if z in zlozone]
    wierzchy = [zakres(z)[0] for z in "nmrzuwy" if z in zlozone]
    linia, gora = float(np.median(spody)) + 1, float(np.median(wierzchy))
    skala = kroj.XH / (linia - gora)
    global OSTATNIA_SKALA
    OSTATNIA_SKALA = skala * POW                # jednostki kroju na piksel skanu, do porównań odstępów
    print(f"wysokość małych liter na skanie: {(linia - gora) / POW:.1f} px, skala {skala * POW:.2f} jednostki na piksel skanu")

    def na_jednostki(geom):
        g = affinity.translate(geom, -POLE_W * POW / 2, -linia)
        g = affinity.scale(g, xfact=skala, yfact=-skala, origin=(0, 0))
        g = affinity.translate(g, kroj.SZER / 2, 0).simplify(0.8)
        czesci = [c for c in getattr(g, "geoms", [g]) if c.area > 900]      # drobiny kurzu i papieru odpadają
        if czesci:
            # kropka nad literą albo kreska mają co najmniej kilkanaście procent pola litery;
            # mniejsze kawałki to okruchy tuszu z sąsiednich znaków
            najwieksza = max(c.area for c in czesci)
            czesci = [c for c in czesci if c.area >= 0.025 * najwieksza]
        from shapely.ops import unary_union
        return unary_union(czesci).buffer(2).buffer(-4).buffer(2) if czesci else None

    # Litery z kreską, których na stronach jest za mało (ć, ś, ź): litera podstawowa plus kreska
    # wycięta z odbić „ń”. Obie części są prawdziwymi odbiciami tej samej maszyny.
    if "ń" in zlozone and "n" in zlozone:
        granica = int(gora - 2.0 * POW)                    # wszystko powyżej to kreska

        def srodek(mapa):
            m = unormuj_mape(mapa)
            m[:granica] = 0
            return float((m.sum(axis=0) * np.arange(m.shape[1])).sum() / max(m.sum(), 1e-6))

        def kreska_z(mapa):
            k = unormuj_mape(mapa)
            k[granica:] = 0
            x = float((k.sum(axis=0) * np.arange(k.shape[1])).sum() / max(k.sum(), 1e-6))
            return k, x - srodek(mapa)                     # kreska i jej położenie względem środka litery

        def doloz(podstawa, kreska, odsuniecie):
            m = unormuj_mape(podstawa)
            m[:granica] = 0
            xk = float((kreska.sum(axis=0) * np.arange(kreska.shape[1])).sum() / max(kreska.sum(), 1e-6))
            dx = srodek(podstawa) + odsuniecie - xk
            przes = cv2.warpAffine(kreska, np.float32([[1, 0, dx], [0, 1, 0]]), (kreska.shape[1], kreska.shape[0]))
            return np.maximum(m, przes)

        for znak, podstawa in (("ć", "c"), ("ś", "s"), ("ź", "z")):
            if znak in zlozone or podstawa not in zlozone:
                continue
            k, ods = kreska_z(zlozone["ń"][0])
            sr = doloz(zlozone[podstawa][0], k, ods)
            odb = []
            for nr, o in enumerate(zlozone[podstawa][1]):
                kk, oo = kreska_z(zlozone["ń"][1][nr % len(zlozone["ń"][1])])
                odb.append(doloz(o, kk, oo))
            zlozone[znak] = (sr, odb, 0)                   # 0 odbić: znak złożony z części
            print(f"znak {znak} złożony z litery {podstawa} i kreski z ń")

    for znak, opis in zloz_z_czesci(zlozone, linia, gora, prog).items():
        print(f"znak {znak} złożony z części: {opis}")
    import rekonstrukcje
    global OSTATNIE_REKONSTRUKCJE
    OSTATNIE_REKONSTRUKCJE = rekonstrukcje.zrekonstruuj(zlozone, linia, gora, prog, unormuj_mape, POW)
    for znak, opis in OSTATNIE_REKONSTRUKCJE.items():
        print(f"znak {znak} zrekonstruowany: {opis}")

    srednie, odbicia, licznosc = {}, [{}, {}, {}], {}
    pod_linia = set("gjpqyąęĄĘ,;§/Q()")          # znaki, które schodzą pod linię pisma
    for znak, (sr, lista, n) in zlozone.items():
        # znak znany z jednego lub dwóch słabych odbić potrzebuje niższego progu, żeby cienkie kreski nie wypadły
        p_znaku = prog if n == 0 or n >= 3 else 0.22
        if znak in SLABO_ODBITE:
            # cienkie ukośne kreski tych znaków giną w pojedynczym odbiciu; kształt bierze się ze wszystkich naraz
            p_znaku, lista = 0.18, [sr]
        a = obrys(unormuj_mape(sr), p_znaku)
        a = na_jednostki(a) if a is not None else None
        ksztalty = []
        for o in lista:
            b = obrys(unormuj_mape(o), p_znaku, wygladzenie=1.6)
            b = na_jednostki(b) if b is not None else None
            if b is not None and not b.is_empty:
                ksztalty.append(b)
        if a is None or a.is_empty or not ksztalty:
            continue
        if 0 < n < 6 and znak not in pod_linia:
            # przy kilku odbiciach błąd wyznaczenia linii pisma się nie uśrednia, więc znak staje na linii wprost
            a = affinity.translate(a, 0, -a.bounds[1])
            ksztalty = [affinity.translate(k, 0, -k.bounds[1]) for k in ksztalty]
        srednie[znak], licznosc[znak] = a, n
        for nr in range(3):                                # gdy odbić jest mniej niż trzy, powtarzają się
            odbicia[nr][znak] = ksztalty[nr % len(ksztalty)]
    return srednie, odbicia, licznosc


def pogrub(ksztalty, d):
    """Mocniejsze odbicie: brzeg każdej litery odsunięty o d jednostek, jak przy grubszej warstwie tuszu."""
    return {z: g.buffer(d, quad_segs=8) for z, g in ksztalty.items()} if d else dict(ksztalty)


def main():
    polecenie, skany = sys.argv[1], sys.argv[2:]
    WYNIK.mkdir(parents=True, exist_ok=True)
    if polecenie == "grupy":
        opis, wycinki = zbierz(skany)
        grupy = grupuj(wycinki)
        np.save(WYNIK / "wycinki.npy", wycinki)
        (WYNIK / "pola.json").write_text(json.dumps(
            [dict(o, grupa=int(g)) for o, g in zip(opis, grupy)], ensure_ascii=False), encoding="utf-8")
        numery = obraz_grup(wycinki, grupy, WYNIK / "grupy.png")
        print(f"pól ze znakami: {len(wycinki)}, grup: {len(np.unique(grupy))}, w tym co najmniej trzy odbicia: {len(numery)}")
    elif polecenie == "wzorce":           # wzorce PLIK_ETYKIET.json: nazwy dla grup z ostatniego przebiegu
        etykiety = json.loads(Path(skany[0]).read_text(encoding="utf-8"))
        pola_ = json.loads((WYNIK / "pola.json").read_text(encoding="utf-8"))
        wycinki = np.load(WYNIK / "wycinki.npy")
        grupy = np.array([p["grupa"] for p in pola_])
        if len(skany) > 1 and skany[1] == "nieznane":      # numery grup dotyczą tylko pól nierozpoznanych
            maska = np.array([p.get("znak") is None for p in pola_])
            wycinki, grupy = wycinki[maska], grupy[maska]
        print("wzorców w banku:", dodaj_wzorce(wycinki, grupy, etykiety))
    elif polecenie == "czytaj":
        czytaj(skany)


if __name__ == "__main__":
    main()
