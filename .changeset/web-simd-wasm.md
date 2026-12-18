---
"@lottiefiles/dotlottie-web": minor
---

Load a SIMD build of the WASM engine, `dotlottie-player.simd.wasm`, in browsers that support WebAssembly SIMD. Software rendering was 1.05x to 2.2x faster per frame across our test animations in V8, with visually identical output. Other browsers, and any failure to load the SIMD build, fall back to `dotlottie-player.wasm`.

This applies to the default CDN URLs. `setWasmUrl()` still loads exactly the file it is given. If you preload the engine with a `<link rel="preload">` tag, point it at `dotlottie-player.simd.wasm`: a tag that names `dotlottie-player.wasm` is now downloaded without being used.
