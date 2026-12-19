---
"@lottiefiles/dotlottie-web": minor
---

Load a SIMD build of the WASM engine, `dotlottie-player.simd.wasm`, in browsers that support WebAssembly SIMD, for faster software rendering. Other browsers keep loading `dotlottie-player.wasm`, and `setWasmUrl()` still loads exactly the file it is given: use the new `isWasmSimdSupported()` to choose one when you host the files yourself.
