# @lottiefiles/dotlottie-web

## 0.86.0-next.0
### Minor Changes

- Run the scripts of a dotLottie file: WebAssembly programs that draw over the animation or by themselves, that hear the mouse, touches and the keyboard, and that play sounds and music. The file's initial script starts once it is loaded, unless `autoplayScripts` is `false`. New are `loadScript()`, `unloadScript()`, `isScriptRunning`, the `scriptError` event and the `captureInput` option, in `DotLottie` and `DotLottieWorker`, also for WebGL and WebGPU.
  
  Scripts have inputs, the values that they share with the app, which the manifest lists. New for them are `setScriptNumber()`, `setScriptBoolean()`, `setScriptColor()`, `setScriptChoice()`, `setScriptText()`, `setScriptNumbers()`, `fireScriptTrigger()`, `scriptInput()` and the `scriptInputChange` event.
  
  What a script logs is told in the console. This is a preview: what scripts can do may still change, and one may have to be built again for a later version.
- `stateMachineOverrideState()` is deprecated: the updated engine no longer supports it, so it warns and returns `false`.

## 0.85.0
### Minor Changes

- b32ed3a: Update dotlottie-rs to 85132f8 (v0.1.62, ThorVG 1.2.0-dev). A theme or slot changed on a still frame is now drawn right away (#1019, #1020).
- 5674742: Load a SIMD build of the WASM engine, `dotlottie-player.simd.wasm`, in browsers that support WebAssembly SIMD, for faster software rendering. Other browsers keep loading `dotlottie-player.wasm`, and `setWasmUrl()` still loads exactly the file it is given: use the new `isWasmSimdSupported()` to choose one when you host the files yourself.

### Patch Changes

- 3b78bc5: Build the WASM engine with link-time optimisation again. The engine binaries are about 6% smaller: `dotlottie-player.wasm` goes from 1,301 kB to 1,222 kB.

## 0.84.0
### Minor Changes

- 2e793a9: Drop the CommonJS build. The package and its `/webgl` and `/webgpu` subpaths are now ESM only.
  
  If you `require('@lottiefiles/dotlottie-web')`, switch to `import`, or use Node 20.19+ / 22.12+, which can `require()` ESM.
  
  - Jest in CommonJS mode needs a transform for this package, or ESM mode.
  - TypeScript with `module: node16` or `node18` reports TS1479 when a CommonJS file imports it. Use `node20`, `nodenext` or `bundler`.

### Patch Changes

- 1f4aa63: Honor the volume passed to `load()` when replacing an animation, including zero to mute its audio.
- 6e99f07: Release the worker-side player when DotLottieWorker is destroyed before the create response arrives.
- b91cd0c: Preserve the current `freezeOnOffscreen` setting when updating other render options on `DotLottie` or `DotLottieWorker`.
- 732ae76: Apply a replacement animation loaded while the player is still starting, including a fresh worker.
- ab8d45f: Fix creating and destroying a DotLottieWorker player with an OffscreenCanvas inside a Web Worker.
- a44a4bc: Honor rendering loop changes made by event listeners during an animation frame. Freezing inside a state machine event stops scheduling frames, and resuming inside the same listener schedules only one frame.
- fbbfc4b: Emit `unfreeze` only when the player was frozen, so a paused animation entering the viewport no longer emits a spurious event.
- cc78b4e: Apply the marker prop on mount and after a src reload.
- c0e3dfd: Send previously registered custom fonts to new DotLottieWorker workers.
- 92e327e: Ignore an image-slot download that finishes after a newer animation has loaded.
- 42421b1: Keep the most recently requested animation when remote loads overlap or a new inline animation replaces a pending remote source.
- b3d61dc: Fall back to the default animation when the `animationId` is not in the loaded dotLottie file, instead of failing the load.

## 0.83.2
### Patch Changes

- ddb5bf0: fix(web): `setVolume(0)` now mutes the audio on iOS Safari, which ignores volume changes

## 0.83.1
### Patch Changes

- e8750c7: fix(web): replay an audio layer that spans the whole animation on loop, seek and stop

## 0.83.0
### Minor Changes

- ec77c1a: Add `setBezierPathSlot()` to `DotLottie` and `DotLottieWorker`. It replaces the geometry of a path tagged with a slot id, with a static path or keyframes, and tangents you leave out default to zero. `getSlotType()` can now return `position` and `bezier_path`.
- ec77c1a: Add `stateMachineResetInput()` to `DotLottie` and `DotLottieWorker`. It puts a state machine input back to the initial value from its definition.

### Patch Changes

- ec77c1a: Update dotlottie-rs WASM bindings to `02a6113`. State machines now skip states, transitions, guards, actions and interactions they do not know instead of failing to load, and an event fired while a tween is running is kept until the tween ends.

## 0.82.1
### Patch Changes

- a0a6601: Freeze an autoplaying animation whose canvas isn't rendered (for example inside a `display: none` ancestor) when `freezeOnOffscreen` is on. The load-time viewport check treated the canvas's 0x0 rect at (0, 0) as visible, so if `setRenderConfig()` ran before load (as `DotLottieReact` does on mount), the hidden animation kept rendering every frame.

## 0.82.0
### Minor Changes

- bbf324c: Add audio volume control: a `volume` config option, `setVolume()` and a `volume` getter on `DotLottie` and `DotLottieWorker`, and a `volume` prop on the React, Vue, Svelte, Solid and web component players. It goes from 0 (muted) to 1 (full), defaults to 1, and is kept across loads.
- d8a4e9e: chore: remove experimental MP4 video asset support and bump thorvg to v1.1.2
  
  fix: text glyphs dropped when multiple players share an embedded font (#877)

### Patch Changes

- 3011b70: fix: apply the `themeId` and `animationId` config options on load
- 211d271: fix: `Marker` type is now `{ name, start, end }`
- bbf324c: Update dotlottie-rs WASM bindings to `e09b196`. Audio now plays WAV, FLAC, Ogg and M4A, uses the left channel of a layer's volume (static `[100, 0]` levels were silent), and a volume above 100% or below 0 no longer breaks the player.
- ea7250c: Update dotlottie-rs WASM bindings to v0.1.60 (thorvg v1.1.3). Themes now support `BezierPath` rules and skip unknown rule types instead of failing.

## 0.81.0
### Minor Changes

- e46482e: feat: add `DotLottieWorker.setWorkerUrl()` for CSP-compatible worker loading
  
  Ship `dist/dotlottie.worker.js` as a standalone file and add `setWorkerUrl(url)` so consumers can self-host the worker script, avoiding `worker-src: blob:` in Content-Security-Policy.
  
  Relative `src` paths are now resolved against the page before reaching the worker.

## 0.80.0
### Minor Changes

- 0874fae: feat: add experimental support for MP4 video assets in dotLottie files

### Patch Changes

- 727add3: fix: `setWasmUrl()` disables the jsdelivr/unpkg fallback instead of still reaching unpkg when the configured URL fails; `DotLottieWorker.setWasmUrl()` resolves relative URLs against the page (the blob worker can't) and reaches workers that exist but haven't started loading

## 0.79.2
### Patch Changes

- 14aee74: Update dotlottie-rs WASM bindings to `0f16fb8`.

## 0.79.1
### Patch Changes

- fe796d9: fix: read player event payloads synchronously so old SWC builds don't throw `null.frameNo` every frame
- 605e8c7: Update dotlottie-rs WASM bindings to `3bb9d23`.

## 0.79.0
### Minor Changes

- efec4ac: Add an `assetResolver` config option for supplying assets an animation references but does not embed.
  
  ```ts
  new DotLottie({
    canvas,
    src: 'animation.json',
    assetResolver: (src) => assets.get(src) ?? null, // src e.g. '/images/img_0.png'
  });
  ```
  
  Must return bytes synchronously (`Uint8Array` or `ArrayBuffer`), or `null` to leave the asset unresolved. Not supported by `DotLottieWorker`.

### Patch Changes

- efec4ac: Update dotlottie-rs WASM bindings to `9883651`. Images that fail to resolve now render a gray placeholder instead of nothing.

## 0.78.2
### Patch Changes

- baecf78: Update dotlottie-rs WASM bindings to `2ffa30c`.

## 0.78.1
### Patch Changes

- 9eaf3f6: Update dotlottie-rs WASM bindings to `74e376b`.

## 0.78.0
### Minor Changes

- 6e8c2d7: added `DotLottie.preload()` to start the WASM download before the first player is constructed

### Patch Changes

- 6e8c2d7: faster first frame: the animation now downloads in parallel with the WASM module instead of after it, the load path renders once instead of twice, and animation JSON is no longer parsed twice
- 6e8c2d7: fixed bundlers not being able to tree-shake `DotLottieWorker`: apps that only use `DotLottie` no longer ship the inlined worker code (\~37.6 KB → \~11.9 KB gzip)
- 6818ad9: refactor: replace `JSON.parse` in `isLottie` with a cheap shape check
- 3d2be0b: fix: support React StrictMode (#439, #893, #326)
- 696416a: Declare a 2GB WASM memory maximum so Safari grows memory in place, fixing iOS 15 freezes.

## 0.77.1
### Patch Changes

- 7af326d: Fix `setImageSlot()` trapping the WASM module and rendering nothing.

## 0.77.0
### Minor Changes

- be7b01c: Add `setImageSlot` to `DotLottie` and `DotLottieWorker` for replacing an animation's image slot with a custom source. Accepts a `data:` URI or an `http(s)://` URL (fetched and inlined automatically, since the WASM renderer can only decode embedded images); returns a `Promise<boolean>`.
- be7b01c: Add `stateMachineSetSeed` to `DotLottie` and `DotLottieWorker` for seeding the state machine's RNG.
- be7b01c: Upgrade dotlottie-rs WASM bindings to c4357c5.

## 0.76.0
### Minor Changes

- ed38eb1: Upgrade dotlottie-rs WASM bindings to be1d5cf and enable audio playback.

## 0.75.0
### Minor Changes

- e322ffb: Upgrade dotlottie-rs WASM bindings to v0.1.58

### Patch Changes

- 6252c99: Fix blank rendering on non-browser canvases (e.g. `@napi-rs/canvas` in Node).

## 0.74.0
### Minor Changes

- 9d4e54a: feat(web): updated the dotlottie-rs WASM bindings to 372c366

## 0.73.0
### Minor Changes

- 4c93b68: Update `dotlottie-rs` to bring in thorvg v1.0.5, which introduces the thorvg OTF loader.

### Patch Changes

- 4c93b68: Fix `DotLottieWorker.setTheme` to `await` the worker message before refreshing state.
- 6d2fc23: Declare `engines: { node: ">=18.17.0", npm: ">=9.5.0" }` so downstream installs run on toolchains capable of verifying npm provenance attestations.

## 0.72.1
### Patch Changes

- a354c24: Fix WebGPU rendering channel-swapped or black on platforms where the preferred canvas format isn't `bgra8unorm` (e.g. Android/Linux Chrome). The redundant JS-side `gpuCtx.configure()` calls were conflicting with ThorVG's `bgra8unorm` pipelines and have been removed; ThorVG now owns surface configuration via the `dotlottie-rs` bridge.
- c0011a4: Fall back to buffered `WebAssembly.instantiate` when streaming instantiation fails on both CDN URLs. Some iOS WKWebView builds reject `WebAssembly.instantiateStreaming` for otherwise valid `Response` objects, which previously surfaced as `WASM loading failed from all sources.` and a blank canvas. The loader now retries by fetching the bytes itself and passing an `ArrayBuffer` to `init`, bypassing the streaming code path.

## 0.72.0
### Minor Changes

- d4df529: - Upgrade `dotlottie-rs` wasm bindings to v0.1.57-6d23176.
  - Reduce per-frame allocations by caching `ImageData` and rebuilding it only when the canvas dimensions or the WASM-backed `ArrayBuffer` change.
  - Pre-bind the animation loop callback instead of re-binding every frame.
  - Dispatch frame/loop events via `queueMicrotask` instead of `setTimeout(..., 0)` for lower-latency, lower-overhead delivery.
  - Use `performance.now()` in the Node frame strategy for higher-resolution timing.
  - Route worker messages through a single per-worker listener with RPC-reply and per-instance event handler maps, avoiding O(n) listener fan-out on every `postMessage`.

### Patch Changes

- 73046d6: Fix `Error: null pointer passed to rust` thrown from `DotLottie.destroy()` on iOS Safari 15.5. Make `destroy()` idempotent: null `_dotLottieCore` before invoking `free()`, and swallow wasm-side cleanup errors so they don't propagate into React error boundaries on unmount.

## 0.71.0
### Minor Changes

- 4e36cb7: Upgrade dotlottie-rs WASM bindings to v0.1.57

## 0.70.0
### Minor Changes

- dbac41d: chore: upgrade dotlottie-rs v0.1.56-f01de8a WASM bindings
- dbac41d: chore: remove unstable tween api

## 0.69.0
### Minor Changes

- 47d5995: **Dependency Updates:**
  
  * **Bumped `dotlottie-rs` WASM bindings to v0.1.56 (commit `4922138`):** This update integrates core underlying fixes for the state machine.
  
  **State Machine fixes:**
  
  * **Corrected state entry execution order:** Animations are now explicitly loaded before setting markers, playback modes, or autoplay. This ensures that markers resolve correctly against the newly loaded animation's data.
  * **Fixed rendering failures during animation switches:** Cleared stale theme data when switching animations. Previously, `load_animation()` re-applied saved themes specific to the old animation. These stale slot values caused `flush_slots()` to fail, silently breaking `render()` and preventing the `OnComplete` event from firing.
  * **Disabled tweened transitions across different animations:** Because tweening interpolates between markers within a single animation's timeline, cross-animation tweens caused visual glitches by tweening the old animation before abruptly switching. These now default to instant transitions.
  * **Fixed `GlobalState` configuration:** Ignored the `animation` property on `GlobalState`.

## 0.68.0
### Minor Changes

- cd4365c: feat: update dotlottie-rs WASM bindings to v0.1.56

### Patch Changes

- e7c1c70: Pass `{ module_or_path: url }` to wasm-bindgen `init()` instead of a raw string to fix deprecation warning

## 0.67.0
### Minor Changes

- 01d79c4: chore: updated dotLottie-rs v0.1.55 WASM bindings

## 0.66.2
### Patch Changes

- 95ceb90: Fix self-contained bundle generation with separate build configs

## 0.66.1
### Patch Changes

- 901172a: chore: upgrade dotlottie-rs WASM to version 0.1.54-75ea13a
  
  This includes the following changes:
  
  * fix: missing webp loader
  * fix: replace the fallback font subset to fix number glyph glitches

## 0.66.0
### Minor Changes

- 3a1736d: Add WebGL and WebGPU rendering backends
  
  * Add `DotLottieWebGL` class for hardware-accelerated rendering via WebGL 2 (importable from `@lottiefiles/dotlottie-web/webgl`)
  * Add `DotLottieWebGPU` class for hardware-accelerated rendering via WebGPU (importable from `@lottiefiles/dotlottie-web/webgpu`)
  * Export WASM files as package subpaths (`./dotlottie-player.wasm`, `./webgl/dotlottie-player.wasm`, `./webgpu/dotlottie-player.wasm`) enabling `?url` imports in bundlers like Vite
  * Refactor WASM loader into a shared `createWasmLoader` factory, eliminating duplicated fallback logic across renderers
- a7455a9: Migrate WASM bindings from Emscripten/embind to wasm-bindgen
  
  * Replace Emscripten module factory with wasm-bindgen `init()` based loading
  * Switch from observer callback pattern to poll-based event draining (`poll_event`, `sm_poll_event`)
  * Remove Emscripten-specific abstractions (VectorChar, VectorFloat, MainModule)
  * Use native `Uint8Array` for binary data instead of byte-by-byte VectorChar copying
  * Update all WASM method calls from camelCase to snake\_case API surface
  * Fix `loopCount` getter to return running loop count via `current_loop_count()`
  * Fix `loadAnimation()` to drain events and dispatch errors correctly
  * Fix marker timing: store intended marker and re-apply after animation data loads
  * Fix `new URL()` fallback in wasm-bindgen output to prevent Webpack/Next.js build failures
  * WASM binary reduced \~38% (2.1MB → 1.3MB)

## 0.65.0
### Minor Changes

- 1797c60: feat: added `DotLottieWorker` slots apis

### Patch Changes

- 1797c60: chore: update dotlottie-rs wasm bindings to v0.1.54-495df0e
  
  * Fixes default font reloading after the ThorVG engine is terminated and reinitialized.

## 0.64.2
### Patch Changes

- ced9855: Add required `colorStopCount` parameter to `setGradientSlot()` to distinguish color stops from opacity stops in gradient data. Refactor all slot methods to always re-render after slot operations.

## 0.64.1
### Patch Changes

- c015630: Fixes build time variable injection for package name and version.

## 0.64.0
### Minor Changes

- 786ac3f: chore: migrate tooling to Biome, update Node/pnpm versions, and cleanup fixtures
- fe95559: chore: update wasm bindings of dotLottie-rs@v0.1.54-5b9fefe

## 0.63.0

### Minor Changes

- 60640e1: chore: bump dotlottie-rs wasm bindings version to 0.1.54-e1cda0c

## 0.62.0

### Minor Changes

- de6f1e2: fix: text slot overriding
- 7ab00db: feat(types): Add structured Theme type for setThemeData

  - Added comprehensive TypeScript type definitions for dotLottie v2.0 Theme specification
  - Updated `setThemeData` to accept either a `Theme` object or JSON string
  - Theme types include: `ThemeColorRule`, `ThemeScalarRule`, `ThemePositionRule`, `ThemeVectorRule`,
    `ThemeGradientRule`, `ThemeImageRule`, `ThemeTextRule`
  - Updated `BezierHandle` to accept `number | number[]` to match Lottie spec

## 0.61.0

### Minor Changes

- 8fc283f: feat: slots api

## 0.60.0

### Minor Changes

- 7ad6b24: feat: add setCanvas api

## 0.59.0

### Minor Changes

- 57d4cd8: chore: bump dotlottie-rs WASM bindings to 0.1.54

## 0.58.1

### Patch Changes

- d0ecda1: fix: buffer size mismatch warnings

## 0.58.0

### Minor Changes

- 6091731: chore: bump dotlottie-rs v0.1.53 WASM

## 0.57.0

### Minor Changes

- 4bf1e54: chore: update dotlottie-rs v0.1.52 wasm bindings

## 0.56.0

### Minor Changes

- 3d2eed2: feat: add `registerFont` static method in `DotLottie` and `DotLottieWorker` for custom font registration.

  ```js
  const fontRegistered = await DotLottie.registerFont('CustomFont', 'path/to/font.ttf');
  ```

## 0.55.0

### Minor Changes

- 34b3f1a: chore: update dotlottie-rs v0.1.50 wasm bindings

## 0.54.1

### Patch Changes

- 7fc33a7: fix: 🐛 re-render after applying a theme/slots

## 0.54.0

### Minor Changes

- 4f7f8c1: chore: bump dotLottie-rs WASM bindings to v0.1.49

## 0.53.1

### Patch Changes

- b4d63f3: fix: preserve animation layout when starting state machine

## 0.53.0

### Minor Changes

- 7f87fe1: feat: upgrade dotlottie-rs v0.1.48 wasm bindings
- 7f87fe1: feat: added a new `quality` property (0-100) to `renderConfig` that allows balancing the quality and
  performance of layer effects

### Patch Changes

- 7d8b5aa: fixed open url config creation before starting state machine

## 0.52.2

### Patch Changes

- 9ffec52: fixes the state machines internal state whilst tweening

## 0.52.1

### Patch Changes

- 11b1fc1: fix: rerender after animation transform

## 0.52.0

### Minor Changes

- 0a5dd40: feat: add animation getTransform and setTransform methods

## 0.51.2

### Patch Changes

- 30c6770: fixed on_complete firing

## 0.51.1

### Patch Changes

- f353c46: fix: resetting the loops count after play

## 0.51.0

### Minor Changes

- bfac3c6: feat: added loopCount to DotLottie's config to control the number of playback loops

### Patch Changes

- e72e6e8: fix: rerender on canvas resize

## 0.50.2

### Patch Changes

- 7090211: fix: reset playback config when state machine is stopped

## 0.50.1

### Patch Changes

- 43ebcec: fix: newValue and oldValue parameters in state machine input callbacks

## 0.50.0

### Minor Changes

- a01796d: refactor: Replace manual event dispatching with WASM CallbackObserver integration
- 41dff2e: chore: upgrade dotLottie-rs WASM bindings to v0.1.47
- 5bd67a5: refactor: update state machine related APIs
- a01796d: chore: upgrade dotlottie-rs WASM bindings to v0.1.46
- a01796d: fix: Canvas off-screen optimization condition in `isElementInViewport`

### Patch Changes

- 1744a2c: chore: add `sideEffects: false` flag to `package.json` to allow tree shaking

## 0.49.0

### Minor Changes

- e3c09bb: chore: upgrade dotLottie-rs v0.1.45 WASM bindings

## 0.48.0

### Minor Changes

- 950ad52: feat: add experimental `tween` and `tweenToMarker` methods

## 0.48.0-pre.0

### Minor Changes

- f40ebdc: feat: add experimental `tween` and `tweenToMarker` methods

## 0.47.0

### Minor Changes

- ff1cb3a: chore: update dotLottie-rs WASM bindings to v0.1.44

### Patch Changes

- 93bae08: fix: validate exact buffer size equality in canvas rendering

## 0.46.0

### Minor Changes

- b78ac03: chore: update dotLottie-rs WASM bindings to v0.1.43

## 0.45.0

### Minor Changes

- 8e8ed12: feat: added animationSize method to DotLottieWorker
- 6c07dae: chore: update dotlottie-rs WASM bindings to v0.1.42
- 6c07dae: fix: dotLottie.totalframes return correct Lottie total frames count
- 6c07dae: feat: add `animationId` to `Config` for initial loading of a specific animation

## 0.44.0

### Minor Changes

- 57d4e8a: feat: add `buffer` getter on `DotLottie` instance
- 3320fe2: added a renderError event fire when a render error occurs.

### Patch Changes

- 57d4e8a: refactor: delay canvas context acquisition until render time instead of during initialization to optimize
  resource usage

## 0.43.0

### Minor Changes

- 59f4ce4: chore: update [dotLottie-rs v0.1.40](https://github.com/LottieFiles/dotlottie-rs/releases/tag/v0.1.40) WASM
  bindings

### Patch Changes

- ce0d9a2: fix: clear timeouts in CanvasResizeObserver when unobserving to prevent memory leaks

## 0.42.0

### Minor Changes

- faaf25e: feat: upgrade dotlottie-rs v0.1.39 WASM bindings
- faaf25e: refactor: update the getLayerBoundingBox method to return OBB points

### Patch Changes

- 4ffcae2: fix: ensure proper cancellation of animation frames in \_draw method

## 0.41.0

### Minor Changes

- 956eedb: feat: make `Layout` properties optional with default values. `align` defaults to `[0.5, 0.5]` and `fit`
  defaults to `contain`

## 0.40.2

### Patch Changes

- 7e6b460: fix: 🐛 on loop event regression on `DotLottie`
- 7e6b460: fix: 🐛 ensure loop event is triggered on DotLottieWorker

## 0.40.1

### Patch Changes

- 5b6ec2f: fix(web): 🐛 fail to resize when canvas element is hidden

## 0.40.0

### Minor Changes

- a68c984: chore: 🤖 update dotLottie-rs v0.1.38 wasm bindings
- 9d67d22: chore: update dotlottie-rs\@v0.1.37 wasm bindings

## 0.39.0

### Minor Changes

- 8ef9888: perf(web): update currentFrame precision for perf
- 1ee4ce9: chore: update dotlottie-rs v0.1.36 wasm bindings

## 0.38.2

### Patch Changes

- fa72f98: updates the dotLottie-rs v0.1.34 WASM bindings, which include a fix for the “Memory Access Out of Bounds”
  issue #376

## 0.38.1

### Patch Changes

- 898084e: fix: animation with PNG sequence
- de079cc: fix: runtime error when loading external image asset
- 30ff412: fix: cancel animation frame before loading a new animation

## 0.38.0

### Minor Changes

- 4be7253: chore: update dotlottie-rs WASM bindings to use ThorVG v0.15.5 and fix minor memory leaks.

### Patch Changes

- 4be7253: fix: incorrect default device pixel ratio for `DotLottieWorker`
- 4be7253: fix: prevent unnecessary multiple WASM module fetches in `DotLottieWorker`

## 0.37.0

### Minor Changes

- 0d65643: feat: updated dotLottie-rs wasm bindings to v0.1.33 which includes the new v2 dotLottiespecs and theming
  support. feat: Added `setSlots` methods to `DotLottie` class to set lottie slots in runtime. feat: Added `themeId`
  prop to the `DotLottie` class config to initially load a .lottie with a specific theme. feat: Added `resetTheme`
  method to the `DotLottie` class to reset the theme to the default one.

  BREAKING CHANGE:

  - DotLottie's `loadTheme` method is no longer supported, use `setTheme` instead.
  - DotLottie's `setThemeData` method is no longer supported, use `setThemeData` instead.

## 0.37.0-beta.9

### Patch Changes

- 9ed1a99: fix: lottie default slots are not applied

## 0.37.0-beta.8

### Minor Changes

- c0927ea: feat: add themeId to the DotLottie config

## 0.37.0-beta.7

### Minor Changes

- 989a447: feat: update dotLottie config to accept initial themeId to load

  Breaking change:

  - The `DotLottie` constructor now accepts an initial `themeId`
  - The `loadTheme` method has been renamed to `setTheme`
  - `resetTheme` method has been added to reset the theme to the default one

## 0.37.0-beta.6

### Minor Changes

- 6a6db41: fix(theming): gradient & expression

## 0.37.0-beta.5

### Patch Changes

- 5192b23: fix: apply default slots in loaded lottie json/.lottie

## 0.37.0-beta.4

### Minor Changes

- 7ef3025: feat: add name property to animations/themes/state machines assets in the manifest

## 0.37.0-beta.3

### Patch Changes

- 0dcc26c: fix: setSlot with animated color property

## 0.36.1

### Patch Changes

- 10670ee: added provenance to all packages

## 0.36.0

### Minor Changes

- 26f4be4: feat(web): 🎸 added `getLayerBoundingBox` method

  Basic usage:

  ```typescript
  const canvas = document.getElementById('dotLottie-canvas');

  const dotLottie = new DotLottie({
    canvas,
    ...
  });

  // Draw a rectangle around the layer 'Layer 1' after a frame is renderered
  dotLottie.addEventListener('render', () => {
    const boundingBox = dotLottie.getLayerBoundingBox('Layer 1');
    const context = canvas.getContext('2d');

    if (boundingBox && context) {
      const { x, y, width, height } = boundingBox;
      context.strokeRect(x, y, width, height);
    }
  });
  ```

## 0.35.0

### Minor Changes

- f0e751d: chore: update dotlottie-rs wasm bindings to version 0.1.32

## 0.34.0

### Minor Changes

- 40b19ef: chore: update build target from ES2020 to ES2015

## 0.33.0

### Minor Changes

- 8540831: chore(web): 🤖 upgrade dotlottie-rs v0.1.31 wasm bindings

## 0.32.0

### Minor Changes

- 1900885: feat(web): 🎸 add autoResize to render config
- b7148b9: feat: 🎸 added freezeOnOffscreen option to renderConfig

## 0.31.1

### Patch Changes

- dd70edf: fix(web): 🐛 incorrect default dpr

## 0.31.0

### Minor Changes

- 03311db: feat(web): 🎸 adjust default dpr to 75% of the machine dpr if greater than 1

### Patch Changes

- e34ac54: fix(web): 🐛 Resolved Parcel build failure by creating Worker using a Blob instead of a string literal.
- 8e6f572: fix(web): address canvas resizing issue in DotLottieWorker after transferControlToOffscreen()

## 0.30.3

### Patch Changes

- 04fc781: fix(web): 🐛 Prevent Worker instantiation during SSR in Next.js environment

## 0.30.2

### Patch Changes

- 8419a48: updated runtime to remove internal logs

## 0.30.1

### Patch Changes

- 78bb656: Fixed adding / removing state machine specific event listeners getting duplicated on startStateMachine.

## 0.30.0

### Minor Changes

- 77a56bc: Implemented postEvent return codes so that the state machine can control player playback.

## 0.29.2

### Patch Changes

- d942dd2: fix(web): animation file type detection and improved error handling for dotLottie and Lottie JSON files.

## 0.29.1

### Patch Changes

- dc66e8e: Revert "chore(web): 🤖 upgrade dotlottie-rs\@v0.1.25 wasm bindings (#284)"

## 0.29.0

### Minor Changes

- 400c333: adds loadStateMachineData to web worker.

### Patch Changes

- ca7bb5a: chore(web): 🤖 upgrade dotlottie-rs\@v0.1.25 wasm bindings

## 0.28.0

### Minor Changes

- 1d26a93: feat(web): 🎸 DotLottieWorker

  Introducing `DotLottieWorker`, a new class for offloading animation rendering to a Web Worker, enhancing application
  performance by freeing the main thread from expensive animations rendering. The API remains similar to `DotLottie`,
  with most methods being asynchronous.

  # Basic Usage

  ```js
  import { DotLottieWorker } from '@lottiefiles/dotlottie-web';

  new DotLottieWorker({
    canvas: document.getElementById('canvas'),
    src: 'url/to/animation.json',
    autoplay: true,
    loop: true,
  });
  ```

  #### Worker Grouping

  By default, all animations using `DotLottieWorker` are rendered in the same worker. To group animations into different
  workers, use the `workerId` property in the configuration object, as shown below:

  ```js
  new DotLottieWorker({
    canvas: document.getElementById('canvas'),
    src: 'url/to/animation.json',
    autoplay: true,
    loop: true,
    workerId: 'worker-1',
  });

  new DotLottieWorker({
    canvas: document.getElementById('canvas-2'),
    src: 'url/to/animation2.json',
    autoplay: true,
    loop: true,
    workerId: 'worker-2',
  });
  ```

  This feature is particularly useful when rendering a large number of animations simultaneously, as it allows you to
  distribute the rendering animations workload across multiple workers, improving performance.

## 0.27.0

### Minor Changes

- 6e15246: \* feat(web):🎸 added `ready` event to inform users when the WASM runtime is fully initialized.

  - feat(web):🎸 added `isReady` property to `DotLottie` class to check if the WASM runtime is fully initialized.

  Usage:

  ```js
  const dotLottie = new DotLottie(...);

  if (dotLottie.isReady) {
    // Safe to interact with the player
  } else {
    dotLottie.addEventListener('ready', () => {
      // Safe to interact with the player
    });
  }
  ```

## 0.26.0

### Minor Changes

- ba46fd1: feat(web): 🎸 added `loadStateMachineData` & `animationSize` & state machine context related methods

  - Integrated [dotlottie-rs v0.1.24](https://github.com/LottieFiles/dotlottie-rs/releases/tag/v0.1.24) WASM bindings.
  - New methods added to `DotLottie`:
    - `loadStateMachineData(stateMachineData: string): boolean`: Loads the state machine data as a json string.
    - `animationSize(): {width: number, height: number}`: Retrieves the original lottie animation size.
    - `setStateMachineBooleanContext(name: string, value: boolean): boolean`: Sets the state machine context with a
      boolean value.
    - `setStateMachineStringContext(name: string, value: string): boolean`: Sets the state machine context with a string
      value.
    - `setStateMachineNumericContext(name: string, value: number): boolean`: Sets the state machine context with a
      numeric value.

### Patch Changes

- d7c2c20: fix(web): 🐛 skip triggering LoadEvent for already loaded animations

## 0.25.0

### Minor Changes

- 5b942aa: # feat(web): 🎸 dotLottie State Machines Integration #254

  We are excited to introduce the dotLottie state machine support in dotlottie-web, bringing a new level of
  interactivity and control to your animations!

  #### What's New

  - **Upgraded `dotlottie-rs` to v0.1.23**: WASM bindings.

  #### New Features

  1. **State Machine Integration**🎸
     - DotLottie **`loadStateMachine` Method**: Load a state machine directly from a .lottie file.
     - DotLottie **`startStateMachine` Method**: Start the loaded state machine.
     - DotLottie **`stopStateMachine`. Method**: Cleanly end the started state machine.
     - DotLottie **`postStateMachineEvent` Method**: Send events to the state machine to drive animation behavior.

  ##### Available Events

  ```js
  const dotLottie = new DotLottie(...);

  const smLoaded = dotLottie.loadStateMachine("some_state_machine_id"); // Load a state machine from the .lottie file
  const smStarted = dotLottie.startStateMachine();                // Start the loaded state machine

  dotLottie.postStateMachineEvent("Bool: true");         // Post a boolean event
  dotLottie.postStateMachineEvent("Bool: false");        // Post a boolean event
  dotLottie.postStateMachineEvent("String: ...");        // Post a string event
  dotLottie.postStateMachineEvent("Numeric: 0.0");       // Post a numeric event
  dotLottie.postStateMachineEvent("OnPointerDown: 0.0 0.0"); // Post a pointer down event
  dotLottie.postStateMachineEvent("OnPointerUp: 0.0 0.0");   // Post a pointer up event
  dotLottie.postStateMachineEvent("OnPointerMove: 0.0 0.0"); // Post a pointer move event
  dotLottie.postStateMachineEvent("OnPointerEnter: 0.0 0.0"); // Post a pointer enter event
  dotLottie.postStateMachineEvent("OnPointerExit: 0.0 0.0");  // Post a pointer exit event
  dotLottie.postStateMachineEvent("OnComplete");             // Post a complete event

   const smStopped = dotLottie.stopStateMachine(); // End the started state machine
  ```

  > `DotLottie` will automatically set up and clean up the pointer events on the provided canvas and other animation
  > playback events for you when you call `startStateMachine` and `stopStateMachine`.

  More details can be found in the
  [LottieFiles developers postal](https://developers.lottiefiles.com/docs/dotlottie-player/)

## 0.24.0

### Minor Changes

- b72a4d7: chore: 🤖 upgrade dotlottie-rs v0.1.21 wasm bindings

### Patch Changes

- 663fab2: chore(web): 🤖 log error of loading the initial WASM URL

## 0.23.2

### Patch Changes

- 6bb8561: fix(web): 🐛 ability to resize in non-browser environment

## 0.23.1

### Patch Changes

- 91be7a1: fix(web): 🐛 theme updates not triggered for paused/stopped animation (#227)

## 0.23.0

### Minor Changes

- 6d7673a: chore(web): 🤖 upgrade dotlottie-rs v0.1.20 wasm bindings (#224)
- 274868e: feat: 🎸 added `segmentDuration` getter #225
- 64214f7: perf: optimization tweak in the Uint8ClampedArray usage
- 274868e: feat: 🎸 added `setViewport` method #225

## 0.22.0

### Minor Changes

- 80fe2f1: chore (web): 🤖 Update dotlottie-rs to version 0.1.19

  Release details: [dotlottie-rs@0.1.19](https://github.com/LottieFiles/dotlottie-rs/releases/tag/v0.1.19)

## 0.21.1

### Patch Changes

- 6b394ca: fix:🐛 update dotlottie-rs v0.1.18 WASM bindings

## 0.21.0

### Minor Changes

- fe68ad3: chore: 🤖 update dotlottie-rs v0.1.18 WASM bindings

## 0.20.2

### Patch Changes

- 9e7a046: fix: 🐛 improve content-type parsing when loading from a url

## 0.20.1

### Patch Changes

- f91a4d6: chore: 🤖 remove node version check from package.json

## 0.20.0

### Minor Changes

- aa102b0: feat(web): 🎸 add activeThemeId property

### Patch Changes

- aa102b0: fix(web): Resolve out-of-bounds table index error caused by invalid image asset embedding in WASM module

  Resolves: [#170](https://github.com/LottieFiles/dotlottie-web/issues/170)

## 0.19.0

### Minor Changes

- 0672481: feat: 🎸 integrate dotlottie-rs activeAnimationId getter

## 0.18.1

### Patch Changes

- bcd014b: fix: 🐛 different rendering result compared to lottie-web

## 0.18.0

### Minor Changes

- 65c0b29: feat: 🎸 update dotlottie-rs wasm with reset theme feature

## 0.17.0

### Minor Changes

- 51ff0e9: refactor: 💡 update color space to `ABGR8888S`
- 51ff0e9: refactor: 💡 rename `segments` to `segment`

## 0.16.0

### Minor Changes

- 0e521aa: feat:🎸 layout config
- 0e521aa: feat:🎸 markers
- 0e521aa: feat:🎸 theming

## 0.15.0

### Minor Changes

- 7f659f7: feat: 🎸 webp support

## 0.14.1

### Patch Changes

- b5463d5: chore: 🤖 apply size-optimized dotlottie-rs wasm bindings

## 0.14.0

### Minor Changes

- 7e0890a: feat: 🎸 dotLottie multi-animations support
- 7e0890a: feat: 🎸 accept data as a JSON object

## 0.13.0

### Minor Changes

- e2da7cf: refactor: 💡 dotlottie-rs wasm bindings integration
- e2da7cf: feat: 🎸 emit `render` event when a new frame is rendered

### Patch Changes

- e2da7cf: chore: apply resize and load_animation_data fixes from dotlottie-rs wasm bindings

## 0.13.0-beta.1

### Patch Changes

- e9fdc3a: chore: apply resize and load_animation_data fixes from dotlottie-rs wasm bindings

## 0.12.4

### Patch Changes

- 09116cb: fix: 🐛 load animation url with response content-type of text/plain

## 0.13.0-beta.0

### Minor Changes

- 4810361: refactor: 💡 dotlottie-rs wasm bindings integration
- 4810361: feat: 🎸 emit `render` event when a new frame is rendered

## 0.12.3

### Patch Changes

- cd3292e: chore: 🤖 upgrade thorvg\@v0.12.4

## 0.12.2

### Patch Changes

- 7b2b596: fix: 🐛 animation loop not starting in remix apps

## 0.12.1

### Patch Changes

- 1ed6c7c: chore: 🤖 upgrade thorvg to v0.12.2
- b0ca50e: chore: 🤖 disable thorvg threads feature

## 0.12.0

### Minor Changes

- 121474d: feat: expose `setRenderConfig` method & `renderConfig` property

### Patch Changes

- 121474d: fix: nodejs env check
- 121474d: chore: bundle the esm build artifacts to work with webpack
- 121474d: fix: skip rendering when canvas width or height is less than or equal zero

## 0.11.1

### Patch Changes

- 63333c5: fix: 🐛 infer the initial direction before loading from the config mode
- c135278: perf: ⚡️ skip re-allocating new ImageData & Uint8ClampedArray for each frame
- 11c7ae5: fix: 🐛 update background color
- fb3eeeb: fix: 🐛 IS_NODE -> cannot read properties of undefined

## 0.11.0

### Minor Changes

- 495a3d5: refactor: utilize jsDelivr CDN as the primary source for loading the renderer.wasm, with unpkg serving as the
  fallback CDN
- 13a5217: feat: 🎸 useFrameInterpolation
- 495a3d5: fix: 🐛 ability to run DotLottie in web workers

### Patch Changes

- 495a3d5: chore: avoid bundling for the ESM build target

## 0.10.0

### Minor Changes

- 8732113: feat: 🎸 add isLoaded property

### Patch Changes

- e57fbac: chore: 🤖 upgrade thorvg\@0.11.6

## 0.9.2

### Patch Changes

- 5d4cf24: fix: 🐛 correct regression in animation play check before frame request

## 0.9.1

### Patch Changes

- b6eb1f2: fix: 🐛 unfreeze on play

## 0.9.0

### Minor Changes

- 6bc0f68: feat: 🎸 add `freeze` & `unfreeze` events & `isFrozen` property
- 7bad1ec: feat(node-support): 🎸 Enable playing dotLottie animations in non-browser environments
- c9ba3a7: feat: 🎸 make background color independent of platform

## 0.8.1

### Patch Changes

- aaa851f: fix: 🐛 render and dispatch `frame` event for first frame when autoplay is false
- aaa851f: fix: 🐛 ensure animation loop restarts on play after stop

## 0.8.0

### Minor Changes

- 9cbed11: feat: 🎸 add resize method and renderConfig
- 4fd194a: feat: 🎸 add setBackgroundColor method & backgroundColor property
- a3a4cb3: feat: 🎸 add `freeze` & `unfreeze` methods
- e23f84a: feat: 🎸 add destroy event
- 0508345: feat: 🎸 add autoplay getter
- 82c01b6: refactor: rename default mode to `forward`
- 82c01b6: feat: 🎸 `isPlaying`, `isPaused`, `isStopped` properties
- 76838e9: feat: 🎸 add setMode method
- 82c01b6: feat: 🎸 add `setSegments` method & `segments` config.

### Patch Changes

- 635d9c9: fix: 🐛 ensure the canvas is cleared before loading a new animation
- 82c01b6: fix: 🐛 prevent `stop` event from triggering if playback is already stopped.

## 0.7.0

### Minor Changes

- 8e8bd1b: feat: 🎸 backgroundColor

### Patch Changes

- 75d0aa6: fix: 🐛 ensure smooth frame transition in setFrame for reverse and bounce modes
- ee65f5b: chore: 🤖 upgrade thorvg to v0.11.5
- 75d0aa6: fix: 🐛 Reset elapsedTime for loop/bounce continuity
- 75d0aa6: fix: 🐛 Resume from correct progress on play
- 75d0aa6: fix: 🐛 Smooth frame transition on speed change

## 0.6.0

### Minor Changes

- 82830d2: feat: 🎸 add load method
- 600aed1: feat: 🎸 add play mode

### Patch Changes

- 5e4bd8c: fix: 🐛 quality loss when resize canvas
- bff25d3: chore: 🤖 refine loaders in meson build for ThorVG

## 0.5.0

### Minor Changes

- 126a410: feat: 🎸 add destroy method

## 0.4.1

### Patch Changes

- 44d7357: fix: 🐛 load .wasm binary only once

## 0.4.0

### Minor Changes

- 83f1b6b: chore: 🤖 upgrade thorvg to v0.11.4

## 0.3.1

### Patch Changes

- 17810da: fix: 🐛 same renderer instance used for new DotLottie instances

## 0.3.0

### Minor Changes

- 3388c48: fix: 🐛 loading wasm binaries, feat:🎸 add setWasmUrl static method

## 0.2.0

### Minor Changes

- b1664ad: feat: 🎸 load JSON string or ArrayBuffer animation data

## 0.1.0

### Minor Changes

- bcee6e9: feat: 🎸 events
- bcee6e9: feat: 🎸 .lottie support
