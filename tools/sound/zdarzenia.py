# Wykrywa uderzenia w nagraniu i wypisuje ich czasy oraz cechy. Tylko czyta.
import sys, json
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

sr, x = wavfile.read(sys.argv[1])
x = x.astype(np.float64) / 32768.0
hop = 64
# obwiednia energii w pasmie > 1 kHz (uderzenia) i w calym pasmie
sos = butter(4, 1000, 'hp', fs=sr, output='sos')
xh = sosfilt(sos, x)
def env(sig, win=128):
    n = (len(sig) - win) // hop
    return np.array([np.sqrt(np.mean(sig[i*hop:i*hop+win]**2)) for i in range(n)])
e = env(xh)
ef = env(x)
t = np.arange(len(e)) * hop / sr
# poczatek zdarzenia: gwaltowny wzrost energii ponad tlo
db = 20*np.log10(e + 1e-6)
tlo = np.percentile(db, 20)
onsets = []
last = -1
for i in range(8, len(db)-2):
    przed = np.max(db[i-8:i-1])
    if db[i] > tlo + 18 and db[i] - przed > 9 and (i - last) * hop / sr > 0.045:
        # dociagnij do lokalnego maksimum w 6 ms
        j = i + int(np.argmax(db[i:i+5]))
        onsets.append(i); last = i
ons = np.array(onsets)
print('probkowanie', sr, 'dlugosc', round(len(x)/sr, 2), 's', 'tlo dB', round(tlo,1), 'zdarzen', len(ons))
out = []
for k, i in enumerate(ons):
    s = i * hop
    seg = x[s:s+int(0.12*sr)]
    szczyt = float(np.max(np.abs(seg))) if len(seg) else 0
    # srodek widma pierwszych 40 ms
    w = x[s:s+int(0.04*sr)]
    if len(w) < 256: continue
    sp = np.abs(np.fft.rfft(w * np.hanning(len(w))))**2
    f = np.fft.rfftfreq(len(w), 1/sr)
    cent = float(np.sum(sp*f)/np.sum(sp))
    nis = float(np.sum(sp[f<600])/np.sum(sp))
    odstep = float((ons[k+1]-i)*hop/sr) if k+1 < len(ons) else 9.9
    out.append(dict(t=round(float(t[i]),3), szczyt=round(szczyt,3), srodek=int(cent), niskie=round(nis,2), doNast=round(odstep,3)))
json.dump(out, open(sys.argv[2], 'w'))
# przeglad: zdarzenia na sekunde, zeby zobaczyc budowe nagrania
ile = np.zeros(int(len(x)/sr)+1, int)
for o in out: ile[int(o['t'])] += 1
print('zdarzen w kolejnych sekundach:')
print(' '.join(f'{v:d}' for v in ile))
# glosnosc calosci co sekunde (dB)
print('glosnosc co sekunde (dB):')
print(' '.join(f"{int(20*np.log10(np.sqrt(np.mean(x[i*sr:(i+1)*sr]**2))+1e-6))}" for i in range(int(len(x)/sr))))
# duze przerwy miedzy zdarzeniami
print('przerwy > 0.6 s:')
for a, b in zip(out[:-1], out[1:]):
    if b['t'] - a['t'] > 0.6: print(f"  {a['t']:.2f} -> {b['t']:.2f}  ({b['t']-a['t']:.2f} s)")
