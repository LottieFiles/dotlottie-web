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
// A card of six colours, each a slot, and five themes that recolour it.
const themesSrc = new URL('../../../fixtures/themes.lottie', import.meta.url).href;
// Three shapes to pick from: hovering one plays it, and picking the star is right.
const machineSrc = new URL('../../../fixtures/sm.lottie', import.meta.url).href;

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
    expect(player.renderer).toBe('software');
    expect(player.duration).toBeGreaterThan(0);
    expect(player.animations.length).toBeGreaterThan(0);
    await vi.waitFor(() => expect(player?.currentTime).toBeGreaterThan(0));
    expect(isDrawn()).toBe(true);

    player.pause();
    expect(player.isPlaying).toBe(false);
    player.seek(0);
    expect(player.currentTime).toBe(0);
  });

  test('draws on the GPU when asked to, and in memory where it cannot', async () => {
    canvas = createCanvas();
    player = new DotLottie({ canvas, src, renderer: 'webgpu' });

    await player.ready;

    expect(['software', 'webgpu']).toContain(player.renderer);
    await vi.waitFor(() => expect(player?.currentTime).toBeGreaterThan(0));
    // A WebGPU canvas holds a frame only until the page shows it: it is read in the frame it was drawn in.
    const isShown = await new Promise<boolean>((resolve) => {
      requestAnimationFrame(() => {
        const copy = document.createElement('canvas');

        copy.width = canvas.width;
        copy.height = canvas.height;
        const context = copy.getContext('2d') as CanvasRenderingContext2D;

        context.drawImage(canvas, 0, 0);
        resolve(context.getImageData(0, 0, copy.width, copy.height).data.some((channel) => channel !== 0));
      });
    });

    expect(isShown).toBe(true);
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

  test('makes the sounds a script plays heard', async () => {
    const start = AudioBufferSourceNode.prototype.start;
    let loudest = 0;

    // What the player hands the page to play, by the loudest sample of it.
    AudioBufferSourceNode.prototype.start = function heard(...args: Parameters<typeof start>): void {
      const samples = this.buffer?.getChannelData(0) ?? [];

      for (const sample of samples) loudest = Math.max(loudest, Math.abs(sample));
      start.apply(this, args);
    };

    try {
      canvas = createCanvas();
      player = new DotLottie({ canvas, src: gameSrc, values: { seed: 3 } });

      await player.ready;

      const rect = canvas.getBoundingClientRect();
      const at = { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2, button: 0, bubbles: true };

      // The game calls its first wave with a sound.
      canvas.dispatchEvent(new PointerEvent('pointerdown', at));
      window.dispatchEvent(new PointerEvent('pointerup', at));

      await vi.waitFor(() => expect(loudest).toBeGreaterThan(0.05), { timeout: 5000 });
    } finally {
      AudioBufferSourceNode.prototype.start = start;
    }
  });

  test('shows a theme of the file, and its own look again', async () => {
    canvas = createCanvas();
    player = new DotLottie({ canvas, src: themesSrc, autoplay: false });

    await player.ready;

    expect(player.themes).toEqual(['night', 'forest', 'sunset', 'candy', 'mono']);
    expect(player.slots.sort()).toEqual(['accent', 'accent2', 'background', 'ink', 'muted', 'surface']);

    // The middle of the left edge is the background, which every theme colours.
    const edge = (): number[] => {
      const context = canvas.getContext('2d') as CanvasRenderingContext2D;

      return [...context.getImageData(2, Math.floor(canvas.height / 2), 1, 1).data.slice(0, 3)];
    };

    await vi.waitFor(() => expect(edge()).toEqual([0xee, 0xf1, 0xf6]));
    player.setTheme('forest');
    await vi.waitFor(() => expect(edge()).toEqual([0x0e, 0x2a, 0x22]));
    player.setTheme('candy');
    await vi.waitFor(() => expect(edge()).toEqual([0xf3, 0xe3, 0xff]));
    player.resetTheme();
    await vi.waitFor(() => expect(edge()).toEqual([0xee, 0xf1, 0xf6]));
  });

  test('runs a state machine the pointer drives', async () => {
    canvas = createCanvas();
    const entered: string[] = [];

    player = new DotLottie({ canvas, src: machineSrc, stateMachineId: 'StateMachine1' });
    player.addEventListener('stateEntered', (event) => entered.push(event.name));

    await player.ready;

    expect(player.stateMachines).toEqual(['StateMachine1']);

    const rect = canvas.getBoundingClientRect();
    // The star is the shape in the middle.
    const at = { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2, button: 0, bubbles: true };

    // A shape is under the pointer once a frame has drawn it.
    await sleep(200);
    canvas.dispatchEvent(new PointerEvent('pointerenter', at));
    canvas.dispatchEvent(new PointerEvent('pointermove', at));
    await vi.waitFor(() => expect(player?.currentState).toBe('star H'));

    canvas.dispatchEvent(new PointerEvent('pointerdown', at));
    window.dispatchEvent(new PointerEvent('pointerup', at));
    await vi.waitFor(() => expect(player?.currentState).toBe('correct'), { timeout: 5000 });
    expect(entered).toEqual(['GLOBAL STATE', 'star H', 'Star C', 'correct']);
  });
});
