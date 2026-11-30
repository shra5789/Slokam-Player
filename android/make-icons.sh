#!/bin/sh
# Makes the Android launcher icons and splash screens from assets/logo-1024.png (needs ImageMagick).
# Run from the repository root: sh android/make-icons.sh — then commit the images it writes.
set -e
LOGO=assets/logo-1024.png
RES=android/native/app/src/main/res
BG='rgb(14,12,18)'
for d in mdpi:48:108 hdpi:72:162 xhdpi:96:216 xxhdpi:144:324 xxxhdpi:192:432; do
  name=${d%%:*}; rest=${d#*:}; icon=${rest%%:*}; fg=${rest#*:}
  # legacy square icon: the logo (already a dark rounded tile); round icon: the tile inside a circle
  convert "$LOGO" -resize ${icon}x${icon} "$RES/mipmap-$name/ic_launcher.png"
  convert "$LOGO" -resize $((icon * 84 / 100))x$((icon * 84 / 100)) -background "$BG" -gravity center -extent ${icon}x${icon} \
    \( +clone -alpha transparent -fill white -draw "circle $((icon / 2)),$((icon / 2)) $((icon / 2)),0" \) \
    -compose DstIn -composite "$RES/mipmap-$name/ic_launcher_round.png"
  # adaptive icon foreground (108 dp, of which the middle 72 dp show): the tile filling the visible part,
  # on the same dark background, so the launcher's mask trims it to its own shape
  convert "$LOGO" -resize $((fg * 74 / 100))x$((fg * 74 / 100)) -background "$BG" -gravity center -extent ${fg}x${fg} \
    "$RES/mipmap-$name/ic_launcher_foreground.png"
done
# splash screens: the logo in the middle of the dark background
splash() { convert "$LOGO" -resize "$3" -background "$BG" -gravity center -extent "$2" "$RES/$1/splash.png"; }
splash drawable 480x320 200x200
for d in mdpi:320x480:160x160 hdpi:480x800:240x240 xhdpi:720x1280:320x320 xxhdpi:960x1600:420x420 xxxhdpi:1280x1920:520x520; do
  name=${d%%:*}; rest=${d#*:}; size=${rest%%:*}; logo=${rest#*:}
  splash drawable-port-$name "$size" "$logo"
  w=${size%x*}; h=${size#*x}
  splash drawable-land-$name "${h}x${w}" "$logo"
done
# Google TV / Android TV launcher banner (the "tv" flavor): 320×180, the logo tile and the app's name
# in lamp gold on the dark background
convert -size 320x180 xc:"$BG" \( "$LOGO" -resize 128x128 \) -gravity west -geometry +22+0 -composite \
  -fill '#f0b35a' -font DejaVu-Sans-Bold -pointsize 30 -gravity west -annotate +166-18 'Slokam' \
  -fill '#e8e2d6' -font DejaVu-Sans -pointsize 26 -annotate +166+20 'Player' \
  -depth 8 android/native/app/src/tv/res/drawable-xhdpi/banner.png
