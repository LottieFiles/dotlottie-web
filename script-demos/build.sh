#!/bin/sh
# Makes the .lottie files of this folder again, from the examples of dotlottie-rs. There, run
# `make script-examples` first, then here:
#
#   ./build.sh ../../../dotlottie-rs/release/script-examples
#
# emberline.lottie is from dotlottie-script/emberline, but not as its build.sh makes it: that is for
# the contract that is there now, where a gradient takes its stops as one list. The player that is
# here takes two, so in game/src/stops.rs it had `gradient.set_stops(&offsets, &colors)`. Once the
# player is of the new contract, build.sh makes the file.
set -e
examples=$(cd "${1:?the folder of the examples}" && pwd)
cd "$(dirname "$0")"
here=$(pwd)
work=$(mktemp -d)
mkdir "$work/w"
for name in particles ink glide; do
  rm -f "$work"/w/* "$here/$name.lottie"
  cp "$examples/$name.wasm" "$work/w/"
  printf '{"version":"2","animations":[],"scripts":[{"id":"%s","width":1280,"height":720}],"initial":{"script":"%s"}}' \
    "$name" "$name" > "$work/manifest.json"
  (cd "$work" && zip -q -9 -X -D -r "$here/$name.lottie" manifest.json w)
done
rm -r "$work"
