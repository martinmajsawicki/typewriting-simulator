// Maszynopis: dźwięki maszyny. To nagrania prawdziwej maszyny Olivetti Lettera 22, pocięte na
// pojedyncze uderzenia (pliki w public/sounds/, pochodzenie i licencja w ZRODLO.md obok nich).
// Aplikacja niczego nie wylicza: wczytuje próbki i odtwarza je przy pisaniu, za każdym razem
// inną odmianę, z drobną zmianą wysokości i głośności, żeby dwa uderzenia nie były identyczne.

// Głośność poszczególnych dźwięków względem siebie (1 oznacza próbkę bez zmian).
export const GLOSNOSCI = { uderzenie: 1, spacja: 0.9, cofniecie: 0.8, pusty: 0.7, dzwonek: 0.7, karetka: 1, kartka: 0.9 };

// Po ilu milisekundach bez dźwięku silnik zasypia. Najdłuższa próbka trwa krócej.
const BEZCZYNNOSC = 4000;

// Losowa różnica między kolejnymi odtworzeniami tej samej próbki.
const ROZRZUT = { wysokosc: 0.025, moc: 0.12 };

export class Dzwiek {
  constructor() {
    this.tryb = 'wszystko';      // 'wszystko' | 'dzwonek' (tylko dzwonek i karetka) | 'cisza'
    this.glosnosc = 0.8;
    this.bufory = null;          // { uderzenie: [AudioBuffer, ...], spacja: [...], ... }
    this.blad = null;            // błąd wczytywania próbek: z kluczem napisu albo z opisem przeglądarki
    this.ctx = null;
    this.utworzony = '';         // przy jakim zdarzeniu powstał silnik dźwięku (do raportu o dźwięku)
    this.wznowienia = [];        // przy jakich zdarzeniach był budzony, najwyżej dwanaście wpisów
    this.zMiernikiem = false;    // raport o dźwięku dokłada miernik sygnału na wyjściu
    this.miernik = null;
    this.ostatnia = {};          // numer ostatnio zagranej odmiany każdego dźwięku
    this.gotowe = this.#wczytaj();
  }

  // Wczytuje spis próbek i wszystkie pliki. Dekodowanie nie wymaga jeszcze zgody na granie.
  async #wczytaj() {
    try {
      const odp = await fetch('sounds/spis.json');
      if (!odp.ok) throw Object.assign(new Error('spis'), { klucz: 'dzwiek.brak-spisu', dane: { kod: odp.status } });
      const spis = await odp.json();
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const dekoder = new Offline(1, 1, 44100);
      const b = {};
      for (const [nazwa, lista] of Object.entries(spis)) {
        b[nazwa] = await Promise.all(lista.map(async (p) => {
          const plik = await fetch(`sounds/${p.plik}`);
          if (!plik.ok) throw Object.assign(new Error('plik'), { klucz: 'dzwiek.brak-pliku', dane: { plik: p.plik } });
          const dane = await plik.arrayBuffer();
          return new Promise((ok, zle) => dekoder.decodeAudioData(dane, ok, zle));
        }));
      }
      this.bufory = b;
    } catch (e) {
      this.blad = e || new Error('');
    }
  }

  // Przeglądarka pozwala grać dopiero po pierwszym klawiszu albo kliknięciu.
  obudz(powod = '') {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx({ latencyHint: 'interactive' });
      this.utworzony = powod;
      this.wyjscie = this.ctx.createGain();
      const kompresor = this.ctx.createDynamicsCompressor(); // szybkie pisanie nie przesterowuje
      kompresor.threshold.value = -6; kompresor.ratio.value = 4; kompresor.attack.value = 0.002; kompresor.release.value = 0.08;
      this.wyjscie.connect(kompresor).connect(this.ctx.destination);
      if (this.zMiernikiem) {
        // boczna gałąź: miernik słucha tego, co idzie do głośnika, a sam niczego nie dokłada
        this.miernik = this.ctx.createAnalyser();
        this.miernik.fftSize = 2048;
        const niemy = this.ctx.createGain();
        niemy.gain.value = 0;
        kompresor.connect(this.miernik).connect(niemy).connect(this.ctx.destination);
      }
    }
    // Safari po uśpieniu komputera albo ukryciu karty zgłasza stan „interrupted”, nie „suspended”
    if (this.ctx.state !== 'running') {
      if (this.wznowienia.length < 12) this.wznowienia.push(`${powod}:${this.ctx.state}`);
      this.ctx.resume();
    }
    this.#odliczUspienie();
  }

  // Silnik pracuje tylko wtedy, gdy ma co grać. Kilka sekund po ostatnim dźwięku zasypia, a budzi
  // go następny klawisz. Silnik zostawiony w ruchu szkodzi w Safari: gdy okno przeglądarki zasłoni
  // inne okno, Safari wstrzymuje proces strony, a jej silnik dźwięku dalej żąda danych. System
  // zgłasza wtedy przeciążenia („skipping cycle due to overload” w dzienniku macOS), po których
  // strona traci dźwięk aż do pełnego zamknięcia Safari.
  #odliczUspienie() {
    clearTimeout(this.czasUspienia);
    this.czasUspienia = setTimeout(() => this.uspij(), BEZCZYNNOSC);
  }

  uspij() {
    clearTimeout(this.czasUspienia);
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
  }

  // Największe wychylenie sygnału na wyjściu w ostatnim ułamku sekundy (0 oznacza ciszę).
  szczyt() {
    if (!this.miernik) return 0;
    const dane = new Float32Array(this.miernik.fftSize);
    this.miernik.getFloatTimeDomainData(dane);
    let m = 0;
    for (const x of dane) { const a = Math.abs(x); if (a > m) m = a; }
    return m;
  }

  ustawGlosnosc(g) { this.glosnosc = g; }

  // nazwa: uderzenie | spacja | cofniecie | pusty | dzwonek | karetka | kartka
  graj(nazwa, { opoznienie = 0, moc = 1 } = {}) {
    if (this.tryb === 'cisza' || !this.bufory || !this.bufory[nazwa] || !this.bufory[nazwa].length) return;
    if (this.tryb === 'dzwonek' && nazwa !== 'dzwonek' && nazwa !== 'karetka' && nazwa !== 'kartka') return;
    this.obudz(`graj ${nazwa}`);
    const odmiany = this.bufory[nazwa];
    let nr = Math.floor(Math.random() * odmiany.length);
    if (odmiany.length > 1 && nr === this.ostatnia[nazwa]) nr = (nr + 1) % odmiany.length; // nigdy ta sama dwa razy z rzędu
    this.ostatnia[nazwa] = nr;
    const zr = this.ctx.createBufferSource();
    zr.buffer = odmiany[nr];
    const staly = nazwa === 'dzwonek'; // dzwonek ma zawsze ten sam ton
    zr.playbackRate.value = staly ? 1 : 1 + (Math.random() * 2 - 1) * ROZRZUT.wysokosc;
    const g = this.ctx.createGain();
    g.gain.value = this.glosnosc * moc * (GLOSNOSCI[nazwa] ?? 1) * (staly ? 1 : 1 - Math.random() * ROZRZUT.moc);
    zr.connect(g).connect(this.wyjscie);
    zr.start(this.ctx.currentTime + opoznienie);
    this.#odliczUspienie();
  }
}
