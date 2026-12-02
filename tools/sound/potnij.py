# Tnie nagranie maszyny na probki: uderzenia, spacje, dzwonek, powrot karetki, kartka.
# Uzycie: potnij.py calosc.wav zdarzenia.json folder_wyjsciowy
import sys, json, os
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, hilbert

sr, surowe = wavfile.read(sys.argv[1]); surowe = surowe.astype(np.float64)/32768.0
zd = json.load(open(sys.argv[2])); out = sys.argv[3]; os.makedirs(out, exist_ok=True)
x = sosfilt(butter(2, 110, 'hp', fs=sr, output='sos'), surowe)   # bez dudnienia ponizej 110 Hz
ms = lambda v: int(v*sr/1000)
PISANIE = (13.0, 98.4)

def zapisz(nazwa, sig, szczyt):
    sig = sig * (szczyt/np.max(np.abs(sig)))
    wavfile.write(os.path.join(out, nazwa), sr, np.round(sig*32767).astype(np.int16))
    return dict(plik=nazwa, ms=round(1000*len(sig)/sr), szczyt=round(szczyt, 2))

def wytnij(od, do, wej=3, wyj=40):
    s = x[int(od*sr):int(do*sr)].copy()
    a, b = ms(wej), ms(wyj)
    s[:a] *= np.linspace(0, 1, a); s[-b:] *= np.linspace(1, 0, b)**2
    return s

def rms_db(sig): return 20*np.log10(np.sqrt(np.mean(sig**2))+1e-9)

# ---- uderzenia liter: lokalne szczyty powyzej 0.4, co najmniej 80 ms od siebie
a = np.abs(surowe); kand = np.where(a > 0.4)[0]; imp = []
for i in kand:
    if imp and i - imp[-1] < ms(80):
        if a[i] > a[imp[-1]]: imp[-1] = i
    else: imp.append(i)
imp = [i for i in imp if PISANIE[0] < i/sr < PISANIE[1]]
print('uderzen liter w nagraniu:', len(imp))
wybrane = []
for k, p in enumerate(imp):
    przed = (p - imp[k-1])/sr if k else 9; po = (imp[k+1]-p)/sr if k+1 < len(imp) else 9
    szczyt = a[p]
    if szczyt >= 0.985 or przed < 0.20 or po < 0.26: continue
    # czysty poczatek: 12-22 ms przed uderzeniem co najmniej 34 dB ponizej szczytu
    cisza = rms_db(x[p-ms(22):p-ms(12)]) - 20*np.log10(szczyt)
    # czysty ogon: od +40 do +240 ms nic glosniejszego niz -27 dB wzgledem szczytu. Cichy stuk
    # okolo 150 ms po uderzeniu (dzwignia wraca na miejsce) nalezy do uderzenia i zostaje.
    ramki = [rms_db(x[p+ms(t):p+ms(t+10)]) - 20*np.log10(szczyt) for t in range(40, 240, 10)]
    skok = max(ramki)
    if cisza > -30 or skok > -27: continue
    wybrane.append(dict(t=p/sr, szczyt=float(szczyt), cisza=float(cisza), skok=float(skok), ogon=float(ramki[-1]-20*np.log10(szczyt))))
print('czystych uderzen:', len(wybrane))
wybrane.sort(key=lambda w: w['skok'])
wybrane = sorted(wybrane[:14], key=lambda w: w['t'])
maks = max(w['szczyt'] for w in wybrane)
spis = dict(uderzenie=[], spacja=[], dzwonek=[], karetka=[], kartka=[], cofniecie=[], pusty=[])
for n, w in enumerate(wybrane, 1):
    p = w['t']
    cel = 0.92 * (w['szczyt']/maks)**0.35          # roznice glosnosci zostaja, ale sciesnione
    spis['uderzenie'].append(zapisz(f'uderzenie-{n:02d}.wav', wytnij(p-0.008, p+0.24, 3, 70), cel))
    print(f"  uderzenie-{n:02d}: t={p:.3f} szczyt={w['szczyt']:.2f} cisza przed={w['cisza']:.0f} dB najglosniej w ogonie={w['skok']:.0f} dB ogon={w['ogon']:.0f} dB")

# ---- spacja: dwa ciche stuki (wcisniecie i puszczenie belki), z dala od uderzen liter
it = np.array(imp)/sr
ciche = [z for z in zd if PISANIE[0] < z['t'] < PISANIE[1] and 0.04 <= z['szczyt'] <= 0.16]
pary = []
for z1 in ciche:
    for z2 in ciche:
        d = z2['t'] - z1['t']
        if 0.10 < d < 0.24:
            przed = z1['t'] - it[it < z1['t']].max(); po = it[it > z2['t']].min() - z2['t']
            if 0.23 < przed < 0.6 and 0.11 < po < 0.6: pary.append((z1['t'], z2['t'], przed, po))
print('par cichych stukow (spacja):', len(pary))
pary.sort(key=lambda q: -min(q[2], q[3]*2))
for n, (t1, t2, przed, po) in enumerate(sorted(pary[:5]), 1):
    spis['spacja'].append(zapisz(f'spacja-{n}.wav', wytnij(t1-0.008, t2+0.10, 3, 40), 0.42))
    print(f'  spacja-{n}: {t1:.3f} i {t2:.3f} (odstep {1000*(t2-t1):.0f} ms), {przed*1000:.0f} ms po literze, {po*1000:.0f} ms przed nastepna')
    if n == 1: spis['pusty'].append(zapisz('pusty.wav', wytnij(t1-0.008, t1+0.10, 3, 40), 0.30))

# ---- dzwonek: prawdziwe dzwonienie wyciete waskimi filtrami wokol jego tonow,
# bo w nagraniu naklada sie na nie kilka kolejnych uderzen
def tony(t0):
    w = surowe[int((t0+0.05)*sr):int((t0+0.05)*sr)+8192]
    sp = np.abs(np.fft.rfft(w*np.hanning(len(w)))); f = np.fft.rfftfreq(len(w), 1/sr)
    tlo = np.median(sp[(f > 2000) & (f < 12000)])
    piki = [(float(f[i]), float(20*np.log10(sp[i]/tlo))) for i in range(2, len(sp)-2)
            if 2000 < f[i] < 12000 and sp[i] == sp[i-2:i+3].max() and sp[i] > 12*tlo]
    return sorted(piki, key=lambda q: -q[1])[:6]
for t0 in (27.81, 41.80, 57.95, 74.40, 88.87):
    print(f'  tony dzwonka przy {t0}:', [(round(f_), round(d)) for f_, d in tony(t0)])
def dzwonek(t0, dl=1.1):
    seg = surowe[int((t0-0.02)*sr):int((t0+dl)*sr)]
    suma = np.zeros(len(seg))
    for f0, _ in tony(t0)[:4]:
        bw = 60.0 if f0 < 5000 else 40.0
        ton = sosfilt(butter(2, [f0-bw, f0+bw], 'bp', fs=sr, output='sos'), seg)
        # Uderzenia liter przebijaja przez filtr i szarpia glosnoscia tonu. Dzwonek po uderzeniu
        # mlotka gasnie rowno, wiec od 40 ms po szczycie glosnosc idzie po zmierzonej krzywej
        # gasniecia tego dzwonka, a wysokosc i faza tonu zostaja z nagrania.
        an = hilbert(ton); obw = np.abs(an) + 1e-9
        k = int(np.argmax(obw[:ms(120)])); j = k + ms(40)
        tt = np.arange(len(obw))/sr
        pkt = [(tt[i+ms(20)], np.log(np.percentile(obw[i:i+ms(40)], 30)))
               for i in range(j, min(len(obw)-ms(40), j+ms(650)), ms(40))]
        tempo = min(np.polyfit([q[0] for q in pkt], [q[1] for q in pkt], 1)[0], -2.0)
        gladka = obw.copy()
        gladka[j:] = np.median(obw[j-ms(5):j+ms(5)]) * np.exp(tempo * (tt[j:] - tt[j]))
        # dokladna wysokosc tonu z czystych 120 ms po uderzeniu mlotka; dalej ton plynie rowno
        faza = np.unwrap(np.angle(an))
        nachylenie = np.polyfit(tt[j:j+ms(120)], faza[j:j+ms(120)], 1)[0]
        faza[j:] = faza[j] + nachylenie * (tt[j:] - tt[j])
        print(f'    ton {nachylenie/(2*np.pi):.1f} Hz gasnie {-8.686*tempo:.0f} dB na sekunde')
        suma += gladka * np.cos(faza)
    return suma
najl = None
for t0 in (27.81, 57.95, 88.87):
    s = dzwonek(t0); e = rms_db(s[ms(40):ms(140)]); k = rms_db(s[ms(600):ms(700)])
    print(f'  dzwonek {t0}: poziom {e:.0f} dB, po 0,6 s {k:.0f} dB')
    if najl is None or e > najl[1]: najl = (t0, e, s)
s = najl[2]; s[:ms(4)] *= np.linspace(0, 1, ms(4)); s[-ms(300):] *= np.linspace(1, 0, ms(300))**2
spis['dzwonek'].append(zapisz('dzwonek.wav', s, 0.5)); print('  wybrany dzwonek z', najl[0])

# ---- powrot karetki: dzwignia, przesuw, uderzenie o zderzak, zabki interlinii.
# Poczatek tuz przed pierwszym slyszalnym ruchem, zeby dzwiek nie spoznial sie za klawiszem.
for n, (od, do) in enumerate([(76.22, 77.40), (30.14, 31.45)], 1):
    spis['karetka'].append(zapisz(f'karetka-{n}.wav', wytnij(od, do, 30, 60), 0.6))
    print(f'  karetka-{n}: {od}-{do}')

# ---- wkrecanie kartki i pojedynczy zabek (cofniecie)
spis['kartka'].append(zapisz('kartka.wav', wytnij(4.85, 5.62, 30, 80), 0.4))
klik = max((z for z in zd if 5.8 < z['t'] < 12.5), key=lambda z: z['szczyt'])
spis['cofniecie'].append(zapisz('cofniecie.wav', wytnij(klik['t']-0.006, klik['t']+0.14, 3, 50), 0.4))
print('  cofniecie: zabek z', klik['t'], 'szczyt', klik['szczyt'])
json.dump(spis, open(os.path.join(out, 'spis.json'), 'w'), ensure_ascii=False, indent=1)
print('zapisano plikow:', sum(len(v) for v in spis.values()))
