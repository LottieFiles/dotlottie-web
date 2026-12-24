import { afterEach, describe, expect, test, vi } from 'vitest';

import { DotLottie, DotLottieWorker } from '../src';

import { createCanvas } from './test-utils';

// Has a job color each quarter of the stage and a worker compute, see `works.c`.
const src = new URL('./fixtures/scripts/works.lottie', import.meta.url).href;
const threadsUrl = new URL('../src/core/dotlottie.script-threads.js', import.meta.url).href;
const wasmUrl = new URL('../src/core/dotlottie-player.wasm', import.meta.url).href;

DotLottie.setWasmUrl(wasmUrl);
DotLottieWorker.setWasmUrl(wasmUrl);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Plays the script until its worker answered some times, and gives the addresses of what the page started. */
async function play(Player: typeof DotLottie | typeof DotLottieWorker): Promise<string[]> {
  const started: string[] = [];

  vi.stubGlobal(
    'Worker',
    class extends Worker {
      public constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        started.push(`${url}`);
      }
    },
  );

  const canvas = createCanvas();
  const player = new Player({ canvas, src, workerId: 'script-threads' });
  const failed = vi.fn();

  player.addEventListener('scriptError', failed);

  try {
    await vi.waitFor(async () => expect(await player.scriptInput('answered')).toBeGreaterThan(2), { timeout: 9000 });
    expect(failed).not.toHaveBeenCalled();

    const shown = document.createElement('canvas');

    shown.width = canvas.width;
    shown.height = canvas.height;
    const context = shown.getContext('2d') as CanvasRenderingContext2D;

    await vi.waitFor(() => {
      context.drawImage(canvas, 0, 0);
      for (const nth of [0, 1, 2, 3]) {
        const at = context.getImageData(((nth + 0.5) * shown.width) / 4, shown.height / 2, 1, 1);

        expect([...at.data]).toEqual([0, 255, 0, 255]);
      }
    });
  } finally {
    await player.destroy();
    canvas.remove();
  }

  return started;
}

describe('threads of scripts', () => {
  test.each([
    ['DotLottie', DotLottie],
    ['DotLottieWorker', DotLottieWorker],
  ])('do the jobs and what is for workers in %s', async (_name, Player) => {
    const started = await play(Player);

    // Those of DotLottieWorker are started by its own worker, which is all that the page sees.
    expect(started.length).toBeGreaterThan(0);
    if (Player === DotLottie) expect(started.every((url) => url.startsWith('blob:'))).toBe(true);
  });

  test('refuses what is no number of threads and no address', () => {
    for (const Player of [DotLottie, DotLottieWorker]) {
      for (const count of [0, -1, 1.5, NaN, '2' as unknown as number]) {
        expect(() => Player.setScriptThreads(count)).toThrow(TypeError);
      }
      for (const url of ['', '  ', undefined as unknown as string]) {
        expect(() => Player.setScriptThreadsUrl(url)).toThrow(TypeError);
      }
    }
  });

  test('of DotLottie and of DotLottieWorker are set apart', async () => {
    const posts = vi.spyOn(Worker.prototype, 'postMessage');
    const settings = (): unknown[] =>
      posts.mock.calls
        .map(([message]) => message as { method: string; params: unknown })
        .filter(({ method }) => method === 'setScriptThreads')
        .map(({ params }) => params);

    DotLottie.setScriptThreadsUrl('/of-the-page.js');
    let player = new DotLottieWorker({ canvas: createCanvas(), src, workerId: 'apart-1' });

    await vi.waitFor(async () => expect(await player.scriptInput('answered')).toBeGreaterThan(0), { timeout: 9000 });
    await player.destroy();
    expect(settings()).toEqual([]);

    DotLottie.setScriptThreadsUrl(threadsUrl);
    DotLottieWorker.setScriptThreads(1);
    player = new DotLottieWorker({ canvas: createCanvas(), src, workerId: 'apart-2' });
    await player.destroy();
    expect(settings()).not.toEqual([]);
    for (const params of settings()) expect(params).toEqual({ count: 1 });
  });

  test('come from the address that is set, and are no more than that', async () => {
    DotLottie.setScriptThreadsUrl(threadsUrl);
    DotLottie.setScriptThreads(2);
    const started = await play(DotLottie);

    expect(started).toHaveLength(1);
    expect(started[0]).toContain('dotlottie.script-threads.js');
  });

  test('in DotLottieWorker are told the same, with a full address', async () => {
    const posts = vi.spyOn(Worker.prototype, 'postMessage');

    // As a page would write it.
    DotLottieWorker.setScriptThreadsUrl(new URL(threadsUrl).pathname);
    DotLottieWorker.setScriptThreads(3);
    const player = new DotLottieWorker({ canvas: createCanvas(), src, workerId: 'told-of-threads' });

    await vi.waitFor(async () => expect(await player.scriptInput('answered')).toBeGreaterThan(0), { timeout: 9000 });

    const sent = posts.mock.calls.map(([message]) => message as { method: string; params: unknown });
    const settings = sent.filter(({ method }) => method === 'setScriptThreads');

    expect(settings[settings.length - 1]?.params).toEqual({
      count: 3,
      url: threadsUrl,
    });
    await player.destroy();
  });
});
