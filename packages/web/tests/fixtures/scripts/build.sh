#!/bin/sh
# Makes the .lottie files of this folder again. It needs a clang that makes WebAssembly, and
# dotlottie_script.h, which is in dotlottie-script/c of dotlottie-rs:
#
#   CC=/opt/homebrew/opt/llvm/bin/clang ./build.sh ../../../dotlottie-rs/dotlottie-script/c
set -e
include=$(cd "${1:?the folder of dotlottie_script.h}" && pwd)
cd "$(dirname "$0")"
work=$(mktemp -d)
mkdir "$work/w" "$work/a" "$work/u"
compile() {
  "${CC:-clang}" --target=wasm32 -O2 -mbulk-memory -nostdlib -Wl,--no-entry -Wl,--strip-all \
    -I "$include" -o "$work/w/$1.wasm" "$1.c"
}
for name in turns hears fails; do compile $name; done
echo 'no script' > "$work/w/broken.wasm"
cp slides.json "$work/a/"
cp slides.json "$work/a/again.json"

pack() {
  size='"width":100,"height":100'
  printf '{"version":"2","animations":[{"id":"slides"},{"id":"again"}],"scripts":[%s],"initial":{%s}}' \
    "{\"id\":\"turns\",$size},{\"id\":\"hears\",$size},{\"id\":\"fails\",$size},{\"id\":\"broken\",$size}" \
    "$2" > "$work/manifest.json"
  rm -f "$1.lottie"
  (cd "$work" && zip -q -9 -X -D -r out.zip manifest.json a w) && mv "$work/out.zip" "$1.lottie"
}
pack alone '"script":"turns"'
pack over '"animation":"slides","script":"turns"'
pack hears '"script":"hears"'
pack fails '"animation":"slides","script":"fails"'
pack broken '"animation":"slides","script":"broken"'
pack none '"animation":"slides"'

# The one that has sounds, by itself.
rm "$work"/w/*
compile sings
cp tones.mp3 "$work/u/"
printf '{"version":"2","animations":[],"scripts":[{"id":"sings","width":100,"height":100}],"initial":{"script":"sings"}}' \
  > "$work/manifest.json"
(cd "$work" && zip -q -9 -X -D -r out.zip manifest.json w u) && mv "$work/out.zip" sings.lottie

# The one that has a shader.
rm -r "$work"/w/* "$work/u"
mkdir "$work/x"
compile shades
cp green.wgsl "$work/x/"
printf '{"version":"2","animations":[],"scripts":[{"id":"shades","width":100,"height":100}],"initial":{"script":"shades"}}' \
  > "$work/manifest.json"
(cd "$work" && zip -q -9 -X -D -r out.zip manifest.json w x) && mv "$work/out.zip" shades.lottie

# And those whose manifest lists inputs.
rm -r "$work/x"
with_inputs() {
  rm "$work"/w/*
  compile "$1"
  printf '{"version":"2","animations":[],"scripts":[{"id":"%s","width":100,"height":100,"inputs":[%s]}],"initial":{"script":"%s"}}' \
    "$1" "$2" "$1" > "$work/manifest.json"
  (cd "$work" && zip -q -9 -X -D -r out.zip manifest.json w) && mv "$work/out.zip" "$1.lottie"
}
with_inputs shares '{"id":"size","type":"number","name":"Size","value":10,"min":0,"max":50,"step":5,"unit":"px"},
  {"id":"on","type":"boolean","value":true},{"id":"sky","type":"color","value":"#FF0000"},
  {"id":"level","type":"choice","value":1,"options":[{"value":1,"name":"Easy"},{"value":4,"name":"Hard"}]},
  {"id":"name","type":"text","value":"Ada","maxLength":12},{"id":"path","type":"numbers","value":[1,2]},
  {"id":"go","type":"trigger"},{"id":"first","type":"number","readonly":true},{"id":"done","type":"trigger"}'
with_inputs works '{"id":"answered","type":"number","readonly":true},{"id":"slowest","type":"number","readonly":true}'
rm -r "$work"
