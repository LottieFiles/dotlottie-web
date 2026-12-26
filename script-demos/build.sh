#!/bin/sh
# Makes the .lottie files of this folder again, from the examples of dotlottie-rs. There, run
# `make script-examples` first, then here:
#
#   ./build.sh ../../../dotlottie-rs/release/script-examples
#
# emberline.lottie is release/emberline.lottie, which dotlottie-script/emberline/build.sh makes.
set -e
examples=$(cd "${1:?the folder of the examples}" && pwd)
cd "$(dirname "$0")"
here=$(pwd)
cp "$examples/../emberline.lottie" "$examples/kickshift.lottie" "$here/"
work=$(mktemp -d)
mkdir "$work/w" "$work/x"
# The shaders are part of the source of each.
sources=$(cd "$examples/../../dotlottie-script/rust/examples" && pwd)
for name in particles ink glide; do
  rm -f "$work"/w/* "$work"/x/* "$here/$name.lottie"
  cp "$examples/$name.wasm" "$work/w/"
  cp "$sources/$name"/shaders/*.wgsl "$work/x/"
  printf '{"version":"2","animations":[],"scripts":[{"id":"%s","width":1280,"height":720}],"initial":{"script":"%s"}}' \
    "$name" "$name" > "$work/manifest.json"
  (cd "$work" && zip -q -9 -X -D -r "$here/$name.lottie" manifest.json w x)
done
rm -r "$work"
