#!/bin/sh
# Renders the drawings next to Vienna's and the neutral ones (same scale) into $1 (default prehled.png).
cd "$(dirname "$0")/../../app/public"
OUT="${1:-$(pwd)/../../evaluation/city-art-paris-amsterdam/prehled.png}"
T=$(mktemp -d)
for f in wien/bus-inbound wien/bus-outbound paris/bus-inbound paris/bus-outbound amsterdam/bus-inbound amsterdam/bus-outbound generic/bus-inbound; do
  magick -background white -density 96 "$f.svg" -gravity south -extent 360x360 "$T/$(echo $f | tr / _).png"; done
for f in wien/tram-inbound wien/tram-outbound amsterdam/tram-inbound amsterdam/tram-outbound generic/tram-inbound; do
  magick -background white -density 96 "$f.svg" -gravity south -extent 320x600 "$T/$(echo $f | tr / _).png"; done
magick montage -label '%t' "$T"/*bus*.png -tile 7x1 -geometry +6+6 "$T/a.png"
magick montage -label '%t' "$T"/*tram*.png -tile 5x1 -geometry +6+6 "$T/b.png"
magick "$T/a.png" "$T/b.png" -background white -gravity west -append "$OUT"
rm -r "$T"
