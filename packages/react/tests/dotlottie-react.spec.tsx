import { DotLottie, DotLottieWorker } from '@lottiefiles/dotlottie-web';
import { userEvent } from '@testing-library/user-event';
import type React from 'react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { ComponentRenderOptions, RenderResult } from 'vitest-browser-react';
import { cleanup, render as vitestRender } from 'vitest-browser-react';

import { DotLottieReact, DotLottieWorkerReact } from '../src';

// eslint-disable-next-line node/no-unsupported-features/node-builtins
const dotLottieSrc = new URL('../../../fixtures/test.lottie', import.meta.url).href;
// eslint-disable-next-line node/no-unsupported-features/node-builtins
const lottieSrc = new URL('../../../fixtures/test.json', import.meta.url).href;
// eslint-disable-next-line node/no-unsupported-features/node-builtins
const smSrc = new URL('../../../fixtures/sm.lottie', import.meta.url).href;
// eslint-disable-next-line no-secrets/no-secrets
const multiSrc = 'https://lottie.host/294b684d-d6b4-4116-ab35-85ef566d4379/VkGHcqcMUI.lottie';

const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <>{children}</>;
};

const render = (ui: React.ReactNode, options?: ComponentRenderOptions): Promise<RenderResult> =>
  vitestRender(ui, { wrapper: Wrapper, ...options });

describe.each([
  { component: DotLottieReact, instanceType: DotLottie },
  { component: DotLottieWorkerReact, instanceType: DotLottieWorker },
])('$component.name', ({ component: Component, instanceType }) => {
  afterEach(() => {
    cleanup();
  });

  test('basic', async () => {
    const onLoad = vi.fn();
    const onDestroy = vi.fn();
    const onComplete = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { container, unmount } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    expect(container).toMatchSnapshot();

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    expect(dotLottie).toBeInstanceOf(instanceType);

    dotLottie?.addEventListener('load', onLoad);
    dotLottie?.addEventListener('destroy', onDestroy);
    dotLottie?.addEventListener('complete', onComplete);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    await vi.waitFor(
      () => {
        expect(onComplete).toHaveBeenCalledTimes(1);
      },
      { timeout: dotLottie?.duration * 1000 + 100 },
    );

    unmount();

    await vi.waitFor(() => {
      expect(onDestroy).toHaveBeenCalledTimes(1);
    });
  });

  test('does not reload the initial src after creating the player', async () => {
    const load = vi.spyOn(instanceType.prototype, 'load');
    const dotLottieRefCallback = vi.fn();

    try {
      const { unmount } = await render(<Component src={dotLottieSrc} dotLottieRefCallback={dotLottieRefCallback} />);

      await vi.waitFor(() => {
        expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
      });

      expect(load).not.toHaveBeenCalled();
      unmount();
    } finally {
      load.mockRestore();
    }
  });

  test('supports React StrictMode: one instance, controllable, destroyed on real unmount', async () => {
    const dotLottieRefCallback = vi.fn();
    const onDestroy = vi.fn();

    // Render WITHOUT this file's `render` helper: vitest-browser-react's `wrapper`
    // option defers StrictMode's ref double-invoke indefinitely, and the double-invoke
    // must actually happen for this test to guard the regression.
    const { unmount } = await vitestRender(
      <StrictMode>
        <Component src={dotLottieSrc} autoplay loop dotLottieRefCallback={dotLottieRefCallback} />
      </StrictMode>,
    );

    // Wait for StrictMode's detach signal (ref callback invoked with null) so the
    // one-instance assertion below cannot pass trivially before the double-invoke ran.
    // Boolean asserts avoid serializing DotLottie instances into failure diffs, which
    // exceeds vitest's websocket message limit.
    await vi.waitFor(
      () => {
        expect(dotLottieRefCallback.mock.calls.some((call) => call[0] === null)).toBe(true);
      },
      { timeout: 5000 },
    );
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });

    // Every non-null callback value must be the same instance: only one is ever created.
    const instances = new Set(dotLottieRefCallback.mock.calls.map((call) => call[0]).filter(Boolean));

    expect(instances.size).toBe(1);

    const dotLottie = [...instances][0];

    // The latest callback value is the live instance, not null (#893).
    expect(dotLottieRefCallback.mock.calls.at(-1)?.[0] === dotLottie).toBe(true);

    await vi.waitFor(
      () => {
        expect(dotLottie.isLoaded).toBe(true);
      },
      { timeout: 5000 },
    );

    await vi.waitFor(
      () => {
        expect(dotLottie.isPlaying).toBe(true);
      },
      { timeout: 5000 },
    );

    await dotLottie.pause();

    await vi.waitFor(() => {
      expect(dotLottie.isPlaying).toBe(false);
    });

    dotLottie.addEventListener('destroy', onDestroy);

    unmount();

    await vi.waitFor(() => {
      expect(onDestroy).toHaveBeenCalledTimes(1);
    });
  }, 30000);

  test('calls dotLottie.setLoop when loop prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    const setLoop = vi.spyOn(dotLottie, 'setLoop');

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    expect(dotLottie?.loop).toBe(false);

    rerender(<Component src={dotLottieSrc} autoplay loop dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setLoop).toHaveBeenCalledTimes(1);
    });

    expect(setLoop).toHaveBeenCalledWith(true);

    await vi.waitFor(() => {
      expect(dotLottie?.loop).toBe(true);
    });

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setLoop).toHaveBeenCalledTimes(2);
    });

    expect(setLoop).toHaveBeenCalledWith(false);

    await vi.waitFor(() => {
      expect(dotLottie?.loop).toBe(false);
    });
  });

  test('calls dotLottie.setLoopCount when loopCount prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay loop dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const setLoopCount = vi.spyOn(dotLottie, 'setLoopCount');

    rerender(<Component src={dotLottieSrc} autoplay loop loopCount={2} dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setLoopCount).toHaveBeenCalledTimes(1);
    });

    expect(setLoopCount).toHaveBeenCalledWith(2);

    rerender(<Component src={dotLottieSrc} autoplay loop dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setLoopCount).toHaveBeenCalledTimes(2);
    });

    expect(setLoopCount).toHaveBeenCalledWith(0);
  });

  test('calls dotLottie.setSpeed when speed prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const setSpeed = vi.spyOn(dotLottie, 'setSpeed');

    expect(dotLottie?.speed).toBe(1);

    rerender(<Component src={dotLottieSrc} autoplay speed={2} dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setSpeed).toHaveBeenCalledTimes(1);
    });

    expect(setSpeed).toHaveBeenCalledWith(2);

    await vi.waitFor(() => {
      expect(dotLottie?.speed).toBe(2);
    });

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setSpeed).toHaveBeenCalledTimes(2);
    });

    expect(setSpeed).toHaveBeenCalledWith(1);

    await vi.waitFor(() => {
      expect(dotLottie?.speed).toBe(1);
    });
  });

  test('applies prop changes made before the animation has loaded', async () => {
    const dotLottieRefCallback = vi.fn();
    const setLoopCount = vi.spyOn(instanceType.prototype, 'setLoopCount');

    const { rerender } = await render(<Component src={dotLottieSrc} dotLottieRefCallback={dotLottieRefCallback} />);

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    // Props change while the player is still loading, when the setters are no-ops.
    expect(dotLottie?.isLoaded).toBe(false);

    rerender(
      <Component
        src={dotLottieSrc}
        speed={2}
        loop
        mode="reverse"
        loopCount={3}
        segment={[5, 20]}
        useFrameInterpolation={false}
        backgroundColor="#ff0000ff"
        dotLottieRefCallback={dotLottieRefCallback}
      />,
    );

    await vi.waitFor(() => {
      expect(dotLottie?.isLoaded).toBe(true);
    });

    await vi.waitFor(() => {
      expect(dotLottie?.speed).toBe(2);
      expect(dotLottie?.loop).toBe(true);
      expect(dotLottie?.mode).toBe('reverse');
      expect(dotLottie?.segment).toEqual([5, 20]);
      expect(dotLottie?.useFrameInterpolation).toBe(false);
      expect(dotLottie?.backgroundColor).toBe('#ff0000ff');
    });

    expect(setLoopCount).toHaveBeenLastCalledWith(3);
    setLoopCount.mockRestore();
  });

  test('keeps imperative values across loadAnimation', { timeout: 30000 }, async () => {
    const dotLottieRefCallback = vi.fn();
    const onLoad = vi.fn();

    await render(
      <Component src={multiSrc} speed={1} loop mode="forward" dotLottieRefCallback={dotLottieRefCallback} />,
    );

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1), { timeout: 20000 });

    dotLottie?.setSpeed(3);
    dotLottie?.setLoop(false);
    dotLottie?.setMode('reverse');
    const nextId = dotLottie?.manifest?.animations.find(
      ({ id }: { id?: string }) => id !== dotLottie.activeAnimationId,
    )?.id;

    expect(nextId).toBeDefined();
    dotLottie?.loadAnimation(nextId ?? '');

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(2);
    });

    expect(dotLottie?.speed).toBe(3);
    expect(dotLottie?.loop).toBe(false);
    expect(dotLottie?.mode).toBe('reverse');
  });

  test('applies the volume prop and its changes', async () => {
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} volume={0.5} dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    await vi.waitFor(() => {
      expect(dotLottie?.volume).toBe(0.5);
    });

    rerender(<Component src={dotLottieSrc} volume={0.2} dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(dotLottie?.volume).toBe(0.2);
    });

    rerender(<Component src={dotLottieSrc} dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(dotLottie?.volume).toBe(1);
    });
  });

  // The worker cannot take a resolver: functions do not cross the worker boundary.
  (instanceType === DotLottieWorker ? test.skip : test)('passes assetResolver to the player', async () => {
    // A raw JSON animation whose only layer references a non-embedded (`e: 0`) image,
    // so the resolver is the only way those bytes can arrive.
    const externalAssetAnimation = JSON.stringify({
      v: '5.7.4',
      fr: 30,
      ip: 0,
      op: 30,
      w: 100,
      h: 100,
      assets: [{ id: 'img0', w: 16, h: 16, u: 'images/', p: 'img_0.png', e: 0 }],
      layers: [
        {
          ddd: 0,
          ind: 1,
          ty: 2,
          nm: 'img',
          refId: 'img0',
          ks: {
            o: { a: 0, k: 100 },
            r: { a: 0, k: 0 },
            p: { a: 0, k: [50, 50, 0] },
            a: { a: 0, k: [8, 8, 0] },
            s: { a: 0, k: [500, 500, 100] },
          },
          ip: 0,
          op: 30,
          st: 0,
        },
      ],
    });
    const assetResolver = vi.fn(() => null);

    const { container } = await render(<Component data={externalAssetAnimation} assetResolver={assetResolver} />);

    await vi.waitFor(() => {
      expect(assetResolver).toHaveBeenCalledWith(expect.stringContaining('images/img_0.png'));
    });

    expect(container.querySelector('canvas')?.hasAttribute('assetresolver')).toBe(false);
  });

  test('calls dotLottie.setMode when mode prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const setMode = vi.spyOn(dotLottie, 'setMode');

    expect(dotLottie?.mode).toBe('forward');

    rerender(<Component src={dotLottieSrc} autoplay mode="reverse" dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setMode).toHaveBeenCalledTimes(1);
    });

    expect(setMode).toHaveBeenCalledWith('reverse');

    await vi.waitFor(() => {
      expect(dotLottie?.mode).toBe('reverse');
    });

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setMode).toHaveBeenCalledTimes(2);
    });

    expect(setMode).toHaveBeenCalledWith('forward');

    await vi.waitFor(() => {
      expect(dotLottie?.mode).toBe('forward');
    });
  });

  test('calls dotLottie.setUseFrameInterpolation when useFrameInterpolation prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    const setUseFrameInterpolation = vi.spyOn(dotLottie, 'setUseFrameInterpolation');

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    expect(dotLottie?.useFrameInterpolation).toBe(true);

    rerender(
      <Component
        src={dotLottieSrc}
        autoplay
        useFrameInterpolation={false}
        dotLottieRefCallback={dotLottieRefCallback}
      />,
    );

    await vi.waitFor(() => {
      expect(setUseFrameInterpolation).toHaveBeenCalledTimes(1);
    });

    expect(setUseFrameInterpolation).toHaveBeenCalledWith(false);

    await vi.waitFor(() => {
      expect(dotLottie?.useFrameInterpolation).toBe(false);
    });

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setUseFrameInterpolation).toHaveBeenCalledTimes(2);
    });

    expect(setUseFrameInterpolation).toHaveBeenCalledWith(true);

    await vi.waitFor(() => {
      expect(dotLottie?.useFrameInterpolation).toBe(true);
    });
  });

  test('calls dotLottie.setBackgroundColor when backgroundColor prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    const setBackgroundColor = vi.spyOn(dotLottie, 'setBackgroundColor');

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    expect(dotLottie?.backgroundColor).toBe('');

    rerender(
      <Component src={dotLottieSrc} autoplay backgroundColor="#00ff00ff" dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(setBackgroundColor).toHaveBeenCalledTimes(1);
    });

    expect(setBackgroundColor).toHaveBeenCalledWith('#00ff00ff');

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setBackgroundColor).toHaveBeenCalledTimes(2);
    });

    expect(dotLottie?.backgroundColor).toBe('');
  });

  test('calls dotLottie.setMarker when marker prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    const setMarker = vi.spyOn(dotLottie, 'setMarker');

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    expect(dotLottie?.marker).toBe('');

    rerender(<Component src={dotLottieSrc} autoplay marker="Marker_1" dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setMarker).toHaveBeenCalledTimes(1);
    });

    expect(setMarker).toHaveBeenCalledWith('Marker_1');

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setMarker).toHaveBeenCalledTimes(2);
    });

    expect(dotLottie?.marker).toBe('');
  });

  test('applies initial marker prop on mount, preserves it across src reload, and does not forward it to canvas', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { container, rerender } = await render(
      <Component src={dotLottieSrc} autoplay marker="Marker_1" dotLottieRefCallback={dotLottieRefCallback} />,
    );

    const canvas = container.querySelector('canvas');

    expect(canvas?.hasAttribute('marker')).toBe(false);

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    expect(dotLottie?.marker).toBe('Marker_1');

    const load = vi.spyOn(dotLottie, 'load');

    rerender(<Component src={lottieSrc} autoplay marker="Marker_1" dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledTimes(1);
    });

    expect(load).toHaveBeenCalledWith(expect.objectContaining({ marker: 'Marker_1', src: lottieSrc }));

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(2);
    });

    expect(dotLottie?.marker).toBe('Marker_1');
  });

  test('plays inside the marker range on a later mount and after a src reload', async () => {
    const collectFrames = async (
      dotLottie: DotLottie | DotLottieWorker,
      onFrames: (frames: number[]) => void,
    ): Promise<void> => {
      const frames: number[] = [];
      const onFrame = ({ currentFrame }: { currentFrame: number }): void => {
        frames.push(currentFrame);
      };

      dotLottie.addEventListener('frame', onFrame);
      await vi.waitFor(() => {
        expect(frames.length).toBeGreaterThan(5);
      });
      dotLottie.removeEventListener('frame', onFrame);
      onFrames(frames);
    };

    // The first player makes sure the wasm module is already loaded for the next mount.
    const first = vi.fn();

    await render(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={first} />);
    await vi.waitFor(
      () => {
        expect(first).toHaveBeenCalled();
      },
      { timeout: 5000 },
    );
    // keep the first player mounted

    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();
    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay loop marker="Marker_2" dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalled();
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0] as DotLottie | DotLottieWorker;

    dotLottie.addEventListener('load', onLoad);
    await vi.waitFor(
      () => {
        expect(onLoad).toHaveBeenCalledTimes(1);
      },
      { timeout: 5000 },
    );

    expect(dotLottie.marker).toBe('Marker_2');
    await collectFrames(dotLottie, (frames) => {
      expect(Math.min(...frames)).toBeGreaterThanOrEqual(10);
      expect(Math.max(...frames)).toBeLessThanOrEqual(20);
    });

    await rerender(
      <Component src={lottieSrc} autoplay loop marker="Marker_2" dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(
      () => {
        expect(onLoad).toHaveBeenCalledTimes(2);
      },
      { timeout: 5000 },
    );

    expect(dotLottie.marker).toBe('Marker_2');
    await collectFrames(dotLottie, (frames) => {
      expect(Math.min(...frames)).toBeGreaterThanOrEqual(10);
      expect(Math.max(...frames)).toBeLessThanOrEqual(20);
    });
  });

  test('calls dotLottie.setSegment & dotLottie.resetSegment when segment prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    const setSegment = vi.spyOn(dotLottie, 'setSegment');
    const resetSegment = vi.spyOn(dotLottie, 'resetSegment');

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    expect(dotLottie?.segment).toEqual([0, dotLottie.totalFrames - 1]);

    rerender(<Component src={dotLottieSrc} autoplay segment={[0, 10]} dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setSegment).toHaveBeenCalledTimes(1);
    });

    expect(setSegment).toHaveBeenCalledWith(0, 10);

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(resetSegment).toHaveBeenCalledTimes(1);
    });

    expect(dotLottie?.segment).toEqual([0, dotLottie.totalFrames - 1]);
  });

  test('re-applies themeData after src changes', async () => {
    const dotLottieRefCallback = vi.fn((instance: DotLottie | DotLottieWorker | null) => {
      if (instance) vi.spyOn(instance, 'setThemeData');
    });
    const themeData = JSON.stringify({ rules: [{ id: 'c0', type: 'Color', value: [1, 0, 1] }] });

    const { rerender } = await render(
      <Component src={lottieSrc} autoplay themeData={themeData} dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];
    const onLoad = vi.fn();

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(dotLottie?.isLoaded).toBe(true);
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    if (!dotLottie) {
      throw new Error('expected a player instance');
    }

    const setThemeData = vi.spyOn(dotLottie, 'setThemeData');

    await vi.waitFor(async () => {
      expect(await setThemeData.mock.results.at(-1)?.value).toBe(true);
    });
    setThemeData.mockClear();

    rerender(
      <Component src={dotLottieSrc} autoplay themeData={themeData} dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(2);
    });

    await vi.waitFor(async () => {
      expect(setThemeData).toHaveBeenCalledWith(themeData);
      expect(await setThemeData.mock.results.at(-1)?.value).toBe(true);
    });
  });

  test('preserves themeId when themeData is also provided on reload', async () => {
    const themedSrc = new URL('../../../fixtures/multi_themes.lottie', import.meta.url).href;
    const themeData = JSON.stringify({ rules: [{ id: 'c0', type: 'Color', value: [1, 0, 1] }] });
    const dotLottieRefCallback = vi.fn();
    const { rerender } = await render(
      <Component src={themedSrc} themeId="dark" themeData={themeData} dotLottieRefCallback={dotLottieRefCallback} />,
    );
    const instance = dotLottieRefCallback.mock.calls[0]?.[0];

    await vi.waitFor(() => {
      expect(instance?.isLoaded).toBe(true);
      expect(instance?.activeThemeId).toBe('dark');
    });
    const setThemeData = vi.spyOn(instance, 'setThemeData');
    const onLoad = vi.fn();

    instance.addEventListener('load', onLoad);
    rerender(
      <Component
        src={`${themedSrc}?reload=1`}
        themeId="dark"
        themeData={themeData}
        dotLottieRefCallback={dotLottieRefCallback}
      />,
    );
    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
      expect(instance.activeThemeId).toBe('dark');
    });
    expect(setThemeData).not.toHaveBeenCalled();
  });

  test('clears the theme when the themeId prop is removed', async () => {
    const themedSrc = new URL('../../../fixtures/multi_themes.lottie', import.meta.url).href;
    const themeData = JSON.stringify({ rules: [{ id: 'c0', type: 'Color', value: [1, 0, 1] }] });
    const dotLottieRefCallback = vi.fn();
    const { rerender } = await render(
      <Component src={themedSrc} themeId="dark" themeData={themeData} dotLottieRefCallback={dotLottieRefCallback} />,
    );
    const instance = dotLottieRefCallback.mock.calls[0]?.[0];

    await vi.waitFor(() => {
      expect(instance?.isLoaded).toBe(true);
      expect(instance?.activeThemeId).toBe('dark');
    });
    const setTheme = vi.spyOn(instance, 'setTheme');
    const setThemeData = vi.spyOn(instance, 'setThemeData');

    rerender(<Component src={themedSrc} themeData={themeData} dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setTheme).toHaveBeenCalledWith('');
      expect(instance.activeThemeId).toBeFalsy();
    });
    // Resetting the theme must not drop the themeData that is still set.
    expect(setThemeData).toHaveBeenCalledWith(themeData);
  });

  test('clears the theme when themeId is removed before the initial load finishes', async () => {
    const themedSrc = new URL('../../../fixtures/multi_themes.lottie', import.meta.url).href;
    const themeData = JSON.stringify({ rules: [{ id: 'c0', type: 'Color', value: [1, 0, 1] }] });
    const dotLottieRefCallback = vi.fn();
    const { rerender } = await render(
      <Component src={themedSrc} themeId="dark" themeData={themeData} dotLottieRefCallback={dotLottieRefCallback} />,
    );
    const instance = dotLottieRefCallback.mock.calls[0]?.[0];
    const setThemeData = vi.spyOn(instance, 'setThemeData');

    rerender(<Component src={themedSrc} themeData={themeData} dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(instance?.isLoaded).toBe(true);
      expect(instance?.activeThemeId).toBeFalsy();
    });
    expect(setThemeData).toHaveBeenCalledWith(themeData);
  });

  test('skips clearing the outgoing animation theme when src changes and themeId is removed together', async () => {
    const themedSrc = new URL('../../../fixtures/multi_themes.lottie', import.meta.url).href;
    const dotLottieRefCallback = vi.fn();
    const { rerender } = await render(
      <Component src={themedSrc} themeId="dark" dotLottieRefCallback={dotLottieRefCallback} />,
    );
    const instance = dotLottieRefCallback.mock.calls[0]?.[0];

    await vi.waitFor(() => {
      expect(instance?.isLoaded).toBe(true);
      expect(instance?.activeThemeId).toBe('dark');
    });

    const setTheme = vi.spyOn(instance, 'setTheme');
    const onLoad = vi.fn();

    instance.addEventListener('load', onLoad);
    rerender(<Component src={`${themedSrc}?reload=1`} dotLottieRefCallback={dotLottieRefCallback} />);

    expect(setTheme).not.toHaveBeenCalled();

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
      expect(instance.activeThemeId).toBeFalsy();
    });
    expect(setTheme).not.toHaveBeenCalled();
  });

  test('clears the theme when themeId is removed on the render right after a src change', async () => {
    const themedSrc = new URL('../../../fixtures/multi_themes.lottie', import.meta.url).href;
    const dotLottieRefCallback = vi.fn();
    const { rerender } = await render(
      <Component src={themedSrc} themeId="dark" dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const instance = dotLottieRefCallback.mock.calls[0]?.[0];

    await vi.waitFor(() => {
      expect(instance?.isLoaded).toBe(true);
      expect(instance?.activeThemeId).toBe('dark');
    });

    const onLoad = vi.fn();

    instance.addEventListener('load', onLoad);
    await rerender(
      <Component src={`${themedSrc}?reload=2`} themeId="dark" dotLottieRefCallback={dotLottieRefCallback} />,
    );
    await rerender(<Component src={`${themedSrc}?reload=2`} dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
      expect(instance.activeThemeId).toBeFalsy();
    });
  });

  test('preserves imperative theme applied via instance.load when themeId prop is not set', async () => {
    const themedSrc = new URL('../../../fixtures/multi_themes.lottie', import.meta.url).href;
    const dotLottieRefCallback = vi.fn();

    await render(<Component src={themedSrc} dotLottieRefCallback={dotLottieRefCallback} />);
    const instance = dotLottieRefCallback.mock.calls[0]?.[0];

    await vi.waitFor(() => {
      expect(instance?.isLoaded).toBe(true);
    });

    const onLoad = vi.fn();

    instance.addEventListener('load', onLoad);
    instance.load({ src: `${themedSrc}?imperative=1`, themeId: 'dark' });

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
      expect(instance.activeThemeId).toBe('dark');
    });
  });

  test.todo('calls dotLottie.setTheme & dotLottie.resetTheme when themeId prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    const setTheme = vi.spyOn(dotLottie, 'setTheme');
    const resetTheme = vi.spyOn(dotLottie, 'resetTheme');

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    expect(dotLottie?.themeId).toBeUndefined();

    rerender(<Component src={dotLottieSrc} autoplay themeId="Theme_1" dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setTheme).toHaveBeenCalledTimes(1);
    });

    expect(setTheme).toHaveBeenCalledWith('Theme_1');

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(resetTheme).toHaveBeenCalledTimes(1);
    });

    expect(dotLottie?.themeId).toBeUndefined();
  });

  test('playOnHover', async () => {
    const user = userEvent.setup();

    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const screen = await render(
      <Component
        data-testid="dotLottie-canvas"
        src={dotLottieSrc}
        autoplay
        playOnHover
        dotLottieRefCallback={dotLottieRefCallback}
      />,
    );

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const play = vi.spyOn(dotLottie, 'play');
    const pause = vi.spyOn(dotLottie, 'pause');

    let canvasElement = screen.container.querySelector('[data-testid="dotLottie-canvas"]') as HTMLElement;

    await user.hover(canvasElement);

    await vi.waitFor(() => {
      expect(play).toHaveBeenCalledTimes(1);
    });

    await user.unhover(canvasElement);

    await vi.waitFor(() => {
      expect(pause).toHaveBeenCalledTimes(1);
    });

    play.mockClear();
    pause.mockClear();

    // shouldn't call play/pause again as the playOnHover prop is undefined
    screen.rerender(
      <Component
        data-testid="dotLottie-canvas"
        src={dotLottieSrc}
        autoplay
        dotLottieRefCallback={dotLottieRefCallback}
      />,
    );

    canvasElement = screen.container.querySelector('[data-testid="dotLottie-canvas"]') as HTMLElement;

    let mouseEnterCount = 0;
    let mouseLeaveCount = 0;

    canvasElement.addEventListener('mouseenter', () => {
      mouseEnterCount += 1;
    });
    canvasElement.addEventListener('mouseleave', () => {
      mouseLeaveCount += 1;
    });

    await user.hover(canvasElement);

    await vi.waitFor(() => {
      expect(mouseEnterCount).toBe(1);
      expect(mouseLeaveCount).toBe(0);
    });

    expect(play).not.toHaveBeenCalled();

    await user.unhover(canvasElement);

    await vi.waitFor(() => {
      expect(mouseEnterCount).toBe(1);
      expect(mouseLeaveCount).toBe(1);
    });

    expect(pause).not.toHaveBeenCalled();
  });

  test('calls dotLottie.loadAnimation when animationId prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const loadAnimation = vi.spyOn(dotLottie, 'loadAnimation');

    rerender(
      <Component src={dotLottieSrc} autoplay animationId="Animation_1" dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(loadAnimation).toHaveBeenCalledTimes(1);
    });

    expect(loadAnimation).toHaveBeenCalledWith('Animation_1');

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(loadAnimation).toHaveBeenCalledTimes(2);
    });

    expect(loadAnimation).toHaveBeenCalledWith('');

    await vi.waitFor(() => {
      expect(dotLottie?.activeAnimationId).toBe('');
    });
  });

  test('does not call dotLottie.loadAnimation on rerender with same animationId', async () => {
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={smSrc} autoplay animationId="Main Scene" dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    await vi.waitFor(() => {
      expect(dotLottie?.isLoaded).toBe(true);
    });

    expect(dotLottie?.activeAnimationId).toBe('Main Scene');

    const loadAnimation = vi.spyOn(dotLottie, 'loadAnimation');

    // rerender with same animationId - simulates StrictMode double render
    rerender(<Component src={smSrc} autoplay animationId="Main Scene" dotLottieRefCallback={dotLottieRefCallback} />);

    // give it time to potentially fire
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(loadAnimation).not.toHaveBeenCalled();
  });

  test('does not call dotLottie.loadAnimation when not yet loaded', async () => {
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={smSrc} autoplay animationId="Animation_1" dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    const loadAnimation = vi.spyOn(dotLottie, 'loadAnimation');

    rerender(<Component src={smSrc} autoplay animationId="Animation_2" dotLottieRefCallback={dotLottieRefCallback} />);

    // isLoaded is false, so loadAnimation should not be called
    expect(loadAnimation).not.toHaveBeenCalled();
  });

  test('calls dotLottie.setRenderConfig when renderConfig prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const defaultRenderConfig = dotLottie?.renderConfig;

    const setRenderConfig = vi.spyOn(dotLottie, 'setRenderConfig');

    rerender(
      <Component
        src={dotLottieSrc}
        autoplay
        renderConfig={{
          devicePixelRatio: 0.5,
          freezeOnOffscreen: false,
        }}
        dotLottieRefCallback={dotLottieRefCallback}
      />,
    );

    await vi.waitFor(() => {
      expect(setRenderConfig).toHaveBeenCalledTimes(1);
    });

    expect(setRenderConfig).toHaveBeenCalledWith({
      devicePixelRatio: 0.5,
      freezeOnOffscreen: false,
    });

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setRenderConfig).toHaveBeenCalledTimes(2);
    });

    expect(setRenderConfig).toHaveBeenCalledWith({ freezeOnOffscreen: true });

    // Falls back to the default values, including freezeOnOffscreen
    expect(dotLottie?.renderConfig).toEqual(defaultRenderConfig);
  });

  test('calls dotLottie.load when data prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    let response = await fetch(lottieSrc);
    const animationData = await response.json();

    const { rerender } = await render(
      <Component data={animationData} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const load = vi.spyOn(dotLottie, 'load');

    response = await fetch(dotLottieSrc);
    const dotLottieAnimationData = await response.arrayBuffer();

    rerender(
      <Component data={dotLottieAnimationData} autoplay loop speed={2} dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledTimes(1);
    });

    expect(load).toHaveBeenCalledWith({
      data: dotLottieAnimationData,
      loop: true,
      autoplay: true,
      speed: 2,
    });
  });

  test('calls dotLottie.load when src prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const load = vi.spyOn(dotLottie, 'load');

    rerender(<Component src={lottieSrc} autoplay loop speed={2} dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledTimes(1);
    });

    expect(load).toHaveBeenCalledWith({
      src: lottieSrc,
      loop: true,
      autoplay: true,
      speed: 2,
    });
  });

  test('calls dotLottie.setLayout when layout prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const setLayout = vi.spyOn(dotLottie, 'setLayout');

    rerender(
      <Component
        src={dotLottieSrc}
        autoplay
        layout={{ align: [0.5, 0.5], fit: 'contain' }}
        dotLottieRefCallback={dotLottieRefCallback}
      />,
    );

    await vi.waitFor(() => {
      expect(setLayout).toHaveBeenCalledTimes(1);
    });

    expect(setLayout).toHaveBeenCalledWith({ align: [0.5, 0.5], fit: 'contain' });

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setLayout).toHaveBeenCalledTimes(2);
    });

    expect(setLayout).toHaveBeenCalledWith({ align: [0.5, 0.5], fit: 'contain' });
  });

  test('calls dotLottie.setLayout properly when layout prop changes with fit only', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(
      <Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const setLayout = vi.spyOn(dotLottie, 'setLayout');

    rerender(
      <Component src={dotLottieSrc} autoplay layout={{ fit: 'cover' }} dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(setLayout).toHaveBeenCalledTimes(1);
    });

    expect(setLayout).toHaveBeenCalledWith({ fit: 'cover' });

    rerender(<Component src={dotLottieSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(setLayout).toHaveBeenCalledTimes(2);
    });

    expect(setLayout).toHaveBeenCalledWith({ fit: 'cover' });
  });

  test('calls stateMachineLoad and stateMachineStart when stateMachineId prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(<Component src={smSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    dotLottie?.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const stateMachineLoad = vi.spyOn(dotLottie, 'stateMachineLoad').mockReturnValue(true);
    const stateMachineStart = vi.spyOn(dotLottie, 'stateMachineStart');
    const stateMachineStop = vi.spyOn(dotLottie, 'stateMachineStop');

    rerender(<Component src={smSrc} autoplay stateMachineId="testSM" dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(stateMachineLoad).toHaveBeenCalledTimes(1);
      expect(stateMachineStart).toHaveBeenCalledTimes(1);
    });

    expect(stateMachineLoad).toHaveBeenCalledWith('testSM');

    rerender(<Component src={smSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(stateMachineStop).toHaveBeenCalledTimes(1);
    });
  });

  test.skipIf(instanceType === DotLottieWorker)(
    'applies the latest stateMachineId after the animation loads',
    async () => {
      const src = new URL('pending-sm.lottie', smSrc).href;
      const response = await fetch(smSrc);
      const pending = Promise.withResolvers<Response>();
      const originalFetch = globalThis.fetch;
      const fetchSpy = vi
        .spyOn(globalThis, 'fetch')
        .mockImplementation((input, init) => (input === src ? pending.promise : originalFetch(input, init)));
      const dotLottieRefCallback = vi.fn();

      try {
        const { rerender } = await render(<Component src={src} dotLottieRefCallback={dotLottieRefCallback} />);

        await vi.waitFor(() => {
          expect(fetchSpy).toHaveBeenCalledWith(src, expect.anything());
        });

        const dotLottie: unknown = dotLottieRefCallback.mock.calls[0]?.[0];
        if (!(dotLottie instanceof DotLottie)) throw new Error('Expected a DotLottie instance');
        const stateMachineLoad = vi.spyOn(dotLottie, 'stateMachineLoad');
        const stateMachineStart = vi.spyOn(dotLottie, 'stateMachineStart');

        await rerender(<Component src={src} stateMachineId="superseded" dotLottieRefCallback={dotLottieRefCallback} />);
        await rerender(
          <Component src={src} stateMachineId="StateMachine1" dotLottieRefCallback={dotLottieRefCallback} />,
        );
        expect(dotLottie.isLoaded).toBe(false);
        expect(stateMachineLoad).not.toHaveBeenCalled();

        pending.resolve(response);
        await vi.waitFor(() => {
          expect(stateMachineLoad).toHaveBeenCalledExactlyOnceWith('StateMachine1');
          expect(stateMachineStart).toHaveReturnedWith(true);
        });
      } finally {
        pending.resolve(response);
        fetchSpy.mockRestore();
      }
    },
  );

  test('calls stateMachineSetConfig when stateMachineConfig prop changes', async () => {
    const dotLottieRefCallback = vi.fn();

    const { rerender } = await render(<Component src={smSrc} autoplay dotLottieRefCallback={dotLottieRefCallback} />);

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    const stateMachineSetConfig = vi.spyOn(dotLottie, 'stateMachineSetConfig');

    const config = { openUrlPolicy: { whitelist: ['*'] } };

    rerender(
      <Component src={smSrc} autoplay stateMachineConfig={config} dotLottieRefCallback={dotLottieRefCallback} />,
    );

    await vi.waitFor(() => {
      expect(stateMachineSetConfig).toHaveBeenCalledTimes(1);
    });

    expect(stateMachineSetConfig).toHaveBeenCalledWith(config);
  });
});
