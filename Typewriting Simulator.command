#!/bin/zsh
# Typewriting Simulator: dwuklik w Finderze uruchamia serwer lokalny i otwiera okno aplikacji.
# Okno terminala zostaje otwarte, dopóki piszesz. Zamknięcie go kończy pracę serwera.

cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

if ! command -v node >/dev/null 2>&1; then
  # komunikat po polsku przy polskim systemie, w każdym innym wypadku po angielsku
  if [[ "${LC_ALL:-${LANG:-$(defaults read -g AppleLocale 2>/dev/null)}}" == pl* ]]; then
    echo "Typewriting Simulator potrzebuje Node.js w wersji 18 lub nowszej (https://nodejs.org)."
    read -r "?Naciśnij Enter, żeby zamknąć."
  else
    echo "Typewriting Simulator needs Node.js version 18 or newer (https://nodejs.org)."
    read -r "?Press Enter to close."
  fi
  exit 1
fi

exec node server.js --window
