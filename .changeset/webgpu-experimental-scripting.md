---
'@lottiefiles/dotlottie-web': minor
---

feat(web): experimental scripting in the WebGPU player. `DotLottie` from `@lottiefiles/dotlottie-web/webgpu` runs the scripts of a .lottie file, with WGSL shaders, jobs, workers and SIMD. The other players are unchanged. Blend modes that treat color and opacity differently are now drawn right by the WebGPU player.
