import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { DotLottie, DotLottieWorker } from '../src';

import { addWasmCSPPolicy, createCanvas, sleep } from './test-utils';

// What it does by which key is in `sings.c`.
const src = new URL('./fixtures/scripts/sings.lottie', import.meta.url).href;
const wasmUrl = new URL('../src/core/dotlottie-player.wasm', import.meta.url).href;

DotLottie.setWasmUrl(wasmUrl);
DotLottieWorker.setWasmUrl(wasmUrl);

let cleanupWasmCSPPolicy: () => void;
let listener: AnalyserNode | null = null;
const { connect } = AudioNode.prototype;

beforeAll(() => {
  cleanupWasmCSPPolicy = addWasmCSPPolicy();
  // Hears all that is given to the speakers.
  AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]): never {
    if (args[0] instanceof AudioDestinationNode) {
      listener ??= new AnalyserNode(this.context, { fftSize: 2048 });
      (connect as (to: AudioNode) => AudioNode).call(this, listener);
    }

    return (connect as (...given: unknown[]) => never).apply(this, args);
  } as typeof connect;
});

afterAll(() => {
  AudioNode.prototype.connect = connect;
  cleanupWasmCSPPolicy();
});

/** The loudest of the last 40 milliseconds, and whether nothing in them differs. */
function heard(): { isEven: boolean; loudest: number } {
  if (!listener || listener.context.state !== 'running') return { isEven: true, loudest: 0 };

  const samples = new Float32Array(listener.fftSize);

  listener.getFloatTimeDomainData(samples);
  const sizes = samples.map(Math.abs);

  return { isEven: Math.max(...samples) - Math.min(...samples) < 1e-3, loudest: Math.max(...sizes) };
}

/** Waits until all that is heard is a sound of that size. */
async function hears(size: number): Promise<void> {
  await vi.waitFor(
    () => {
      const { isEven, loudest } = heard();

      expect(loudest).toBeCloseTo(size, 2);
      expect(isEven).toBe(true);
    },
    { interval: 10, timeout: 2000 },
  );
}

function colorOf(canvas: HTMLCanvasElement): string {
  const copy = document.createElement('canvas');
  copy.width = 10;
  copy.height = 10;
  const context = copy.getContext('2d') as CanvasRenderingContext2D;

  context.drawImage(canvas, 0, 0, 10, 10);
  const [r, g, b] = context.getImageData(5, 5, 1, 1).data;

  return [r && 'red', g && 'green', b && 'blue'].filter(Boolean).join('+');
}

describe.each([
  { Player: DotLottie, name: 'DotLottie' },
  { Player: DotLottieWorker, name: 'DotLottieWorker' },
])('sounds of scripts in $name', ({ Player }) => {
  let canvas: HTMLCanvasElement;
  let player: DotLottie | DotLottieWorker;

  const becomes = (color: string): Promise<void> =>
    vi.waitFor(() => expect(colorOf(canvas)).toBe(color), { interval: 10, timeout: 2000 });

  beforeEach(async () => {
    canvas = createCanvas();
    player = new Player({ canvas, src });
    await vi.waitFor(() => expect(player.isScriptRunning).toBe(true), { timeout: 5000 });
    await becomes('red');
    await userEvent.click(canvas);
  });

  afterEach(async () => {
    await player.destroy();
    canvas.remove();
    await hears(0);
  });

  test('plays, pauses, goes on, gets softer and stops', async () => {
    await hears(0);
    await userEvent.keyboard('1');
    await hears(0.5);
    await becomes('green');
    await userEvent.keyboard('2');
    await hears(0);
    await becomes('green');
    await userEvent.keyboard('3');
    await hears(0.5);
    await userEvent.keyboard('4');
    await hears(0.25);
    await userEvent.keyboard('5');
    await hears(0);
    await becomes('red');
  });

  test('plays an MP3 of the file in the place of another sound', async () => {
    await userEvent.keyboard('1');
    await hears(0.5);
    await userEvent.keyboard('6');
    await vi.waitFor(() => expect(heard().isEven).toBe(false), { timeout: 2000 });
    // Waves of 0.5 over and over, without a gap.
    for (let nth = 0; nth < 20; nth += 1) {
      await sleep(15);
      expect(heard().loudest).toBeGreaterThan(0.4);
      expect(heard().loudest).toBeLessThan(0.6);
    }
    await userEvent.keyboard('1');
    await hears(0.5);
  });

  test('is as loud as the player', async () => {
    await userEvent.keyboard('1');
    await player.setVolume(0.5);
    await hears(0.25);
    await player.setVolume(0);
    await hears(0);
    // Muted, it plays all the same.
    await becomes('green');
    await player.setVolume(1);
    await hears(0.5);
  });

  test('is silent while the script is frozen, and once it is gone', async () => {
    await userEvent.keyboard('1');
    await hears(0.5);
    await player.freeze();
    await hears(0);
    await sleep(400);
    await player.unfreeze();
    await hears(0.5);
    await player.unloadScript();
    await hears(0);

    // Another has none of its sounds, and can have its own.
    await player.loadScript('sings');
    await userEvent.click(canvas);
    await userEvent.keyboard('6');
    await vi.waitFor(() => expect(heard().isEven).toBe(false), { timeout: 2000 });
  });
});
