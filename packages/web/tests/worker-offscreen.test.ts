import { expect, test } from 'vitest';

test('creates and destroys an OffscreenCanvas player from a dedicated worker', async () => {
  const wasmUrl = new URL('../src/core/dotlottie-player.wasm', import.meta.url).href;
  const worker = new Worker(new URL('./fixtures/offscreen-canvas.worker.ts', import.meta.url), { type: 'module' });

  try {
    const result = await new Promise<unknown>((resolve, reject) => {
      worker.addEventListener('message', ({ data }) => resolve(data), { once: true });
      worker.addEventListener('error', ({ message }) => reject(new Error(message)), { once: true });
      worker.postMessage(wasmUrl);
    });

    expect(result).toEqual({ ok: true });
  } finally {
    worker.terminate();
  }
});
