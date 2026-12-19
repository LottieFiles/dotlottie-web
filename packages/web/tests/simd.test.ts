import { afterEach, describe, expect, test, vi } from 'vitest';

import { DotLottie as DotLottieClass, DotLottieWorker as DotLottieWorkerClass, isWasmSimdSupported } from '../src';

import { createCanvas } from './test-utils';

// Shipped next to dotlottie-player.wasm and loaded through the same JS glue.
const simdWasmUrl = new URL('../src/core/dotlottie-player.simd.wasm', import.meta.url).href;
const src = new URL('../../../fixtures/test.lottie', import.meta.url).href;

DotLottieClass.setWasmUrl(simdWasmUrl);
DotLottieWorkerClass.setWasmUrl(simdWasmUrl);

test('isWasmSimdSupported() is exported and true in the test browser', () => {
  expect(isWasmSimdSupported()).toBe(true);
});

describe.each([
  { DotLottie: DotLottieClass, name: 'DotLottie' },
  { DotLottie: DotLottieWorkerClass, name: 'DotLottieWorker' },
])('$name with the SIMD build', ({ DotLottie }) => {
  let canvas: HTMLCanvasElement;
  let dotLottie: DotLottieClass | DotLottieWorkerClass;

  afterEach(() => {
    dotLottie.destroy();
    canvas.remove();
  });

  test('loads and renders frames', async () => {
    canvas = createCanvas();

    const onFrame = vi.fn();
    const onLoadError = vi.fn();

    dotLottie = new DotLottie({ canvas, src, autoplay: true });
    dotLottie.addEventListener('frame', onFrame);
    dotLottie.addEventListener('loadError', onLoadError);

    await vi.waitFor(() => expect(onFrame).toHaveBeenCalled(), { timeout: 5000 });

    expect(onLoadError).not.toHaveBeenCalled();

    if (DotLottie === DotLottieClass) {
      const pixels = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data;

      expect(pixels?.some((value) => value !== 0)).toBe(true);
    }
  });
});
