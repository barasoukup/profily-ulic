#!/bin/sh
# Renders the lane separators beside the references at one scale (4 px per cm; the car file is 1 unit per cm too, trimmed)
# into prehled.png (white) and prehled-asfalt.png (grey asphalt), plus prehled-mala.png at 0.5 px per cm shown 8x enlarged.
# Tiles are bottom-aligned (-gravity south -extent) and joined with +append (montage rescales tiles of different sizes).
cd "$(dirname "$0")" || exit 1
M=/opt/homebrew/bin/magick
O=../../app/public/own
T=$(mktemp -d)
FILES="$O/separator-bump.svg $O/separator-kerb.svg $O/separator-planter.svg $O/separator-bump-post.svg $O/separator-panel.svg $O/bike-lane-divider.svg $O/jersey-barrier-concrete.svg"
render() { # density background output
  rm -f "$T"/*.png
  i=0
  for f in $FILES; do $M -background none -density $1 "$f" "$T/$(printf %02d $i).png"; i=$((i+1)); done
  $M -background none -density $1 ../../app/public/streetmix/car-inbound.svg -trim +repage "$T/99.png"
  H=$($M identify -format '%h\n' "$T"/*.png | sort -n | tail -1)
  for p in "$T"/*.png; do $M "$p" -background none -gravity south -extent "%[fx:w+$1/8]x$H" "$p"; done
  $M "$T"/*.png -background "$2" -gravity south +append -bordercolor "$2" -border 14 "$3"
}
render 288 white prehled.png
render 288 '#6d6f72' prehled-asfalt.png
render 36 '#6d6f72' mala.tmp.png
$M mala.tmp.png -filter point -resize 800% prehled-mala.png
rm -f mala.tmp.png; rm -rf "$T"
