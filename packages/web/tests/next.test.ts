import { afterEach, describe, expect, test, vi } from 'vitest';

import { DotLottie, type PlayerEvent } from '../src/next';
import wasmUrl from '../src/next/core/dotlottie-player.wasm?url';

import { createCanvas, sleep } from './test-utils';

DotLottie.setWasmUrl(wasmUrl);

const src = new URL('../../../fixtures/test.lottie', import.meta.url).href;
// Balls that bounce: one at the start, one more for each press of the pointer.
const scriptSrc = new URL('../../../fixtures/script.lottie', import.meta.url).href;
// A game: tanks, each a pile of sprites, that a script drives; a press starts it.
const gameSrc = new URL('../../../fixtures/treads.lottie', import.meta.url).href;

describe('DotLottie (next)', () => {
  let canvas: HTMLCanvasElement;
  let player: DotLottie | undefined;

  const isDrawn = (): boolean => {
    const context = canvas.getContext('2d') as CanvasRenderingContext2D;

    return context.getImageData(0, 0, canvas.width, canvas.height).data.some((channel) => channel !== 0);
  };

  afterEach(() => {
    player?.destroy();
    player = undefined;
    canvas.remove();
  });

  test('loads a dotLottie, plays it and draws it', async () => {
    canvas = createCanvas();
    player = new DotLottie({ canvas, src });

    await player.ready;

    expect(player.isLoaded).toBe(true);
    expect(player.duration).toBeGreaterThan(0);
    expect(player.animations.length).toBeGreaterThan(0);
    await vi.waitFor(() => expect(player?.currentTime).toBeGreaterThan(0));
    expect(isDrawn()).toBe(true);

    player.pause();
    expect(player.isPlaying).toBe(false);
    player.seek(0);
    expect(player.currentTime).toBe(0);
  });

  test('says so when a file does not load', async () => {
    canvas = createCanvas();
    const errors: PlayerEvent[] = [];

    player = new DotLottie({ canvas, data: 'not a lottie' });
    player.addEventListener('loadError', (event) => errors.push(event));

    await expect(player.ready).rejects.toThrow();
    expect(errors).toHaveLength(1);
    expect(player.isLoaded).toBe(false);
  });

  test('runs the script a dotLottie carries, tells it of the pointer and hears what it says', async () => {
    canvas = createCanvas();
    const said: PlayerEvent[] = [];

    player = new DotLottie({ canvas, src: scriptSrc, values: { seed: 7 } });
    player.addEventListener('emit', (event) => said.push(event));
    player.addEventListener('log', (event) => said.push(event));

    await player.ready;

    expect(player.scripts).toEqual(['bounce']);
    expect(player.isScripted).toBe(true);
    expect(player.scriptError).toBeUndefined();
    await vi.waitFor(() => expect(said).toContainEqual({ type: 'emit', name: 'balls', value: 1 }));
    expect(said.some((event) => event.type === 'log')).toBe(true);
    expect(isDrawn()).toBe(true);

    const rect = canvas.getBoundingClientRect();
    const at = { clientX: rect.left + 50, clientY: rect.top + 50, button: 0, bubbles: true };

    canvas.dispatchEvent(new PointerEvent('pointerdown', at));
    // The script is asked once a frame what went down.
    await sleep(100);
    canvas.dispatchEvent(new PointerEvent('pointerup', at));

    await vi.waitFor(() => expect(said).toContainEqual({ type: 'emit', name: 'balls', value: 2 }));

    player.stopScript();
    expect(player.isScripted).toBe(false);
  });

  test('plays a game that is one dotLottie', async () => {
    canvas = createCanvas();
    const said: PlayerEvent[] = [];

    player = new DotLottie({ canvas, src: gameSrc, values: { seed: 3 } });
    player.addEventListener('emit', (event) => said.push(event));
    player.addEventListener('scriptStopped', (event) => said.push(event));

    await player.ready;

    expect(player.animations).toHaveLength(23);
    expect(player.scripts).toEqual(['treads']);
    expect(player.isScripted).toBe(true);
    expect(player.size).toEqual({ width: 960, height: 640 });

    const rect = canvas.getBoundingClientRect();
    const at = { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2, button: 0, bubbles: true };

    // Its title waits for a press, then the first wave is called. A press that is over before the next frame
    // is one the script still hears.
    canvas.dispatchEvent(new PointerEvent('pointerdown', at));
    window.dispatchEvent(new PointerEvent('pointerup', at));

    await vi.waitFor(() => expect(said).toContainEqual({ type: 'emit', name: 'start', value: 1 }));
    await vi.waitFor(() => expect(said).toContainEqual({ type: 'emit', name: 'wave', value: 1 }));
    expect(player.scriptError).toBeUndefined();
    expect(said.some((event) => event.type === 'scriptStopped')).toBe(false);
    expect(isDrawn()).toBe(true);
  });
});
