import { afterEach, beforeAll, expect, test, vi } from 'vitest';

import { DotLottie, DotLottieWorker } from '../src';
import { DotLottie as DotLottieWebGL } from '../src/webgl';
import { DotLottie as DotLottieWebGPU } from '../src/webgpu';

import { createCanvas } from './test-utils';

const fixture = (name: string): string => new URL(`./fixtures/scripts/${name}.lottie`, import.meta.url).href;
// A stage that a shader makes green, or red where there are none.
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
  DotLottieWebGPU.setWasmUrl(new URL('../src/webgpu/dotlottie-player.wasm', import.meta.url).href);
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

const loaded = async (player: DotLottieWebGPU): Promise<void> => {
  await vi.waitFor(() => expect(player.isLoaded).toBe(true), { timeout: 8000 });
};

test.skipIf(!hasGpu)('a file with shaders is drawn, also on a canvas of another size', async () => {
  const canvas = newCanvas();
  const player = kept(new DotLottieWebGPU({ canvas, src: shades }));

  await becomes(canvas, GREEN);

  canvas.style.width = '333px';
  player.resize();
  await becomes(canvas, GREEN);

  const other = newCanvas();
  player.setCanvas(other);
  await becomes(other, GREEN);
});

test('in all other players the script draws without shaders, and no GPU is asked for', async () => {
  const asked = navigator.gpu ? vi.spyOn(navigator.gpu, 'requestAdapter') : vi.fn();
  for (const Player of [DotLottie, DotLottieWebGL, DotLottieWorker]) {
    const canvas = newCanvas();
    kept(new Player({ canvas, src: shades }));
    await becomes(canvas, RED);
  }
  expect(asked).not.toHaveBeenCalled();
});

test.skipIf(!hasGpu)('a player goes on with a file that has no shaders, and back', async () => {
  const canvas = newCanvas();
  const player = kept(new DotLottieWebGPU({ canvas, src: shades }));
  await becomes(canvas, GREEN);

  // It has a green square that moves here, and nothing in the middle.
  player.load({ autoplay: true, loop: true, src: fixture('none') });
  await becomes(canvas, '0,0,0');
  await becomes(canvas, GREEN, [0.7, 0.8]);

  player.load({ src: shades });
  await becomes(canvas, GREEN);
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
  const player = new DotLottieWebGPU({ canvas, src: shades });
  await vi.waitFor(() => expect(devices).toHaveLength(1), { timeout: 8000 });

  player.destroy();
  hand();
  expect((await (devices[0] as GPUDevice).lost).reason).toBe('destroyed');
});

/** The devices that players get from now on, each with how many pipelines were made on it. */
const watchDevices = (): Array<{ lose: () => void; pipelines: () => number }> => {
  const devices: Array<{ lose: () => void; pipelines: () => number }> = [];
  const { requestDevice } = GPUAdapter.prototype;
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(GPUAdapter.prototype, 'requestDevice').mockImplementation(async function (this: GPUAdapter) {
    const device = await requestDevice.call(this);
    const made = vi.spyOn(device, 'createRenderPipeline');
    let tell = (_: unknown): void => {};
    // One that a page destroys says so, and is not lost to the player.
    Object.defineProperty(device, 'lost', {
      value: new Promise((resolve) => {
        tell = resolve;
      }),
    });
    devices.push({
      lose: () => {
        device.destroy();
        tell({ message: 'a test', reason: 'unknown' });
      },
      pipelines: () => made.mock.calls.length,
    });

    return device;
  });

  return devices;
};

type Devices = ReturnType<typeof watchDevices>;

const loseLast = async (devices: Devices): Promise<void> => {
  const count = devices.length;
  devices[count - 1]?.lose();
  await vi.waitFor(() => expect(devices).toHaveLength(count + 1), { timeout: 5000 });
};

test.skipIf(!hasGpu)('a player whose device is lost goes on with another', async () => {
  const devices = watchDevices();
  const canvas = newCanvas();
  const player = kept(new DotLottieWebGPU({ canvas, src: shades }));
  await becomes(canvas, GREEN);

  await loseLast(devices);
  await vi.waitFor(() => expect(devices[1]?.pipelines()).toBeGreaterThan(0), { timeout: 5000 });
  await becomes(canvas, GREEN);
  expect(player.isScriptRunning).toBe(true);

  // What it draws may be why, so at some time it is enough.
  await loseLast(devices);
  await becomes(canvas, GREEN);
  devices[2]?.lose();
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(devices).toHaveLength(3);
});

test.skipIf(!hasGpu)('what an app has set since stays when the device is lost', async () => {
  const devices = watchDevices();
  const player = kept(new DotLottieWebGPU({ canvas: newCanvas(), src: fixture('whole') }));
  const onLoad = vi.fn();
  await loaded(player);
  player.addEventListener('load', onLoad);

  expect(player.setTheme('blue')).toBe(true);
  player.setColorSlot('ball', [1, 0, 1]);
  player.setSegment(3, 7);
  player.setFrame(4);
  expect(player.loadScript('shares')).toBe(true);
  player.setScriptNumber('size', 30);
  const slots = JSON.stringify(player.getSlots());
  await loseLast(devices);
  await vi.waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1), { timeout: 5000 });
  expect([player.activeThemeId, player.segment, player.currentFrame]).toEqual(['blue', [3, 7], 4]);
  expect(JSON.stringify(player.getSlots())).toBe(slots);
  // The other script is the one that the file starts with, and has no inputs.
  expect([player.isScriptRunning, player.scriptInput('size')]).toEqual([true, 30]);

  player.unloadScript();
  player.setMarker('middle');
  expect([player.markers(), player.marker]).toEqual([[{ end: 7, name: 'middle', start: 2 }], 'middle']);
  await loseLast(devices);
  await vi.waitFor(() => expect(onLoad).toHaveBeenCalledTimes(2), { timeout: 5000 });
  expect([player.marker, player.isScriptRunning]).toEqual(['middle', false]);
});

test.skipIf(!hasGpu)('a state machine goes on from its state when the device is lost', async () => {
  const devices = watchDevices();
  const player = kept(new DotLottieWebGPU({ canvas: newCanvas(), src: fixture('whole'), stateMachineId: 'steps' }));
  const onLoad = vi.fn();
  await loaded(player);
  player.addEventListener('load', onLoad);
  expect(player.isStateMachineRunning).toBe(true);
  player.stateMachineFireEvent('next');
  await vi.waitFor(() => expect(player.stateMachineGetCurrentState()).toBe('part'));

  await loseLast(devices);
  await vi.waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1), { timeout: 5000 });
  expect([player.isStateMachineRunning, player.stateMachineGetCurrentState()]).toEqual([true, 'part']);
  expect([player.marker, player.isPlaying]).toEqual(['middle', true]);
  const frame = player.currentFrame;
  await vi.waitFor(() => expect(player.currentFrame).not.toBe(frame));
  player.stateMachineFireEvent('next');
  await vi.waitFor(() => expect(player.stateMachineGetCurrentState()).toBe('whole'));
});

test.skipIf(!hasGpu)('a player that is destroyed asks for no other device', async () => {
  const asked = vi.spyOn(GPUAdapter.prototype, 'requestDevice');
  const player = kept(new DotLottieWebGPU({ canvas: newCanvas(), src: shades }));
  await loaded(player);
  expect(asked).toHaveBeenCalledTimes(1);
  const device = (await asked.mock.results[0]?.value) as GPUDevice;
  player.destroy();
  expect((await device.lost).reason).toBe('destroyed');
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(asked).toHaveBeenCalledTimes(1);
});

test.skipIf(!hasGpu)('an animation goes on from its frame when the device is lost', async () => {
  const devices = watchDevices();
  const canvas = newCanvas();
  const player = kept(new DotLottieWebGPU({ autoplay: true, canvas, loop: true, src: fixture('none') }));
  await loaded(player);
  await becomes(canvas, GREEN, [0.7, 0.8]);
  player.pause();
  player.setFrame(2);
  expect(player.currentFrame).toBe(2);

  const onLoad = vi.fn();
  player.addEventListener('load', onLoad);
  await loseLast(devices);
  await vi.waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1), { timeout: 5000 });
  expect([player.isPaused, player.currentFrame]).toEqual([true, 2]);

  player.play();
  await loseLast(devices);
  await vi.waitFor(() => expect(onLoad).toHaveBeenCalledTimes(2), { timeout: 5000 });
  expect(player.isPlaying).toBe(true);
  await becomes(canvas, GREEN, [0.7, 0.8]);
});

test.skipIf(!hasGpu)('a mistake in a shader is told in the console, once and by its name', async () => {
  const told = vi.spyOn(console, 'info').mockImplementation(() => {});
  const error = vi.spyOn(console, 'error');
  const canvas = newCanvas();
  const player = kept(new DotLottieWebGPU({ canvas, src: fixture('mistaken') }));

  await vi.waitFor(() => expect(told).toHaveBeenCalled(), { timeout: 8000 });
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(told).toHaveBeenCalledTimes(1);
  expect(told.mock.calls[0]?.[1]).toContain('green.wgsl');
  expect(error).not.toHaveBeenCalled();
  expect(player.isScriptRunning).toBe(true);
});
