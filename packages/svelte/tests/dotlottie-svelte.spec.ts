import { DotLottie } from '@lottiefiles/dotlottie-web';
import { userEvent } from '@testing-library/user-event';
import { tick } from 'svelte';
import { fromStore, writable } from 'svelte/store';
import { afterEach, describe, expect, type MockInstance, test, vi } from 'vitest';
import { cleanup, render } from 'vitest-browser-svelte';

import DotLottieSvelte from '../src/lib/Dotlottie.svelte';

// eslint-disable-next-line node/no-unsupported-features/node-builtins
const dotLottieSrc = new URL('../../../fixtures/test.lottie', import.meta.url).href;
// eslint-disable-next-line node/no-unsupported-features/node-builtins
const lottieSrc = new URL('../../../fixtures/test.json', import.meta.url).href;
// eslint-disable-next-line node/no-unsupported-features/node-builtins
const scriptSrc = new URL('../../web/tests/fixtures/scripts/alone.lottie', import.meta.url).href;
// eslint-disable-next-line node/no-unsupported-features/node-builtins
const smSrc = new URL('../../../fixtures/sm.lottie', import.meta.url).href;

describe('DotLottieSvelte', () => {
  afterEach(() => {
    cleanup();
  });

  test('basic', async () => {
    const onLoad = vi.fn();
    const onDestroy = vi.fn();
    const onComplete = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { container, unmount } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

    expect(container).toMatchSnapshot();

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    expect(dotLottie).toBeInstanceOf(DotLottie);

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

  test('fetches the src once on mount', async () => {
    const realFetch = window.fetch;
    const calls: Array<{ signal: AbortSignal | null | undefined; url: string }> = [];
    const fetchSpy = vi.spyOn(window, 'fetch').mockImplementation(async (input, init) => {
      const url = input instanceof Request ? input.url : String(input);

      calls.push({ url, signal: init?.signal });

      return realFetch.call(window, input, init);
    });
    const dotLottieRefCallback = vi.fn<(player: DotLottie) => void>();

    try {
      render(DotLottieSvelte, { src: dotLottieSrc, dotLottieRefCallback });

      await vi.waitFor(() => {
        const instance = dotLottieRefCallback.mock.calls[0]?.[0];

        if (!instance?.isLoaded) throw new Error('expected a loaded player');
      });

      const srcCalls = calls.filter((call) => call.url === dotLottieSrc);

      expect(srcCalls).toHaveLength(1);
      expect(srcCalls[0]?.signal?.aborted ?? false).toBe(false);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  test('resets the segment when the segment prop is cleared', async () => {
    const dotLottieRefCallback = vi.fn<(player: DotLottie) => void>();
    const props = { src: dotLottieSrc, dotLottieRefCallback };
    const { rerender } = render(DotLottieSvelte, props);

    const player = await vi.waitFor(() => {
      const instance = dotLottieRefCallback.mock.calls[0]?.[0];

      if (!instance?.isLoaded) throw new Error('expected a loaded player');

      return instance;
    });
    const setSegment = vi.spyOn(player, 'setSegment');
    const resetSegment = vi.spyOn(player, 'resetSegment');

    await rerender({ ...props, segment: [0, 10] });

    expect(setSegment).toHaveBeenCalledWith(0, 10);

    await rerender({ ...props, segment: undefined });

    expect(resetSegment).toHaveBeenCalledTimes(1);
    expect(player.segment).toEqual([0, player.totalFrames - 1]);
  });

  test('calls dotLottie.setLoop when loop prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const setLoop = vi.spyOn(dotLottie, 'setLoop');

    expect(dotLottie?.loop).toBe(false);

    rerender({ src: dotLottieSrc, autoplay: true, loop: true, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setLoop).toHaveBeenCalledWith(true);
    });

    await vi.waitFor(() => {
      expect(dotLottie?.loop).toBe(true);
    });

    rerender({ src: dotLottieSrc, autoplay: true, loop: false, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setLoop).toHaveBeenCalledWith(false);
    });

    await vi.waitFor(() => {
      expect(dotLottie?.loop).toBe(false);
    });
  });

  test('calls dotLottie.setLoopCount when loopCount prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      loop: true,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const setLoopCount = vi.spyOn(dotLottie, 'setLoopCount');

    rerender({ src: dotLottieSrc, autoplay: true, loop: true, loopCount: 2, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setLoopCount).toHaveBeenCalledWith(2);
    });

    rerender({ src: dotLottieSrc, autoplay: true, loop: true, loopCount: 0, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setLoopCount).toHaveBeenCalledWith(0);
    });
  });

  test('calls dotLottie.setSpeed when speed prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const setSpeed = vi.spyOn(dotLottie, 'setSpeed');

    expect(dotLottie?.speed).toBe(1);

    rerender({ src: dotLottieSrc, autoplay: true, speed: 2, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setSpeed).toHaveBeenCalledWith(2);
    });

    await vi.waitFor(() => {
      expect(dotLottie?.speed).toBe(2);
    });

    rerender({ src: dotLottieSrc, autoplay: true, speed: 1, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setSpeed).toHaveBeenCalledWith(1);
    });

    await vi.waitFor(() => {
      expect(dotLottie?.speed).toBe(1);
    });
  });

  test('calls dotLottie.setMode when mode prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const setMode = vi.spyOn(dotLottie, 'setMode');

    expect(dotLottie?.mode).toBe('forward');

    rerender({ src: dotLottieSrc, autoplay: true, mode: 'reverse', dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setMode).toHaveBeenCalledWith('reverse');
    });

    await vi.waitFor(() => {
      expect(dotLottie?.mode).toBe('reverse');
    });

    rerender({ src: dotLottieSrc, autoplay: true, mode: 'forward', dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setMode).toHaveBeenCalledWith('forward');
    });

    await vi.waitFor(() => {
      expect(dotLottie?.mode).toBe('forward');
    });
  });

  test('calls dotLottie.setUseFrameInterpolation when useFrameInterpolation prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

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

    rerender({ src: dotLottieSrc, autoplay: true, useFrameInterpolation: false, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setUseFrameInterpolation).toHaveBeenCalledWith(false);
    });

    await vi.waitFor(() => {
      expect(dotLottie?.useFrameInterpolation).toBe(false);
    });

    rerender({ src: dotLottieSrc, autoplay: true, useFrameInterpolation: true, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setUseFrameInterpolation).toHaveBeenCalledWith(true);
    });

    await vi.waitFor(() => {
      expect(dotLottie?.useFrameInterpolation).toBe(true);
    });
  });

  test('calls dotLottie.setBackgroundColor when backgroundColor prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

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

    rerender({ src: dotLottieSrc, autoplay: true, backgroundColor: '#00ff00ff', dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setBackgroundColor).toHaveBeenCalledWith('#00ff00ff');
    });

    rerender({ src: dotLottieSrc, autoplay: true, backgroundColor: undefined, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setBackgroundColor).toHaveBeenCalledWith('');
    });

    expect(dotLottie?.backgroundColor).toBe('');
  });

  test('calls dotLottie.setMarker when marker prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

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

    rerender({ src: dotLottieSrc, autoplay: true, marker: 'Marker_1', dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setMarker).toHaveBeenCalledWith('Marker_1');
    });

    rerender({ src: dotLottieSrc, autoplay: true, marker: '', dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setMarker).toHaveBeenCalledWith('');
    });

    expect(dotLottie?.marker).toBe('');
  });

  test('restores the full frame range when the marker prop is cleared', async () => {
    const dotLottieRefCallback = vi.fn<(player: DotLottie) => void>();
    const marker = writable<string | undefined>();
    const markerValue = fromStore(marker);
    render(DotLottieSvelte, {
      src: dotLottieSrc,
      dotLottieRefCallback,
      get marker() {
        return markerValue.current;
      },
    });

    const player = await vi.waitFor(() => {
      const instance = dotLottieRefCallback.mock.calls[0]?.[0];

      if (!instance?.isLoaded) throw new Error('expected a loaded player');

      return instance;
    });
    const fullRange = [0, player.totalFrames - 1];

    marker.set('Marker_3');
    await tick();

    expect(player.marker).toBe('Marker_3');
    expect(player.segment).not.toEqual(fullRange);

    marker.set(undefined);
    await tick();

    expect(player.marker).toBe('');
    expect(player.segment).toEqual(fullRange);
  });

  test('playOnHover', async () => {
    const user = userEvent.setup();
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { container, rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      playOnHover: true,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const play = vi.spyOn(dotLottie, 'play');
    const pause = vi.spyOn(dotLottie, 'pause');

    const canvasElement = container.querySelector('canvas') as HTMLElement;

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

    rerender({ src: dotLottieSrc, autoplay: true, playOnHover: false, dotLottieRefCallback });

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

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const loadAnimation = vi.spyOn(dotLottie, 'loadAnimation');

    rerender({ src: dotLottieSrc, autoplay: true, animationId: 'Animation_1', dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(loadAnimation).toHaveBeenCalledWith('Animation_1');
    });
  });

  test('calls dotLottie.setRenderConfig when renderConfig prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const defaultRenderConfig = dotLottie?.renderConfig;
    const setRenderConfig = vi.spyOn(dotLottie, 'setRenderConfig');

    rerender({
      src: dotLottieSrc,
      autoplay: true,
      renderConfig: { devicePixelRatio: 0.5, freezeOnOffscreen: false },
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(setRenderConfig).toHaveBeenCalledWith({ devicePixelRatio: 0.5, freezeOnOffscreen: false });
    });

    rerender({ src: dotLottieSrc, autoplay: true, renderConfig: undefined, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setRenderConfig).toHaveBeenCalledWith({ freezeOnOffscreen: true });
    });

    expect(dotLottie?.renderConfig).toEqual(defaultRenderConfig);
  });

  test.each([false, true])('calls dotLottie.load when data changes with playOnHover=%s', async (playOnHover) => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    let response = await fetch(lottieSrc);
    const animationData = await response.json();

    const { rerender } = render(DotLottieSvelte, {
      data: animationData,
      autoplay: true,
      playOnHover,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const load = vi.spyOn(dotLottie, 'load');

    response = await fetch(dotLottieSrc);
    const dotLottieAnimationData = await response.arrayBuffer();

    rerender({
      data: dotLottieAnimationData,
      autoplay: true,
      playOnHover,
      loop: true,
      speed: 2,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledTimes(1);
    });

    expect(load).toHaveBeenCalledWith(
      expect.objectContaining({
        data: dotLottieAnimationData,
        loop: true,
        autoplay: !playOnHover,
        speed: 2,
      }),
    );
  });

  test.each([false, true])('calls dotLottie.load when src changes with playOnHover=%s', async (playOnHover) => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      playOnHover,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const load = vi.spyOn(dotLottie, 'load');

    rerender({
      src: lottieSrc,
      autoplay: true,
      playOnHover,
      loop: true,
      speed: 2,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledTimes(1);
    });

    expect(load).toHaveBeenCalledWith(
      expect.objectContaining({
        src: lottieSrc,
        loop: true,
        autoplay: !playOnHover,
        speed: 2,
      }),
    );
  });

  test('applies the initial layout and marker props on load', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn((player: DotLottie) => {
      player.addEventListener('load', onLoad);
    });

    render(DotLottieSvelte, {
      src: dotLottieSrc,
      layout: { align: [0, 1], fit: 'cover' },
      marker: 'Marker_1',
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    expect(dotLottie?.layout).toEqual({ align: [0, 1], fit: 'cover' });
    expect(dotLottie?.marker).toBe('Marker_1');
  });

  test('applies prop changes made before the animation has loaded', async () => {
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    // Props change while the player is still loading, when the setters are no-ops.
    expect(dotLottie.isLoaded).toBe(false);

    rerender({
      src: dotLottieSrc,
      speed: 2,
      loop: true,
      mode: 'reverse',
      segment: [5, 20],
      useFrameInterpolation: false,
      backgroundColor: '#ff0000ff',
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottie.isLoaded).toBe(true);
    });

    await vi.waitFor(() => {
      expect(dotLottie.speed).toBe(2);
      expect(dotLottie.loop).toBe(true);
      expect(dotLottie.mode).toBe('reverse');
      expect(dotLottie.segment).toEqual([5, 20]);
      expect(dotLottie.useFrameInterpolation).toBe(false);
      expect(dotLottie.backgroundColor).toBe('#ff0000ff');
    });
  });

  test('does not reapply props on load when none changed while loading', async () => {
    const dotLottieRefCallback = vi.fn();
    const onLoad = vi.fn();
    const onLoadError = vi.fn();

    render(DotLottieSvelte, {
      src: lottieSrc,
      animationId: 'x',
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);
    dotLottie.addEventListener('loadError', onLoadError);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });
    await tick();

    expect(onLoadError).not.toHaveBeenCalled();
  });

  test('calls dotLottie.setLayout when layout prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const setLayout = vi.spyOn(dotLottie, 'setLayout');

    rerender({
      src: dotLottieSrc,
      autoplay: true,
      layout: { align: [0.5, 0.5], fit: 'contain' },
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(setLayout).toHaveBeenCalledWith({ align: [0.5, 0.5], fit: 'contain' });
    });

    rerender({ src: dotLottieSrc, autoplay: true, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setLayout).toHaveBeenCalledTimes(2);
    });
  });

  test('calls dotLottie.setLayout properly when layout prop changes with fit only', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: dotLottieSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const setLayout = vi.spyOn(dotLottie, 'setLayout');

    rerender({ src: dotLottieSrc, autoplay: true, layout: { fit: 'cover' }, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(setLayout).toHaveBeenCalledWith({ fit: 'cover' });
    });
  });

  test('calls stateMachineLoad and stateMachineStart when stateMachineId prop changes', async () => {
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: smSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0][0];

    dotLottie.addEventListener('load', onLoad);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    const stateMachineLoad = vi.spyOn(dotLottie, 'stateMachineLoad').mockReturnValue(true);
    const stateMachineStart = vi.spyOn(dotLottie, 'stateMachineStart');
    const stateMachineStop = vi.spyOn(dotLottie, 'stateMachineStop');

    rerender({ src: smSrc, autoplay: true, stateMachineId: 'testSM', dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(stateMachineLoad).toHaveBeenCalledWith('testSM');
      expect(stateMachineStart).toHaveBeenCalledTimes(1);
    });

    rerender({ src: smSrc, autoplay: true, stateMachineId: undefined, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(stateMachineStop).toHaveBeenCalledTimes(1);
    });
  });

  test('applies the latest stateMachineId after a pending animation load', async () => {
    const src = new URL('pending-sm.lottie', smSrc).href;
    const response = await fetch(smSrc);
    const pending = Promise.withResolvers<Response>();
    const originalFetch = globalThis.fetch;
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation((input, init) =>
        input === src ? pending.promise.then((result) => result.clone()) : originalFetch(input, init),
      );
    const dotLottieRefCallback = vi.fn<(player: DotLottie) => void>();

    try {
      const { rerender } = render(DotLottieSvelte, { src, dotLottieRefCallback });
      await vi.waitFor(() => {
        expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
        expect(fetchSpy).toHaveBeenCalledWith(src, expect.anything());
      });
      const dotLottie = dotLottieRefCallback.mock.calls[0][0];
      const onLoad = vi.fn();
      dotLottie.addEventListener('load', onLoad);
      const stateMachineLoad = vi.spyOn(dotLottie, 'stateMachineLoad').mockReturnValue(true);
      const stateMachineStart = vi.spyOn(dotLottie, 'stateMachineStart');

      await rerender({ src, stateMachineId: 'superseded', dotLottieRefCallback });
      await rerender({ src, stateMachineId: 'testSM', dotLottieRefCallback });
      expect(dotLottie.isLoaded).toBe(false);
      expect(stateMachineLoad).not.toHaveBeenCalled();

      pending.resolve(response);
      await vi.waitFor(() => {
        expect(onLoad).toHaveBeenCalledTimes(1);
        expect(stateMachineLoad).toHaveBeenCalledExactlyOnceWith('testSM');
        expect(stateMachineStart).toHaveBeenCalledTimes(1);
      });
    } finally {
      pending.resolve(response);
      fetchSpy.mockRestore();
    }
  });

  test('calls stateMachineSetConfig when stateMachineConfig prop changes', async () => {
    const dotLottieRefCallback = vi.fn();

    const { rerender } = render(DotLottieSvelte, {
      src: smSrc,
      autoplay: true,
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(dotLottieRefCallback).toHaveBeenCalledTimes(1);
    });

    const dotLottie = dotLottieRefCallback.mock.calls[0]?.[0];

    const stateMachineSetConfig = vi.spyOn(dotLottie, 'stateMachineSetConfig');

    const config = { openUrlPolicy: { whitelist: ['*'] } };

    rerender({ src: smSrc, autoplay: true, stateMachineConfig: config, dotLottieRefCallback });

    await vi.waitFor(() => {
      expect(stateMachineSetConfig).toHaveBeenCalledWith(config);
    });
  });

  test('applies themeData once the animation loads and after reloads', async () => {
    const themeData = '{"rules":[]}';
    let setThemeData: MockInstance<DotLottie['setThemeData']> | undefined;
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn((player: DotLottie) => {
      setThemeData = vi.spyOn(player, 'setThemeData');
      player.addEventListener('load', onLoad);
    });
    const props = { src: dotLottieSrc, themeData, dotLottieRefCallback };
    const { rerender } = render(DotLottieSvelte, props);

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalled();
    });

    expect(setThemeData).toHaveBeenLastCalledWith(themeData);
    expect(setThemeData).toHaveLastReturnedWith(true);

    const loadCount = onLoad.mock.calls.length;

    setThemeData?.mockClear();
    await rerender({ ...props, src: lottieSrc });

    await vi.waitFor(() => {
      expect(onLoad.mock.calls.length).toBeGreaterThan(loadCount);
      expect(setThemeData).toHaveBeenLastCalledWith(themeData);
      expect(setThemeData).toHaveLastReturnedWith(true);
    });
  });

  test('does not apply themeData on load when themeId is set', async () => {
    let setThemeData: MockInstance<DotLottie['setThemeData']> | undefined;
    const onLoad = vi.fn();
    const dotLottieRefCallback = vi.fn((player: DotLottie) => {
      setThemeData = vi.spyOn(player, 'setThemeData');
      player.addEventListener('load', onLoad);
    });

    render(DotLottieSvelte, {
      src: dotLottieSrc,
      themeId: 'selected-theme',
      themeData: '{"rules":[]}',
      dotLottieRefCallback,
    });

    await vi.waitFor(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    expect(setThemeData?.mock.results.every((result) => result.value === false)).toBe(true);
  });

  test.each([undefined, false])('starts a script unless autoplayScripts is false: %s', async (autoplayScripts) => {
    const onLoad = vi.fn();
    const { container } = render(DotLottieSvelte, {
      src: scriptSrc,
      captureInput: true,
      ...(autoplayScripts === undefined ? {} : { autoplayScripts }),
      dotLottieRefCallback: (player: DotLottie) =>
        player.addEventListener('load', () => onLoad(player.isScriptRunning)),
    });

    await vi.waitFor(() => expect(onLoad).toHaveBeenCalledWith(autoplayScripts ?? true));
    expect(container.querySelector('canvas')?.style.touchAction).toBe(autoplayScripts === false ? '' : 'none');
  });
});
