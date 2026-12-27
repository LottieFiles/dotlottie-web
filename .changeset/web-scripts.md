---
"@lottiefiles/dotlottie-web": minor
---

Run the scripts of a dotLottie file: WebAssembly programs that draw over the animation or by themselves, that hear the mouse, touches and the keyboard, and that play sounds and music. The file's initial script starts once it is loaded, unless `autoplayScripts` is `false`. New are `loadScript()`, `unloadScript()`, `isScriptRunning`, the `scriptError` event and the `captureInput` option, in `DotLottie` and `DotLottieWorker`, also for WebGL and WebGPU.

Scripts have inputs, the values that they share with the app, which the manifest lists. New for them are `setScriptNumber()`, `setScriptBoolean()`, `setScriptColor()`, `setScriptChoice()`, `setScriptText()`, `setScriptNumbers()`, `fireScriptTrigger()`, `scriptInput()` and the `scriptInputChange` event.

A script that computes for too long in a frame is stopped. `scriptLimit` sets how long that is, and the `scriptError` event has a `code` that tells it from other errors.

What a script logs is told in the console. This is a preview: what scripts can do may still change, and one may have to be built again for a later version.
