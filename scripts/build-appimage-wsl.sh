#!/usr/bin/env bash
# Baut das AppImage unter Windows innerhalb von WSL (Aufruf durch scripts/release-build.mjs):
#   wsl --cd <Projektordner> -e bash scripts/build-appimage-wsl.sh
#
# Das Windows-`node_modules` enthält keine Linux-Binärdateien. Deshalb wird das Nötige in ein
# natives WSL-Verzeichnis kopiert, dort installiert und gebaut; nur das AppImage kommt zurück.
set -euo pipefail

SRC="$PWD"
WORK="${XDG_CACHE_HOME:-$HOME/.cache}/svws-foto-appimage"

mkdir -p "$WORK"
cd "$WORK"
rm -rf dist electron build release
cp -r "$SRC/dist" "$SRC/electron" "$SRC/build" .
cp "$SRC/package.json" "$SRC/package-lock.json" .

# Ohne Skripte: das postinstall-Skript (MediaPipe-WASM) wird für das Paketieren nicht gebraucht.
npm ci --ignore-scripts --no-audit --no-fund
npx electron-builder --linux AppImage --publish never

mkdir -p "$SRC/release"
cp release/*.AppImage "$SRC/release/"
