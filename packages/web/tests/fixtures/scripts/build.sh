#!/bin/sh
set -e
kit=$(cd "${1:?the folder tests/script/kit}" && pwd)
cd "$(dirname "$0")"
work=$(mktemp -d)
mkdir "$work/w" "$work/a" "$work/u" "$work/crate"
cat > "$work/crate/Cargo.toml" <<TOML
[package]
name = "scripts"
version = "0.0.0"
edition = "2021"
[lib]
path = "none.rs"
[dependencies]
script-kit = { path = "$kit" }
[profile.release]
opt-level = 3
codegen-units = 1
lto = true
panic = "abort"
strip = true
[workspace]
TOML
: > "$work/crate/none.rs"
for name in turns hears fails sings shares; do
  printf '[[example]]\nname = "%s"\npath = "%s"\ncrate-type = ["cdylib"]\n' "$name" "$PWD/$name.rs" \
    >> "$work/crate/Cargo.toml"
done
RUSTFLAGS="--remap-path-prefix=$HOME=home --remap-path-prefix=$work=scripts" cargo build -q --release \
  --examples --target wasm32-unknown-unknown --manifest-path "$work/crate/Cargo.toml" --target-dir "$work/target"
compile() {
  cp "$work/target/wasm32-unknown-unknown/release/examples/$1.wasm" "$work/w/"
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

rm "$work"/w/*
compile sings
cp tones.mp3 "$work/u/"
printf '{"version":"2","animations":[],"scripts":[{"id":"sings","width":100,"height":100}],"initial":{"script":"sings"}}' \
  > "$work/manifest.json"
(cd "$work" && zip -q -9 -X -D -r out.zip manifest.json w u) && mv "$work/out.zip" sings.lottie

rm -r "$work/u"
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

rm "$work"/w/* "$work/a/again.json"
mkdir "$work/t" "$work/s"
compile turns
compile shares
sed -e 's/"c": { "a": 0, "k": \[0, 1, 0, 1\] }/"c": { "a": 0, "k": [0, 1, 0, 1], "sid": "ball" }/' \
  -e 's/"assets": \[\],/"assets": [], "markers": [{ "tm": 2, "cm": "middle", "dr": 5 }],\
  "slots": { "ball": { "p": { "a": 0, "k": [0, 1, 0, 1] } } },/' slides.json > "$work/a/slides.json"
echo '{"rules":[{"id":"ball","type":"Color","value":[0,0,1]}]}' > "$work/t/blue.json"
echo '{"initial":"whole","inputs":[{"type":"Event","name":"next"}],"states":[
  {"type":"PlaybackState","name":"whole","animation":"","autoplay":true,"loop":true,
    "transitions":[{"type":"Transition","toState":"part","guards":[{"type":"Event","inputName":"next"}]}]},
  {"type":"PlaybackState","name":"part","animation":"","autoplay":true,"loop":true,"segment":"middle",
    "transitions":[{"type":"Transition","toState":"whole","guards":[{"type":"Event","inputName":"next"}]}]}]}' \
  > "$work/s/steps.json"
printf '{"version":"2","animations":[{"id":"slides"}],"themes":[{"id":"blue"}],"stateMachines":[{"id":"steps"}],
  "scripts":[{"id":"turns","width":100,"height":100},{"id":"shares","width":100,"height":100,"inputs":[
    {"id":"size","type":"number","value":10},{"id":"on","type":"boolean","value":true},
    {"id":"sky","type":"color","value":"#FF0000"},{"id":"level","type":"choice","value":1,"options":[{"value":1,"name":"Easy"}]},
    {"id":"name","type":"text","value":"Ada"},{"id":"path","type":"numbers","value":[1,2]},{"id":"go","type":"trigger"},
    {"id":"first","type":"number","readonly":true},{"id":"done","type":"trigger"}]}],
  "initial":{"animation":"slides","script":"turns"}}' > "$work/manifest.json"
(cd "$work" && zip -q -9 -X -D -r out.zip manifest.json a s t w) && mv "$work/out.zip" whole.lottie
rm -r "$work"
