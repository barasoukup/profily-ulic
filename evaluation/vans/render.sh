#!/bin/sh
# Renders the new vans/lorries next to the bus, a car and Streetmix's truck at one scale into prehled.png.
set -e
D=$(cd "$(dirname "$0")" && pwd); R=$D/../../app/public
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
i=0
for f in generic/van-inbound generic/van-outbound generic/lorry-inbound generic/lorry-outbound generic/bus-inbound streetmix/car-inbound ../../vendor/streetmix-src/packages/illustrations/images/vehicles/truck-inbound; do
  i=$((i+1))
  /opt/homebrew/bin/magick -background white -density 110 "$R/$f.svg" -gravity south -extent x400 "$T/$i.png"
done
/opt/homebrew/bin/magick montage "$T"/[1-7].png -tile 7x1 -geometry +12+12 -gravity south -background white "$D/prehled.png"
