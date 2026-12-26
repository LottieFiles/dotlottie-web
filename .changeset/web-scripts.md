---
"@lottiefiles/dotlottie-web": minor
---

Run the scripts of a dotLottie file: WebAssembly programs that draw over the animation or by themselves, that hear the mouse, touches and the keyboard, and that play sounds and music. The file's initial script starts once it is loaded, unless `autoplayScripts` is `false`. New are `loadScript()`, `unloadScript()`, `isScriptRunning`, the `scriptError` event and the `captureInput` option, in `DotLottie` and `DotLottieWorker`, also for WebGL and WebGPU.

Scripts have inputs, the values that they share with the app, which the manifest lists. New for them are `setScriptNumber()`, `setScriptBoolean()`, `setScriptColor()`, `setScriptChoice()`, `setScriptText()`, `setScriptNumbers()`, `fireScriptTrigger()`, `scriptInput()` and the `scriptInputChange` event.

Scripts can use several threads: their workers on any page, and the jobs of a frame on a cross-origin isolated one. `DotLottie.setScriptThreads()` limits how many, and `setScriptThreadsUrl()` takes the address of a self-hosted `dotlottie.script-threads.js`, which the package now ships, for a page whose Content-Security-Policy allows no `blob:` workers. Both are there for `DotLottieWorker` as well.

A script can draw with shaders that are in its file. `DotLottie` and `DotLottieWorker` draw such a file with WebGPU, where the browser has it, and all others as before. Without WebGPU the script is told that there are no shaders, and can draw in another way.
