import { afterEach, beforeAll, expect, test, vi } from 'vitest';

import { DotLottie, DotLottieWorker } from '../src';
import { DotLottie as DotLottieWebGL } from '../src/webgl';

import { createCanvas } from './test-utils';

const fixture = (name: string): string => new URL(`./fixtures/scripts/${name}.lottie`, import.meta.url).href;
// A stage that a shader makes green, or red where there is no GPU for that.
const shades = fixture('shades');
const GREEN = '0,255,0';
const RED = '255,0,0';
const wasmUrl = new URL('../src/core/dotlottie-player.wasm', import.meta.url).href;
const adapter = await navigator.gpu?.requestAdapter().catch(() => null);
const hasGpu = Boolean(adapter && !adapter.info.isFallbackAdapter);

const players: Array<{ destroy: () => unknown }> = [];
const canvases: HTMLCanvasElement[] = [];
const kept = <T extends { destroy: () => unknown }>(player: T): T => {
  players.push(player);

  return player;
};
const newCanvas = (): HTMLCanvasElement => {
  const canvas = createCanvas();
  canvases.push(canvas);

  return canvas;
};

beforeAll(() => {
  DotLottie.setWasmUrl(wasmUrl);
  DotLottieWorker.setWasmUrl(wasmUrl);
  DotLottieWebGL.setWasmUrl(new URL('../src/webgl/dotlottie-player.wasm', import.meta.url).href);
});

afterEach(async () => {
  for (const player of players.splice(0)) await player.destroy();
  for (const canvas of canvases.splice(0)) canvas.remove();
  vi.restoreAllMocks();
});

/** The color at a place of the canvas, which is 1 by 1. */
const color = (canvas: HTMLCanvasElement, [x, y] = [0.5, 0.5]): string => {
  const copy = new OffscreenCanvas(1, 1).getContext('2d') as OffscreenCanvasRenderingContext2D;
  copy.drawImage(canvas, canvas.width * x, canvas.height * y, 1, 1, 0, 0, 1, 1);

  return copy.getImageData(0, 0, 1, 1).data.slice(0, 3).join();
};

/** The next frame, after the player has drawn in it: what WebGPU drew is gone once it is shown. */
const drawn = async (): Promise<void> => {
  // The player asks for its next frame in the one before, so whoever asks after that comes later.
  await new Promise((resolve) => setTimeout(resolve));
  await new Promise(requestAnimationFrame);
};

/** Waits until it is of that color. */
const becomes = async (canvas: HTMLCanvasElement, wanted: string, at?: [number, number]): Promise<void> => {
  let seen = '';
  for (const end = performance.now() + 5000; seen !== wanted && performance.now() < end; ) {
    await drawn();
    seen = color(canvas, at);
  }
  expect(seen).toBe(wanted);
};

const loaded = async (player: DotLottie | DotLottieWebGL): Promise<void> => {
  await vi.waitFor(() => expect(player.isLoaded).toBe(true), { timeout: 8000 });
};

const contextsOf = (canvas: HTMLCanvasElement): string[] => {
  const kinds: string[] = [];
  const { getContext } = canvas;
  canvas.getContext = function (this: HTMLCanvasElement, kind: string, ...more: unknown[]) {
    const context = Reflect.apply(getContext, this, [kind, ...more]);
    if (context && !kinds.includes(kind)) kinds.push(kind);

    return context;
  } as typeof getContext;

  return kinds;
};

test.skipIf(!hasGpu)('a file with shaders is drawn with WebGPU, also on a canvas of another size', async () => {
  const canvas = newCanvas();
  const kinds = contextsOf(canvas);
  const player = kept(new DotLottie({ canvas, src: shades }));

  await becomes(canvas, GREEN);
  expect(kinds).toEqual(['webgpu']);

  canvas.style.width = '333px';
  player.resize();
  await becomes(canvas, GREEN);

  const other = newCanvas();
  player.setCanvas(other);
  await becomes(other, GREEN);
});

test('a file without shaders is drawn as ever, and no GPU is asked for', async () => {
  const asked = navigator.gpu ? vi.spyOn(navigator.gpu, 'requestAdapter') : vi.fn();
  const canvas = newCanvas();
  const kinds = contextsOf(canvas);
  const player = kept(new DotLottie({ canvas, src: fixture('over') }));

  await loaded(player);
  await vi.waitFor(() => expect(kinds).toEqual(['2d']));
  expect(asked).not.toHaveBeenCalled();
});

test('without WebGPU the script draws on the CPU', async () => {
  if (navigator.gpu) vi.spyOn(navigator.gpu, 'requestAdapter').mockResolvedValue(null);
  const canvas = newCanvas();
  const kinds = contextsOf(canvas);
  kept(new DotLottie({ canvas, src: shades }));

  await becomes(canvas, RED);
  expect(kinds).toEqual(['2d']);
});

test('with WebGL the script draws without shaders', async () => {
  const canvas = newCanvas();
  kept(new DotLottieWebGL({ canvas, src: shades }));

  await becomes(canvas, RED);
});

test.skipIf(!hasGpu)('shaders work in a player that the CPU draws, as it had another file first', async () => {
  const canvas = newCanvas();
  const kinds = contextsOf(canvas);
  const player = kept(new DotLottie({ canvas, src: fixture('over') }));
  await loaded(player);
  await vi.waitFor(() => expect(kinds).toEqual(['2d']));

  player.load({ src: shades });
  await becomes(canvas, GREEN);
  expect(kinds).toEqual(['2d']);
});

test.skipIf(!hasGpu)('a player that had shaders goes on with WebGPU for a file that has none', async () => {
  const canvas = newCanvas();
  const player = kept(new DotLottie({ canvas, src: shades }));
  await becomes(canvas, GREEN);

  // It has a green square that moves here, and nothing in the middle.
  player.load({ autoplay: true, loop: true, src: fixture('none') });
  await becomes(canvas, '0,0,0');
  await becomes(canvas, GREEN, [0.7, 0.8]);

  player.load({ src: shades });
  await becomes(canvas, GREEN);
});

test.skipIf(!hasGpu)('what is asked of a player before it has a file does not break it', async () => {
  const canvas = newCanvas();
  const player = kept(new DotLottie({ canvas, src: shades }));
  // There is none yet, but this has the engine set up how it draws, and nothing is drawn.
  const onReady = vi.fn(() => player.loadAnimation('none'));
  player.addEventListener('ready', onReady);

  await becomes(canvas, GREEN);
  expect(onReady).toHaveBeenCalled();
});

test.skipIf(!hasGpu)('a device that comes too late is let go', async () => {
  const devices: GPUDevice[] = [];
  const { requestDevice } = GPUAdapter.prototype;
  let hand = (): void => {};
  vi.spyOn(GPUAdapter.prototype, 'requestDevice').mockImplementation(async function (this: GPUAdapter) {
    const device = await requestDevice.call(this);
    devices.push(device);
    await new Promise<void>((resolve) => {
      hand = resolve;
    });

    return device;
  });
  const canvas = newCanvas();
  const player = new DotLottie({ canvas, src: shades });
  await vi.waitFor(() => expect(devices).toHaveLength(1), { timeout: 8000 });

  player.destroy();
  hand();
  expect((await (devices[0] as GPUDevice).lost).reason).toBe('destroyed');
});

test.skipIf(!hasGpu)('a worker draws a file with shaders with WebGPU', async () => {
  const canvas = newCanvas();
  kept(new DotLottieWorker({ canvas, src: shades }));

  await becomes(canvas, GREEN);
});
