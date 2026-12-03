import { expect, test, vi } from 'vitest';

import { DotLottieWorker } from '../src/worker/dotlottie';
import type { AnyRpcRequest } from '../src/worker/types';

const { workerMessages } = vi.hoisted(() => ({ workerMessages: [] as AnyRpcRequest[][] }));

vi.mock('../src/worker/dotlottie.worker?worker&inline', () => ({
  default: class {
    private readonly _messages: AnyRpcRequest[] = [];

    public constructor() {
      workerMessages.push(this._messages);
    }

    public addEventListener(): void {}

    public postMessage(message: AnyRpcRequest): void {
      this._messages.push(structuredClone(message));
    }
  },
}));

test('registers fonts on existing and future workers', async () => {
  const wasmUrl = 'https://example.com/dotlottie-player.wasm';
  const fontName = 'Example Sans';
  const fontSource = new Uint8Array([1, 2, 3]);
  const replacement = 'https://example.com/replacement.woff2';

  DotLottieWorker.setWasmUrl(wasmUrl);
  expect(await DotLottieWorker.registerFont(fontName, fontSource)).toBe(true);
  expect(workerMessages).toHaveLength(0);

  fontSource.fill(0);

  new DotLottieWorker({ workerId: 'first' });
  new DotLottieWorker({ workerId: 'second' });
  new DotLottieWorker({ workerId: 'first' });

  const wasm = expect.objectContaining({ method: 'setWasmUrl', params: { url: wasmUrl } });
  const initialFont = expect.objectContaining({
    method: 'registerFont',
    params: { fontName, fontSource: new Uint8Array([1, 2, 3]) },
  });

  expect(workerMessages).toEqual([
    [wasm, initialFont],
    [wasm, initialFont],
  ]);

  expect(await DotLottieWorker.registerFont(fontName, replacement)).toBe(true);
  new DotLottieWorker({ workerId: 'third' });

  const updatedFont = expect.objectContaining({
    method: 'registerFont',
    params: { fontName, fontSource: replacement },
  });

  expect(workerMessages).toEqual([
    [wasm, initialFont, updatedFont],
    [wasm, initialFont, updatedFont],
    [wasm, updatedFont],
  ]);
});
