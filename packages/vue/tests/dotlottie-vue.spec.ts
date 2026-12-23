import { DotLottie } from '@lottiefiles/dotlottie-web';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { App } from 'vue';
import { createApp, h, nextTick, reactive } from 'vue';
import type { DotLottieVueInstance } from '../src';
import { DotLottieVue } from '../src';

// eslint-disable-next-line node/no-unsupported-features/node-builtins
const lottieSrc = new URL('../../../fixtures/test.json', import.meta.url).href;
// eslint-disable-next-line node/no-unsupported-features/node-builtins
const dotLottieSrc = new URL('../../../fixtures/test.lottie', import.meta.url).href;
// eslint-disable-next-line node/no-unsupported-features/node-builtins
const scriptSrc = new URL('../../web/tests/fixtures/scripts/over.lottie', import.meta.url).href;

const themeData = JSON.stringify({ rules: [{ id: 'c0', type: 'Color', value: [1, 0, 1] }] });

let app: App | undefined;

afterEach(() => {
  app?.unmount();
  app = undefined;
  vi.restoreAllMocks();
});

function mount(props: Record<string, unknown>): { instance: () => DotLottie } {
  let component: DotLottieVueInstance | null = null;

  app = createApp({
    render: () =>
      h(DotLottieVue, {
        ...props,
        ref: (el: unknown) => {
          component = el as DotLottieVueInstance | null;
        },
      }),
  });
  app.mount(document.body.appendChild(document.createElement('div')));

  return {
    instance: () => {
      const instance = component?.getDotLottieInstance();

      if (!instance) throw new Error('expected a player instance');

      return instance;
    },
  };
}

describe('DotLottieVue themeData', () => {
  test('applies the initial themeData once the animation loads', async () => {
    const setThemeData = vi.spyOn(DotLottie.prototype, 'setThemeData');
    const { instance } = mount({ src: lottieSrc, autoplay: true, themeData });

    await vi.waitFor(() => {
      expect(instance().isLoaded).toBe(true);
      expect(setThemeData).toHaveBeenCalledWith(themeData);
    });
  });

  test('re-applies themeData after src changes', async () => {
    const setThemeData = vi.spyOn(DotLottie.prototype, 'setThemeData');
    const props = reactive({ src: lottieSrc, autoplay: true, themeData });
    const { instance } = mount(props);

    await vi.waitFor(() => {
      expect(instance().isLoaded).toBe(true);
      expect(setThemeData).toHaveBeenCalledTimes(1);
    });

    props.src = dotLottieSrc;
    await nextTick();

    await vi.waitFor(() => {
      expect(setThemeData).toHaveBeenCalledTimes(2);
      expect(setThemeData).toHaveBeenLastCalledWith(themeData);
    });
  });

  test('resets the segment when the segment prop is cleared', async () => {
    const props = reactive<{ src: string; segment?: [number, number] }>({ src: dotLottieSrc });
    const { instance } = mount(props);

    await vi.waitFor(() => expect(instance().isLoaded).toBe(true));

    const player = instance();
    const setSegment = vi.spyOn(player, 'setSegment');
    const resetSegment = vi.spyOn(player, 'resetSegment');

    props.segment = [0, 10];
    await nextTick();

    expect(setSegment).toHaveBeenCalledWith(0, 10);
    expect(player.segment).toEqual([0, 10]);

    props.segment = undefined;
    await nextTick();

    expect(resetSegment).toHaveBeenCalledTimes(1);
    expect(player.segment).toEqual([0, player.totalFrames - 1]);
  });
});

describe('DotLottieVue marker', () => {
  test('restores the full frame range when the marker prop is cleared', async () => {
    const props = reactive<{ src: string; marker?: string }>({ src: dotLottieSrc, marker: 'Marker_3' });
    const { instance } = mount(props);

    await vi.waitFor(() => expect(instance().isLoaded).toBe(true));

    const player = instance();
    const fullRange = [0, player.totalFrames - 1];

    expect(player.marker).toBe('Marker_3');
    expect(player.segment).not.toEqual(fullRange);

    props.marker = undefined;
    await nextTick();

    expect(player.marker).toBe('');
    expect(player.segment).toEqual(fullRange);
  });
});

describe('DotLottieVue useFrameInterpolation', () => {
  test('keeps the core default (true) when the prop is omitted', async () => {
    const { instance } = mount({ src: lottieSrc });

    await vi.waitFor(() => {
      expect(instance().isLoaded).toBe(true);
    });

    expect(instance().useFrameInterpolation).toBe(true);
  });
});

describe('DotLottieVue renderConfig', () => {
  test('restores freezeOnOffscreen when a later renderConfig omits it', async () => {
    const props = reactive<{
      src: string;
      renderConfig: { freezeOnOffscreen?: boolean; devicePixelRatio?: number };
    }>({
      src: lottieSrc,
      renderConfig: { freezeOnOffscreen: false },
    });
    const { instance } = mount(props);

    await vi.waitFor(() => expect(instance().isLoaded).toBe(true));
    expect(instance().renderConfig.freezeOnOffscreen).toBe(false);

    props.renderConfig = { devicePixelRatio: 0.5 };
    await nextTick();

    await vi.waitFor(() => {
      expect(instance().renderConfig.freezeOnOffscreen).toBe(true);
    });
    expect(instance().renderConfig.devicePixelRatio).toBe(0.5);
  });
});

describe('DotLottieVue speed', () => {
  test('resets playback speed when the speed prop is removed', async () => {
    const props = reactive<{ src: string; speed?: number }>({ src: lottieSrc, speed: 2 });
    const { instance } = mount(props);

    await vi.waitFor(() => expect(instance().isLoaded).toBe(true));
    expect(instance().speed).toBe(2);

    delete props.speed;
    await nextTick();

    expect(instance().speed).toBe(1);
  });
});

describe('DotLottieVue stateMachineId', () => {
  test('applies the latest stateMachineId after the animation loads', async () => {
    // eslint-disable-next-line node/no-unsupported-features/node-builtins
    const smSrc = new URL('../../../fixtures/sm.lottie', import.meta.url).href;
    // eslint-disable-next-line node/no-unsupported-features/node-builtins
    const src = new URL('pending-sm.lottie', smSrc).href;
    const response = await fetch(smSrc);
    const pending = Promise.withResolvers<Response>();
    const originalFetch = globalThis.fetch;
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input, init) => (input === src ? pending.promise : originalFetch(input, init)));

    try {
      const props = reactive<{ src: string; stateMachineId?: string }>({ src });
      const { instance } = mount(props);

      await vi.waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledWith(src, expect.anything());
      });

      const stateMachineLoad = vi.spyOn(instance(), 'stateMachineLoad');
      const stateMachineStart = vi.spyOn(instance(), 'stateMachineStart');

      props.stateMachineId = 'superseded';
      await nextTick();
      props.stateMachineId = 'StateMachine1';
      await nextTick();
      expect(instance().isLoaded).toBe(false);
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
  });
});

describe('DotLottieVue backgroundColor', () => {
  test('clears backgroundColor when the prop is removed', async () => {
    const props = reactive<{ src: string; backgroundColor?: string }>({
      src: dotLottieSrc,
      backgroundColor: '#ff0000',
    });
    const { instance } = mount(props);

    await vi.waitFor(() => expect(instance().isLoaded).toBe(true));

    const player = instance();
    const setBackgroundColor = vi.spyOn(player, 'setBackgroundColor');

    expect(player.backgroundColor).toBe('#ff0000');

    props.backgroundColor = undefined;
    await nextTick();

    expect(setBackgroundColor).toHaveBeenCalledWith('');
    expect(player.backgroundColor).toBe('');
  });
});

describe('DotLottieVue props changed before load', () => {
  test('applies prop changes made before the animation has loaded', async () => {
    const props = reactive<{
      backgroundColor?: string;
      loop?: boolean;
      mode?: 'forward' | 'reverse' | 'bounce' | 'reverse-bounce';
      segment?: [number, number];
      speed?: number;
      src: string;
      useFrameInterpolation?: boolean;
    }>({ src: dotLottieSrc });
    const { instance } = mount(props);

    // Props change while the player is still loading, when the setters are no-ops.
    expect(instance().isLoaded).toBe(false);

    props.speed = 2;
    props.loop = true;
    props.mode = 'reverse';
    props.segment = [5, 20];
    props.useFrameInterpolation = false;
    props.backgroundColor = '#ff0000ff';
    await nextTick();
    expect(instance().isLoaded).toBe(false);

    await vi.waitFor(() => expect(instance().isLoaded).toBe(true));

    await vi.waitFor(() => {
      expect(instance().speed).toBe(2);
      expect(instance().loop).toBe(true);
      expect(instance().mode).toBe('reverse');
      expect(instance().segment).toEqual([5, 20]);
      expect(instance().useFrameInterpolation).toBe(false);
      expect(instance().backgroundColor).toBe('#ff0000ff');
    });
  });

  test('does not re-apply props that did not change while loading', async () => {
    const loadAnimation = vi.spyOn(DotLottie.prototype, 'loadAnimation');
    const { instance } = mount({ src: lottieSrc, animationId: 'test' });
    const onLoadError = vi.fn();

    instance().addEventListener('loadError', onLoadError);

    await vi.waitFor(() => expect(instance().isLoaded).toBe(true));

    expect(loadAnimation).not.toHaveBeenCalled();
    expect(onLoadError).not.toHaveBeenCalled();
  });
});

describe('DotLottieVue themeId', () => {
  test('clears the theme when the prop is removed', async () => {
    const props = reactive<{ src: string; themeId?: string }>({
      src: dotLottieSrc,
    });
    const { instance } = mount(props);

    await vi.waitFor(() => expect(instance().isLoaded).toBe(true));

    const player = instance();
    const setTheme = vi.spyOn(player, 'setTheme');

    props.themeId = 'missing-theme';
    await nextTick();
    expect(setTheme).toHaveBeenLastCalledWith('missing-theme');

    props.themeId = undefined;
    await nextTick();

    expect(setTheme).toHaveBeenLastCalledWith('');
  });
});

describe('DotLottieVue removed playback props', () => {
  test('restores the default mode, loop count and volume when the props are removed', async () => {
    const props = reactive<{ src: string; loop: boolean; mode?: 'reverse'; loopCount?: number; volume?: number }>({
      src: lottieSrc,
      loop: true,
      mode: 'reverse',
      loopCount: 3,
      volume: 0.5,
    });
    const { instance } = mount(props);

    await vi.waitFor(() => expect(instance().isLoaded).toBe(true));

    const player = instance();

    const setLoopCount = vi.spyOn(player, 'setLoopCount');

    expect(player.mode).toBe('reverse');
    expect(player.volume).toBe(0.5);

    props.mode = undefined;
    props.loopCount = undefined;
    props.volume = undefined;
    await nextTick();

    expect(player.mode).toBe('forward');
    expect(player.volume).toBe(1);
    expect(setLoopCount).toHaveBeenLastCalledWith(0);
  });
});

describe('DotLottieVue scripts', () => {
  test.each([undefined, false])('starts a script unless autoplayScripts is false: %s', async (autoplayScripts) => {
    const { instance } = mount({
      src: scriptSrc,
      captureInput: true,
      ...(autoplayScripts === undefined ? {} : { autoplayScripts }),
    });

    await vi.waitFor(() => expect(instance().isLoaded).toBe(true));

    const player = instance();
    const canvas = player.canvas as HTMLCanvasElement;

    for (const reload of [false, true]) {
      if (reload) {
        const onLoad = vi.fn();

        player.addEventListener('load', onLoad);
        player.load({ src: scriptSrc, captureInput: true, autoplayScripts });
        await vi.waitFor(() => expect(onLoad).toHaveBeenCalled());
      }
      expect(player.isScriptRunning).toBe(autoplayScripts ?? true);
      expect(canvas.style.touchAction).toBe(autoplayScripts === false ? '' : 'none');
    }
  });
});
