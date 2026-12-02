#!/bin/zsh
# Buduje ikonę aplikacji „Typewriting Simulator.app”: mały program, który uruchamia serwer w tle (bez okna
# terminala) i otwiera aplikację w przeglądarce. Aplikacja dostaje własną ikonę z public/look/ikona.png. Folder upuszczony na ikonę otwiera czystą
# kartkę w tym folderze.
#
# Użycie:   tools/build-app.sh [gdzie] [dodatkowe parametry serwera]
# Domyślnie: ~/Applications/Typewriting Simulator.app, serwer z parametrem --window
#
# Ikona powstaje w ~/Applications, poza folderem z kodem aplikacji.
# Wymaga macOS (polecenie osacompile jest częścią systemu) i Node.js.

set -e
# komunikaty skryptu: po polsku przy polskim systemie, w każdym innym wypadku po angielsku
powiedz() { if [[ "${LC_ALL:-${LANG:-$(defaults read -g AppleLocale 2>/dev/null)}}" == pl* ]]; then echo "$1"; else echo "$2"; fi; }
FOLDER_APLIKACJI="$(cd "$(dirname "$0")/.." && pwd)"
CEL="${1:-$HOME/Applications/Typewriting Simulator.app}"
DODATKI="${2:---window}"

if ! command -v osacompile >/dev/null 2>&1; then
  powiedz "Ten skrypt działa tylko na macOS. Na innym systemie uruchamiaj: node server.js --window" "This script works only on macOS. On another system run: node server.js --window"
  exit 1
fi

mkdir -p "$(dirname "$CEL")"
ZRODLO="$(mktemp -t maszynopis-applet).applescript"

cat > "$ZRODLO" <<EOF
-- Typewriting Simulator: uruchamia serwer w tle i otwiera aplikację w przeglądarce.
property folderAplikacji : "$FOLDER_APLIKACJI"
property dodatki : "$DODATKI"

on uruchom(folderProjektu)
	set przygotowanie to "export PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:\$PATH; "
	try
		do shell script przygotowanie & "command -v node"
	on error
		if poPolsku() then
			display dialog "Typewriting Simulator potrzebuje Node.js w wersji 18 lub nowszej (https://nodejs.org)." buttons {"OK"} default button 1 with icon caution
		else
			display dialog "Typewriting Simulator needs Node.js version 18 or newer (https://nodejs.org)." buttons {"OK"} default button 1 with icon caution
		end if
		return
	end try
	-- Serwer startuje w osobnej powłoce z wyjściem do dziennika. Bez tego ikona czekałaby
	-- na zakończenie serwera i wisiała w Docku.
	set polecenie to przygotowanie & "mkdir -p \"\$HOME/Library/Logs/Typewriting Simulator\"; cd " & quoted form of folderAplikacji & " && (nohup node server.js " & dodatki
	if folderProjektu is not "" then set polecenie to polecenie & " --folder " & quoted form of folderProjektu
	set polecenie to polecenie & " >> \"\$HOME/Library/Logs/Typewriting Simulator/server.log\" 2>&1 < /dev/null &)"
	try
		do shell script polecenie
	on error komunikat
		if poPolsku() then
			display dialog "Typewriting Simulator nie mógł się uruchomić: " & komunikat buttons {"OK"} default button 1 with icon caution
		else
			display dialog "Typewriting Simulator could not start: " & komunikat buttons {"OK"} default button 1 with icon caution
		end if
	end try
end uruchom

-- okna z błędem są po polsku przy polskim systemie, w każdym innym wypadku po angielsku
on poPolsku()
	try
		return (user locale of (system info)) starts with "pl"
	on error
		return false
	end try
end poPolsku

-- zwykłe uruchomienie: Spotlight, Launchpad, Dock, dwuklik
on run
	uruchom("")
end run

-- folder upuszczony na ikonę: czysta kartka w tym folderze
on open rzeczy
	uruchom(POSIX path of (item 1 of rzeczy))
end open
EOF

osacompile -o "$CEL" "$ZRODLO"

# Własna ikona zamiast domyślnej ikony skryptu: public/look/ikona.png (rysuje ją tools/look/ikona.py)
# zamieniona na zestaw wielkości .icns. Po podmianie ikony aplikacja dostaje nowy podpis lokalny,
# bo stary przestał się zgadzać z zawartością.
IKONA="$FOLDER_APLIKACJI/public/look/ikona.png"
if [ -f "$IKONA" ] && command -v iconutil >/dev/null 2>&1; then
  ZESTAW="$(mktemp -d -t maszynopis-ikona)/Maszynopis.iconset"
  mkdir -p "$ZESTAW"
  for BOK in 16 32 128 256 512; do
    sips -z $BOK $BOK "$IKONA" --out "$ZESTAW/icon_${BOK}x${BOK}.png" >/dev/null
    sips -z $((BOK * 2)) $((BOK * 2)) "$IKONA" --out "$ZESTAW/icon_${BOK}x${BOK}@2x.png" >/dev/null
  done
  # Aplikacja, która przyjmuje upuszczone foldery, ma ikonę w pliku droplet.icns, a zwykła w applet.icns.
  # Nazwę podaje Info.plist, więc skrypt nie zgaduje.
  PLIK_IKONY="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIconFile' "$CEL/Contents/Info.plist" 2>/dev/null || echo applet)"
  iconutil -c icns "$ZESTAW" -o "$CEL/Contents/Resources/${PLIK_IKONY%.icns}.icns"
  # nowszy macOS woli ikonę z katalogu zasobów Assets.car od pliku .icns, więc wskazanie na nią znika
  /usr/libexec/PlistBuddy -c 'Delete :CFBundleIconName' "$CEL/Contents/Info.plist" >/dev/null 2>&1 || true
  rm -f "$CEL/Contents/Resources/Assets.car"
  codesign --force --sign - "$CEL" >/dev/null 2>&1 || powiedz "Uwaga: nie udało się podpisać aplikacji po zmianie ikony." "Note: the app could not be signed after the icon change."
  touch "$CEL"                                  # Finder i Dock odświeżają ikonę po zmianie daty
fi
powiedz "Zbudowano: $CEL" "Built:   $CEL"
powiedz "Serwer:    $FOLDER_APLIKACJI/server.js $DODATKI" "Server:  $FOLDER_APLIKACJI/server.js $DODATKI"
powiedz "Dziennik:  ~/Library/Logs/Typewriting Simulator/server.log" "Log:     ~/Library/Logs/Typewriting Simulator/server.log"
