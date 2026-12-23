import { afterEach, expect, test, vi } from 'vitest';

import { DotLottie as DotLottieWebGL } from '../src/webgl';
import { DotLottie as DotLottieWebGPU } from '../src/webgpu';

import { createCanvas } from './test-utils';

const src = new URL('./fixtures/scripts/over.lottie', import.meta.url).href;
const hasWebGPU = Boolean(await navigator.gpu?.requestAdapter().catch(() => null));

DotLottieWebGL.setWasmUrl(new URL('../src/webgl/dotlottie-player.wasm', import.meta.url).href);
DotLottieWebGPU.setWasmUrl(new URL('../src/webgpu/dotlottie-player.wasm', import.meta.url).href);

let player: DotLottieWebGL | DotLottieWebGPU;
let canvas: HTMLCanvasElement;

afterEach(() => {
  player.destroy();
  canvas.remove();
});

/** Whether that is drawn at a place of the stage, which is 100 by 100, some time soon. */
async function isDrawnAt(x: number, y: number, wanted: string[]): Promise<boolean> {
  const copy = new OffscreenCanvas(100, 100);
  const context = copy.getContext('2d') as OffscreenCanvasRenderingContext2D;
  const colors = new Set<string>();

  // The first frames may take a GPU long.
  for (const end = performance.now() + 5000; performance.now() < end; ) {
    // After the player's own frame: what a GPU drew is gone once it is shown.
    await new Promise(requestAnimationFrame);
    context.clearRect(0, 0, 100, 100);
    context.drawImage(canvas, 0, 0, 100, 100);
    const [r, g, b, a] = context.getImageData(x, y, 1, 1).data;

    if (a) colors.add([r, g, b].map((part) => (part && part > 127 ? 1 : 0)).join(''));
    if (wanted.every((color) => colors.has(color))) return true;
  }

  return false;
}

const runs = async (Player: typeof DotLottieWebGL | typeof DotLottieWebGPU): Promise<void> => {
  const onLoad = vi.fn();
  const onScriptError = vi.fn();

  canvas = createCanvas();
  player = new Player({ canvas, src });
  player.addEventListener('load', onLoad);
  player.addEventListener('scriptError', onScriptError);
  await vi.waitFor(() => expect(onLoad).toHaveBeenCalled(), { timeout: 8000 });

  expect(onScriptError).not.toHaveBeenCalled();
  expect(player.isScriptRunning).toBe(true);
  expect(await isDrawnAt(10, 10, ['001', '100'])).toBe(true);
  expect(await isDrawnAt(60, 80, ['010'])).toBe(true);
  player.unloadScript();
  expect(player.isScriptRunning).toBe(false);
};

test('a script is drawn with WebGL', async () => runs(DotLottieWebGL));

test.skipIf(!hasWebGPU)('a script is drawn with WebGPU', async () => runs(DotLottieWebGPU));
