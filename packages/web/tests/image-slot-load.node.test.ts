import { Buffer } from 'node:buffer';

import { afterEach, expect, test, vi } from 'vitest';

import { DotLottie } from '../src/dotlottie';

const canvas = { width: 48, height: 48 };
const logoUrl = 'https://example.test/logo.png';
const logoBytes = Uint8Array.from([1, 2, 3, 4]);
const replacementAnimation = '{"v":"5.7.0","fr":30,"ip":0,"op":30,"w":48,"h":48,"layers":[]}';

type SlotWrite = { slotId: string; src: string };

afterEach(() => {
  vi.unstubAllGlobals();
});

function deferredResponse(): {
  promise: Promise<Response>;
  resolve: (response: Response) => void;
} {
  const pending = Promise.withResolvers<Response>();

  return { promise: pending.promise, resolve: pending.resolve };
}

function logoResponse(): Response {
  return new Response(new Blob([logoBytes], { type: 'image/png' }));
}

function installDeferredImageFetch(): ReturnType<typeof deferredResponse> {
  const image = deferredResponse();

  // Node has no FileReader. The player converts a fetched blob with one, so the harness supplies it.
  vi.stubGlobal(
    'FileReader',
    class {
      public result: string | null = null;

      public onload: (() => void) | null = null;

      public onerror: (() => void) | null = null;

      public readAsDataURL(blob: Blob): void {
        blob
          .arrayBuffer()
          .then((buffer) => {
            const type = blob.type || 'application/octet-stream';

            this.result = `data:${type};base64,${Buffer.from(buffer).toString('base64')}`;
            this.onload?.();
          })
          .catch(() => {
            this.onerror?.();
          });
      }
    },
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(() => image.promise),
  );

  return image;
}

class SimulatedDotLottie extends DotLottie {
  public readonly slotWrites: SlotWrite[] = [];

  protected override _initWasm(): Promise<void> {
    return Promise.resolve();
  }

  protected override _createCore(): ReturnType<DotLottie['_createCore']> {
    const writes = this.slotWrites;
    const methods: Record<string, (...args: unknown[]) => unknown> = {
      load_animation: () => true,
      poll_event: () => null,
      set_image_slot: (slotId: unknown, src: unknown) => {
        writes.push({ slotId: String(slotId), src: String(src) });

        return true;
      },
      // CoreStatus.Idle. Anything other than Playing (1) keeps the animation loop stopped.
      status: () => 0,
    };

    return new Proxy(methods, {
      get(target, property) {
        if (typeof property === 'string' && property in target) return target[property];

        return () => undefined;
      },
    }) as unknown as ReturnType<DotLottie['_createCore']>;
  }
}

async function createPlayer(): Promise<SimulatedDotLottie> {
  const player = new SimulatedDotLottie({ canvas });

  await new Promise<void>((resolve) => {
    player.addEventListener('ready', () => resolve());
  });

  return player;
}

test('a pending image download does not apply after a newer animation load', async () => {
  const image = installDeferredImageFetch();
  const player = await createPlayer();

  try {
    const applied = player.setImageSlot('logo', logoUrl);

    player.load({ data: replacementAnimation });
    image.resolve(logoResponse());

    await expect(applied).resolves.toBe(false);
    expect(player.slotWrites).toEqual([]);
  } finally {
    player.destroy();
  }
});

test('an image download still applies when the animation is not replaced', async () => {
  const image = installDeferredImageFetch();
  const player = await createPlayer();
  const expectedSrc = `data:image/png;base64,${Buffer.from(logoBytes).toString('base64')}`;

  try {
    const applied = player.setImageSlot('logo', logoUrl);

    image.resolve(logoResponse());

    await expect(applied).resolves.toBe(true);
    expect(player.slotWrites).toEqual([{ slotId: 'logo', src: expectedSrc }]);
  } finally {
    player.destroy();
  }
});
