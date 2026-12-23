#!/bin/sh
# Makes the .lottie files of this folder again. It needs a clang that makes WebAssembly, and
# dotlottie_script.h, which is in dotlottie-script/c of dotlottie-rs:
#
#   CC=/opt/homebrew/opt/llvm/bin/clang ./build.sh ../../../dotlottie-rs/dotlottie-script/c
set -e
include=$(cd "${1:?the folder of dotlottie_script.h}" && pwd)
cd "$(dirname "$0")"
work=$(mktemp -d)
mkdir "$work/w" "$work/a"
for name in turns hears fails; do
  "${CC:-clang}" --target=wasm32 -O2 -mbulk-memory -nostdlib -Wl,--no-entry -Wl,--strip-all \
    -I "$include" -o "$work/w/$name.wasm" "$name.c"
done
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
rm -r "$work"
