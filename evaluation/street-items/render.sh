#!/bin/sh
# Renders each Streetmix original (vendor/streetmix-src) next to its new drawing (app/public/own), bottoms aligned, one scale.
M=/opt/homebrew/bin/magick
R=$(cd "$(dirname "$0")/../.." && pwd)
T=$(mktemp -d)
D=${DENSITY:-72}
# name:W:H (viewBox)
LIST="yerba-buena-parklet-left-v02:240:240 yerba-buena-parklet-right-v02:240:240 foodtruck-left:450:320 foodtruck-right:450:320 vendor-handcart:140:220 utility-pole-left:240:920 utility-pole-right:240:920 lamp-traditional-left:120:460 lamp-traditional-right:120:460 jersey-barrier-concrete:70:120 bike-lane-divider:20:80 flowers-red:100:80 flowers-yellow:100:80 flowers-blue:100:80 flowers-white:100:80"
render() { # file W H out
  $M -background white -density $D "$1" -resize "$(( $2 * $D / 72 ))x" -gravity south -extent "$(( $2 * $D / 72 ))x$(( $3 * $D / 72 ))" -bordercolor '#ccc' -border 1 "$4"
}
for g in "$@"; do :; done
sel=${SEL:-all}
mk() { # group name list
  files=""
  for e in $2; do
    n=${e%%:*}; r=${e#*:}; w=${r%%:*}; h=${r#*:}
    render "$(find "$R/vendor/streetmix-src/packages/illustrations/images" -name "$n.svg" | head -1)" $w $h "$T/$n-a.png"
    render "$R/app/public/own/$n.svg" $w $h "$T/$n-b.png"
    files="$files $T/$n-a.png $T/$n-b.png"
  done
  $M montage $files -tile 2x -geometry +8+8 -background '#eee' -gravity south "$3"
}
S="$R/evaluation/street-items"
mk x "yerba-buena-parklet-left-v02:240:240 yerba-buena-parklet-right-v02:240:240 foodtruck-left:450:320 foodtruck-right:450:320 vendor-handcart:140:220 jersey-barrier-concrete:70:120 bike-lane-divider:20:80" "$T/g1.png"
mk x "utility-pole-left:240:920 lamp-traditional-left:120:460 lamp-traditional-right:120:460" "$T/g2.png"
mk x "flowers-red:100:80 flowers-yellow:100:80 flowers-blue:100:80 flowers-white:100:80 utility-pole-right:240:920" "$T/g3.png"
$M "$T/g1.png" "$T/g2.png" "$T/g3.png" -background "#eee" -gravity northwest -append "$S/prehled.png"
rm -rf "$T"
