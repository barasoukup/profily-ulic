#!/bin/sh
# renders the ten new cyclists and two Streetmix references (the cyclist it replaced, from vendor/) into evaluation/cyclists/prehled.png
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$HERE/../../app/public"
TMP="$(mktemp -d)"
python3 "$HERE/draw.py"
cell() { magick -background white -density 300 "$1" -alpha remove -resize x720 -gravity center -extent 450x720 "$2"; }
i=0
for f in cyclist-m-helmet-outbound cyclist-m-helmet-inbound cyclist-m-outbound cyclist-m-inbound cyclist-f-helmet-outbound cyclist-f-helmet-inbound cyclist-f-outbound cyclist-f-inbound cargo-bike-outbound cargo-bike-inbound; do
  i=$((i+1)); cell "$APP/generic/$f.svg" "$TMP/$(printf %02d $i).png"
done
cell "$HERE/../../vendor/streetmix-src/packages/illustrations/images/bikes/biker-01-inbound.svg" "$TMP/11.png"
cell "$APP/streetmix/people-01.svg" "$TMP/12.png"
magick montage -background white "$TMP"/*.png -tile 6x2 -geometry +10+10 "$HERE/prehled.png"
rm -rf "$TMP"
