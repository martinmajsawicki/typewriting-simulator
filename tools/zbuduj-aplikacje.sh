#!/bin/zsh
# Dawna nazwa skryptu budującego ikonę. Właściwy skrypt to tools/build-app.sh, a ten plik tylko
# go uruchamia, żeby stare polecenia i notatki działały dalej.
exec "$(dirname "$0")/build-app.sh" "$@"
