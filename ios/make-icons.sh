#!/bin/sh
# Makes the iOS web app's icons in ios/icons/ from assets/logo-1024.png (the lamp with the tirumaṇ),
# on the app's background colour so iOS never fills the corners with black. Needs ImageMagick.
#   apple-touch-icon.png  180×180  the Home Screen icon (iOS rounds the corners itself)
#   icon-192.png, icon-512.png     the web app manifest's icons
#   icon-maskable-512.png          the same with room around it, for launchers that crop to a circle
set -e
cd "$(dirname "$0")/.."
BG='rgb(14,12,18)'
mk() { convert assets/logo-1024.png -resize "$2x$2" -background "$BG" -gravity center -extent "$1x$1" -strip "ios/icons/$3"; }
mk 180 176 apple-touch-icon.png
mk 192 188 icon-192.png
mk 512 500 icon-512.png
mk 512 400 icon-maskable-512.png
