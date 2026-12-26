---
"@lottiefiles/dotlottie-web": minor
---

Run the scripts of a dotLottie file: WebAssembly programs that draw over the animation or by themselves, that hear the mouse, touches and the keyboard, and that play sounds and music. The file's initial script starts once it is loaded, unless `autoplayScripts` is `false`. New are `loadScript()`, `unloadScript()`, `isScriptRunning`, the `scriptError` event and the `captureInput` option, in `DotLottie` and `DotLottieWorker`, also for WebGL and WebGPU.

Scripts have inputs, the values that they share with the app, which the manifest lists. New for them are `setScriptNumber()`, `setScriptBoolean()`, `setScriptColor()`, `setScriptChoice()`, `setScriptText()`, `setScriptNumbers()`, `fireScriptTrigger()`, `scriptInput()` and the `scriptInputChange` event.

Scripts can use several threads: their workers on any page, and the jobs of a frame on a cross-origin isolated one. `DotLottie.setScriptThreads()` limits how many, and `setScriptThreadsUrl()` takes the address of a self-hosted `dotlottie.script-threads.js`, which the package now ships, for a page whose Content-Security-Policy allows no `blob:` workers. Both are there for `DotLottieWorker` as well.

A script can draw with shaders that are in its file, in 2D and 3D, with the player of `@lottiefiles/dotlottie-web/webgpu`. In all others the script is told that there are no shaders, and can draw in another way. If the browser takes the GPU away, the player goes on with another device: it loads what is loaded again, from the same frame and with what the app has set since, and dispatches `load`. A script starts anew then, with the inputs it had.

What a script logs, and mistakes in its shaders, are told in the console.
