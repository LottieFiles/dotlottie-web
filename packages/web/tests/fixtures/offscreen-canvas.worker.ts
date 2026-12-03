import { DotLottieWorker } from '../../src/worker/dotlottie';

self.addEventListener('message', async ({ data: wasmUrl }: MessageEvent<string>) => {
  try {
    DotLottieWorker.setWasmUrl(wasmUrl);
    const player = new DotLottieWorker({});

    await player.setCanvas(new OffscreenCanvas(32, 32));
    await player.destroy();

    self.postMessage({ ok: true });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
});
