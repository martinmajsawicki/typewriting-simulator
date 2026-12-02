#!/bin/zsh
# Robi zrzuty ekranu Maszynopisu do dokumentacji: uruchamia serwer na folderze tymczasowym
# z przykładowym tekstem i fotografuje stronę w Chrome bez okna.
# Użycie: tools/zrzut-ekranu.sh [en|pl|pasek-en|pasek-pl] [plik wyjściowy]
#   en -> docs/screenshot-en.jpg (tekst i napisy po angielsku), pl -> docs/screenshot-pl.jpg (po polsku)
#   pasek-en -> docs/screenshot-bar-en.jpg, pasek-pl -> docs/screenshot-bar-pl.jpg: to samo z widocznym
#   paskiem sterowania
# Bez parametrów powstają dwa zrzuty samej kartki.
# Zrzut pokazuje pismo domyślnym krojem aplikacji, czyli Coslinum 52.
set -e
# komunikaty skryptu: po polsku przy polskim systemie, w każdym innym wypadku po angielsku
powiedz() { if [[ "${LC_ALL:-${LANG:-$(defaults read -g AppleLocale 2>/dev/null)}}" == pl* ]]; then echo "$1"; else echo "$2"; fi; }
APP="$(cd "$(dirname "$0")/.." && pwd)"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
[ -x "$CHROME" ] || { powiedz "Ten skrypt potrzebuje przeglądarki Google Chrome." "This script needs the Google Chrome browser."; exit 1; }

zrzut() { # jezyk plik_wyjsciowy [dopisek adresu]
  local JEZYK="$1" WYJSCIE="$2" DOPISEK="${3:-zrzut}" T FOLDER NAZWA
  T="$(mktemp -d -t maszynopis-zrzut)"
  if [ "$JEZYK" = "en" ]; then
    FOLDER="drafts"; NAZWA="$(date +%Y-%m-%d)-dear-deadline.md"
    mkdir -p "$T/$FOLDER"
    cat > "$T/$FOLDER/$NAZWA" <<'TEKST'
Dear deadline,

I am writing to you from a typewriter that does not exist. It has no delete key, no notifications and no excuses. Every ~~tpyo~~ typo stays on the record.

Yours, almost analog
TEKST
  else
    FOLDER="teksty"; NAZWA="$(date +%Y-%m-%d)-zazolc-gesla-jazn.md"
    mkdir -p "$T/$FOLDER"
    cat > "$T/$FOLDER/$NAZWA" <<'TEKST'
Zażółć gęślą jaźń.

T~~e~~a metoda pisania jest dużo lepsza. Pisanie w ten sposób jest ładniejsze. Dźwięk jest dużo lepszy. Podoba mi się to dużo bardziej. To jest ładne. To jest zabawne. To daje skupienie.
TEKST
  fi
  mkdir -p "$(dirname "$WYJSCIE")"
  print -r -- "{\"folder\":\"$FOLDER\",\"ostatnieFoldery\":[\"$FOLDER\"],\"teksty\":[],\"ostatni\":{\"folder\":\"$FOLDER\",\"nazwa\":\"$NAZWA\"}}" > "$T/stan.json"
  ( cd "$APP" && exec node server.js --port 4756 --root "$T" --teksty "$T/$FOLDER" --stan "$T/stan.json" > "$T/serwer.log" 2>&1 ) &
  local SERWER=$!
  sleep 1.5
  "$CHROME" --headless=new --disable-gpu --no-first-run --no-default-browser-check --hide-scrollbars \
    --user-data-dir="$T/chrome" --window-size=1470,680 --force-device-scale-factor=2 \
    --virtual-time-budget=20000 --run-all-compositor-stages-before-draw --screenshot="$T/zrzut.png" "http://localhost:4756/?jezyk=$JEZYK#$DOPISEK" > "$T/chrome.log" 2>&1 || true
  kill $SERWER 2>/dev/null || true
  wait $SERWER 2>/dev/null || true
  # zapis jako JPEG (sips jest częścią macOS)
  [ -s "$T/zrzut.png" ] && sips -s format jpeg -s formatOptions 86 "$T/zrzut.png" --out "$WYJSCIE" > /dev/null
  [ -s "$WYJSCIE" ] && powiedz "Zrzut: $WYJSCIE" "Screenshot: $WYJSCIE" || { powiedz "Zrzut się nie udał, dziennik: $T/chrome.log" "The screenshot failed, log: $T/chrome.log"; exit 1; }
}

case "${1:-oba}" in
  en) zrzut en "${2:-$APP/docs/screenshot-en.jpg}" ;;
  pl) zrzut pl "${2:-$APP/docs/screenshot-pl.jpg}" ;;
  pasek-en) zrzut en "${2:-$APP/docs/screenshot-bar-en.jpg}" zrzut-pasek ;;
  pasek-pl) zrzut pl "${2:-$APP/docs/screenshot-bar-pl.jpg}" zrzut-pasek ;;
  *)  zrzut en "$APP/docs/screenshot-en.jpg"; zrzut pl "$APP/docs/screenshot-pl.jpg" ;;
esac
