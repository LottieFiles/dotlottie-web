#!/bin/sh
# Makes glide.lottie of this folder again, from the example of dotlottie-rs. There, run
# `make script-examples` first, then here:
#
#   ./build.sh ../../../dotlottie-rs/release/script-examples
#
# The source of the others is no longer in dotlottie-rs: it had them until 26 December 2026.
set -e
cp "${1:?the folder of the example}/glide.lottie" "$(dirname "$0")/"
